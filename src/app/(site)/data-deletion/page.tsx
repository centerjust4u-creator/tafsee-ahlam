import type { Metadata } from "next";
import { ContactForm } from "@/components/ContactForm";

export const metadata: Metadata = { title: "طلب حذف البيانات" };

export default async function DataDeletionPage({ searchParams }: { searchParams: Promise<{ ref?: string }> }) {
  const { ref } = await searchParams;
  const safeRef = ref && /^RQ-[A-Z0-9]{4}-[A-Z0-9]{4}$/.test(ref) ? ref : undefined;
  return (
    <div className="container-x py-14">
      <div className="mx-auto grid max-w-2xl gap-6">
        <div className="grid gap-3">
          <p className="eyebrow">حقك في الحذف</p>
          <h1 className="text-3xl font-extrabold sm:text-4xl">طلب حذف البيانات</h1>
          <p className="text-mist-300">يمكنك طلب حذف رؤياك وكل بياناتك المرتبطة بها نهائيًا. خطوات العملية:</p>
          <ol className="grid list-decimal gap-1 pr-6 text-mist-300">
            <li>أرسل الطلب من النموذج بالأسفل مع الرقم المرجعي إن وُجد.</li>
            <li>نتواصل معك على وسيلة التواصل المسجلة في الطلب للتحقق من أنك صاحبه.</li>
            <li>نحذف الطلب نهائيًا من قاعدة البيانات مع روابط الوصول وسجلات الدفع المرتبطة به، ثم نؤكد لك.</li>
          </ol>
        </div>
        <div className="glass p-6 sm:p-8">
          <ContactForm kind="DELETION" defaultReference={safeRef} />
        </div>
      </div>
    </div>
  );
}
