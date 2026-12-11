import dotenv from 'dotenv';

dotenv.config();

export const PORT = Number(process.env.PORT) || 3001;

function stripTrailingSlash(url: string): string {
  return url.replace(/\/$/, '');
}

const defaultPublicApp = 'http://localhost:5173';

/** URL publik app (link undangan, dll.) */
export const PUBLIC_APP_BASE_URL = stripTrailingSlash(process.env.PUBLIC_APP_BASE_URL || defaultPublicApp);

/**
 * Base URL untuk halaman wawancara agent (`/interview/:token`) dan redirect 302.
 * Diisi lewat env `INTERVIEW_REDIRECT_BASE_URL`; jika kosong, mengikuti `PUBLIC_APP_BASE_URL`.
 */
export const INTERVIEW_REDIRECT_BASE_URL = stripTrailingSlash(
  process.env.INTERVIEW_REDIRECT_BASE_URL || process.env.PUBLIC_APP_BASE_URL || defaultPublicApp
);

export const EXTERNAL_TRANSCRIPTION_URL_TEMPLATE = (process.env.EXTERNAL_TRANSCRIPTION_URL_TEMPLATE || '').trim();

export const EXTERNAL_TRANSCRIPTION_API_KEY = (process.env.EXTERNAL_TRANSCRIPTION_API_KEY || '').trim();

/**
 * External interview redirect
 * - Dipakai untuk mengalihkan session/interview ke provider eksternal.
 * - Jika template kosong, aplikasi tetap redirect ke halaman internal `/interview/:id`.
 * - Template bisa memakai placeholder:
 *   - {sessionId}
 *   - {internalToken}
 */
export const EXTERNAL_INTERVIEW_REDIRECT_URL_TEMPLATE = (
  process.env.EXTERNAL_INTERVIEW_REDIRECT_URL_TEMPLATE || ''
).trim();

/** Token internal untuk sistem eksternal agar bisa akses endpoint recruiter/redirect. */
export const EXTERNAL_INTERVIEW_INTERNAL_TOKEN = (
  process.env.EXTERNAL_INTERVIEW_INTERNAL_TOKEN || ''
).trim();

/** Base URL HR AI Analyzer (Railway) — `GET /result/recommend-jobs/:applicationId`, dll. */
export const HR_AI_ANALYZER_BASE_URL = stripTrailingSlash(
  (process.env.HR_AI_ANALYZER_BASE_URL || 'https://hrisaianalyzer-production.up.railway.app').trim(),
);

/**
 * Email keluar (undangan interview).
 * Railway Free/Hobby memblokir SMTP, jadi pengiriman lewat HTTP API.
 * Provider dipilih otomatis: Brevo bila BREVO_API_KEY ada, lalu Resend bila RESEND_API_KEY ada,
 * selain itu email hanya dicatat ke log (tidak terkirim). Paksa lewat EMAIL_PROVIDER=brevo|resend|log.
 */
export const BREVO_API_KEY = (process.env.BREVO_API_KEY || '').trim();
export const RESEND_API_KEY = (process.env.RESEND_API_KEY || '').trim();
export const EMAIL_PROVIDER = ((process.env.EMAIL_PROVIDER || '').trim().toLowerCase() ||
  (BREVO_API_KEY ? 'brevo' : RESEND_API_KEY ? 'resend' : 'log')) as 'brevo' | 'resend' | 'log';
export const EMAIL_FROM_ADDRESS = (process.env.EMAIL_FROM_ADDRESS || '').trim();
export const EMAIL_FROM_NAME = (process.env.EMAIL_FROM_NAME || 'Kuantum AI').trim();

/** Akun demo yang datanya dibuat ulang otomatis (tanggal undangan relatif terhadap hari ini). */
export const DEMO_RECRUITER_EMAIL = 'kuantum-hr-demo@yopmail.com';
export const DEMO_CANDIDATE_EMAIL = 'kuantum-candidate-demo@yopmail.com';
export const DEMO_DATA_ENABLED = (process.env.DEMO_DATA_ENABLED || 'true').trim().toLowerCase() !== 'false';

export function externalTranscriptionHeaders(): Record<string, string> {
  const raw = process.env.EXTERNAL_TRANSCRIPTION_HEADERS_JSON;
  if (!raw) return {};
  try {
    return JSON.parse(raw) as Record<string, string>;
  } catch {
    return {};
  }
}
