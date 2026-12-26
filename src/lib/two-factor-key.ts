/** مفتاح حالة الدخول بخطوتين في جدول Setting. مشترك بين الموقع و scripts/reset-two-step.ts. */
export const twoFactorKey = (adminId: string) => `admin-two-factor:${adminId}`;
