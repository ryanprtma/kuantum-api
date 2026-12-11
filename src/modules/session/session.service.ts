import { randomUUID } from 'crypto';
import * as sessionRepo from './session.repository.js';
import * as accessCodeService from '../access-code/access-code.service.js';
import { AppError } from '../../shared/errors.js';
import { sendEmail, type EmailResult } from '../email/email.service.js';
import { interviewInvitationEmail } from '../email/templates.js';
import {
  INTERVIEW_REDIRECT_BASE_URL,
  EXTERNAL_INTERVIEW_REDIRECT_URL_TEMPLATE,
  EXTERNAL_INTERVIEW_INTERNAL_TOKEN,
} from '../../config/env.js';

function defaultQuestionsFromJobTitle(title: string) {
  const t = (title || '').toLowerCase();
  if (t.includes('engineer') || t.includes('developer')) {
    return [
      'Ceritakan keputusan arsitektur kompleks yang baru-baru ini Anda ambil.',
      'Bagaimana Anda menangani perbedaan pendapat dengan stakeholder senior terkait trade-off teknologi?',
      'Ceritakan saat Anda mengoptimalkan sistem legacy untuk skalabilitas.',
    ];
  }
  return [
    'Apa yang memotivasi Anda untuk peran dan perusahaan ini?',
    'Ceritakan proyek yang menantang dan kontribusi Anda.',
    'Bagaimana Anda menentukan prioritas saat tenggat waktu saling bertabrakan?',
  ];
}

function asStr(v: unknown): string | undefined {
  return typeof v === 'string' ? v : undefined;
}

function asNum(v: unknown): number | undefined {
  return typeof v === 'number' && Number.isFinite(v) ? v : undefined;
}

function asBool(v: unknown): boolean | undefined {
  return typeof v === 'boolean' ? v : undefined;
}

function asStrArr(v: unknown): string[] {
  return Array.isArray(v) ? v.map(String) : [];
}

