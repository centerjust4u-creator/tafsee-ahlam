"use client";
import { useActionState } from "react";
import { adminLogin, type AdminState } from "@/server/actions/admin";
import { SubmitButton } from "../SubmitButton";

export function LoginForm() {
  const [state, action] = useActionState<AdminState, FormData>(adminLogin, {});
  return (
    <form action={action} className="grid gap-4">
      <div>
        <label className="label" htmlFor="email">البريد الإلكتروني</label>
        <input id="email" name="email" type="email" autoComplete="username" dir="ltr" className="input text-right" required defaultValue={state.values?.email} />
      </div>
      <div>
        <label className="label" htmlFor="password">كلمة المرور</label>
        <input id="password" name="password" type="password" autoComplete="current-password" dir="ltr" className="input text-right" required />
      </div>
      {state.error && <p className="alert-error" role="alert">{state.error}</p>}
      <SubmitButton pendingText="جارٍ التحقق…">دخول</SubmitButton>
    </form>
  );
}
