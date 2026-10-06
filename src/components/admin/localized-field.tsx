"use client";

import { Field, Input, Textarea } from "@/components/ui/field";
import { LOCALES } from "@/i18n/dictionaries";
import type { LocalizedText } from "@/lib/localized";

type Value = LocalizedText;

/** Uzbek / Russian / English inputs for a `{ uz, ru, en }` content field. Uzbek is the fallback. */
export function LocalizedField({
  label,
  value,
  onChange,
  multiline,
  rows = 3,
  hint,
}: {
  label: string;
  value: Value;
  onChange: (value: Value) => void;
  multiline?: boolean;
  rows?: number;
  hint?: string;
}) {
  const Control = multiline ? Textarea : Input;
  return (
    <div className="grid gap-3 lg:grid-cols-3">
      {LOCALES.map((lang) => (
        <Field key={lang} label={`${label} · ${lang.toUpperCase()}`} hint={lang === "uz" ? hint : undefined}>
          {(id) => (
            <Control
              id={id}
              value={value[lang]}
              rows={multiline ? rows : undefined}
              onChange={(e: { target: { value: string } }) => onChange({ ...value, [lang]: e.target.value })}
            />
          )}
        </Field>
      ))}
    </div>
  );
}
