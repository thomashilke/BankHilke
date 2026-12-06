import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { usersApi } from "../../api/endpoints";
import { apiErrorMessage } from "../../api/client";
import { useAuth } from "../../auth/useAuth";
import type { User } from "../../types/api";
import { NavBar } from "../../components/NavBar";
import { AdminUserList } from "../../components/parent/AdminUserList";
import { ResetLinkPanel } from "../../components/parent/ResetLinkPanel";
import { ErrorAlert, Spinner } from "../../components/ui";

/** Administrative directory of every account on the platform. A distinct
 * page (not part of ParentDashboard) so the "am I this child's guardian"
 * view and the "every account on the system" view never get mixed up --
 * reachable only by parents with `is_staff` (see ProtectedRoute
 * `requireAdmin` and the backend's `GET /users/all/`). */
export function AdminUsersPage() {
  const { t } = useTranslation();
  const { user } = useAuth();
  const [users, setUsers] = useState<User[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [deletingId, setDeletingId] = useState<number | null>(null);
  const [issuingId, setIssuingId] = useState<number | null>(null);
  const [resetLink, setResetLink] = useState<{
    userId: number;
    username: string;
    url: string;
    expiresAt: string;
  } | null>(null);

  useEffect(() => {
    let cancelled = false;
    usersApi
      .listAll()
      .then((data) => {
        if (!cancelled) setUsers(data);
      })
      .catch((err) => {
        if (!cancelled) setError(apiErrorMessage(err, t("adminUsers.loadError")));
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [t]);

  async function handleDelete(target: User) {
    if (deletingId !== null) return;
    const confirmKey = target.role === "parent" ? "adminUsers.deleteParentConfirm" : "adminUsers.deleteChildConfirm";
    if (!window.confirm(t(confirmKey, { name: target.username }))) return;
    setDeletingId(target.id);
    setError(null);
    try {
      await usersApi.deleteAccount(target.id);
    } catch (err) {
      setError(apiErrorMessage(err, t("adminUsers.deleteError")));
      setDeletingId(null);
      return;
    }
    setUsers((prev) => prev.filter((u) => u.id !== target.id));
    setResetLink((prev) => (prev?.userId === target.id ? null : prev));
    try {
      // Deleting a parent may also delete orphaned children server-side.
      setUsers(await usersApi.listAll());
    } catch (err) {
      setError(apiErrorMessage(err, t("adminUsers.loadError")));
    }
    setDeletingId(null);
  }

  async function handleIssueResetLink(target: User) {
    if (issuingId !== null || deletingId !== null) return;
    setIssuingId(target.id);
    setError(null);
    try {
      const link = await usersApi.issueResetLink(target.id);
      setResetLink({
        userId: target.id,
        username: target.username,
        url: `${window.location.origin}/reset-password/${link.uid}/${link.token}`,
        expiresAt: link.expires_at,
      });
    } catch (err) {
      setError(apiErrorMessage(err, t("adminUsers.resetLinkError")));
    } finally {
      setIssuingId(null);
    }
  }

  return (
    <div className="min-h-screen bg-ink-50">
      <NavBar />
      <main className="mx-auto max-w-6xl px-4 py-6 sm:px-6 sm:py-8">
        <Link to="/parent" className="mb-4 inline-block text-sm font-medium text-brand-600 hover:text-brand-700">
          {t("adminUsers.backLink")}
        </Link>

        <div className="mb-6">
          <h1 className="text-xl font-semibold text-ink-900">{t("adminUsers.pageTitle")}</h1>
          <p className="mt-1 text-sm text-ink-500">{t("adminUsers.pageSubtitle")}</p>
        </div>

        {error && (
          <div className="mb-6">
            <ErrorAlert message={error} />
          </div>
        )}

        {resetLink && (
          <ResetLinkPanel
            username={resetLink.username}
            url={resetLink.url}
            expiresAt={resetLink.expiresAt}
            onClose={() => setResetLink(null)}
          />
        )}

        {loading ? (
          <Spinner label={t("adminUsers.loading")} />
        ) : (
          <AdminUserList
            users={users}
            currentUserId={user?.id ?? null}
            deletingId={deletingId}
            issuingId={issuingId}
            onDelete={handleDelete}
            onIssueResetLink={handleIssueResetLink}
          />
        )}
      </main>
    </div>
  );
}