function ensureHttpScheme(url: string): string {
  if (/^https?:\/\//i.test(url)) return url;
  return `https://${url.replace(/^\/+/, '')}`;
}

function buildExternalInterviewUrl(template: string, accessCodeId: string): string {
  const codeId = encodeURIComponent(accessCodeId);
  const internalToken = encodeURIComponent(EXTERNAL_INTERVIEW_INTERNAL_TOKEN || '');
  const preparedTemplate = ensureHttpScheme(template.trim());

  const replaced = preparedTemplate
    .replace(/\{accessCode\}/g, codeId)
    .replace(/\{sessionId\}/g, codeId)
    .replace(/\{internalToken\}/g, internalToken);

  if (replaced !== preparedTemplate) {
    return replaced;
  }

  const [baseUrl, hashFragment] = replaced.split('#', 2);
  const normalizedBase = baseUrl.replace(/[?&]+$/, '');
  const separator = normalizedBase.includes('?') ? '&' : '?';
  return `${normalizedBase}${separator}accesCode=${codeId}${hashFragment ? `#${hashFragment}` : ''}`;
}

const PERSONA_GUIDES: Record<string, string> = {
  'Technical Advisor':
    'PERSONA: Anda adalah Technical Advisor senior. Fokus menggali kedalaman teknis: arsitektur, trade-off, debugging, dan kualitas kerja. Minta contoh konkret dari proyek nyata (angka, skala, tools). Jika jawaban terlalu umum, minta kandidat menjelaskan langkah demi langkah.',
  'Peer Engineer':
    'PERSONA: Anda adalah calon rekan satu tim. Gaya santai tapi tetap profesional (gunakan "Anda"). Fokus pada kolaborasi sehari-hari: review pekerjaan, kerja berpasangan, menangani perbedaan pendapat, dan cara belajar hal baru.',
  'Product Leader':
    'PERSONA: Anda adalah Product Leader. Fokus pada dampak bisnis, prioritisasi, komunikasi dengan stakeholder, dan keputusan berbasis data. Untuk posisi non-teknis, jangan bertanya detail teknis pemrograman.',
};

/**
 * Instruksi default (Bahasa Indonesia) bila recruiter tidak menulis instruksi sendiri.
 * Persona, durasi, probing, dan fokus dari form ikut masuk, karena agent hanya membaca
 * `agent_instruction` + daftar pertanyaan.
 */
export function buildDefaultInstruction(p: {
  title: string;
  companyName: string;
  persona: string;
  minutes: number;
  probing: boolean;
  focus: string[];
}): string {
  const persona =
    PERSONA_GUIDES[p.persona] ?? `PERSONA: Anda adalah interviewer dengan gaya "${p.persona}".`;
  return [
    `Anda adalah AI interviewer profesional untuk posisi ${p.title} di ${p.companyName}.`,
    persona,
    `DURASI: Target wawancara ${p.minutes} menit. Sekitar 3 menit sebelum waktu habis, beri kesempatan kandidat bertanya lalu tutup wawancara.`,
    `PROBING: ${
      p.probing
        ? 'Ajukan maksimal 2 pertanyaan lanjutan per topik bila jawaban kurang spesifik.'
        : 'Jangan ajukan pertanyaan lanjutan kecuali jawaban tidak relevan.'
    }`,
    p.focus.length > 0 ? `FOKUS KOMPETENSI: ${p.focus.join(', ')}` : '',
    'BAHASA: Selalu Bahasa Indonesia.',
    'LARANGAN: Jangan menyebut range gaji perusahaan, jangan menjanjikan hasil seleksi, jangan menanyakan agama, suku, status pernikahan, atau rencana memiliki anak.',
  ]
    .filter(Boolean)
    .join('\n\n');
}

export async function createSession(body: Record<string, unknown>) {
  const {
    jobApplicantId,
    agentInstruction,
    agentPersona,
    interviewLengthMinutes,
    focusAreas,
    dynamicProbing,
    questions,
  } = body;
  if (typeof jobApplicantId !== 'string' || !jobApplicantId) {
    throw new AppError('jobApplicantId is required', 400);
  }

  const existing = await sessionRepo.findSessionIdByJobApplicantId(jobApplicantId);
  if (existing) {
    throw new AppError('Interview session already exists for this application', 409);
  }

  const job = await sessionRepo.findJobApplicantContext(jobApplicantId);
  if (!job) {
    throw new AppError('Application not found', 404);
  }

  const title = asStr(job.title) ?? '';
  const companyName = asStr(job.company_name) ?? '';

  const dq = job.default_questions;
  const defaultQs =
    Array.isArray(dq) && dq.length > 0 ? dq.map(String) : defaultQuestionsFromJobTitle(title);

  const qs =
    Array.isArray(questions) && questions.length > 0 ? questions.map(String) : defaultQs;

  const resolvedPersona =
    (typeof agentPersona === 'string' && agentPersona.trim()
      ? agentPersona.trim()
      : null) ||
    asStr(job.default_agent_persona) ||
    'Technical Advisor';

  const defLen = asNum(job.default_interview_length_minutes);
  const resolvedLength = Number.isFinite(interviewLengthMinutes as number)
    ? (interviewLengthMinutes as number)
    : defLen ?? 30;

  const resolvedFocus =
    Array.isArray(focusAreas) && focusAreas.length > 0
      ? focusAreas.map(String)
      : asStrArr(job.default_focus_areas);

  const resolvedProbing =
    typeof dynamicProbing === 'boolean'
      ? dynamicProbing
      : asBool(job.default_dynamic_probing) ?? true;

  const resolvedInstruction =
    typeof agentInstruction === 'string' && agentInstruction.trim()
      ? agentInstruction.trim()
      : buildDefaultInstruction({
          title,
          companyName,
          persona: resolvedPersona,
          minutes: resolvedLength,
          probing: resolvedProbing,
          focus: resolvedFocus.length > 0 ? resolvedFocus : asStrArr(job.requirements),
        });

  const candidateId = randomUUID();
  const interviewId = randomUUID();
  const token = randomUUID();
  const session = await sessionRepo.insertSession({
    jobApplicantId,
    candidateId,
    interviewId,
    token,
    agentInstruction: resolvedInstruction,
    agentPersona: resolvedPersona,
    interviewLengthMinutes: resolvedLength,
    focusAreasJson: JSON.stringify(resolvedFocus),
    dynamicProbing: resolvedProbing,
    questionsJson: JSON.stringify(qs),
  });

  const s = session as { id: string };
  const interviewUrl = `${INTERVIEW_REDIRECT_BASE_URL}/interview/${s.id}`;

  const accessCode = await accessCodeService.getOrCreateAccessCodeForSession(s.id);

  let externalInterviewUrl: string | null = null;
  if (EXTERNAL_INTERVIEW_REDIRECT_URL_TEMPLATE) {
    externalInterviewUrl = buildExternalInterviewUrl(EXTERNAL_INTERVIEW_REDIRECT_URL_TEMPLATE, accessCode.id);
  }

  const invitationEmail =
    body.sendEmail === false ? null : await sendInvitationEmailSafe(s.id, { reminder: false });

  return { ...session, interviewUrl, externalInterviewUrl, accessCode, invitationEmail };
}

/** Kirim (ulang) email undangan interview ke kandidat sesi ini. */
export async function sendInvitationEmail(
  sessionId: string,
  opts: { reminder?: boolean } = {},
): Promise<EmailResult & { to: string; accessCode: string; interviewUrl: string | null }> {
  const ctx = await sessionRepo.findInviteContextBySessionId(sessionId);
  if (!ctx) {
    throw new AppError('Session not found', 404);
  }
  const to = String(ctx.candidate_email ?? '').trim();
  if (!to) {
    throw new AppError('Kandidat tidak punya email', 400);
  }
  const urls = await getSessionUrlsForExistingSession(sessionId);
  const interviewUrl = urls.externalInterviewUrl ?? urls.interviewUrl;
  const expires = ctx.expires_at ? new Date(String(ctx.expires_at)) : null;
  const mail = interviewInvitationEmail({
    candidateName: String(ctx.candidate_name ?? ''),
    jobTitle: String(ctx.job_title ?? ''),
    companyName: String(ctx.company_name ?? ''),
    interviewUrl,
    accessCode: urls.accessCode.id,
    expiresAt: expires && !Number.isNaN(expires.getTime()) ? expires : null,
    lengthMinutes: Number(ctx.interview_length_minutes) || 30,
    reminder: opts.reminder,
  });
  const result = await sendEmail({
    to: { email: to, name: ctx.candidate_name ? String(ctx.candidate_name) : null },
    ...mail,
  });
  return { ...result, to, accessCode: urls.accessCode.id, interviewUrl };
}

async function sendInvitationEmailSafe(sessionId: string, opts: { reminder?: boolean }) {
  try {
    return await sendInvitationEmail(sessionId, opts);
  } catch (err) {
    return { sent: false, provider: 'log' as const, error: (err as Error).message };
  }
}

export async function getSessionUrlsForExistingSession(sessionId: string) {
  const accessCode = await accessCodeService.getOrCreateAccessCodeForSession(sessionId);
  const interviewUrl = `${INTERVIEW_REDIRECT_BASE_URL}/interview/${sessionId}`;
  let externalInterviewUrl: string | null = null;
  if (EXTERNAL_INTERVIEW_REDIRECT_URL_TEMPLATE) {
    externalInterviewUrl = buildExternalInterviewUrl(EXTERNAL_INTERVIEW_REDIRECT_URL_TEMPLATE, accessCode.id);
  }
  return { interviewUrl, externalInterviewUrl, accessCode };
}

export async function listSessions() {
  return sessionRepo.listWithJobAndCompany();
}
