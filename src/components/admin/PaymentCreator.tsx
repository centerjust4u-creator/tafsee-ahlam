"use client";
import { useState } from "react";
import { createPaymentAction } from "@/server/actions/admin";
import { ActionForm } from "./ActionForm";

export function PaymentCreator({
  requestId,
  defaultAmount,
  paymobReady,
  whatsapp,
  reference,
}: {
  requestId: string;
  defaultAmount: string;
  paymobReady: boolean;
  whatsapp: string | null;
  reference: string;
}) {
  const [provider, setProvider] = useState<"PAYMOB" | "EXTERNAL">(paymobReady ? "PAYMOB" : "EXTERNAL");
  // حقول مُتحكَّم بها حتى لا تُمسح بعد خطأ في الإرسال
  const [amount, setAmount] = useState(defaultAmount);
  const [externalUrl, setExternalUrl] = useState("");
  return (
    <ActionForm
      action={createPaymentAction}
      submitLabel="إنشاء رابط الدفع"
      pendingText="جارٍ الإنشاء…"
      whatsapp={whatsapp}
      whatsappIntro={`السلام عليكم، هذا رابط الدفع الخاص بطلبك ${reference}:`}
    >
      <input type="hidden" name="id" value={requestId} />
      <div className="grid gap-3 sm:grid-cols-2">
        <div>
          <label className="label" htmlFor="provider">طريقة الدفع</label>
          <select id="provider" name="provider" className="input" value={provider} onChange={(e) => setProvider(e.target.value as "PAYMOB" | "EXTERNAL")}>
            <option value="PAYMOB" disabled={!paymobReady}>Paymob (تأكيد تلقائي){paymobReady ? "" : " — غير مُعد"}</option>
            <option value="EXTERNAL">رابط خارجي (تأكيد يدوي)</option>
          </select>
        </div>
        <div>
          <label className="label" htmlFor="amount">المبلغ (جنيه مصري)</label>
          <input id="amount" name="amount" inputMode="decimal" dir="ltr" className="input text-right tabular" value={amount} onChange={(e) => setAmount(e.target.value)} />
        </div>
      </div>
      {provider === "EXTERNAL" && (
        <div>
          <label className="label" htmlFor="externalUrl">رابط الدفع الخارجي</label>
          <input id="externalUrl" name="externalUrl" type="url" dir="ltr" className="input text-right" placeholder="https://ipn.eg/S/..." value={externalUrl} onChange={(e) => setExternalUrl(e.target.value)} />
          <p className="hint">مثل رابط InstaPay أو رابط دفع من بنكك. يجب أن يبدأ بـ https://. بعد التحقق من وصول المبلغ في حسابك، أكّد الدفع يدويًا من هنا.</p>
        </div>
      )}
    </ActionForm>
  );
}
