"use client";
import { uploadManualPaymentReceipt, type ReceiptState } from "@/server/actions/payments";
import { MAX_RECEIPT_BYTES } from "@/lib/receipt";
import { PendingContext, SubmitButton } from "./SubmitButton";
import { useFormAction } from "./useFormAction";

/** يصغّر الصور الكبيرة في المتصفح قبل رفعها. إن تعذّر ذلك تبقى الصورة كما هي. */
async function shrink(file: File): Promise<File> {
  if (file.size <= MAX_RECEIPT_BYTES) return file;
  try {
    const img = await createImageBitmap(file);
    const scale = Math.min(1, 2400 / Math.max(img.width, img.height));
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(img.width * scale);
    canvas.height = Math.round(img.height * scale);
    const ctx = canvas.getContext("2d");
    if (!ctx) return file;
    ctx.fillStyle = "#fff";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
    img.close();
    const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/jpeg", 0.85));
    return blob ? new File([blob], "receipt.jpg", { type: "image/jpeg" }) : file;
  } catch {
    return file;
  }
}

/** يرفع الإيصال، ويحوّل انقطاع الاتصال أو رفض الخادم للملف إلى رسالة واضحة بدل صفحة خطأ. */
async function upload(_prev: ReceiptState, fd: FormData): Promise<ReceiptState> {
  try {
    const file = fd.get("receipt");
    if (file instanceof File) {
      const small = await shrink(file);
      if (small.size > MAX_RECEIPT_BYTES) return { error: "حجم الصورة لازم يكون أقل من 4 ميجابايت. جرّب لقطة شاشة للإيصال." };
      fd.set("receipt", small);
    }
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
