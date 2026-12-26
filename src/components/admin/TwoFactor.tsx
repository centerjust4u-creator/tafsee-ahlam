"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import {
  confirmTwoFactorAction,
  disableTwoFactorAction,
  newBackupCodesAction,
  restartLogin,
  startTwoFactorAction,
  submitLoginCode,
  type TwoFactorState,
} from "@/server/actions/two-factor";
import { PendingContext, SubmitButton } from "../SubmitButton";
import { useFormAction } from "../useFormAction";

type Action = (prev: TwoFactorState, fd: FormData) => Promise<TwoFactorState>;

function CodeField({ label, id, digitsOnly = false }: { label: string; id: string; digitsOnly?: boolean }) {
  return (
    <div>
      <label className="label" htmlFor={id}>{label}</label>
      <input id={id} name="code" dir="ltr" autoComplete="one-time-code" inputMode={digitsOnly ? "numeric" : "text"} autoCapitalize="characters" spellCheck={false} maxLength={30} required className="input text-center tracking-widest" />
    </div>
  );
}

function PasswordField({ id }: { id: string }) {
  return (
    <div>
      <label className="label" htmlFor={id}>كلمة المرور الحالية</label>
      <input id={id} name="password" type="password" dir="ltr" autoComplete="current-password" maxLength={200} required className="input text-right" />
    </div>
  );
}

function Form({ form, submit, submitClass, children }: { form: ReturnType<typeof useFormAction<TwoFactorState>>; submit: string; submitClass?: string; children: React.ReactNode }) {
  return (
    <PendingContext.Provider value={form.pending}>
      <form onSubmit={form.onSubmit} className="grid gap-4" aria-busy={form.pending}>
        {children}
        {form.state.error && <p className="alert-error" role="alert">{form.state.error}</p>}
        <div><SubmitButton className={submitClass ?? "btn-gold btn-sm"} pendingText="جارٍ التحقق…">{submit}</SubmitButton></div>
      </form>
    </PendingContext.Provider>
  );
}

const useTwoFactorForm = (action: Action) => useFormAction<TwoFactorState>(action, {});

// ---------------- صفحة الدخول ----------------

export function LoginCodeForm() {
  const form = useTwoFactorForm(submitLoginCode);
  return (
    <div className="grid gap-4">
      <p className="text-sm text-mist-300">كلمة المرور صحيحة. افتح تطبيق المصادقة في هاتفك واكتب الرمز المكوّن من ستة أرقام.</p>
      <Form form={form} submit="دخول" submitClass="btn-gold w-full">
        <CodeField id="code" label="رمز التحقق" />
      </Form>
      <p className="hint">هاتفك ليس معك؟ اكتب أحد الرموز الاحتياطية في الخانة نفسها.</p>
      <form action={restartLogin}><button className="text-sm text-mist-400 hover:text-gold-300">→ العودة لكلمة المرور</button></form>
    </div>
  );
}

// ---------------- صفحة الأمان ----------------

export function TwoFactorPanel({ enabled, backupLeft }: { enabled: boolean; backupLeft: number }) {
  // تبقى الرموز ظاهرة حتى يؤكد المشرف حفظها، حتى لو تغيّرت حالة الصفحة
  const [codes, setCodes] = useState<string[] | null>(null);
  const router = useRouter();
  if (codes) return <BackupCodes codes={codes} onDone={() => { setCodes(null); router.refresh(); }} />;
  return enabled ? <Enabled backupLeft={backupLeft} onCodes={setCodes} /> : <Setup onCodes={setCodes} />;
}

