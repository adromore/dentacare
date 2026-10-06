import { getI18n } from "@/i18n/server";
import { ButtonLink } from "@/components/ui/button";
import { Img } from "@/components/ui/misc";

export default async function NotFound() {
  const { t } = await getI18n();
  return (
    <div className="flex min-h-dvh flex-col items-center justify-center px-6 text-center">
      <Img src="/illustrations/kids.svg" alt="" className="size-40" loading="eager" />
      <p className="mt-4 text-5xl font-extrabold text-brand-500">404</p>
      <p className="mt-2 text-muted">{t.services.notFound}</p>
      <ButtonLink href="/" className="mt-6">
        {t.booking.home}
      </ButtonLink>
    </div>
  );
}
