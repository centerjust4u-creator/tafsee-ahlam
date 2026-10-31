"use client";
import { markExternalPaidAction } from "@/server/actions/admin";
import { ActionForm } from "./ActionForm";

export function MarkPaidForm({ paymentId }: { paymentId: string }) {
  return (
    <ActionForm action={markExternalPaidAction} submitLabel="تأكيد الاستلام" submitClass="btn-ghost btn-sm" className="grid gap-2">
      <input type="hidden" name="paymentId" value={paymentId} />
      <label className="flex items-start gap-2 text-sm text-mist-300">
        <input type="checkbox" name="verified" className="mt-1 accent-[#d9b25f]" />
        تحققت بنفسي من وصول المبلغ في حسابي لدى مزوّد الدفع.
      </label>
    </ActionForm>
  );
}