function Setup({ onCodes }: { onCodes: (codes: string[]) => void }) {
  const start = useTwoFactorForm(startTwoFactorAction);
  const confirm = useTwoFactorForm(async (prev, fd) => {
    const next = await confirmTwoFactorAction(prev, fd);
    if (next.codes) onCodes(next.codes);
    return next;
  });
  const setup = start.state.setup;
  if (!setup) {
    return (
      <div className="grid gap-4">
        <p className="text-warn">غير مفعّل: كلمة المرور وحدها تفتح لوحة الإدارة.</p>
        <p className="text-sm text-mist-300">ثبّت أولًا تطبيق مصادقة على هاتفك، مثل Google Authenticator أو Microsoft Authenticator. لن يتغيّر دخولك حتى تكتب رمزًا صحيحًا من التطبيق.</p>
        <Form form={start} submit="بدء التفعيل"><PasswordField id="start-password" /></Form>
      </div>
    );
  }
  return (
    <div className="grid gap-4">
      <p className="font-semibold">١. امسح هذا الرمز من تطبيق المصادقة</p>
      <svg viewBox={`-4 -4 ${setup.size + 8} ${setup.size + 8}`} shapeRendering="crispEdges" role="img" aria-label="رمز QR لتطبيق المصادقة" className="w-56 max-w-full rounded-xl">
        <rect x={-4} y={-4} width={setup.size + 8} height={setup.size + 8} fill="#fff" />
        <path d={setup.path} fill="#000" />
      </svg>
      <div className="text-sm text-mist-300">
        <p>إن كنت تستخدم الهاتف نفسه الآن: <a href={setup.url} className="text-gold-300 underline underline-offset-4">افتح تطبيق المصادقة</a>، أو اكتب هذا المفتاح فيه يدويًا:</p>
        <p dir="ltr" className="mt-2 select-all break-words text-right font-mono text-mist-100">{setup.key}</p>
      </div>
      <p className="font-semibold">٢. اكتب الرمز الظاهر في التطبيق</p>
      <Form form={confirm} submit="تأكيد التفعيل"><CodeField id="setup-code" label="الرمز (ستة أرقام)" digitsOnly /></Form>
    </div>
  );
}

function Enabled({ backupLeft, onCodes }: { backupLeft: number; onCodes: (codes: string[]) => void }) {
  const router = useRouter();
  const renew = useTwoFactorForm(async (prev, fd) => {
    const next = await newBackupCodesAction(prev, fd);
    if (next.codes) onCodes(next.codes);
    return next;
  });
  const disable = useTwoFactorForm(async (prev, fd) => {
    const next = await disableTwoFactorAction(prev, fd);
    if (next.disabled) router.refresh();
    return next;
  });
  return (
    <div className="grid gap-4">
      <p className="text-ok">مفعّل: الدخول يحتاج كلمة المرور ورمزًا من هاتفك.</p>
      <p className={`text-sm ${backupLeft < 3 ? "text-warn" : "text-mist-300"}`}>
        الرموز الاحتياطية المتبقية: <span className="tabular">{backupLeft.toLocaleString("ar-EG")}</span>
        {backupLeft < 3 && ". أنشئ رموزًا جديدة الآن."}
      </p>
      <details className="rounded-xl border border-white/10 p-4">
        <summary className="cursor-pointer font-semibold">إنشاء رموز احتياطية جديدة</summary>
        <div className="grid gap-4 pt-4">
          <p className="hint">الرموز القديمة تتوقف عن العمل.</p>
          <Form form={renew} submit="إنشاء رموز جديدة"><PasswordField id="renew-password" /><CodeField id="renew-code" label="رمز من التطبيق" /></Form>
        </div>
      </details>
      <details className="rounded-xl border border-bad/30 p-4">
        <summary className="cursor-pointer font-semibold text-bad">إيقاف الدخول بخطوتين أو تغيير الهاتف</summary>
        <div className="grid gap-4 pt-4">
          <p className="hint">لتغيير الهاتف: أوقفه هنا، ثم فعّله من جديد بالهاتف الجديد.</p>
          <Form form={disable} submit="إيقاف" submitClass="btn-danger btn-sm"><PasswordField id="disable-password" /><CodeField id="disable-code" label="رمز من التطبيق أو رمز احتياطي" /></Form>
        </div>
      </details>
    </div>
  );
}

function BackupCodes({ codes, onDone }: { codes: string[]; onDone: () => void }) {
  const [copied, setCopied] = useState(false);
  return (
    <div className="grid gap-4">
      <p className="alert-ok" role="status">الدخول بخطوتين مفعّل. احفظ هذه الرموز الآن، فلن تظهر مرة أخرى.</p>
      <p className="text-sm text-mist-300">إن ضاع هاتفك، يفتح كل رمز لوحة الإدارة مرة واحدة مع كلمة المرور. اكتبها على ورقة في مكان آمن، لا على الهاتف نفسه.</p>
      <ul dir="ltr" className="grid grid-cols-1 gap-2 rounded-xl border border-gold-400/30 bg-gold-400/5 p-4 text-center font-mono sm:grid-cols-2">
        {codes.map((c) => <li key={c} className="select-all">{c}</li>)}
      </ul>
      <div className="flex flex-wrap gap-3">
        <button
          type="button"
          className="btn-ghost btn-sm"
          onClick={async () => {
            try {
              await navigator.clipboard.writeText(codes.join("\n"));
              setCopied(true);
            } catch {}
          }}
        >
          {copied ? "تم النسخ" : "نسخ الرموز"}
        </button>
        <button type="button" className="btn-gold btn-sm" onClick={onDone}>حفظتها في مكان آمن</button>
      </div>
    </div>
  );
}
