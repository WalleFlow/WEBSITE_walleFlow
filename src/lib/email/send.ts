import 'server-only';
import { Resend } from 'resend';
import { z } from 'zod';
import type { EmailContent } from './templates';

/*
 * Resend transport. Enforced only when RESEND_API_KEY and EMAIL_FROM are configured (D-017):
 * otherwise the email is skipped and logged, and the lead stays saved. The sender is always
 * EMAIL_FROM; a lead's address is only ever used as `to` (auto-reply) or `replyTo`.
 * Logs never contain addresses, names or message content.
 */

const configSchema = z.object({
  RESEND_API_KEY: z.string().trim().min(1),
  EMAIL_FROM: z.string().trim().min(3).max(320),
});

let client: Resend | null = null;
let clientKey = '';

function resendConfig(): { client: Resend; from: string } | null {
  const parsed = configSchema.safeParse({
    RESEND_API_KEY: process.env.RESEND_API_KEY,
    EMAIL_FROM: process.env.EMAIL_FROM,
  });
  if (!parsed.success) return null;
  if (!client || clientKey !== parsed.data.RESEND_API_KEY) {
    client = new Resend(parsed.data.RESEND_API_KEY);
    clientKey = parsed.data.RESEND_API_KEY;
  }
  return { client, from: parsed.data.EMAIL_FROM };
}

export function isEmailConfigured(): boolean {
  return resendConfig() !== null;
}

export type EmailKind = 'lead_notification' | 'lead_auto_reply';

export interface SendEmailOptions {
  kind: EmailKind;
  to: string[];
  content: EmailContent;
  replyTo?: string;
  /** Resend idempotency key, e.g. `lead-notification/<lead id>`. */
  idempotencyKey: string;
}

export type SendEmailOutcome = 'sent' | 'skipped_not_configured' | 'skipped_no_recipients' | 'failed';

export async function sendEmail(options: SendEmailOptions): Promise<SendEmailOutcome> {
  const config = resendConfig();
  if (!config) {
    console.warn(`[email] ${options.kind}: skipped, Resend is not configured`);
    return 'skipped_not_configured';
  }
  if (options.to.length === 0) {
    console.warn(`[email] ${options.kind}: skipped, no recipients configured`);
    return 'skipped_no_recipients';
  }
  try {
    const { error } = await config.client.emails.send(
      {
        from: config.from,
        to: options.to,
        subject: options.content.subject,
        html: options.content.html,
        text: options.content.text,
        ...(options.replyTo ? { replyTo: options.replyTo } : {}),
      },
      { idempotencyKey: options.idempotencyKey },
    );
    if (error) {
      console.error(`[email] ${options.kind}: send failed`, { name: error.name });
      return 'failed';
    }
    return 'sent';
  } catch {
    console.error(`[email] ${options.kind}: send threw`);
    return 'failed';
  }
}
