import { redirect } from "next/navigation";
import { getAdmin } from "@/server/auth/admin";
import { adminAwaitingCode } from "@/server/auth/two-factor";
import { LoginForm } from "@/components/admin/LoginForm";
import { LoginCodeForm } from "@/components/admin/TwoFactor";
import { LogoMark } from "@/components/Crescent";

export const metadata = { title: "دخول المشرف" };

export default async function AdminLoginPage({ searchParams }: { searchParams: Promise<{ expired?: string }> }) {
  if (await getAdmin()) redirect("/admin");
  const awaitingCode = await adminAwaitingCode();
  const { expired } = await searchParams;
  return (
    <main id="main" className="container-x grid min-h-[100dvh] place-items-center py-10">
      <div className="glass-strong grid w-full max-w-sm gap-6 p-8">
        <div className="grid justify-items-center gap-2 text-center">
          <LogoMark size={40} />
          <h1 className="text-xl font-extrabold">لوحة الإدارة</h1>
          <p className="text-sm text-mist-400">تفسير الأحلام والرؤى</p>
        </div>
        {expired && !awaitingCode && <p className="alert-error" role="alert">انتهت المهلة. اكتب كلمة المرور من جديد.</p>}
        {awaitingCode ? <LoginCodeForm /> : <LoginForm />}
      </div>
    </main>
  );
}
