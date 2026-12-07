import { FieldValue } from 'firebase-admin/firestore';
import { getAdminDb } from '@/lib/firebase-admin';

// ─── Supplier agent ──────────────────────────────────────────────────────────
// When an order is paid (PayPal/card at checkout, Bit on admin approval), this
// turns it into a purchase request for the supplier and sends it over the
// WhatsApp Cloud API. An LLM (Claude) writes the message from the structured
// order, so it reads like a person wrote it, in the supplier's language, with
// every customization spelled out. A deterministic template is used when no
// model key is set, or the model call fails, so a request always goes out.
//
// Off unless all three are set in Vercel:
//   WHATSAPP_TOKEN            Cloud API access token (Meta for Developers)
//   WHATSAPP_PHONE_NUMBER_ID  the sending business number's id
//   SUPPLIER_WHATSAPP         supplier number in E.164 without "+", e.g. 8613800000000
// Optional:
//   ANTHROPIC_API_KEY         enables the model-written message
//   SUPPLIER_LANGUAGE         default "English" (e.g. "Simplified Chinese")
//   SUPPLIER_INCLUDE_ADDRESS  "1" to include the customer's shipping address
//                             (only if the supplier ships directly to customers)
//
// WhatsApp only allows free-form text inside the 24-hour window after the
// supplier last messaged the business number. Outside it, set
// SUPPLIER_TEMPLATE_NAME to an approved template with one body variable and
// the request goes out as that template instead.

export interface SupplierLine {
  team: string;
  size: string;
  quantity: number;
  name?: string;
  number?: string;
  patch?: string;
  pants?: boolean;
  playerVersion?: boolean;
  imageUrl?: string;
}

export interface SupplierOrder {
  orderNumber: number | string;
  lines: SupplierLine[];
  shipTo?: { name: string; phone: string; street: string; city: string; zip: string; country: string };
}

export function toSupplierOrder(order: Record<string, any>, includeAddress: boolean): SupplierOrder {
  const lines: SupplierLine[] = (Array.isArray(order.items) ? order.items : []).map((it: any) => {
    const c = it.customization || {};
    return {
      team: String(it.teamName || it.jerseyId || ''),
      size: String(it.size || ''),
      quantity: Number(it.quantity) || 1,
      name: c.customName || undefined,
      number: c.customNumber || undefined,
      patch: c.hasPatch ? c.patchText || 'yes' : undefined,
      pants: !!c.hasPants,
      playerVersion: !!c.isPlayerVersion,
      imageUrl: it.imageUrl || undefined,
    };
  });
  const s = order.shippingInfo || {};
  return {
    orderNumber: order.orderNumber ?? '',
    lines,
    shipTo: includeAddress
      ? { name: s.name || '', phone: s.phone || '', street: s.street || '', city: s.city || '', zip: s.zip || '', country: s.country || '' }
      : undefined,
  };
}

/** The fallback message, and the ground truth the model's message is checked against. */
export function templateMessage(o: SupplierOrder): string {
  const rows = o.lines.map((l, i) => {
    const extras = [
      l.playerVersion ? 'PLAYER version' : 'fan version',
      l.name ? `name "${l.name}"` : '',
      l.number ? `number ${l.number}` : '',
      l.patch ? `patch: ${l.patch}` : '',
      l.pants ? '+ shorts' : '',
    ].filter(Boolean).join(', ');
    return `${i + 1}. ${l.team}, size ${l.size} x${l.quantity} (${extras})${l.imageUrl ? `\n   ${l.imageUrl}` : ''}`;
  });
  const addr = o.shipTo
    ? `\n\nShip to:\n${o.shipTo.name}, ${o.shipTo.phone}\n${o.shipTo.street}, ${o.shipTo.city} ${o.shipTo.zip}, ${o.shipTo.country}`
    : '';
  return `New order FJ-${o.orderNumber}\n\n${rows.join('\n')}${addr}\n\nPlease confirm availability and send the tracking number. Thank you!`;
}

