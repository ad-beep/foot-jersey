'use client';

import { createContext, useCallback, useContext, useState, useEffect, useRef } from 'react';
import { X } from 'lucide-react';
import { cn } from '@/lib/utils';
import { useLocale } from '@/hooks/useLocale';

type ToastVariant = 'success' | 'error' | 'info';

interface ToastData {
  id: number;
  title: string;
  description?: string;
  variant: ToastVariant;
}

interface ToastInput {
  title: string;
  description?: string;
  variant?: ToastVariant;
}

interface ToastContextValue {
  toast: (input: ToastInput) => void;
}

const ToastContext = createContext<ToastContextValue | null>(null);

export function useToast() {
  const ctx = useContext(ToastContext);
  if (!ctx) throw new Error('useToast must be used within ToastProvider');
  return ctx;
}

function ToastCard({ data, onDismiss }: { data: ToastData; onDismiss: () => void }) {
  const timerRef = useRef<ReturnType<typeof setTimeout>>();
  const { locale } = useLocale();

  useEffect(() => {
    timerRef.current = setTimeout(onDismiss, 4000);
    return () => clearTimeout(timerRef.current);
  }, [onDismiss]);

  const isError = data.variant === 'error';

  return (
    <div
      role={isError ? 'alert' : 'status'}
      className={cn(
        'w-full max-w-[400px] flex items-start gap-3 ps-4 pe-1 py-1 bg-bg border',
        isError ? 'border-error' : 'border-border-strong',
      )}
    >
      <div className="flex-1 min-w-0 py-2">
        <p className={cn('t-label', isError ? 'text-error' : 'text-text')}>{data.title}</p>
        {data.description && <p className="t-meta mt-1 text-text-muted">{data.description}</p>}
      </div>
      <button
        type="button"
        onClick={onDismiss}
        className="shrink-0 w-11 h-11 flex items-center justify-center text-text hover:bg-surface"
        aria-label={locale === 'he' ? 'סגירה' : 'Dismiss'}
      >
        <X className="w-4 h-4" aria-hidden="true" />
      </button>
    </div>
  );
}

let nextId = 0;

export function ToastProvider({ children, className }: { children: React.ReactNode; className?: string }) {
  const [toasts, setToasts] = useState<ToastData[]>([]);

  const toast = useCallback((input: ToastInput) => {
    const id = ++nextId;
    setToasts((prev) => [...prev.slice(-2), { id, variant: 'info', ...input }]);
  }, []);

  const dismiss = useCallback((id: number) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  return (
    <ToastContext.Provider value={{ toast }}>
      <div className={cn(className)}>{children}</div>
      {/* Above the mobile dock; centred, low on screen. */}
      <div
        className="fixed inset-x-0 z-[80] flex flex-col-reverse items-center gap-2 px-4 pointer-events-none bottom-[calc(var(--dock-h)+16px)] md:bottom-8"
        aria-live="polite"
      >
        {toasts.map((t) => (
          <div key={t.id} className="pointer-events-auto w-full flex justify-center">
            <ToastCard data={t} onDismiss={() => dismiss(t.id)} />
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  );
}
