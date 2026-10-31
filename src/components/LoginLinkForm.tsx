"use client";
import { useActionState } from "react";
import { requestLoginLink, type FormState } from "@/server/actions/public";
import { SubmitButton } from "./SubmitButton";

export function LoginLinkForm() {
  const [state, action] = useActionState<FormState, FormData>(requestLoginLink, {});
  if (state.ok) {
    return (
      <div className="alert-ok" role="status">
        إذا كان هذا البريد مرتبطًا بطلبات لدينا، فسيصلك خلال دقائق رابط دخول صالح لمدة ٢٠ دقيقة. تحقق من صندوق الوارد ومجلد الرسائل غير المرغوبة.
      </div>
    );
  }
  return (
    <form action={action} className="grid gap-3" noValidate>
      <div aria-hidden="true" className="hidden">
        <input type="text" name="website" tabIndex={-1} autoComplete="off" />
      </div>
      <label className="label" htmlFor="login-email">البريد الإلكتروني الذي أرسلت به رؤياك</label>
      <div className="flex flex-col gap-3 sm:flex-row">
        <input
          id="login-email"
          name="email"
          type="email"
          inputMode="email"
          autoComplete="email"
          dir="ltr"
          className="input min-w-0 flex-1 text-right"
          placeholder="name@example.com"
          defaultValue={state.values?.email}
          aria-invalid={!!state.fields?.email}
        />
        <SubmitButton pendingText="جارٍ الإرسال…">أرسل رابط الدخول</SubmitButton>
      </div>
      {state.fields?.email && <p className="field-error">{state.fields.email}</p>}
    </form>
  );
}
