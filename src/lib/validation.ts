import { z } from "zod";

// تنظيف النص: إزالة محارف التحكم (عدا السطر الجديد والجدولة) وتقليم المسافات.
const clean = (s: string) => s.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, "").trim();

const text = (min: number, max: number, minMsg: string, maxMsg: string) =>
  z
    .string({ error: minMsg })
    .transform(clean)
    .pipe(z.string().min(min, minMsg).max(max, maxMsg));

const optionalText = (max: number, maxMsg: string) =>
  z
    .string()
    .optional()
    .transform((v) => (v ? clean(v) : ""))
    .pipe(z.string().max(max, maxMsg))
    .transform((v) => (v.length ? v : undefined));

export const emailSchema = z
  .string()
  .transform((v) => v.trim().toLowerCase())
  .pipe(z.email("صيغة البريد الإلكتروني غير صحيحة.").max(254));

/** رقم واتساب: يقبل الأرقام العربية والإنجليزية، ويُحوَّل إلى الصيغة الدولية لمصر عند الإمكان. */
export const whatsappSchema = z
  .string()
  .transform((v) =>
    v.replace(/[٠-٩]/g, (d) => String("٠١٢٣٤٥٦٧٨٩".indexOf(d))).replace(/[\s\-()]/g, ""),
  )
  .transform((v) => {
    if (/^01[0125]\d{8}$/.test(v)) return "+2" + v; // رقم مصري محلي
    if (/^00\d{8,15}$/.test(v)) return "+" + v.slice(2);
    return v;
  })
  .pipe(z.string().regex(/^\+\d{8,15}$/, "اكتب رقم واتساب صحيحًا، مثل 01012345678 أو ‎+201012345678"));

export const dreamSubmissionSchema = z
  .object({
    name: text(2, 60, "اكتب اسمك أو كنيتك (حرفان على الأقل).", "الاسم طويل جدًا."),
    contactMethod: z.enum(["EMAIL", "WHATSAPP"], { error: "اختر وسيلة التواصل." }),
    email: z.string().optional(),
    whatsapp: z.string().optional(),
    title: text(3, 120, "اكتب عنوانًا قصيرًا للرؤيا.", "العنوان طويل جدًا (١٢٠ حرفًا كحد أقصى)."),
    description: text(
      40,
      8000,
      "اكتب تفاصيل الرؤيا (٤٠ حرفًا على الأقل) حتى يكون التفسير دقيقًا.",
      "نص الرؤيا طويل جدًا (٨٠٠٠ حرف كحد أقصى).",
    ),
    context: optionalText(2000, "السياق الإضافي طويل جدًا (٢٠٠٠ حرف كحد أقصى)."),
    serviceSlug: z.string().min(1, "اختر الخدمة المطلوبة.").max(60),
    consent: z.literal("on", { error: "يجب الموافقة على سياسة الخصوصية للمتابعة." }),
  })
  .superRefine((v, ctx) => {
    if (v.contactMethod === "EMAIL") {
      const r = emailSchema.safeParse(v.email ?? "");
      if (!r.success) ctx.addIssue({ code: "custom", path: ["email"], message: "اكتب بريدًا إلكترونيًا صحيحًا." });
    } else {
      const r = whatsappSchema.safeParse(v.whatsapp ?? "");
      if (!r.success) ctx.addIssue({ code: "custom", path: ["whatsapp"], message: r.error.issues[0].message });
    }
    // البريد اختياري مع واتساب، لكن إن كُتب يجب أن يكون صحيحًا
    if (v.contactMethod === "WHATSAPP" && v.email && v.email.trim()) {
      if (!emailSchema.safeParse(v.email).success)
        ctx.addIssue({ code: "custom", path: ["email"], message: "صيغة البريد الإلكتروني غير صحيحة." });
    }
  })
  .transform((v) => ({
    ...v,
    email: v.email && v.email.trim() ? emailSchema.parse(v.email) : undefined,
    whatsapp: v.contactMethod === "WHATSAPP" ? whatsappSchema.parse(v.whatsapp ?? "") : undefined,
  }));

export type DreamSubmission = z.infer<typeof dreamSubmissionSchema>;

export const contactSchema = z.object({
  name: text(2, 60, "اكتب اسمك.", "الاسم طويل جدًا."),
  contact: text(5, 120, "اكتب بريدك أو رقم واتساب للرد عليك.", "وسيلة التواصل طويلة جدًا."),
  message: text(10, 3000, "اكتب رسالتك (١٠ أحرف على الأقل).", "الرسالة طويلة جدًا."),
  kind: z.enum(["SUPPORT", "DELETION"]).default("SUPPORT"),
  reference: optionalText(20, "الرقم المرجعي غير صحيح."),
});

export const serviceUpdateSchema = z.object({
  id: z.string().min(1),
  name: text(2, 60, "اسم الخدمة مطلوب.", "اسم الخدمة طويل جدًا."),
  description: text(5, 400, "وصف الخدمة مطلوب.", "الوصف طويل جدًا."),
  price: z.string().max(12),
  responseTime: text(2, 60, "حدد مدة الرد المتوقعة.", "مدة الرد طويلة جدًا."),
  sortOrder: z.coerce.number().int().min(0).max(100),
  enabled: z.boolean(),
  accepting: z.boolean(),
});

/** يحوّل FormData إلى كائن بسيط من النصوص. */
export function formToObject(fd: FormData): Record<string, string> {
  const out: Record<string, string> = {};
  for (const [k, v] of fd.entries()) if (typeof v === "string") out[k] = v;
  return out;
}

export function fieldErrors(error: z.ZodError): Record<string, string> {
  const out: Record<string, string> = {};
  for (const issue of error.issues) {
    const key = String(issue.path[0] ?? "_form");
    if (!out[key]) out[key] = issue.message;
  }
  return out;
}
