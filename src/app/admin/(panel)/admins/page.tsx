import { prisma } from "@/server/db";
import { requireAdmin } from "@/server/auth/admin";
import { botUsername } from "@/server/telegram/api";
import { AdminPageHeader } from "@/components/admin/admin-shell";
import { AdminsManager, type AdminRow, type TelegramCandidate } from "@/components/admin/admins-manager";

export const metadata = { title: "Adminlar" };

export default async function AdminsPage() {
  const me = await requireAdmin();
  const [admins, recent] = await Promise.all([
    prisma.admin.findMany({ orderBy: { createdAt: "asc" } }),
    prisma.telegramUser.findMany({ orderBy: { lastSeenAt: "desc" }, take: 30 }),
  ]);
  const byId = new Map(recent.map((u) => [u.id, u]));
  const adminIds = new Set(admins.map((a) => a.telegramId).filter(Boolean));

  const rows: AdminRow[] = admins.map((a) => ({
    id: a.id,
    name: a.name,
    email: a.email,
    telegramId: a.telegramId,
    username: a.telegramId ? (byId.get(a.telegramId)?.username ?? null) : null,
    isMe: a.id === me.id,
  }));
  const candidates: TelegramCandidate[] = recent
    .filter((u) => !adminIds.has(u.id))
    .slice(0, 10)
    .map((u) => ({ id: u.id, name: u.firstName, username: u.username, lastSeenAt: u.lastSeenAt.toISOString() }));

  return (
    <>
      <AdminPageHeader title="Adminlar" subtitle="Telegram ID orqali admin panelga kirish — parolsiz, bot ichida" />
      <AdminsManager admins={rows} candidates={candidates} botUsername={botUsername()} />
    </>
  );
}
