import Link from "next/link";
import { Send } from "lucide-react";
import { getClientRows } from "@/server/admin-queries";
import { AdminPageHeader } from "@/components/admin/admin-shell";
import { Pager, SearchBox } from "@/components/admin/filters";
import { shortDate } from "@/components/admin/labels";
import { Avatar, EmptyState } from "@/components/ui/misc";
import { formatPhone } from "@/lib/phone";

export const metadata = { title: "Mijozlar" };

const PAGE_SIZE = 30;
const one = (v: string | string[] | undefined) => (typeof v === "string" ? v : "");

export default async function ClientsPage({ searchParams }: PageProps<"/admin/clients">) {
  const sp = await searchParams;
  const page = Math.max(1, Number(one(sp.page)) || 1);
  const { total, rows } = await getClientRows(one(sp.q), page, PAGE_SIZE);

  return (
    <>
      <AdminPageHeader title="Mijozlar" subtitle={`Jami: ${total}`} />
      <div className="mb-4 max-w-md">
        <SearchBox placeholder="Ism, telefon yoki @telegram" />
      </div>
      {!rows.length ? (
        <EmptyState title="Mijozlar topilmadi" />
      ) : (
        <>
          <div className="space-y-2 md:hidden">
            {rows.map((c) => (
              <Link key={c.id} href={`/admin/clients/${c.id}`} className="card flex items-center gap-3 p-3.5">
                <Avatar name={c.name} className="size-11 rounded-full text-sm" />
                <div className="min-w-0 flex-1">
                  <p className="truncate font-semibold text-ink">{c.name}</p>
                  <p className="text-sm text-muted">{formatPhone(c.phone)}</p>
                </div>
                <span className="text-xs text-muted">{c.appointmentsCount} qabul</span>
              </Link>
            ))}
          </div>
          <div className="card hidden overflow-x-auto md:block">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-line text-xs tracking-wide text-muted uppercase">
                <tr>
                  <th className="px-4 py-3 font-semibold">Ism</th>
                  <th className="px-4 py-3 font-semibold">Telefon</th>
                  <th className="px-4 py-3 font-semibold">Telegram</th>
                  <th className="px-4 py-3 font-semibold">Oxirgi qabul</th>
                  <th className="px-4 py-3 text-right font-semibold">Qabullar soni</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {rows.map((c) => (
                  <tr key={c.id} className="transition-colors hover:bg-canvas">
                    <td className="px-4 py-3">
                      <Link href={`/admin/clients/${c.id}`} className="flex items-center gap-3 font-medium text-ink hover:text-brand-600">
                        <Avatar name={c.name} className="size-8 rounded-full text-xs" />
                        {c.name}
                      </Link>
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap text-ink-soft">{formatPhone(c.phone)}</td>
                    <td className="px-4 py-3 text-ink-soft">
                      {c.telegramUsername ? `@${c.telegramUsername}` : "—"}
                      {c.telegramLinked ? <Send className="ml-1.5 inline size-3.5 text-brand-500" aria-label="Telegram bogʻlangan" /> : null}
                    </td>
                    <td className="px-4 py-3 text-ink-soft">{c.lastVisit ? shortDate(c.lastVisit) : "—"}</td>
                    <td className="px-4 py-3 text-right font-semibold text-ink">{c.appointmentsCount}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
      <Pager page={page} total={total} pageSize={PAGE_SIZE} />
    </>
  );
}
