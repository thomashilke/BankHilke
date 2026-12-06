import { useCallback, useState } from "react";
import { useTranslation } from "react-i18next";
import { useAuth } from "../auth/useAuth";
import { useGoogleClientId } from "../lib/googleClientId";
import { GoogleSignInButton } from "./GoogleSignInButton";
import { Card, CardHeader, ErrorAlert, SecondaryButton } from "./ui";

/** Settings card to link the signed-in account to a Google identity (so
 * "Continue with Google" reaches it), or unlink it again -- unless Google
 * is the account's only way to sign in. Hidden entirely when Google
 * sign-in isn't configured server-side. */
export function LinkGoogleAccountCard() {
  const { t } = useTranslation();
  const { user, linkGoogle, unlinkGoogle } = useAuth();
  const clientId = useGoogleClientId();
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  // Stable identity matters: GoogleSignInButton re-initializes GIS whenever
  // its onCredential prop changes.
  const handleCredential = useCallback(
    async (credential: string) => {
      setError(null);
      setSuccess(null);
      setBusy(true);
      try {
        await linkGoogle(credential);
        setSuccess(t("settings.googleLinkSuccess"));
      } catch (err) {
        setError(err instanceof Error ? err.message : t("settings.googleLinkError"));
      } finally {
        setBusy(false);
      }
    },
    [linkGoogle, t],
  );

  async function handleUnlink() {
    if (busy || !window.confirm(t("settings.googleUnlinkConfirm"))) return;
    setError(null);
    setSuccess(null);
    setBusy(true);
    try {
      await unlinkGoogle();
      setSuccess(t("settings.googleUnlinkSuccess"));
    } catch (err) {
      setError(err instanceof Error ? err.message : t("settings.googleUnlinkError"));
    } finally {
      setBusy(false);
    }
  }

  if (!user || clientId === null) return null;

  return (
    <Card>
      <CardHeader title={t("settings.googleTitle")} subtitle={t("settings.googleSubtitle")} />
      <div className="space-y-3 px-5 py-4">
        {error && <ErrorAlert message={error} />}
        {success && (
          <div className="rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-700">
            {success}
          </div>
        )}
        {user.google_linked ? (
          <>
            <p className="text-sm text-ink-700">{t("settings.googleLinkedStatus")}</p>
            {user.has_usable_password ? (
              <SecondaryButton onClick={handleUnlink} disabled={busy}>
                {busy ? t("settings.googleUnlinking") : t("settings.googleUnlinkButton")}
              </SecondaryButton>
            ) : (
              <p className="text-xs text-ink-500">{t("settings.googleOnlyNote")}</p>
            )}
          </>
        ) : (
          <div className={busy ? "pointer-events-none opacity-50" : ""}>
            <GoogleSignInButton onCredential={handleCredential} />
          </div>
        )}
      </div>
    </Card>
  );
}