async function composeWithModel(o: SupplierOrder, language: string): Promise<string | null> {
  const key = process.env.ANTHROPIC_API_KEY?.trim();
  if (!key) return null;
  try {
    const res = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: { 'x-api-key': key, 'anthropic-version': '2023-06-01', 'content-type': 'application/json' },
      body: JSON.stringify({
        model: process.env.SUPPLIER_AGENT_MODEL || 'claude-haiku-5-5',
        max_tokens: 700,
        system:
          `You write WhatsApp purchase requests from a small jersey shop (FootJersey) to its supplier. ` +
          `Write in ${language}. Be brief and polite. List every line with team, size, quantity, fan or player version, ` +
          `name, number, patch and shorts exactly as given. Never invent, drop or change an item, size or customization. ` +
          `Keep any image URLs. Start with the order code FJ-<number>. Ask the supplier to confirm and send tracking. ` +
          `Output only the message text.`,
        messages: [{ role: 'user', content: JSON.stringify(o) }],
      }),
    });
    if (!res.ok) return null;
    const data = await res.json();
    const text: string = data?.content?.find((b: any) => b.type === 'text')?.text?.trim() || '';
    // Guardrail: the model's message must still mention the order code and every size.
    if (!text.includes(`FJ-${o.orderNumber}`)) return null;
    if (!o.lines.every((l) => !l.size || text.includes(l.size))) return null;
    return text;
  } catch {
    return null;
  }
}

async function sendWhatsApp(text: string): Promise<{ ok: boolean; id?: string; error?: string }> {
  const token = process.env.WHATSAPP_TOKEN!.trim();
  const phoneId = process.env.WHATSAPP_PHONE_NUMBER_ID!.trim();
  const to = process.env.SUPPLIER_WHATSAPP!.replace(/[^\d]/g, '');
  const template = process.env.SUPPLIER_TEMPLATE_NAME?.trim();
  const payload = template
    ? {
        messaging_product: 'whatsapp', to, type: 'template',
        template: {
          name: template,
          language: { code: process.env.SUPPLIER_TEMPLATE_LANG || 'en' },
          components: [{ type: 'body', parameters: [{ type: 'text', text: text.slice(0, 1000) }] }],
        },
      }
    : { messaging_product: 'whatsapp', to, type: 'text', text: { body: text.slice(0, 4000), preview_url: false } };
  const res = await fetch(`https://graph.facebook.com/v21.0/${phoneId}/messages`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) return { ok: false, error: data?.error?.message || `HTTP ${res.status}` };
  return { ok: true, id: data?.messages?.[0]?.id };
}

export function supplierAgentConfigured(): boolean {
  return !!(process.env.WHATSAPP_TOKEN?.trim() && process.env.WHATSAPP_PHONE_NUMBER_ID?.trim() && process.env.SUPPLIER_WHATSAPP?.trim());
}

/**
 * Fire-and-forget from the order routes. Never throws. Sends at most once per
 * order (a transaction claims order.supplierDispatch before sending).
 */
export async function dispatchToSupplier(orderId: string): Promise<void> {
  if (!supplierAgentConfigured()) return;
  const db = getAdminDb();
  const ref = db.collection('orders').doc(orderId);
  try {
    const order = await db.runTransaction(async (tx) => {
      const snap = await tx.get(ref);
      if (!snap.exists) return null;
      const d = snap.data()!;
      if (d.supplierDispatch?.status === 'sent' || d.supplierDispatch?.status === 'sending') return null;
      tx.update(ref, { supplierDispatch: { status: 'sending', at: new Date().toISOString() } });
      return d;
    });
    if (!order) return;

    const so = toSupplierOrder(order, process.env.SUPPLIER_INCLUDE_ADDRESS === '1');
    if (so.lines.length === 0) {
      await ref.update({ supplierDispatch: { status: 'skipped', reason: 'no items' } });
      return;
    }
    const modelText = await composeWithModel(so, process.env.SUPPLIER_LANGUAGE || 'English');
    const text = modelText || templateMessage(so);
    const sent = await sendWhatsApp(text);
    await ref.update({
      supplierDispatch: sent.ok
        ? { status: 'sent', messageId: sent.id || null, composer: modelText ? 'model' : 'template', at: new Date().toISOString() }
        : { status: 'failed', error: sent.error || 'unknown', at: new Date().toISOString() },
      ...(sent.ok ? {} : { needsAttention: FieldValue.arrayUnion('supplier_dispatch_failed') }),
    });
  } catch (err) {
    console.error('[supplier-agent] dispatch failed for', orderId, err);
    await ref.update({ supplierDispatch: { status: 'failed', error: String(err).slice(0, 300) } }).catch(() => {});
  }
}
