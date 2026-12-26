"use client";
import { uploadManualPaymentReceipt, type ReceiptState } from "@/server/actions/payments";
import { PendingContext, SubmitButton } from "./SubmitButton";
import { useFormAction } from "./useFormAction";

/** يرفع الإيصال، ويحوّل انقطاع الاتصال أو رفض الخادم للملف إلى رسالة واضحة بدل صفحة خطأ. */
async function upload(_prev: ReceiptState, fd: FormData): Promise<ReceiptState> {
  try {
    return await uploadManualPaymentReceipt(fd);
  } catch {
    return { error: "تعذّر رفع الإيصال. تأكد من اتصالك بالإنترنت، أو جرّب صورة أصغر (لقطة شاشة مثلًا)." };
  }
}

export function ReceiptUploadForm({ auth }: { auth: { token: string } | { paymentId: string } }) {
  const { state, onSubmit, pending } = useFormAction<ReceiptState>(upload, {});

  if (state.success) return <p className="alert-ok" role="status">{state.success}</p>;

  return (
    <PendingContext.Provider value={pending}>
      <form onSubmit={onSubmit} className="grid gap-3" aria-busy={pending}>
        {"token" in auth ? (
          <input type="hidden" name="token" value={auth.token} />
        ) : (
          <input type="hidden" name="paymentId" value={auth.paymentId} />
        )}
        <input
          type="file"
          name="receipt"
          accept="image/jpeg,image/png,image/webp"
          required
          className="input"
          aria-label="صورة إيصال التحويل"
        />
        {state.error && <p className="alert-error" role="alert">{state.error}</p>}
        <SubmitButton pendingText="جارٍ رفع الإيصال…">رفع إيصال التحويل</SubmitButton>
      </form>
    </PendingContext.Provider>
  );
}
