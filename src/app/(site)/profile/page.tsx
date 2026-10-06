import type { Metadata } from "next";
import { getI18n } from "@/i18n/server";
import { ProfileScreen } from "@/components/screens/profile-screen";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getI18n();
  return { title: t.profile.title, robots: { index: false } };
}

export default function ProfilePage() {
  return (
    <div className="mx-auto max-w-xl sm:pt-6">
      <ProfileScreen base="" aboutHref="/about" contactHref="/contact" />
    </div>
  );
}
