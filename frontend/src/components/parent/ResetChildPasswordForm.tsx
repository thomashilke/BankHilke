import { useState, type FormEvent } from "react";
import { useTranslation } from "react-i18next";
import { usersApi } from "../../api/endpoints";
import { apiErrorMessage } from "../../api/client";
import { Card, CardHeader, ErrorAlert, Label, PrimaryButton, SecondaryButton, inputClass } from "../ui";

/** Guardian-initiated password reset for a child they guard -- no current
 * password required (the parent isn't the account owner; see
 * ChangePasswordForm for the self-service version that does require it).
 * Reachable from ChildDetail. */
export function ResetChildPasswordForm({
  childId,
  childUsername,
  onDone,
}: {
  childId: number;
  childUsername: string;
  onDone: () => void;
}) {
  const { t } = useTranslation();
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);
  const [saving, setSaving] = useState(false);

  async function submit(event: FormEvent) {
    event.preventDefault();
    setError(null);
    setSuccess(false);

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
      await usersApi.resetChildPassword(childId, { new_password: newPassword });
      setNewPassword("");
      setConfirmPassword("");
      setSuccess(true);
    } catch (err) {
      setError(apiErrorMessage(err, t("childDetail.resetPasswordError")));
    } finally {
      setSaving(false);
    }
  }

  return (
    <Card className="mb-6">
      <CardHeader
        title={t("childDetail.resetPasswordTitle")}
        subtitle={t("childDetail.resetPasswordSubtitle", { name: childUsername })}
      />
      <form onSubmit={submit} className="space-y-4 px-5 py-4">
        {error && <ErrorAlert message={error} />}
        {success && (
          <div className="rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-700">
            {t("childDetail.resetPasswordSuccess")}
          </div>
        )}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <Label>{t("changePassword.newPassword")}</Label>
            <input
              type="password"
              required
              minLength={8}
              autoComplete="new-password"
              placeholder={t("common.passwordPlaceholder")}
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              className={inputClass}
              disabled={saving}
            />
          </div>
          <div>
            <Label>{t("common.confirmPassword")}</Label>
            <input
              type="password"
              required
              minLength={8}
              autoComplete="new-password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              className={inputClass}
              disabled={saving}
            />
          </div>
        </div>
        <div className="flex flex-col-reverse gap-3 pt-1 sm:flex-row sm:justify-end">
          <SecondaryButton type="button" onClick={onDone} disabled={saving}>
            {t("common.cancel")}
          </SecondaryButton>
          <PrimaryButton type="submit" disabled={saving || !newPassword}>
            {saving ? t("common.saving") : t("common.saveChanges")}
          </PrimaryButton>
        </div>
      </form>
    </Card>
  );
}
