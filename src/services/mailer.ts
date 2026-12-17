import { env } from "../config/env.js";
import { logger } from "../observability/logger.js";

export type OutgoingMail = {
  to: string;
  subject: string;
  text: string;
  kind: "email_verification" | "password_reset";
  url: string;
  createdAt: string;
};

type MailListener = (mail: OutgoingMail) => void;

const outbox: OutgoingMail[] = [];
const listeners = new Set<MailListener>();
const MAX_OUTBOX_SIZE = 50;

function deliver(mail: OutgoingMail): void {
  if (env.NODE_ENV === "production" || env.EMAIL_DELIVERY === "disabled") {
    // Never log the URL or token. A real delivery provider must be configured for production.
    logger.warn("Email delivery is disabled. Configure a mail provider before production use.", {
      kind: mail.kind
    });
    return;
  }

  outbox.push(mail);
  if (outbox.length > MAX_OUTBOX_SIZE) outbox.shift();
  for (const listener of listeners) listener(mail);
}

export const mailer = {
  sendEmailVerification(to: string, url: string): void {
    deliver({
      to,
      subject: "Verifikasi email INKARIER",
      text: "Buka tautan verifikasi berikut untuk memverifikasi email kamu.",
      kind: "email_verification",
      url,
      createdAt: new Date().toISOString()
    });
  },
  sendPasswordReset(to: string, url: string): void {
    deliver({
      to,
      subject: "Reset password INKARIER",
      text: "Buka tautan berikut untuk mengatur ulang password kamu.",
      kind: "password_reset",
      url,
      createdAt: new Date().toISOString()
    });
  }
};

export function getDevOutbox(): OutgoingMail[] {
  return [...outbox];
}

export function clearDevOutbox(): void {
  outbox.length = 0;
}

export function onMailDelivered(listener: MailListener): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export async function waitForMail(
  predicate: (mail: OutgoingMail) => boolean,
  timeoutMs = 2000
): Promise<OutgoingMail | undefined> {
  const existing = outbox.find(predicate);
  if (existing) return existing;

  return new Promise((resolve) => {
    const timer = setTimeout(() => {
      unsubscribe();
      resolve(undefined);
    }, timeoutMs);
    const unsubscribe = onMailDelivered((mail) => {
      if (predicate(mail)) {
        clearTimeout(timer);
        unsubscribe();
        resolve(mail);
      }
    });
  });
}
