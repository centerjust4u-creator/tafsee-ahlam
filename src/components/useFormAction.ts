"use client";
import { useActionState, useTransition, type FormEvent } from "react";

// FormData(form, submitter) مدعوم في المتصفحات الحديثة لكن غير معرّف في بعض إصدارات أنواع TypeScript
type FormDataCtor = new (form?: HTMLFormElement, submitter?: HTMLElement | null) => FormData;

/**
 * مثل useActionState لكن بدون إعادة ضبط النموذج تلقائيًا بعد الإرسال
 * (React 19 يمسح الحقول بعد كل إجراء، وهذا يُفقد الزائر نص رؤياه عند ظهور خطأ).
 * يُمرَّر الزر المُرسِل (submitter) حتى تصل قيمته name/value إلى الإجراء.
 */
export function useFormAction<S extends object>(action: (prev: S, fd: FormData) => Promise<S>, initial: S) {
  const [state, dispatch, actionPending] = useActionState<S, FormData>(action, initial as Awaited<S>);
  const [transitionPending, startTransition] = useTransition();
  const onSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const submitter = (e.nativeEvent as SubmitEvent).submitter as HTMLElement | null;
    const fd = new (FormData as unknown as FormDataCtor)(e.currentTarget, submitter);
    startTransition(() => dispatch(fd));
  };
  return { state, onSubmit, pending: actionPending || transitionPending };
}
