"use client";
import { useActionState } from "react";
import { sendContactMessage, type FormState } from "@/server/actions/public";
import { SubmitButton } from "./SubmitButton";

export function ContactForm({ kind = "SUPPORT", defaultReference }: { kind?: "SUPPORT" | "DELETION"; defaultReference?: string }) {
  const [state, action] = useActionState<FormState, FormData>(sendContactMessage, {});
  const v = state.values ?? {};
  const f = state.fields ?? {};

  if (state.ok) {
    return (
      <div className="alert-ok" role="status">
        {kind === "DELETION"
          ? "وصل طلب الحذف. سنتحقق من هويتك عبر وسيلة التواصل التي كتبتها ثم ننفّذ الحذف ونؤكد لك ذلك."
          : "وصلت رسالتك، وسنرد عليك عبر وسيلة التواصل التي كتبتها في أقرب وقت."}
      </div>
    );
  }

  return (
    <form action={action} className="grid gap-4" noValidate>
      <input type="hidden" name="kind" value={kind} />
      <div aria-hidden="true" className="hidden">
        <label>
          اترك هذا الحقل فارغًا
          <input type="text" name="website" tabIndex={-1} autoComplete="off" />
        </label>
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label className="label" htmlFor={`c-name-${kind}`}>الاسم</label>
          <input id={`c-name-${kind}`} name="name" className="input" defaultValue={v.name} aria-invalid={!!f.name} autoComplete="name" />
          {f.name && <p className="field-error">{f.name}</p>}
        </div>
        <div>
          <label className="label" htmlFor={`c-contact-${kind}`}>البريد أو رقم واتساب</label>
          <input id={`c-contact-${kind}`} name="contact" className="input" defaultValue={v.contact} aria-invalid={!!f.contact} dir="auto" />
          {f.contact && <p className="field-error">{f.contact}</p>}
        </div>
      </div>
      {kind === "DELETION" && (
        <div>
          <label className="label" htmlFor="c-ref">الرقم المرجعي (إن وُجد)</label>
          <input id="c-ref" name="reference" className="input ltr text-right" placeholder="RQ-XXXX-XXXX" defaultValue={v.reference ?? defaultReference} aria-invalid={!!f.reference} />
          {f.reference && <p className="field-error">{f.reference}</p>}
        </div>
      )}
      <div>
        <label className="label" htmlFor={`c-msg-${kind}`}>{kind === "DELETION" ? "ما البيانات التي تريد حذفها؟" : "رسالتك"}</label>
        <textarea id={`c-msg-${kind}`} name="message" rows={5} className="input" defaultValue={v.message} aria-invalid={!!f.message} />
        {f.message && <p className="field-error">{f.message}</p>}
        <p className="hint">لا تكتب نص رؤياك هنا. لإرسال رؤيا استخدم نموذج «أرسل رؤياك».</p>
      </div>
      {state.error && <p className="alert-error" role="alert">{state.error}</p>}
      <div>
        <SubmitButton>{kind === "DELETION" ? "إرسال طلب الحذف" : "إرسال الرسالة"}</SubmitButton>
      </div>
    </form>
  );
}
