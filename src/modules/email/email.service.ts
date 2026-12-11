import {
  BREVO_API_KEY,
  EMAIL_FROM_ADDRESS,
  EMAIL_FROM_NAME,
  EMAIL_PROVIDER,
  RESEND_API_KEY,
} from '../../config/env.js';

export type EmailMessage = {
  to: { email: string; name?: string | null };
  subject: string;
  html: string;
  text: string;
};

export type EmailResult = {
  sent: boolean;
  provider: 'brevo' | 'resend' | 'log';
  messageId?: string;
  error?: string;
};

const TIMEOUT_MS = 10_000;

async function postJson(url: string, headers: Record<string, string>, body: unknown) {
  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Accept: 'application/json', ...headers },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(TIMEOUT_MS),
  });
  const data = (await res.json().catch(() => ({}))) as Record<string, unknown>;
  return { ok: res.ok, status: res.status, data };
}

function providerError(status: number, data: Record<string, unknown>): string {
  const msg = data.message ?? data.error ?? data.name;
  return `HTTP ${status}${msg ? `: ${String(msg)}` : ''}`;
}

/** Kirim satu email. Tidak pernah melempar error: hasilnya dilaporkan lewat `sent`/`error`. */
export async function sendEmail(msg: EmailMessage): Promise<EmailResult> {
  const provider = EMAIL_PROVIDER;

  if (provider === 'log' || !EMAIL_FROM_ADDRESS) {
    console.log(
      `[email:${provider}] tidak dikirim${EMAIL_FROM_ADDRESS ? '' : ' (EMAIL_FROM_ADDRESS kosong)'} → ${msg.to.email} | ${msg.subject}`,
    );
    return {
      sent: false,
      provider: 'log',
      error: EMAIL_FROM_ADDRESS
        ? 'Email provider belum dikonfigurasi (BREVO_API_KEY / RESEND_API_KEY)'
        : 'EMAIL_FROM_ADDRESS belum diisi',
    };
  }

  try {
    if (provider === 'brevo') {
      if (!BREVO_API_KEY) return { sent: false, provider, error: 'BREVO_API_KEY kosong' };
      const r = await postJson(
        'https://api.brevo.com/v3/smtp/email',
        { 'api-key': BREVO_API_KEY },
        {
          sender: { email: EMAIL_FROM_ADDRESS, name: EMAIL_FROM_NAME },
          to: [{ email: msg.to.email, ...(msg.to.name ? { name: msg.to.name } : {}) }],
          subject: msg.subject,
          htmlContent: msg.html,
          textContent: msg.text,
        },
      );
      if (!r.ok) return { sent: false, provider, error: providerError(r.status, r.data) };
      return { sent: true, provider, messageId: String(r.data.messageId ?? '') };
    }

    if (provider === 'resend') {
      if (!RESEND_API_KEY) return { sent: false, provider, error: 'RESEND_API_KEY kosong' };
      const r = await postJson(
        'https://api.resend.com/emails',
        { Authorization: `Bearer ${RESEND_API_KEY}` },
        {
          from: `${EMAIL_FROM_NAME} <${EMAIL_FROM_ADDRESS}>`,
          to: [msg.to.email],
          subject: msg.subject,
          html: msg.html,
          text: msg.text,
        },
      );
      if (!r.ok) return { sent: false, provider, error: providerError(r.status, r.data) };
      return { sent: true, provider, messageId: String(r.data.id ?? '') };
    }

    return { sent: false, provider: 'log', error: `EMAIL_PROVIDER tidak dikenal: ${String(provider)}` };
  } catch (err) {
    const e = err as Error;
    console.error(`[email:${provider}] gagal → ${msg.to.email}: ${e.message}`);
    return { sent: false, provider, error: e.name === 'TimeoutError' ? 'Timeout ke provider email' : e.message };
  }
}

export function emailStatus() {
  return {
    provider: EMAIL_FROM_ADDRESS ? EMAIL_PROVIDER : 'log',
    configured: Boolean(EMAIL_FROM_ADDRESS) && EMAIL_PROVIDER !== 'log',
    from: EMAIL_FROM_ADDRESS || null,
  };
}
