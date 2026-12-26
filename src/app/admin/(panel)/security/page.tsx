import { requireAdmin } from "@/server/auth/admin";
import { twoFactorStatus } from "@/server/auth/two-factor";
import { TwoFactorPanel } from "@/components/admin/TwoFactor";

export const metadata = { title: "الأمان" };

export default async function AdminSecurity() {
  const admin = await requireAdmin();
  const { enabled, backupLeft } = await twoFactorStatus(admin.id);
  return (
    <div className="grid max-w-2xl gap-6">
      <h1 className="text-2xl font-extrabold sm:text-3xl">الأمان</h1>
      <section className="glass p-5 sm:p-6">
        <h2 className="mb-4 text-lg font-bold">الدخول بخطوتين</h2>
        <TwoFactorPanel enabled={enabled} backupLeft={backupLeft} />
      </section>
    </div>
  );
}
