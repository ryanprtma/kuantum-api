import { createHash } from 'crypto';
import { pool } from '../../config/database.js';
import {
  DEMO_CANDIDATE_EMAIL,
  DEMO_DATA_ENABLED,
  DEMO_RECRUITER_EMAIL,
  HR_AI_ANALYZER_BASE_URL,
} from '../../config/env.js';
import { buildDefaultInstruction } from '../session/session.service.js';
import { buildSimplePdf } from './pdf.js';
import {
  DEMO_APPLICATIONS,
  DEMO_COMPANIES,
  DEMO_JOBS,
  DEMO_USERS,
  type DemoApplication,
  type DemoJob,
} from './demo.data.js';

/** Tanggal & status demo di-reset paling sering sekali per jendela ini (kecuali saat server start). */
const REFRESH_EVERY_MS = 12 * 60 * 60 * 1000;
const ANALYZER_TIMEOUT_MS = 15_000;
const HOUR = 60 * 60 * 1000;

export function isDemoEmail(email: string | null | undefined): boolean {
  const e = String(email || '').trim().toLowerCase();
  return e === DEMO_RECRUITER_EMAIL || e === DEMO_CANDIDATE_EMAIL;
}

/** UUID deterministik dari sebuah kunci, supaya data demo stabil antar restart. */
function demoUuid(key: string): string {
  const h = createHash('sha1').update(`kuantum-demo:${key}`).digest('hex');
  return `${h.slice(0, 8)}-${h.slice(8, 12)}-5${h.slice(13, 16)}-a${h.slice(17, 20)}-${h.slice(20, 32)}`;
}

/** Kode akses 11 karakter (alfabet sama dengan kode asli), deterministik per sesi demo. */
function demoAccessCode(key: string): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  const bytes = createHash('sha256').update(`kuantum-demo-code:${key}`).digest();
  let out = '';
  for (let i = 0; i < 11; i += 1) out += chars[bytes[i] % chars.length];
  return out;
}

function demoSessionCode(key: string): string {
  const chars = '0123456789abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ';
  const bytes = createHash('sha256').update(`kuantum-demo-scode:${key}`).digest();
  let out = '';
  for (let i = 0; i < 10; i += 1) out += chars[bytes[i] % chars.length];
  return out;
}

function analysisRecord(app: DemoApplication) {
  const s = app.session!;
  const score = s.score ?? 0;
  const around = (d: number) => Math.max(40, Math.min(99, score + d));
  return {
    summary: s.summary,
    overallScore: score,
    suggestedScore: score,
    sentiment: score >= 80 ? 'positive' : 'neutral',
    topics: s.strengths ?? [],
    competencies: {
      technicalDepth: around(2),
      systemDesign: around(-3),
      problemSolving: around(1),
      communication: around(3),
      teamFit: around(-1),
      leadership: around(-6),
    },
    cultureLabel: score >= 85 ? 'Exceptional' : score >= 75 ? 'Strong' : 'Moderate',
    cultureFit: around(0),
    keyMoments: (s.transcript ?? [])
      .filter(([role]) => role === 'user')
      .slice(1, 3)
      .map(([, text], i) => ({ quote: text.slice(0, 180), topic: s.strengths?.[i] ?? 'Jawaban kunci', signal: 'positive' })),
    growthPrediction: score >= 85 ? 'Siap berkontribusi penuh dalam 1-2 bulan.' : 'Butuh pendampingan 3-6 bulan.',
    redFlags: s.redFlags,
  };
}

function transcriptText(app: DemoApplication): string {
  return (app.session?.transcript ?? [])
    .map(([role, text]) => `${role === 'assistant' ? 'Interviewer' : 'Kandidat'}: ${text}`)
    .join('\n');
}

let lastRefreshAt = 0;
let running: Promise<void> | null = null;

/**
 * Pastikan akun & data demo ada. `refresh` mengembalikan status/tanggal undangan ke
 * skenario awal dengan tanggal relatif terhadap sekarang (undangan kandidat demo selalu "terbaru").
 */
export async function ensureDemoData(opts: { force?: boolean } = {}): Promise<void> {
  if (!DEMO_DATA_ENABLED) return;
  if (running) return running;
  const refresh = opts.force === true || Date.now() - lastRefreshAt > REFRESH_EVERY_MS;
  running = upsertDemoData(refresh)
    .then(() => {
      if (refresh) lastRefreshAt = Date.now();
    })
    .finally(() => {
      running = null;
    });
  return running;
}

