import "server-only";
import nodemailer, { type Transporter } from "nodemailer";
import { env } from "@/lib/env";
import type { NotificationChannel, OutgoingMessage } from "./types";

let transporter: Transporter | null = null;

function getTransporter() {
  const s = env.smtp();
  if (!transporter) {
    transporter = nodemailer.createTransport({
      host: s.host,
      port: s.port,
      secure: s.port === 465,
      requireTLS: s.port !== 465,
      auth: s.user ? { user: s.user, pass: s.pass } : undefined,
      // لا نسمح بقراءة ملفات أو عناوين URL من محتوى الرسالة
      disableFileAccess: true,
      disableUrlAccess: true,
    });
  }
  return transporter;
}

export const emailChannel: NotificationChannel = {
  name: "email",
  isConfigured() {
    const s = env.smtp();
    return Boolean(s.host && s.from);
  },
  async send(to: string, message: OutgoingMessage) {
    await getTransporter().sendMail({
      from: env.smtp().from,
      to,
      subject: message.subject,
      text: message.text,
      html: message.html,
    });
  },
};
