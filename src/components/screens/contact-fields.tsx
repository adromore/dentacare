"use client";

import { useEffect, useRef } from "react";
import { BadgeCheck, Phone } from "lucide-react";
import { useI18n } from "@/i18n/client";
import { useTelegram } from "@/components/telegram/telegram-provider";
import { Checkbox, Field, Input, PhoneInput, Textarea } from "@/components/ui/field";
import { Button } from "@/components/ui/button";
import { formatPhone, normalizePhone } from "@/lib/phone";
import { loadSavedContact, useMe } from "./use-me";

export type ContactValues = {
  name: string;
  phone: string;
  telegram: string;
  comment: string;
  consent: boolean;
  /** Signed requestContact response — proves the phone belongs to this Telegram user. */
  contactResponse: string | null;
};

export const emptyContact: ContactValues = { name: "", phone: "", telegram: "", comment: "", consent: false, contactResponse: null };

export type ContactErrors = Partial<Record<"name" | "phone" | "consent", string>>;

export function validateContact(v: ContactValues, t: ReturnType<typeof useI18n>["t"]): ContactErrors {
  const errors: ContactErrors = {};
  if (v.name.trim().length < 2) errors.name = t.booking.errors.NAME_REQUIRED;
  if (!normalizePhone(v.phone)) errors.phone = t.booking.errors.INVALID_PHONE;
  if (!v.consent) errors.consent = t.booking.errors.CONSENT_REQUIRED;
  return errors;
}

/** Prefill from Telegram, the clinic record and the last booking on this device. */
export function useContactPrefill(setValues: (fn: (v: ContactValues) => ContactValues) => void) {
  const { user, ready } = useTelegram();
  const { me } = useMe();
  const done = useRef(false);
  useEffect(() => {
    if (!ready || done.current) return;
    done.current = true;
    const saved = loadSavedContact();
    setValues((v) => ({
      ...v,
      name: v.name || saved.name || [user?.firstName, user?.lastName].filter(Boolean).join(" "),
      phone: v.phone || (saved.phone ? formatPhone(saved.phone) : ""),
      telegram: v.telegram || (user?.username ? `@${user.username}` : saved.telegram || ""),
    }));
  }, [ready, user, setValues]);
  useEffect(() => {
    if (!me?.client) return;
    setValues((v) => ({ ...v, name: v.name || me.client!.name, phone: v.phone || formatPhone(me.client!.phone) }));
  }, [me, setValues]);
}

export function ContactFields({
  values,
  onChange,
  errors,
  showTelegram = true,
}: {
  values: ContactValues;
  onChange: (patch: Partial<ContactValues>) => void;
  errors: ContactErrors;
  showTelegram?: boolean;
}) {
  const { t } = useI18n();
  const { webApp, isDev, haptic } = useTelegram();
  const canShare = Boolean(webApp) || isDev;

  const shareContact = () => {
    if (isDev && !webApp) {
      onChange({ phone: formatPhone("+998901234567"), contactResponse: "dev" });
      return;
    }
    webApp?.requestContact((sent, result) => {
      const phone = result?.responseUnsafe?.contact?.phone_number;
      if (!sent || !phone) return;
      haptic("success");
      onChange({ phone: formatPhone(normalizePhone(phone) ?? phone), contactResponse: result?.response ?? null });
    });
  };

  return (
    <div className="space-y-4">
      <Field label={t.booking.fullName} error={errors.name}>
        {(id) => (
          <Input
            id={id}
            value={values.name}
            onChange={(e) => onChange({ name: e.target.value })}
            placeholder={t.booking.fullNamePh}
            autoComplete="name"
            aria-invalid={Boolean(errors.name)}
          />
        )}
      </Field>
      <Field
        label={t.booking.phone}
        error={errors.phone}
        hint={values.contactResponse ? (
          <span className="inline-flex items-center gap-1 text-success-600">
            <BadgeCheck className="size-3.5" /> {t.booking.phoneVerified}
          </span>
        ) : undefined}
      >
        {(id) => (
          <div className="space-y-2">
            <PhoneInput
              id={id}
              value={values.phone}
              onChange={(phone) => onChange({ phone, contactResponse: null })}
              aria-invalid={Boolean(errors.phone)}
            />
            {canShare && !values.contactResponse ? (
              <Button variant="secondary" size="sm" onClick={shareContact}>
                <Phone /> {t.booking.shareContact}
              </Button>
            ) : null}
          </div>
        )}
      </Field>
      {showTelegram ? (
        <Field label={t.booking.telegram} optional={t.common.optional}>
          {(id) => (
            <Input id={id} value={values.telegram} onChange={(e) => onChange({ telegram: e.target.value })} placeholder={t.booking.telegramPh} />
          )}
        </Field>
      ) : null}
      <Field label={t.booking.comment} optional={t.common.optional}>
        {(id) => (
          <Textarea
            id={id}
            value={values.comment}
            maxLength={500}
            onChange={(e) => onChange({ comment: e.target.value })}
            placeholder={t.booking.commentPh}
            rows={3}
          />
        )}
      </Field>
      <div>
        <Checkbox label={t.booking.consent} checked={values.consent} onChange={(e) => onChange({ consent: e.target.checked })} />
        {errors.consent ? <p className="mt-1 text-sm text-danger-600">{errors.consent}</p> : null}
      </div>
    </div>
  );
}
