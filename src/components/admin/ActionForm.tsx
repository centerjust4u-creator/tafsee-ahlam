"use client";
import { useState } from "react";
import type { AdminState } from "@/server/actions/admin";
import { PendingContext, SubmitButton } from "../SubmitButton";
import { useFormAction } from "../useFormAction";

/**
 * نموذج إداري عام: يعرض رسالة النتيجة، وأي رابط يُعرض مرة واحدة مع زر نسخ
 * وزر مشاركة عبر واتساب (للتواصل اليدوي مع الزائر).
 */
export function ActionForm({
  action,
  children,
  submitLabel,
  pendingText,
  submitClass = "btn-gold btn-sm",
  whatsapp,
  whatsappIntro,
  className = "grid gap-4",
  extraButtons,
}: {
  action: (prev: AdminState, fd: FormData) => Promise<AdminState>;
  children: React.ReactNode;
  submitLabel?: string;
  pendingText?: string;
  submitClass?: string;
  whatsapp?: string | null;
  whatsappIntro?: string;
  className?: string;
  extraButtons?: React.ReactNode;
}) {
  const { state, onSubmit, pending } = useFormAction<AdminState>(action, {});
  return (
    <PendingContext.Provider value={pending}>
    <form onSubmit={onSubmit} className={className} aria-busy={pending}>
      {children}
      {state.error && <p className="alert-error" role="alert">{state.error}</p>}
      {state.ok && state.message && <p className="alert-ok" role="status">{state.message}</p>}
      {state.link && <OneTimeLink url={state.link} whatsapp={whatsapp} intro={whatsappIntro} />}
      {(submitLabel || extraButtons) && (
        <div className="flex flex-wrap gap-3">
          {submitLabel && <SubmitButton className={submitClass} pendingText={pendingText ?? "جارٍ الحفظ…"}>{submitLabel}</SubmitButton>}
          {extraButtons}
        </div>
      )}
    </form>
    </PendingContext.Provider>
  );
}

export function OneTimeLink({ url, whatsapp, intro }: { url: string; whatsapp?: string | null; intro?: string }) {
  const [copied, setCopied] = useState(false);
  const wa = whatsapp?.replace(/\D/g, "").replace(/^0/, "20");
  const waHref = wa
    ? `https://wa.me/${wa}?text=${encodeURIComponent(`${intro ?? "السلام عليكم، هذا رابطك الخاص:"}\n${url}`)}`
    : null;
  return (
    <div className="grid gap-2 rounded-xl border border-gold-400/30 bg-gold-400/5 p-3">
      <input readOnly value={url} dir="ltr" className="input text-xs" aria-label="الرابط" onFocus={(e) => e.currentTarget.select()} />
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          className="btn-ghost btn-sm"
          onClick={async () => {
            try {
              await navigator.clipboard.writeText(url);
              setCopied(true);
              setTimeout(() => setCopied(false), 2000);
            } catch {}
          }}
        >
          {copied ? "تم النسخ" : "نسخ الرابط"}
        </button>
        {waHref && (
          <a href={waHref} target="_blank" rel="noopener noreferrer" className="btn-ghost btn-sm">
            إرسال عبر واتساب
          </a>
        )}
      </div>
    </div>
  );
}
