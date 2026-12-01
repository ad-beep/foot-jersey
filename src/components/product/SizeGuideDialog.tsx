'use client';

import * as Dialog from '@radix-ui/react-dialog';
import { X } from 'lucide-react';
import { ADULT_SIZE_GUIDE, KIDS_SIZE_GUIDE, FIT_NOTES } from '@/data/size-guide';
import { whatsappUrl } from '@/config/store';

export function SizeTable({ kids, locale }: { kids: boolean; locale: 'he' | 'en' }) {
  const g = kids ? KIDS_SIZE_GUIDE : ADULT_SIZE_GUIDE;
  return (
    <div className="overflow-x-auto">
      <table className="w-full t-body tabular-nums">
        <thead>
          <tr className="border-b border-border-strong">
            {g.headers[locale].map((h) => <th key={h} scope="col" className="t-label text-start py-2 pe-4 text-text">{h}</th>)}
          </tr>
        </thead>
        <tbody>
          {g.rows.map((r) => (
            <tr key={r.size} className="border-b border-border">
              <th scope="row" className="t-label text-start py-2 pe-4 text-text"><bdi dir="ltr">{r.size}</bdi></th>
              {r.cells.map((c, i) => <td key={i} className="py-2 pe-4 text-text"><bdi dir="ltr">{c}</bdi></td>)}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

interface Props {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  kids: boolean;
  locale: 'he' | 'en';
}

export function SizeGuideDialog({ open, onOpenChange, kids, locale }: Props) {
  const isHe = locale === 'he';
  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-[90] bg-[var(--scrim)]" />
        <Dialog.Content
          dir={isHe ? 'rtl' : 'ltr'}
          className="fixed z-[91] inset-x-0 bottom-0 max-h-[88vh] overflow-y-auto bg-bg border-t border-border-strong md:inset-auto md:top-1/2 md:left-1/2 md:-translate-x-1/2 md:-translate-y-1/2 md:w-[560px] md:border"
        >
          <div className="flex items-center justify-between h-14 px-4 border-b border-border">
            <Dialog.Title className="t-h2 text-text">{isHe ? 'מדריך מידות' : 'Size guide'}</Dialog.Title>
            <Dialog.Close className="w-11 h-11 -me-3 flex items-center justify-center text-text hover:bg-surface" aria-label={isHe ? 'סגירה' : 'Close'}>
              <X className="w-5 h-5" aria-hidden="true" />
            </Dialog.Close>
          </div>
          <div className="p-4 flex flex-col gap-4">
            <Dialog.Description className="t-meta text-text-muted">
              {isHe ? 'מידות החולצה בס"מ.' : 'Shirt measurements in cm.'}
            </Dialog.Description>
            <SizeTable kids={kids} locale={locale} />
            <ul className="t-body text-text flex flex-col gap-2">
              {kids ? <li>{FIT_NOTES.kids[locale]}</li> : <><li>{FIT_NOTES.fan[locale]}</li><li>{FIT_NOTES.player[locale]}</li></>}
            </ul>
            <a href={whatsappUrl()} target="_blank" rel="noopener noreferrer" className="t-label self-start inline-flex items-center h-11 text-text underline underline-offset-4 hover:no-underline">
              {isHe ? 'לא בטוחים? שאלו בוואטסאפ' : 'Not sure? Ask on WhatsApp'}
            </a>
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
