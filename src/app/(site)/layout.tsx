import { headers } from "next/headers";
import { SiteHeader } from "@/components/SiteHeader";
import { SiteFooter } from "@/components/SiteFooter";
import { WhatsAppFloat } from "@/components/WhatsAppFloat";
import { getSettings } from "@/server/settings";

export default async function SiteLayout({ children }: { children: React.ReactNode }) {
  await headers(); // يفرض العرض الديناميكي حتى تُطبَّق nonce الخاصة بسياسة CSP
  const settings = await getSettings();
  return (
    <>
      {settings.content.announcement ? (
        <div className="border-b border-gold-400/20 bg-gold-400/10 py-2 text-center text-sm text-gold-200">
          <div className="container-x">{settings.content.announcement}</div>
        </div>
      ) : null}
      <SiteHeader />
      <main id="main">{children}</main>
      <SiteFooter supportEmail={settings.contact.supportEmail} />
      <WhatsAppFloat number={settings.contact.whatsappNumber} />
    </>
  );
}
