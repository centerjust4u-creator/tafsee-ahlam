"use client";
import { deleteRequestAction, newAccessLink } from "@/server/actions/admin";
import { ActionForm } from "./ActionForm";

export function AccessLinkForm({ requestId, whatsapp, reference }: { requestId: string; whatsapp: string | null; reference: string }) {
  return (
    <ActionForm
      action={newAccessLink}
      submitLabel="إنشاء رابط وصول جديد"
      submitClass="btn-ghost btn-sm"
      pendingText="جارٍ الإنشاء…"
      whatsapp={whatsapp}
      whatsappIntro={`السلام عليكم، هذا رابطك الخاص لمتابعة طلبك ${reference}:`}
    >
      <input type="hidden" name="id" value={requestId} />
    </ActionForm>
  );
}

export function DeleteRequestForm({ requestId, reference }: { requestId: string; reference: string }) {
  return (
    <ActionForm action={deleteRequestAction} submitLabel="حذف نهائي" submitClass="btn-danger btn-sm" pendingText="جارٍ الحذف…" className="grid gap-3">
      <input type="hidden" name="id" value={requestId} />
      <label className="label" htmlFor="confirm">
        للتأكيد اكتب الرقم المرجعي <span className="ltr text-gold-300">{reference}</span>
      </label>
      <input id="confirm" name="confirm" dir="ltr" className="input text-right" autoComplete="off" />
      <p className="hint">يحذف الرؤيا والتفسير وروابط الوصول وسجلات الدفع نهائيًا، ولا يمكن التراجع.</p>
    </ActionForm>
  );
}
