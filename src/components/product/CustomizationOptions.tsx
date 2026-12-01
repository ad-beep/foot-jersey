'use client';

import type { Dispatch, SetStateAction } from 'react';
import { useLocale } from '@/hooks/useLocale';
import { PRICES } from '@/lib/constants';
import { isSet } from '@/lib/kit-line';
import { cn } from '@/lib/utils';
import type { CartCustomization, Jersey } from '@/types';

interface CustomizationOptionsProps {
  customization: CartCustomization;
  onChange: (c: CartCustomization) => void;
  jersey: Jersey;
  nameNumberOpen: boolean;
  setNameNumberOpen: Dispatch<SetStateAction<boolean>>;
  patchOpen: boolean;
  setPatchOpen: Dispatch<SetStateAction<boolean>>;
  patchError?: boolean;
  nameNumberError?: boolean;
  hideTextInputs?: boolean;
}

/** Sets (kids kits, "סט", "חליפה") already include shorts; specials and other products have none. */
export function showPantsFor(jersey: Jersey): boolean {
  return !['special', 'kids', 'other_products'].includes(jersey.type) && !isSet(jersey);
}

const field = 't-body w-full h-12 px-3 bg-bg text-text placeholder:text-text-muted border';

export function CustomizationOptions({
  customization,
  onChange,
  jersey,
  nameNumberOpen,
  setNameNumberOpen,
  patchOpen,
  setPatchOpen,
  patchError = false,
  nameNumberError = false,
  hideTextInputs = false,
}: CustomizationOptionsProps) {
  const { locale } = useLocale();
  const isHe = locale === 'he';
  const showPlayer = jersey.type === 'regular' || jersey.type === 'world_cup';
  const showPants = showPantsFor(jersey);
  const c = PRICES.customization;

  const Row = ({ id, checked, onToggle, label, price, children, note }: {
    id: string; checked: boolean; onToggle: () => void; label: string; price: number; children?: React.ReactNode; note?: string;
  }) => (
    <div className="border-b border-border last:border-b-0">
      <label htmlFor={id} className="flex items-center gap-3 min-h-12 py-2 cursor-pointer">
        <input
          id={id}
          type="checkbox"
          checked={checked}
          onChange={onToggle}
          className="w-5 h-5 shrink-0 rounded-none accent-[var(--inverse)] cursor-pointer"
        />
        <span className="t-body text-text flex-1">{label}</span>
        <span className="t-label text-text tabular-nums"><bdi dir="ltr">+₪{price}</bdi></span>
      </label>
      {note && checked && <p className="t-meta text-text-muted pb-3 ps-8">{note}</p>}
      {checked && children && <div className="pb-4 ps-8">{children}</div>}
    </div>
  );

  return (
    <fieldset>
      <legend className="t-label text-text mb-1">{isHe ? 'תוספות' : 'Extras'}</legend>
      <div className="border-t border-border">
        <Row
          id="opt-name"
          checked={nameNumberOpen}
          onToggle={() => {
            if (nameNumberOpen) {
              setNameNumberOpen(false);
              onChange({ ...customization, customName: '', customNumber: '' });
            } else setNameNumberOpen(true);
          }}
          label={isHe ? 'שם ומספר על הגב' : 'Name and number on the back'}
          price={c.nameAndNumber}
        >
          {!hideTextInputs && (
            <div className="grid grid-cols-[1fr_6rem] gap-3">
              <div>
                <label htmlFor="opt-name-text" className="t-meta block text-text mb-1">{isHe ? 'שם (עד 12 תווים)' : 'Name (up to 12 letters)'}</label>
                <input
                  id="opt-name-text"
                  type="text"
                  autoComplete="off"
                  value={customization.customName}
                  onChange={(e) => onChange({ ...customization, customName: e.target.value.slice(0, 12) })}
                  maxLength={12}
                  aria-invalid={nameNumberError || undefined}
                  className={cn(field, nameNumberError ? 'border-error' : 'border-border-strong')}
                />
              </div>
              <div>
                <label htmlFor="opt-number" className="t-meta block text-text mb-1">{isHe ? 'מספר' : 'Number'}</label>
                <input
                  id="opt-number"
                  type="text"
                  inputMode="numeric"
                  dir="ltr"
                  value={customization.customNumber}
                  onChange={(e) => onChange({ ...customization, customNumber: e.target.value.replace(/\D/g, '').slice(0, 2) })}
                  maxLength={2}
                  aria-invalid={nameNumberError || undefined}
                  className={cn(field, 'text-center tabular-nums', nameNumberError ? 'border-error' : 'border-border-strong')}
                />
              </div>
              {nameNumberError && (
                <p className="t-meta text-error col-span-2" role="alert">{isHe ? 'כתבו שם, מספר או שניהם.' : 'Enter a name, a number or both.'}</p>
              )}
            </div>
          )}
        </Row>

        <Row
          id="opt-patch"
          checked={patchOpen}
          onToggle={() => {
            if (patchOpen) {
              setPatchOpen(false);
              onChange({ ...customization, hasPatch: false, patchText: '' });
            } else {
              setPatchOpen(true);
              onChange({ ...customization, hasPatch: true });
            }
          }}
          label={isHe ? "פאצ' ליגה או גביע" : 'League or cup patch'}
          price={c.patch}
        >
          {!hideTextInputs && (
            <div>
              <label htmlFor="opt-patch-text" className="t-meta block text-text mb-1">{isHe ? "איזה פאצ'?" : 'Which patch?'}</label>
              <input
                id="opt-patch-text"
                type="text"
                value={customization.patchText}
                onChange={(e) => onChange({ ...customization, patchText: e.target.value.slice(0, 30) })}
                maxLength={30}
                aria-invalid={patchError || undefined}
                className={cn(field, patchError ? 'border-error' : 'border-border-strong')}
              />
              {patchError && <p className="t-meta text-error mt-1" role="alert">{isHe ? "כתבו איזה פאצ' לשים." : 'Say which patch you want.'}</p>}
            </div>
          )}
        </Row>

        {showPlayer && (
          <Row
            id="opt-player"
            checked={customization.isPlayerVersion}
            onToggle={() => onChange({ ...customization, isPlayerVersion: !customization.isPlayerVersion })}
            label={isHe ? 'גרסת שחקן' : 'Player version'}
            price={c.playerVersion}
            note={isHe ? 'גזרה צמודה יותר. מומלץ לעלות מידה אחת.' : 'Tighter fit. We suggest one size up.'}
          />
        )}

        {showPants && (
          <Row
            id="opt-shorts"
            checked={customization.hasPants}
            onToggle={() => onChange({ ...customization, hasPants: !customization.hasPants })}
            label={isHe ? 'מכנסיים תואמים' : 'Matching shorts'}
            price={c.pants}
          />
        )}
      </div>
    </fieldset>
  );
}
