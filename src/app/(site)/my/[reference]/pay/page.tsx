import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getMyRequest } from "@/server/visitor-data";
import { getSettings } from "@/server/settings";
import { PaymentPanel } from "@/components/PaymentPanel";

export const metadata: Metadata = {
  title: "الدفع",
  robots: { index: false },
};

export default async function MyPayPage({
  params,
  searchParams,
}: {
  params: Promise<{ reference: string }>;
  searchParams: Promise<{ e?: string }>;
}) {
  const { reference } = await params;
  const { e } = await searchParams;

  const r = await getMyRequest(reference);
  if (!r) notFound();

  const payment =
    r.payments.find((p) => p.status !== "CANCELLED") ??
    r.payments[0];

  if (!payment) notFound();

  const settings = await getSettings();

  return (
    <div className="container-x py-14">
      <div className="mx-auto max-w-lg">
        <PaymentPanel
          payment={payment}
          reference={r.reference}
          auth={{ paymentId: payment.id }}
          back={`/my/${r.reference}/pay`}
          error={e}
          manualPaymentNumber={settings.manualPayment.vodafoneCashNumber}
        />
      </div>
    </div>
  );
}