async function upsertDemoData(refresh: boolean): Promise<void> {
  const client = await pool.connect();
  const now = Date.now();
  const at = (hoursFromNow: number) => new Date(now + hoursFromNow * HOUR).toISOString();
  try {
    await client.query('BEGIN');
    await client.query(`SELECT pg_advisory_xact_lock(hashtext('kuantum-demo-data'))`);

    const userIds = new Map<string, string>();
    for (const u of DEMO_USERS) {
      const { rows } = await client.query<{ id: string }>(
        `INSERT INTO users (id, email, name, role, industry_preference)
         VALUES ($1::uuid, $2, $3, $4::user_role, 'Technology')
         ON CONFLICT (email) DO UPDATE SET name = EXCLUDED.name, role = EXCLUDED.role
         RETURNING id::text AS id`,
        [demoUuid(`user:${u.key}`), u.email, u.name, u.role],
      );
      userIds.set(u.key, rows[0].id);
    }

    const companyIds = new Map<string, string>();
    for (const c of DEMO_COMPANIES) {
      const id = demoUuid(`company:${c.key}`);
      await client.query(
        `INSERT INTO companies (id, name, industry) VALUES ($1::uuid, $2, $3)
         ON CONFLICT (id) DO UPDATE SET name = EXCLUDED.name, industry = EXCLUDED.industry`,
        [id, c.name, c.industry],
      );
      companyIds.set(c.key, id);
    }

    const jobs = new Map<string, DemoJob & { id: string; companyName: string }>();
    for (const j of DEMO_JOBS) {
      const id = demoUuid(`job:${j.key}`);
      await client.query(
        `INSERT INTO jobs (id, company_id, title, department, employment_type, description, requirements,
                           evaluation_weights, priority, default_agent_persona, default_interview_length_minutes,
                           default_focus_areas, default_dynamic_probing, default_questions)
         VALUES ($1::uuid, $2::uuid, $3, $4, $5, $6, $7::jsonb, $8::jsonb, $9, $10, $11, $12::jsonb, true, $13::jsonb)
         ON CONFLICT (id) DO UPDATE SET
           company_id = EXCLUDED.company_id, title = EXCLUDED.title, department = EXCLUDED.department,
           employment_type = EXCLUDED.employment_type, description = EXCLUDED.description,
           requirements = EXCLUDED.requirements, evaluation_weights = EXCLUDED.evaluation_weights,
           priority = EXCLUDED.priority, default_agent_persona = EXCLUDED.default_agent_persona,
           default_interview_length_minutes = EXCLUDED.default_interview_length_minutes,
           default_focus_areas = EXCLUDED.default_focus_areas, default_questions = EXCLUDED.default_questions`,
        [
          id,
          companyIds.get(j.company),
          j.title,
          j.department,
          j.employmentType,
          j.description,
          JSON.stringify(j.requirements),
          JSON.stringify(j.weights),
          j.priority,
          j.persona,
          j.minutes,
          JSON.stringify(j.requirements),
          JSON.stringify(j.questions),
        ],
      );
      const companyName = DEMO_COMPANIES.find((c) => c.key === j.company)?.name ?? '';
      jobs.set(j.key, { ...j, id, companyName });
    }

    for (const app of DEMO_APPLICATIONS) {
      const job = jobs.get(app.job)!;
      const userId = userIds.get(app.user)!;
      const user = DEMO_USERS.find((u) => u.key === app.user)!;
      const { rows: appRows } = await client.query<{ id: string }>(
        `INSERT INTO job_applicants (id, job_id, user_id, created_at)
         VALUES ($1::uuid, $2::uuid, $3::uuid, $4::timestamptz)
         ON CONFLICT (job_id, user_id) DO UPDATE
           SET created_at = CASE WHEN $5::boolean THEN EXCLUDED.created_at ELSE job_applicants.created_at END
         RETURNING id::text AS id`,
        [demoUuid(`application:${app.key}`), job.id, userId, at(-app.appliedHoursAgo), refresh],
      );
      const applicationId = appRows[0].id;

      if (!app.session) {
        // Lamaran tanpa sesi: hapus sesi yang dibuat saat demo sebelumnya supaya skenario bisa diulang.
        if (refresh) {
          await client.query(`DELETE FROM interview_sessions WHERE job_applicant_id = $1::uuid`, [applicationId]);
        }
        continue;
      }

      const s = app.session;
      const instruction = buildDefaultInstruction({
        title: job.title,
        companyName: job.companyName,
        persona: job.persona,
        minutes: job.minutes,
        probing: true,
        focus: job.requirements,
      });
      const { rows: sRows } = await client.query<{ id: string; token: string }>(
        `INSERT INTO interview_sessions (id, job_applicant_id, candidate_id, interview_id, token, agent_instruction,
                                         agent_persona, interview_length_minutes, focus_areas, dynamic_probing,
                                         questions, status, expires_at, overall_score, created_at)
         VALUES ($1::uuid, $2::uuid, $3::uuid, $4::uuid, $5::uuid, $6, $7, $8, $9::jsonb, true, $10::jsonb,
                 $11, $12::timestamptz, $13, $14::timestamptz)
         ON CONFLICT (job_applicant_id) DO UPDATE SET
           agent_instruction = EXCLUDED.agent_instruction,
           agent_persona = EXCLUDED.agent_persona,
           interview_length_minutes = EXCLUDED.interview_length_minutes,
           focus_areas = EXCLUDED.focus_areas,
           questions = EXCLUDED.questions,
           status = CASE WHEN $15::boolean THEN EXCLUDED.status ELSE interview_sessions.status END,
           expires_at = CASE WHEN $15::boolean THEN EXCLUDED.expires_at ELSE interview_sessions.expires_at END,
           overall_score = CASE WHEN $15::boolean THEN EXCLUDED.overall_score ELSE interview_sessions.overall_score END,
           created_at = CASE WHEN $15::boolean THEN EXCLUDED.created_at ELSE interview_sessions.created_at END
         RETURNING id::text AS id, token::text AS token`,
        [
          demoUuid(`session:${app.key}`),
          applicationId,
          demoUuid(`candidate:${app.key}`),
          demoUuid(`interview:${app.key}`),
          demoUuid(`token:${app.key}`),
          instruction,
          job.persona,
          job.minutes,
          JSON.stringify(job.requirements),
          JSON.stringify(job.questions),
          s.status,
          at(s.expiresInHours),
          s.status === 'completed' ? (s.score ?? null) : null,
          at(-s.invitedHoursAgo),
          refresh,
        ],
      );
      const sessionId = sRows[0].id;

      await client.query(
        `INSERT INTO access_codes (id, session_code, session_id, token, name, valid, expires_at, created_at)
         VALUES ($1, $2, $3::uuid, $4::uuid, $5, true, $6::timestamptz, $7::timestamptz)
         ON CONFLICT (session_id) DO UPDATE SET
           name = EXCLUDED.name,
           valid = true,
           expires_at = CASE WHEN $8::boolean THEN EXCLUDED.expires_at ELSE access_codes.expires_at END,
           created_at = CASE WHEN $8::boolean THEN EXCLUDED.created_at ELSE access_codes.created_at END`,
        [
          demoAccessCode(app.key),
          demoSessionCode(app.key),
          sessionId,
          sRows[0].token,
          user.name,
          at(s.expiresInHours),
          at(-s.invitedHoursAgo),
          refresh,
        ],
      );

      if (s.status === 'completed' && s.transcript) {
        await client.query(
          `INSERT INTO transcriptions (id, session_id, transcript_text, segments, meta, ai_analysis, created_at)
           VALUES ($1::uuid, $2::uuid, $3, $4::jsonb, $5::jsonb, $6, $7::timestamptz)
           ON CONFLICT (id) DO UPDATE SET session_id = EXCLUDED.session_id, transcript_text = EXCLUDED.transcript_text,
             segments = EXCLUDED.segments, ai_analysis = EXCLUDED.ai_analysis,
             created_at = CASE WHEN $8::boolean THEN EXCLUDED.created_at ELSE transcriptions.created_at END`,
          [
            demoUuid(`transcription:${app.key}`),
            sessionId,
            transcriptText(app),
            JSON.stringify(s.transcript.map(([role, text]) => ({ role, text }))),
            JSON.stringify({ source: 'kuantum-demo' }),
            JSON.stringify(analysisRecord(app)),
            at(-s.invitedHoursAgo + 1),
            refresh,
          ],
        );
      }
    }

    await client.query('COMMIT');
    console.log(`[demo] data demo siap${refresh ? ' (tanggal & status di-reset)' : ''}`);
  } catch (err) {
    await client.query('ROLLBACK').catch(() => undefined);
    throw err;
  } finally {
    client.release();
  }
}

