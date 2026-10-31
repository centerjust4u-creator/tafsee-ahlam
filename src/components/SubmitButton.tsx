"use client";
import { createContext, useContext } from "react";
import { useFormStatus } from "react-dom";

/** حالة الانتظار للنماذج التي تُرسَل عبر onSubmit (انظر useFormAction). */
export const PendingContext = createContext<boolean | null>(null);

export function Spinner() {
  return (
    <span
      aria-hidden="true"
      className="inline-block h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent"
    />
  );
}

export function SubmitButton({
  children,
  pendingText = "جارٍ الإرسال…",
  className = "btn-gold",
  name,
  value,
}: {
  children: React.ReactNode;
  pendingText?: string;
  className?: string;
  name?: string;
  value?: string;
}) {
  const status = useFormStatus();
  const ctx = useContext(PendingContext);
  const pending = ctx ?? status.pending;
  return (
    <button type="submit" className={className} disabled={pending} aria-busy={pending} name={name} value={value}>
      {pending ? (
        <>
          <Spinner />
          {pendingText}
        </>
      ) : (
        children
      )}
    </button>
  );
}
