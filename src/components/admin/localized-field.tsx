"use client";

import { Field, Input, Textarea } from "@/components/ui/field";

type Value = { uz: string; ru: string };

/** Paired Uzbek / Russian inputs for a `{ uz, ru }` content field. */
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
    <div className="grid gap-3 sm:grid-cols-2">
      {(["uz", "ru"] as const).map((lang) => (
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
