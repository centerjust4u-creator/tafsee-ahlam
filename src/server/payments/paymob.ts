import "server-only";
import { env } from "@/lib/env";

type IntentionInput = {
  paymentId: string;
  amountCents: number;
  currency: string;
  itemName: string;
  customer: { name: string; email: string | null; phone: string | null };
};

/**
 * ينشئ "Intention" في Paymob ويُرجع رابط صفحة الدفع الموحدة.
 * لا يُخزّن الموقع أي بيانات بطاقة — الدفع يتم بالكامل على صفحة Paymob.
 */
export async function createPaymobCheckout(input: IntentionInput) {
  const cfg = env.paymob();
  const appUrl = env.appUrl();
  const [first, ...rest] = input.customer.name.split(/\s+/);
  const fallbackEmail = `no-reply@${new URL(appUrl).hostname}`;

  const body = {
    amount: input.amountCents,
    currency: input.currency,
    payment_methods: cfg.integrationIds,
    items: [{ name: input.itemName.slice(0, 50), amount: input.amountCents, quantity: 1 }],
    billing_data: {
      first_name: first || "NA",
      last_name: rest.join(" ") || "NA",
      email: input.customer.email || fallbackEmail,
      phone_number: input.customer.phone || "NA",
      country: "EG",
    },
    // نربط المعاملة بسجل الدفع لدينا
    special_reference: input.paymentId,
    notification_url: `${appUrl}/api/payments/paymob/webhook`,
    redirection_url: `${appUrl}/pay/return/${input.paymentId}`,
  };

  const res = await fetch(`${cfg.baseUrl}/v1/intention/`, {
    method: "POST",
    headers: { Authorization: `Token ${cfg.secretKey}`, "Content-Type": "application/json" },
    body: JSON.stringify(body),
    cache: "no-store",
  });
  if (!res.ok) {
    // لا نسجّل جسم الطلب (يحتوي بيانات العميل)
    throw new Error(`Paymob intention failed with HTTP ${res.status}`);
  }
  const data = (await res.json()) as { client_secret?: string; intention_order_id?: number | string };
  if (!data.client_secret) throw new Error("Paymob response missing client_secret");

  const url = `${cfg.baseUrl}/unifiedcheckout/?publicKey=${encodeURIComponent(cfg.publicKey)}&clientSecret=${encodeURIComponent(data.client_secret)}`;
  return { url, providerOrderId: data.intention_order_id != null ? String(data.intention_order_id) : null };
}
