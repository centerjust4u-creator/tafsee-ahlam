import type { Metadata } from "next";
import Link from "next/link";
import { confirmMagicLink } from "@/server/actions/public";
import { magicLinkIsUsable } from "@/server/auth/visitor";
import { SubmitButton } from "@/components/SubmitButton";

export const metadata: Metadata = { title: "تأكيد الدخول", robots: { index: false } };

export default async function VerifyPage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const usable = await magicLinkIsUsable(token);

  return (
    <div className="container-x py-20">
      <div className="glass mx-auto grid max-w-md gap-5 p-8 text-center">
        {usable ? (
          <>
            <h1 className="text-2xl font-extrabold">الدخول إلى طلباتك</h1>
            <p className="text-mist-300">اضغط للمتابعة. هذا الرابط يعمل مرة واحدة فقط.</p>
            <form action={confirmMagicLink}>
              <input type="hidden" name="token" value={token} />
              <SubmitButton pendingText="جارٍ الدخول…">متابعة إلى طلباتي</SubmitButton>
            </form>
          </>
        ) : (
          <>
            <h1 className="text-2xl font-extrabold">الرابط غير صالح</h1>
            <p className="text-mist-300">انتهت صلاحية رابط الدخول أو استُخدم من قبل.</p>
            <Link href="/track" className="btn-gold">اطلب رابطًا جديدًا</Link>
          </>
        )}
      </div>
    </div>
  );
}
