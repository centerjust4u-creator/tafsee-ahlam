import { db } from "@/lib/db";
import { formatDateTime } from "@/lib/dates";
import { deleteMessage, toggleMessageHandled } from "@/server/actions/admin";
import { SubmitButton } from "@/components/SubmitButton";

export const metadata = { title: "الرسائل" };

export default async function AdminMessages() {
  const messages = await db.contactMessage.findMany({ orderBy: [{ handled: "asc" }, { createdAt: "desc" }], take: 200 });
  return (
    <div className="grid gap-6">
      <h1 className="text-2xl font-extrabold sm:text-3xl">رسائل الدعم وطلبات الحذف</h1>
      {messages.length === 0 ? (
        <p className="glass p-6 text-mist-300">لا توجد رسائل.</p>
      ) : (
        <ul className="grid gap-4">
          {messages.map((m) => (
            <li key={m.id} className={`glass grid gap-3 p-5 ${m.handled ? "opacity-60" : ""}`}>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-2">
                  <span className={`badge ${m.kind === "DELETION" ? "border-bad/40 bg-bad/10 text-bad" : "border-violet-400/40 bg-violet-400/10 text-violet-300"}`}>
                    {m.kind === "DELETION" ? "طلب حذف بيانات" : "دعم"}
                  </span>
                  <strong>{m.name}</strong>
                  <span className="ltr select-all text-sm text-mist-300">{m.contact}</span>
                  {m.reference && <span className="ltr text-sm text-gold-300">{m.reference}</span>}
                </div>
                <span className="text-xs text-mist-400">{formatDateTime(m.createdAt)}</span>
              </div>
              <p className="whitespace-pre-wrap text-mist-200">{m.message}</p>
              {m.kind === "DELETION" && !m.handled && (
                <p className="text-xs text-mist-400">تحقق أولًا أن وسيلة التواصل تطابق المسجلة في الطلب، ثم احذف الطلب من صفحته (قسم «حذف البيانات») وأكّد للزائر.</p>
              )}
              <div className="flex flex-wrap gap-2">
                <form action={toggleMessageHandled}>
                  <input type="hidden" name="id" value={m.id} />
                  <SubmitButton className="btn-ghost btn-sm" pendingText="…">{m.handled ? "إعادة فتح" : "تمت المعالجة"}</SubmitButton>
                </form>
                <form action={deleteMessage}>
                  <input type="hidden" name="id" value={m.id} />
                  <SubmitButton className="btn-danger btn-sm" pendingText="…">حذف</SubmitButton>
                </form>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
