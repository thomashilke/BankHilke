import { useState } from "react";
import { useTranslation } from "react-i18next";
import { formatDateTime } from "../../lib/format";
import { Card, CardHeader, ErrorAlert, PrimaryButton, SecondaryButton, inputClass } from "../ui";

/** Shows a freshly issued password-reset link on the admin User directory
 * (see AdminUsersPage) so the admin can copy it and send it by hand. The
 * read-only input stays selectable for a manual copy when the Clipboard API
 * is unavailable (plain-HTTP, non-localhost origins). */
export function ResetLinkPanel({
  username,
  url,
  expiresAt,
  onClose,
}: {
  username: string;
  url: string;
  expiresAt: string;
  onClose: () => void;
}) {
  const { t } = useTranslation();
  const [copied, setCopied] = useState(false);
  const [copyFailed, setCopyFailed] = useState(false);

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setCopyFailed(false);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopyFailed(true);
    }
  }

  return (
    <Card className="mb-6">
      <CardHeader
        title={t("adminUsers.resetLinkTitle", { name: username })}
        subtitle={t("adminUsers.resetLinkExpires", { date: formatDateTime(expiresAt), name: username })}
      />
      <div className="space-y-3 px-5 py-4">
        <div className="flex flex-col gap-2 sm:flex-row">
          <input readOnly value={url} onFocus={(e) => e.currentTarget.select()} className={inputClass} />
          <PrimaryButton onClick={handleCopy}>{copied ? t("adminUsers.copied") : t("adminUsers.copy")}</PrimaryButton>
        </div>
        {copyFailed && <ErrorAlert message={t("adminUsers.copyFailed")} />}
        <div className="flex justify-end">
          <SecondaryButton onClick={onClose}>{t("adminUsers.close")}</SecondaryButton>
        </div>
      </div>
    </Card>
  );
}
