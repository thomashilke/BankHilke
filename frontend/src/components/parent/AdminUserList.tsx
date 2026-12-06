import { useTranslation } from "react-i18next";
import { formatDateTime } from "../../lib/format";
import type { User } from "../../types/api";
import { Card, CardHeader, EmptyState } from "../ui";

/** Full user directory, rendered on the standalone admin page -- reachable
 * only by parents with administrative rights (`is_staff`); see
 * pages/admin/AdminUsersPage.tsx and apps.users.views.UserViewSet.all.
 * Every row offers a password-reset link (own row included); every row but
 * the admin's own offers deletion (self-deletion lives in Settings). */
export function AdminUserList({
  users,
  currentUserId,
  deletingId,
  issuingId,
  onDelete,
  onIssueResetLink,
}: {
  users: User[];
  currentUserId: number | null;
  deletingId: number | null;
  issuingId: number | null;
  onDelete: (user: User) => void;
  onIssueResetLink: (user: User) => void;
}) {
  const { t } = useTranslation();
  const busy = deletingId !== null || issuingId !== null;

  return (
    <Card>
      <CardHeader title={t("adminUsers.title")} subtitle={t("adminUsers.subtitle")} />
      {users.length === 0 ? (
        <EmptyState>{t("adminUsers.empty")}</EmptyState>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-ink-100 text-left text-xs uppercase tracking-wide text-ink-400">
                <th className="px-5 py-2.5 font-medium">{t("adminUsers.usernameCol")}</th>
                <th className="px-5 py-2.5 font-medium">{t("adminUsers.nameCol")}</th>
                <th className="px-5 py-2.5 font-medium">{t("adminUsers.roleCol")}</th>
                <th className="px-5 py-2.5 font-medium">{t("adminUsers.emailCol")}</th>
                <th className="px-5 py-2.5 font-medium">{t("adminUsers.adminCol")}</th>
                <th className="px-5 py-2.5 font-medium">{t("adminUsers.lastActiveCol")}</th>
                <th className="px-5 py-2.5 font-medium">{t("adminUsers.actionsCol")}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-ink-100">
              {users.map((u) => {
                const lastSeen = u.last_activity ?? u.last_login;
                return (
                  <tr key={u.id} className="hover:bg-ink-50/60">
                    <td className="whitespace-nowrap px-5 py-3 font-medium text-ink-900">{u.username}</td>
                    <td className="px-5 py-3 text-ink-600">
                      {[u.first_name, u.last_name].filter(Boolean).join(" ") || "\u2014"}
                    </td>
                    <td className="px-5 py-3 text-ink-600">{t(`role.${u.role}`)}</td>
                    <td className="px-5 py-3 text-ink-600">{u.email || "\u2014"}</td>
                    <td className="px-5 py-3 text-ink-600">{u.is_staff ? t("adminUsers.yes") : t("adminUsers.no")}</td>
                    <td
                      className="whitespace-nowrap px-5 py-3 text-ink-600"
                      title={
                        u.last_login
                          ? t("adminUsers.lastSignIn", { date: formatDateTime(u.last_login) })
                          : t("adminUsers.neverSignedIn")
                      }
                    >
                      {lastSeen ? formatDateTime(lastSeen) : t("adminUsers.never")}
                    </td>
                    <td className="whitespace-nowrap px-5 py-3">
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => onIssueResetLink(u)}
                          disabled={busy}
                          className="inline-flex shrink-0 items-center justify-center rounded-md border border-ink-200 px-3 py-1.5 text-xs font-medium text-ink-700 transition hover:bg-ink-50 disabled:cursor-not-allowed disabled:opacity-50"
                        >
                          {issuingId === u.id ? t("adminUsers.generatingLink") : t("adminUsers.resetLinkButton")}
                        </button>
                        {u.id === currentUserId ? (
                          <span className="text-ink-400">{"\u2014"}</span>
                        ) : (
                          <button
                            type="button"
                            onClick={() => onDelete(u)}
                            disabled={busy}
                            className="inline-flex shrink-0 items-center justify-center rounded-md border border-red-300 px-3 py-1.5 text-xs font-semibold text-red-700 transition hover:bg-red-100 disabled:cursor-not-allowed disabled:opacity-50"
                          >
                            {deletingId === u.id ? t("adminUsers.deleting") : t("adminUsers.deleteButton")}
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </Card>
  );
}
