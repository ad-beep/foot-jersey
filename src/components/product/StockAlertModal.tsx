'use client';

import { useEffect, useState } from 'react';
import * as Dialog from '@radix-ui/react-dialog';
import { X } from 'lucide-react';
import { useLocale } from '@/hooks/useLocale';
import { Button } from '@/components/ui/button';
import type { Size } from '@/types';

interface StockAlertModalProps {
  open: boolean;
  onClose: () => void;
  jerseyId: string;
  jerseyName: string;
  size: Size | null;
}

export function StockAlertModal({ open, onClose, jerseyId, jerseyName, size }: StockAlertModalProps) {
  const { locale } = useLocale();
  const isHe = locale === 'he';
  const [email, setEmail] = useState('');
  const [status, setStatus] = useState<'idle' | 'sending' | 'done' | 'error'>('idle');
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    if (open) { setStatus('idle'); setErrorMsg(''); }
  }, [open]);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      setErrorMsg(isHe ? 'כתובת האימייל לא תקינה.' : 'That email address is not valid.');
      setStatus('error');
      return;
    }
    setStatus('sending');
    try {
      const res = await fetch('/api/stock-alerts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: email.trim(), jerseyId, size }),
      });
      if (!res.ok) throw new Error('Request failed');
      setStatus('done');
    } catch {
      setErrorMsg(isHe ? 'זה לא עבד. נסו שוב.' : "That didn't work. Try again.");
      setStatus('error');
    }
  };

  return (
    <Dialog.Root open={open && !!size} onOpenChange={(v) => { if (!v) onClose(); }}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-[90] bg-[var(--scrim)]" />
        <Dialog.Content
          dir={isHe ? 'rtl' : 'ltr'}
          className="fixed z-[91] inset-x-0 bottom-0 bg-bg border-t border-border-strong md:inset-auto md:top-1/2 md:left-1/2 md:-translate-x-1/2 md:-translate-y-1/2 md:w-[440px] md:border"
        >
          <div className="flex items-center justify-between h-14 px-4 border-b border-border">
            <Dialog.Title className="t-h2 text-text">{isHe ? 'התראה כשהמידה חוזרת' : 'Tell me when it’s back'}</Dialog.Title>
            <Dialog.Close className="w-11 h-11 -me-3 flex items-center justify-center text-text hover:bg-surface" aria-label={isHe ? 'סגירה' : 'Close'}>
              <X className="w-5 h-5" aria-hidden="true" />
            </Dialog.Close>
          </div>
          {status === 'done' ? (
            <div className="p-4 flex flex-col gap-4" style={{ paddingBottom: 'calc(16px + env(safe-area-inset-bottom))' }}>
              <Dialog.Description className="t-body text-text">
                {isHe
                  ? <>נשלח מייל אחד כשמידה <bdi dir="ltr">{size}</bdi> חוזרת.</>
                  : <>We’ll send one email when size <bdi dir="ltr">{size}</bdi> is back.</>}
              </Dialog.Description>
              <Button variant="secondary" onClick={onClose}>{isHe ? 'סגירה' : 'Close'}</Button>
            </div>
          ) : (
            <form onSubmit={submit} className="p-4 flex flex-col gap-3" style={{ paddingBottom: 'calc(16px + env(safe-area-inset-bottom))' }} noValidate>
              <Dialog.Description className="t-body text-text">
                <bdi>{jerseyName}</bdi> · {isHe ? 'מידה' : 'size'} <bdi dir="ltr">{size}</bdi>{' '}
                {isHe ? 'אזלה כרגע.' : 'is sold out right now.'}
              </Dialog.Description>
              <label htmlFor="stock-email" className="t-label text-text">{isHe ? 'אימייל' : 'Email'}</label>
              <input
                id="stock-email"
                type="email"
                inputMode="email"
                autoComplete="email"
                dir="ltr"
                autoFocus
                value={email}
                onChange={(e) => { setEmail(e.target.value); if (status === 'error') setStatus('idle'); }}
                aria-invalid={status === 'error' || undefined}
                aria-describedby={status === 'error' ? 'stock-err' : undefined}
                className={`t-body w-full h-12 px-3 bg-bg text-text border ${status === 'error' ? 'border-error' : 'border-border-strong'}`}
              />
              {status === 'error' && errorMsg && <p id="stock-err" className="t-meta text-error" role="alert">{errorMsg}</p>}
              <Button type="submit" loading={status === 'sending'} className="w-full">
                {isHe ? 'עדכנו אותי' : 'Email me'}
              </Button>
            </form>
          )}
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
