import { getI18n } from "@/i18n/server";
import { getSettings, toClinicInfo } from "@/server/settings";
import { ScreenHeader } from "@/components/layout/screen-header";
import { ContactActions, ContactList, MapEmbed } from "@/components/screens/contact-card";
import { Img } from "@/components/ui/misc";
import { PHOTOS } from "@/lib/photos";

export default async function MiniAbout() {
  const { locale, t } = await getI18n();
  const clinic = toClinicInfo(await getSettings(), locale);
  return (
    <div className="space-y-4 px-4 pt-2 pb-6">
      <ScreenHeader title={t.about.title} backHref="/tg/profile" />
      <section className="card overflow-hidden">
        <Img src={PHOTOS.clinicRoom} alt="" className="h-44 w-full object-cover" loading="eager" />
        <div className="p-5">
          <p className="text-[15px] leading-relaxed font-medium text-ink">{t.about.lead}</p>
          {t.about.paragraphs.map((p) => (
            <p key={p} className="mt-3 text-[15px] leading-relaxed text-ink-soft">
              {p}
            </p>
          ))}
          <div className="mt-5 grid grid-cols-2 gap-2">
            {clinic.stats.map((s) => (
              <div key={s.label} className="rounded-2xl bg-brand-50 px-3 py-2.5 text-center">
                <p className="text-lg font-bold text-brand-600">{s.value}</p>
                <p className="text-xs text-muted">{s.label}</p>
              </div>
            ))}
          </div>
        </div>
      </section>
      <section id="contact" className="card scroll-mt-4 p-5">
        <h2 className="mb-4 text-lg font-bold text-ink">{t.contact.title}</h2>
        <ContactList clinic={clinic} />
        <ContactActions clinic={clinic} className="mt-5" />
      </section>
      <MapEmbed clinic={clinic} className="h-64" />
    </div>
  );
}
