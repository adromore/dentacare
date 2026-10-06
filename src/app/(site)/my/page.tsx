import type { Metadata } from "next";
import { getI18n } from "@/i18n/server";
import { MyAppointments } from "@/components/screens/my-appointments";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getI18n();
  return { title: t.my.title, robots: { index: false } };
}

export default function MyPage() {
  return (
    <div className="mx-auto max-w-2xl sm:pt-6">
      <MyAppointments base="" />
    </div>
  );
}
