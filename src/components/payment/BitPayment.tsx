'use client';

import { useState, useRef, useEffect, useCallback } from 'react';
import { Copy } from 'lucide-react';
import { QRCodeSVG } from 'qrcode.react';

const BIT_EXPIRY_SECONDS = 15 * 60; // 15 minutes

interface BitPaymentProps {
  amount: number;
  isHe: boolean;
  isRtl: boolean;
  onConfirm: (senderDetails: BitSenderDetails) => void;
  loading: boolean;
  /** shown on the expired screen as the card fallback */
  onPayByCard?: () => void;
}

export interface BitSenderDetails {
  senderName: string;
  senderPhone: string;
  amountPaid: string;
}

export function BitPayment({
  amount,
  isHe,
  isRtl,
  onConfirm,
  loading,
  onPayByCard,
}: BitPaymentProps) {
  const [copied, setCopied] = useState(false);
  const [confirmed, setConfirmed] = useState(false);
  const [senderName, setSenderName] = useState('');
  const [senderPhone, setSenderPhone] = useState('');
  const [errors, setErrors] = useState<{ name?: string; phone?: string }>({});
  const [secondsLeft, setSecondsLeft] = useState(BIT_EXPIRY_SECONDS);
  const [expired, setExpired] = useState(false);
  const submittingRef = useRef(false);

  // Countdown timer — 15 minutes to complete the Bit transfer
  useEffect(() => {
    if (confirmed || expired) return;
    const interval = setInterval(() => {
      setSecondsLeft((s) => {
        if (s <= 1) {
          clearInterval(interval);
          setExpired(true);
          return 0;
        }
        return s - 1;
      });
    }, 1000);
    return () => clearInterval(interval);
  }, [confirmed, expired]);

  const formatTime = useCallback((s: number) => {
    const m = Math.floor(s / 60);
    const sec = s % 60;
    return `${m}:${sec.toString().padStart(2, '0')}`;
  }, []);

  // Owner details
  const ownerPhone = '058-414-0508';
  const ownerName = isHe ? 'אדיב חזאן' : 'Adib Hazzan';

  // Owner's real Bit "pay me" link, decoded from the Bit app's own QR. This is
  // the only URL Bit honours for receiving payments — a hand-crafted bit:// link
  // does NOT work. It's a static link (no amount baked in); the customer scans
  // it, Bit opens to pay this account, and they enter the amount shown above.
  const bitDeepLink = 'https://www.bitpay.co.il/app/me/66176FE2-F950-4964-8B64-63F363D16527';
  const qrValue = bitDeepLink;

  const handleCopyPhone = () => {
    navigator.clipboard.writeText(ownerPhone);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleDeepLink = () => {
    // Open in new tab so the user keeps the confirmation form open
    window.open(bitDeepLink, '_blank', 'noopener,noreferrer');
  };

  const validateSenderFields = (): boolean => {
    const e: typeof errors = {};
    if (!senderName.trim()) e.name = isHe ? 'שם השולח נדרש' : 'Sender name is required';
    if (!senderPhone.trim()) e.phone = isHe ? 'טלפון השולח נדרש' : 'Sender phone is required';
    else if (!/^[\d\-+() ]{7,15}$/.test(senderPhone.trim())) e.phone = isHe ? 'מספר טלפון לא תקין' : 'Invalid phone number';
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const handleConfirm = () => {
    if (submittingRef.current || loading) return;
    if (!validateSenderFields()) return;
    submittingRef.current = true;
    // Mark confirmed only after validation passes — the parent will redirect
    // on success or drop loading=false on error (useEffect above resets the ref).
    setConfirmed(true);
    onConfirm({
      senderName: senderName.trim(),
      senderPhone: senderPhone.trim(),
      amountPaid: String(amount),
    });
  };

  // When the parent's loading flag drops back to false WHILE we are in a
  // "confirmed + submitting" state, the order save failed (redirect never happened).
  // Reset so the user can correct details and retry.
  // We only care about transitions from true→false when submittingRef is set,
  // so we track the previous value of `loading` to avoid spurious resets.
  const prevLoadingRef = useRef(loading);
  useEffect(() => {
    const wasLoading = prevLoadingRef.current;
    prevLoadingRef.current = loading;
    // Only reset when loading transitions from true → false after we submitted
    if (wasLoading && !loading && submittingRef.current) {
      submittingRef.current = false;
      setConfirmed(false);
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [loading]);

  const field = 't-body w-full h-12 px-3 bg-bg text-text border';
  const label = 't-label block text-text mb-1';

  if (confirmed) {
    return (
      <div className="flex flex-col gap-2" role="status">
        <p className="t-label text-text">{isHe ? 'ההזמנה התקבלה.' : 'Order received.'}</p>
        <p className="t-body text-text-muted">
          {isHe
            ? 'נבדוק את ההעברה ב-Bit ונשלח אימייל כשהיא מאושרת.'
            : "We'll check the Bit transfer and email you once it's confirmed."}
        </p>
      </div>
    );
  }

  if (expired) {
    return (
      <div className="flex flex-col gap-4" role="alert">
        <div>
          <p className="t-label text-error">{isHe ? 'התשלום ב-Bit לא הושלם.' : 'The Bit payment was not completed.'}</p>
          <p className="t-body text-text-muted mt-1">
            {isHe ? '15 הדקות להעברה עברו.' : 'The 15-minute window for the transfer has passed.'}
          </p>
        </div>
        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={() => {
              setExpired(false);
              setSecondsLeft(BIT_EXPIRY_SECONDS);
              setSenderName('');
              setSenderPhone('');
              setErrors({});
            }}
            className="t-label h-12 bg-inverse text-on-inverse hover:underline underline-offset-4"
          >
            {isHe ? 'לנסות שוב' : 'Try again'}
          </button>
          {onPayByCard && (
            <button type="button" onClick={onPayByCard} className="t-label h-12 bg-bg border border-border-strong text-text hover:bg-surface">
              {isHe ? 'תשלום בכרטיס במקום' : 'Pay by card instead'}
            </button>
          )}
        </div>
      </div>
    );
  }

  const warn = secondsLeft < 120;

  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center justify-between border-b border-border pb-2">
        <span className={`t-meta ${warn ? 'text-error' : 'text-text-muted'}`}>{isHe ? 'זמן להעברה' : 'Time to transfer'}</span>
        <span className={`t-label tabular-nums ${warn ? 'text-error' : 'text-text'}`} aria-live={warn ? 'polite' : 'off'}>
          <bdi dir="ltr">{formatTime(secondsLeft)}</bdi>
        </span>
      </div>

      <div className="border border-border-strong p-4 flex flex-col gap-3">
        <p className="t-label text-text">{isHe ? 'מעבירים ב-Bit אל' : 'Send with Bit to'}</p>
        <p className="t-body text-text">{ownerName}</p>
        <div className="flex items-stretch gap-2">
          <input
            type="text"
            value={ownerPhone}
            readOnly
            dir="ltr"
            aria-label={isHe ? 'מספר טלפון לתשלום Bit' : 'Bit payment phone number'}
            className={`${field} border-border tabular-nums`}
          />
          <button
            type="button"
            onClick={handleCopyPhone}
            className="t-label shrink-0 h-12 px-3 bg-bg border border-border-strong text-text hover:bg-surface inline-flex items-center gap-2"
          >
            <Copy className="w-4 h-4" aria-hidden="true" />
            {copied ? (isHe ? 'הועתק' : 'Copied') : (isHe ? 'העתקה' : 'Copy')}
          </button>
        </div>
        <p className="t-body text-text">
          {isHe ? 'סכום להעברה' : 'Amount'}: <bdi dir="ltr" className="t-price">₪{amount}</bdi>
        </p>
      </div>

      <div className="flex flex-col items-center gap-2">
        <div className="p-3 bg-bg border border-border">
          <QRCodeSVG value={qrValue} size={130} level="H" includeMargin={false} fgColor="#000000" bgColor="transparent" />
        </div>
        <p className="t-meta text-text-muted">{isHe ? 'סורקים באפליקציית Bit' : 'Scan with the Bit app'}</p>
      </div>

      <button type="button" onClick={handleDeepLink} className="t-label h-12 w-full bg-bg border border-border-strong text-text hover:bg-surface">
        {isHe ? 'פתיחת Bit' : 'Open Bit'}
      </button>

      <fieldset className="flex flex-col gap-3 border-t border-border pt-4">
        <legend className="t-label text-text">{isHe ? 'אחרי ההעברה' : 'After the transfer'}</legend>
        <div>
          <label htmlFor="bit-name" className={label}>{isHe ? 'שם השולח' : "Sender's name"}</label>
          <input
            id="bit-name"
            type="text"
            value={senderName}
            onChange={(e) => { setSenderName(e.target.value); setErrors((p) => ({ ...p, name: undefined })); }}
            placeholder={isHe ? 'כפי שמופיע ב-Bit' : 'As it appears in Bit'}
            dir={isRtl ? 'rtl' : 'ltr'}
            aria-invalid={!!errors.name || undefined}
            className={`${field} placeholder:text-text-muted ${errors.name ? 'border-error' : 'border-border-strong'}`}
          />
          {errors.name && <p className="t-meta text-error mt-1">{errors.name}</p>}
        </div>
        <div>
          <label htmlFor="bit-phone" className={label}>{isHe ? 'טלפון השולח' : "Sender's phone"}</label>
          <input
            id="bit-phone"
            type="tel"
            inputMode="tel"
            autoComplete="tel"
            dir="ltr"
            value={senderPhone}
            onChange={(e) => { setSenderPhone(e.target.value); setErrors((p) => ({ ...p, phone: undefined })); }}
            aria-invalid={!!errors.phone || undefined}
            className={`${field} ${errors.phone ? 'border-error' : 'border-border-strong'}`}
          />
          {errors.phone && <p className="t-meta text-error mt-1">{errors.phone}</p>}
        </div>
      </fieldset>

      <button
        type="button"
        onClick={handleConfirm}
        disabled={loading}
        aria-busy={loading || undefined}
        className="t-label h-14 w-full bg-inverse text-on-inverse hover:underline underline-offset-4 disabled:bg-border disabled:text-text-muted inline-flex items-center justify-center"
      >
        {loading ? (
          <span className="w-5 h-5 border-2 border-current border-t-transparent rounded-full animate-spin" role="status" aria-label={isHe ? 'שולח' : 'Sending'} />
        ) : isHe ? (
          <>העברתי <bdi dir="ltr" className="ms-1">₪{amount}</bdi> ב-Bit</>
        ) : (
          <>I sent <bdi dir="ltr" className="mx-1">₪{amount}</bdi> with Bit</>
        )}
      </button>

      <p className="t-meta text-text-muted">
        {isHe ? 'ההזמנה יוצאת לייצור אחרי שנאשר את ההעברה.' : 'Your order goes into production once we confirm the transfer.'}
      </p>
    </div>
  );
}