async function analyzerGet(path: string) {
  const res = await fetch(`${HR_AI_ANALYZER_BASE_URL}${path}`, { signal: AbortSignal.timeout(ANALYZER_TIMEOUT_MS) });
  const body = (await res.json().catch(() => ({}))) as Record<string, unknown>;
  return { status: res.status, body };
}

async function analyzerPost(path: string, body: BodyInit, headers: Record<string, string> = {}) {
  const res = await fetch(`${HR_AI_ANALYZER_BASE_URL}${path}`, {
    method: 'POST',
    body,
    headers,
    signal: AbortSignal.timeout(ANALYZER_TIMEOUT_MS),
  });
  if (!res.ok) throw new Error(`${path} → HTTP ${res.status}`);
}

/**
 * Isi hasil analyzer (screening CV + analisis interview) untuk data demo, sekali saja per lamaran.
 * Dijalankan di background; memakai kuota Groq hanya untuk lamaran yang belum punya hasil.
 */
export async function ensureDemoAnalyzerResults(): Promise<void> {
  if (!DEMO_DATA_ENABLED) return;
  const { rows } = await pool.query<{ key_email: string; job_id: string; application_id: string }>(
    `SELECT u.email AS key_email, a.job_id::text AS job_id, a.id::text AS application_id
     FROM job_applicants a JOIN users u ON u.id = a.user_id
     WHERE a.job_id = ANY($1::uuid[])`,
    [DEMO_JOBS.map((j) => demoUuid(`job:${j.key}`))],
  );
  let posted = 0;
  for (const app of DEMO_APPLICATIONS) {
    const user = DEMO_USERS.find((u) => u.key === app.user)!;
    const job = DEMO_JOBS.find((j) => j.key === app.job)!;
    const jobId = demoUuid(`job:${job.key}`);
    const row = rows.find((r) => r.key_email === user.email && r.job_id === jobId);
    if (!row) continue;
    const applicationId = row.application_id;
    try {
      if (user.cv) {
        const cv = await analyzerGet(`/result/cv-employer/${encodeURIComponent(applicationId)}`);
        if (cv.status === 404) {
          const fd = new FormData();
          fd.append('applicationId', applicationId);
          fd.append('jobId', jobId);
          fd.append('jobTitle', job.title);
          fd.append('jobRequirements', job.requirements.join(', '));
          fd.append('jobIndustry', DEMO_COMPANIES.find((c) => c.key === job.company)?.industry ?? 'Technology');
          const pdf = buildSimplePdf(user.cv);
          fd.append('cvFile', new Blob([new Uint8Array(pdf)], { type: 'application/pdf' }), `cv-${user.key}.pdf`);
          await analyzerPost('/analyze-cv-employer', fd);
          posted += 1;
        }
      }
      if (app.session?.status === 'completed' && app.session.transcript) {
        const iv = await analyzerGet(`/result/interview/${encodeURIComponent(applicationId)}`);
        if (iv.status === 404) {
          const base = Date.now() - app.session.invitedHoursAgo * HOUR;
          const payload = {
            applicationId,
            jobId,
            roomName: `demo-${app.key}`,
            roomSid: `RM_demo_${app.key}`,
            endedAt: new Date(base + 30 * 60 * 1000).toISOString(),
            transcript: app.session.transcript.map(([role, text], i) => ({
              role,
              text,
              createdAt: Math.floor(base / 1000) + i * 45,
            })),
          };
          await analyzerPost('/analyze-interview', JSON.stringify(payload), { 'Content-Type': 'application/json' });
          posted += 1;
        }
      }
    } catch (err) {
      console.warn(`[demo] analyzer untuk ${app.key} gagal: ${(err as Error).message}`);
    }
  }
  if (posted > 0) console.log(`[demo] ${posted} analisis demo dikirim ke analyzer`);
}

/** Dipanggil saat server start: siapkan data demo tanpa menahan startup. */
export function scheduleDemoBootstrap(): void {
  if (!DEMO_DATA_ENABLED) return;
  setTimeout(() => {
    ensureDemoData({ force: true })
      .then(() => ensureDemoAnalyzerResults())
      .catch((err) => console.error('[demo] gagal menyiapkan data demo:', (err as Error).message));
  }, 2_000);
}
