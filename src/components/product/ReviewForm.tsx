'use client';

import { useEffect, useState } from 'react';
import * as Dialog from '@radix-ui/react-dialog';
import { X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useLocale } from '@/hooks/useLocale';

interface ReviewFormProps {
  open: boolean;
  onClose: () => void;
  jerseyId: string;
  jerseyName: string;
  onSubmitted?: () => void;
}

export function ReviewForm({ open, onClose, jerseyId, jerseyName, onSubmitted }: ReviewFormProps) {
  const { locale } = useLocale();
  const isHe = locale === 'he';
  const [orderNumber, setOrderNumber] = useState('');
  const [email, setEmail] = useState('');
  const [rating, setRating] = useState(0);
  const [text, setText] = useState('');
  const [city, setCity] = useState('');
  const [status, setStatus] = useState<'idle' | 'sending' | 'done' | 'error'>('idle');
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    if (open) { setStatus('idle'); setErrorMsg(''); }
  }, [open]);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    if (!rating) {
      setErrorMsg(isHe ? 'בחרו דירוג.' : 'Choose a rating.');
      setStatus('error');
      return;
    }
    if (text.trim().length < 10) {
      setErrorMsg(isHe ? 'כתבו לפחות 10 תווים.' : 'Write at least 10 characters.');
      setStatus('error');
      return;
    }
    setStatus('sending');
    try {
      const res = await fetch('/api/reviews', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          orderNumber: Number(orderNumber),
          email: email.trim(),
          jerseyId,
          rating,
          text: text.trim(),
          city: city.trim() || undefined,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        const msgMap: Record<string, { en: string; he: string }> = {
          'Order not found':                  { en: "We couldn't find that order.",                       he: 'לא מצאנו הזמנה כזו.' },
          'Order not found for that email':   { en: "That email doesn't match the order.",                he: 'האימייל לא תואם להזמנה.' },
          'This jersey is not in that order': { en: "This jersey isn't on that order",      he: 'החולצה הזו לא בהזמנה הזו.' },
          'You already reviewed this jersey for this order.': {
            en: 'You already reviewed this jersey for this order.',
            he: 'כבר כתבת ביקורת על החולצה הזו מההזמנה הזו.',
          },
        };
        const mapped = msgMap[data.error];
        setErrorMsg(mapped ? (isHe ? mapped.he : mapped.en) : (data.error || (isHe ? 'שגיאה.' : 'Something went wrong.')));
        setStatus('error');
        return;
      }
      setStatus('done');
      onSubmitted?.();
    } catch {
      setErrorMsg(isHe ? 'זה לא עבד. נסו שוב.' : "That didn't work. Try again.");
      setStatus('error');
    }
  };

  const field = 't-body w-full h-12 px-3 bg-bg text-text border border-border-strong';
  const label = 't-label block text-text mb-1';

  return (
    <Dialog.Root open={open} onOpenChange={(v) => { if (!v) onClose(); }}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-[90] bg-[var(--scrim)]" />
        <Dialog.Content
          dir={isHe ? 'rtl' : 'ltr'}
          className="fixed z-[91] inset-x-0 bottom-0 max-h-[90vh] overflow-y-auto bg-bg border-t border-border-strong md:inset-auto md:top-1/2 md:left-1/2 md:-translate-x-1/2 md:-translate-y-1/2 md:w-[480px] md:border"
        >
          <div className="flex items-center justify-between h-14 px-4 border-b border-border">
            <Dialog.Title className="t-h2 text-text">{isHe ? 'ביקורת' : 'Review'}</Dialog.Title>
            <Dialog.Close className="w-11 h-11 -me-3 flex items-center justify-center text-text hover:bg-surface" aria-label={isHe ? 'סגירה' : 'Close'}>
              <X className="w-5 h-5" aria-hidden="true" />
            </Dialog.Close>
          </div>
          {status === 'done' ? (
            <div className="p-4 flex flex-col gap-4">
              <Dialog.Description className="t-body text-text">
                {isHe ? 'תודה. הביקורת נשמרה.' : 'Thanks. Your review is saved.'}
              </Dialog.Description>
              <Button variant="secondary" onClick={onClose}>{isHe ? 'סגירה' : 'Close'}</Button>
            </div>
          ) : (
            <form onSubmit={submit} className="p-4 flex flex-col gap-4" noValidate style={{ paddingBottom: 'calc(16px + env(safe-area-inset-bottom))' }}>
              <Dialog.Description className="t-meta text-text-muted">
                <bdi>{jerseyName}</bdi>. {isHe ? 'ביקורת נשמרת רק עם מספר הזמנה והאימייל שלה.' : 'A review needs the order number and the email used for it.'}
              </Dialog.Description>
              <div>
                <label htmlFor="rv-order" className={label}>{isHe ? 'מספר הזמנה' : 'Order number'}</label>
                <input id="rv-order" inputMode="numeric" dir="ltr" autoFocus value={orderNumber} onChange={(e) => setOrderNumber(e.target.value.replace(/\D/g, ''))} className={field} required />
              </div>
              <div>
                <label htmlFor="rv-email" className={label}>{isHe ? 'אימייל' : 'Email'}</label>
                <input id="rv-email" type="email" autoComplete="email" dir="ltr" value={email} onChange={(e) => setEmail(e.target.value)} className={field} required />
              </div>
              <fieldset>
                <legend className={label}>{isHe ? 'דירוג' : 'Rating'}</legend>
                <div className="flex gap-2" role="radiogroup">
                  {[1, 2, 3, 4, 5].map((n) => (
                    <button
                      key={n}
                      type="button"
                      role="radio"
                      aria-checked={rating === n}
                      onClick={() => setRating(n)}
                      className={`t-label tabular-nums w-12 h-12 border ${rating === n ? 'bg-inverse text-on-inverse border-inverse' : 'bg-bg text-text border-border hover:border-border-strong'}`}
                    >
                      {n}
                    </button>
                  ))}
                </div>
                <p className="t-meta text-text-muted mt-1">{isHe ? '1 גרוע, 5 מצוין' : '1 poor, 5 excellent'}</p>
              </fieldset>
              <div>
                <label htmlFor="rv-text" className={label}>{isHe ? 'מה חשבתם?' : 'What did you think?'}</label>
                <textarea id="rv-text" rows={4} maxLength={600} value={text} onChange={(e) => setText(e.target.value)} className="t-body w-full p-3 bg-bg text-text border border-border-strong" />
              </div>
              <div>
                <label htmlFor="rv-city" className={label}>{isHe ? 'עיר (לא חובה)' : 'City (optional)'}</label>
                <input id="rv-city" autoComplete="address-level2" value={city} onChange={(e) => setCity(e.target.value)} className={field} />
              </div>
              {status === 'error' && errorMsg && <p className="t-meta text-error" role="alert">{errorMsg}</p>}
              <Button type="submit" loading={status === 'sending'} className="w-full">{isHe ? 'שליחה' : 'Submit'}</Button>
            </form>
          )}
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
