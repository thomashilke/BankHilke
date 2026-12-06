import { useEffect, useState, type FormEvent } from "react";
import { Link, useParams } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { authApi } from "../api/endpoints";
import { apiErrorMessage } from "../api/client";
import { ErrorAlert, Label, PrimaryButton, inputClass } from "../components/ui";

type Phase = "checking" | "ready" | "invalid" | "done";

/** Public target of an admin-issued password-reset link (see
 * AdminUsersPage / backend PasswordResetView). Neither signs anyone in nor
 * out: a user already signed in in this browser still sees the form. */
export function ResetPasswordPage() {
  const { t } = useTranslation();
  const { uid = "", token = "" } = useParams();
  const [phase, setPhase] = useState<Phase>("checking");
  const [username, setUsername] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    let cancelled = false;
    authApi
      .checkPasswordReset(uid, token)
      .then((data) => {
        if (cancelled) return;
        setUsername(data.username);
        setPhase("ready");
      })
      .catch(() => {
        if (!cancelled) setPhase("invalid");
      });
    return () => {
      cancelled = true;
    };
  }, [uid, token]);

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    setError(null);

    if (newPassword.length < 8) {
      setError(t("errors.passwordTooShort"));
      return;
    }
    if (newPassword !== confirmPassword) {
      setError(t("errors.passwordMismatch"));
      return;
    }

    setSaving(true);
    try {
      await authApi.confirmPasswordReset(uid, token, newPassword);
      setPhase("done");
    } catch (err) {
      setError(apiErrorMessage(err, t("resetPassword.error")));
    } finally {
      setSaving(false);
    }
  }

  const loginLink = (
    <Link to="/login" className="mt-4 inline-block text-sm font-medium text-brand-600 hover:text-brand-700">
      {t("resetPassword.goToLogin")}
    </Link>
  );

  return (
    <div className="flex min-h-screen items-center justify-center bg-paper px-4">
      <div className="w-full max-w-sm">
        <div className="mb-6 flex flex-col items-center">
          <img
            src="/bankhilke-logo-large-cropped.png"
            alt="BankHilke — Virtual Banking"
            className="w-56 sm:w-64"
          />
          <div className="mt-2 h-px w-16 bg-gradient-to-r from-transparent via-gold-500 to-transparent" />
        </div>

        <div className="rounded-xl border border-ink-200 bg-paper p-6 shadow-sm shadow-ink-900/[0.02]">
          <h2 className="mb-4 text-sm font-semibold text-ink-900">{t("resetPassword.heading")}</h2>

          {phase === "checking" && <p className="text-sm text-ink-500">{t("resetPassword.checking")}</p>}

          {phase === "invalid" && (
            <>
              <ErrorAlert message={t("resetPassword.invalidLink")} />
              {loginLink}
            </>
          )}

          {phase === "ready" && (
            <>
              <p className="mb-4 text-sm text-ink-600">{t("resetPassword.forUser", { name: username })}</p>

              {error && (
                <div className="mb-4">
                  <ErrorAlert message={error} />
                </div>
              )}

              <form onSubmit={handleSubmit}>
                <div className="mb-4">
                  <Label>{t("changePassword.newPassword")}</Label>
                  <input
                    type="password"
                    autoComplete="new-password"
                    minLength={8}
                    required
                    placeholder={t("common.passwordPlaceholder")}
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    className={inputClass}
                    disabled={saving}
                  />
                </div>

                <div className="mb-4">
                  <Label>{t("common.confirmPassword")}</Label>
                  <input
                    type="password"
                    autoComplete="new-password"
                    minLength={8}
                    required
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    className={inputClass}
                    disabled={saving}
                  />
                </div>

                <PrimaryButton type="submit" className="w-full" disabled={saving || !newPassword}>
                  {saving ? t("resetPassword.submitting") : t("resetPassword.submit")}
                </PrimaryButton>
              </form>
            </>
          )}

          {phase === "done" && (
            <>
              <div className="rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-700">
                {t("resetPassword.success")}
              </div>
              {loginLink}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
