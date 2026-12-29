"use client";

import { useState } from "react";
import { supabase } from "../../../../lib/supabase";
import { Field, Message, PaneDescription, PaneTitle, PrimaryButton, TextInput } from "./shared";

// Shown instead of the normal account view when the user just arrived via a
// password-recovery email link (see AuthProvider's PASSWORD_RECOVERY
// handling). Deliberately does NOT ask for the current password like
// ChangePasswordPane does — someone using "forgot password" by definition
// doesn't have it. Supabase Auth skips its "Secure password change"
// current-password check for a session created by a recovery link.
export function SetNewPasswordPane({
  t,
  tAuth,
  onComplete,
}: {
  t: (key: string) => string;
  tAuth: (key: string) => string;
  onComplete: () => void;
}) {
  const [newPw, setNewPw] = useState("");
  const [confirmPw, setConfirmPw] = useState("");
  const [newPwTouched, setNewPwTouched] = useState(false);
  const [loading, setLoading] = useState(false);
  const [msg, setMsg] = useState<{ text: string; ok: boolean } | null>(null);

  const requirements = [
    { label: tAuth("reqMinLength"), met: newPw.length >= 8 },
    { label: tAuth("reqLowercase"), met: /[a-z]/.test(newPw) },
    { label: tAuth("reqUppercase"), met: /[A-Z]/.test(newPw) },
    { label: tAuth("reqNumber"), met: /[0-9]/.test(newPw) },
    { label: tAuth("reqSymbol"), met: /[^a-zA-Z0-9]/.test(newPw) },
  ];

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setMsg(null);
    console.log("[account:recovery] submit", {
      newPwLength: newPw.length,
      requirementsMet: requirements.every((r) => r.met),
      passwordsMatch: newPw === confirmPw,
    });

    if (!requirements.every((r) => r.met)) {
      setMsg({ text: tAuth("errorWeakPassword"), ok: false });
      return;
    }
    if (newPw !== confirmPw) {
      setMsg({ text: t("errorPasswordMismatch"), ok: false });
      return;
    }

    setLoading(true);
    const { error } = await supabase.auth.updateUser({ password: newPw });
    setLoading(false);
    console.log("[account:recovery] updateUser result", { error });

    if (error) {
      console.error("[account:recovery] updateUser failed", error);
      setMsg({ text: t("errorGeneric"), ok: false });
      return;
    }

    console.log("[account:recovery] password set successfully");
    setMsg({ text: t("successPasswordUpdate"), ok: true });
    setTimeout(onComplete, 1200);
  }

  return (
    <div className="flex flex-col gap-8 max-w-xl py-(--space-8)">
      <div className="flex flex-col gap-2">
        <PaneTitle>{tAuth("forgotPasswordTitle")}</PaneTitle>
        <PaneDescription>{t("setNewPasswordDesc")}</PaneDescription>
      </div>

      <form onSubmit={handleSubmit} className="flex flex-col gap-5 max-w-md">
        <Field label={t("newPassword")}>
          <TextInput
            type="password"
            value={newPw}
            onChange={(e) => setNewPw(e.target.value)}
            onFocus={() => setNewPwTouched(true)}
          />
        </Field>
        {newPwTouched && (
          <div className="flex flex-col gap-1 -mt-3">
            <p className="type-caption-serif text-gray-2">{tAuth("passwordHint")}</p>
            {requirements.map((req) => (
              <div key={req.label} className="flex items-center gap-1.5">
                <span className={`text-xs ${req.met ? "text-green-600" : "text-gray-2"}`}>
                  {req.met ? "✓" : "○"}
                </span>
                <span className={`type-caption-serif ${req.met ? "text-green-600" : "text-gray-2"}`}>
                  {req.label}
                </span>
              </div>
            ))}
          </div>
        )}

        <Field label={t("confirmNewPassword")}>
          <TextInput
            type="password"
            value={confirmPw}
            onChange={(e) => setConfirmPw(e.target.value)}
          />
        </Field>

        {msg && <Message text={msg.text} ok={msg.ok} />}

        <PrimaryButton type="submit" loading={loading} disabled={!!msg?.ok}>
          {t("updatePassword")}
        </PrimaryButton>
      </form>
    </div>
  );
}
