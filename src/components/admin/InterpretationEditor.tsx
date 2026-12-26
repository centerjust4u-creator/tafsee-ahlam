"use client";
import { useState } from "react";
import { saveInterpretationAction } from "@/server/actions/admin";
import { ActionForm } from "./ActionForm";
import { SubmitButton } from "../SubmitButton";

export function InterpretationEditor({
  requestId,
  initial,
  delivered,
  whatsapp,
  reference,
}: {
  requestId: string;
  initial: string;
  delivered: boolean;
  whatsapp: string | null;
  reference: string;
}) {
  const [text, setText] = useState(initial);
  return (
    <ActionForm
      action={saveInterpretationAction}
      whatsapp={whatsapp}
      whatsappIntro={`السلام عليكم، تفسير رؤياك (${reference}) جاهز. يمكنك قراءته من رابطك الخاص:`}
      extraButtons={
        <>
          <SubmitButton name="intent" value="deliver" pendingText="جارٍ التسليم…">
            {delivered ? "تحديث التفسير المُسلَّم" : "حفظ وتسليم للزائر"}
          </SubmitButton>
          {!delivered && (
            <SubmitButton name="intent" value="draft" className="btn-ghost" pendingText="جارٍ الحفظ…">
              حفظ كمسودة
            </SubmitButton>
          )}
        </>
      }
    >
      <input type="hidden" name="id" value={requestId} />
      <label className="label" htmlFor="interpretation">نص التفسير</label>
      <textarea
        id="interpretation"
        name="interpretation"
        rows={14}
        className="input leading-[2]"
        value={text}
        onChange={(e) => setText(e.target.value)}
        placeholder="اكتب التفسير هنا. سيظهر للزائر في صفحته الخاصة كما تكتبه، مع الحفاظ على الأسطر."
        maxLength={20000}
      />
      <p className="hint tabular">{text.length.toLocaleString("ar-EG")} حرف · {delivered ? "سُلّم هذا التفسير. «تحديث التفسير المُسلَّم» يعرض النص الجديد للزائر فورًا ويرسل إشعارًا." : "المسودة لا يراها الزائر. «التسليم» يعرضه له ويغيّر الحالة إلى «تم إرسال التفسير» ويرسل إشعارًا."}</p>
    </ActionForm>
  );
}
