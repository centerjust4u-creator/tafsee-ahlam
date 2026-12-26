import "server-only";
import { z } from "zod";
import { db } from "@/lib/db";

export const settingsSchema = z.object({
  content: z.object({
    heroHeadline: z.string().max(120),
    heroSubtitle: z.string().max(300),
    announcement: z.string().max(200),
  }),
  contact: z.object({
    /** رقم واتساب الدعم بالصيغة الدولية بدون + (مثال 201012345678). فارغ = إخفاء الزر العائم. */
    whatsappNumber: z.string().max(20),
    supportEmail: z.string().max(254),
  }),
  manualPayment: z.object({
    vodafoneCashNumber: z.string().max(20),
    instapayNumber: z.string().max(20),
  }),
  notifications: z.object({
    adminEmail: z.string().max(254),
    adminNewDream: z.boolean(),
    adminReceiptUploaded: z.boolean(),
    adminPaymentVerified: z.boolean(),
    adminSupportMessage: z.boolean(),
    visitorReceived: z.boolean(),
    visitorPaymentRequired: z.boolean(),
    visitorInterpretationReady: z.boolean(),
  }),
  links: z.object({
    accessLinkDays: z.number().int().min(1).max(365),
    paymentLinkDays: z.number().int().min(1).max(60),
  }),
});

export type Settings = z.infer<typeof settingsSchema>;

export const DEFAULT_SETTINGS: Settings = {
  content: {
    heroHeadline: "رؤياك تستحق أن تُفهم",
    heroSubtitle: "شارك رؤياك في خصوصية تامة، واطلب تفسيرًا يساعدك على فهم معانيها المحتملة.",
    announcement: "",
  },
  contact: { whatsappNumber: "", supportEmail: "" },
  manualPayment: { vodafoneCashNumber: "", instapayNumber: "" },
  notifications: {
    adminEmail: "",
    adminNewDream: true,
    adminReceiptUploaded: true,
    adminPaymentVerified: true,
    adminSupportMessage: true,
    visitorReceived: true,
    visitorPaymentRequired: true,
    visitorInterpretationReady: true,
  },
  links: { accessLinkDays: 30, paymentLinkDays: 7 },
};

const KEYS = Object.keys(DEFAULT_SETTINGS) as (keyof Settings)[];

export async function getSettings(): Promise<Settings> {
  const rows = await db.setting.findMany({ where: { key: { in: KEYS } } });
  const merged: Record<string, unknown> = structuredClone(DEFAULT_SETTINGS);
  for (const row of rows) {
    const key = row.key as keyof Settings;
    const base = DEFAULT_SETTINGS[key];
    const candidate = { ...base, ...(row.value as object) };
    const parsed = settingsSchema.shape[key].safeParse(candidate);
    if (parsed.success) merged[key] = parsed.data;
  }
  return merged as Settings;
}

export async function saveSettingsSection<K extends keyof Settings>(key: K, value: Settings[K]) {
  const parsed = settingsSchema.shape[key].parse(value);
  await db.setting.upsert({
    where: { key },
    create: { key, value: parsed },
    update: { value: parsed },
  });
}
