function esc(s: string): string {
  return s
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function formatDateId(d: Date): string {
  return d.toLocaleString('id-ID', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    timeZone: 'Asia/Jakarta',
  });
}

export type InvitationEmailInput = {
  candidateName: string;
  jobTitle: string;
  companyName: string;
  interviewUrl: string | null;
  accessCode: string;
  expiresAt: Date | null;
  lengthMinutes: number;
  reminder?: boolean;
};

export function interviewInvitationEmail(input: InvitationEmailInput) {
  const name = input.candidateName || 'Kandidat';
  const prefix = input.reminder ? 'Pengingat: ' : '';
  const subject = `${prefix}Undangan Interview AI – ${input.jobTitle} di ${input.companyName}`;
  const expiry = input.expiresAt ? formatDateId(input.expiresAt) + ' WIB' : null;

  const text = [
    `Halo ${name},`,
    '',
    `${input.reminder ? 'Ini pengingat bahwa Anda' : 'Anda'} diundang mengikuti interview AI untuk posisi ${input.jobTitle} di ${input.companyName}.`,
    `Durasi sekitar ${input.lengthMinutes} menit, dalam Bahasa Indonesia, lewat browser (izinkan akses mikrofon).`,
    '',
    input.interviewUrl ? `Mulai interview: ${input.interviewUrl}` : '',
    `Kode akses: ${input.accessCode}`,
    expiry ? `Berlaku sampai: ${expiry}` : '',
    '',
    'Tips: cari tempat yang tenang dan gunakan headset bila ada.',
    '',
    'Salam,',
    'Tim Rekrutmen via Kuantum AI',
  ]
    .filter((l, i, a) => !(l === '' && a[i - 1] === ''))
    .join('\n');

  const button = input.interviewUrl
    ? `<p style="margin:28px 0"><a href="${esc(input.interviewUrl)}" style="background:#2563eb;color:#fff;text-decoration:none;padding:14px 28px;border-radius:12px;font-weight:700;display:inline-block">Mulai Interview</a></p>`
    : '';

  const html = `<!doctype html><html><body style="margin:0;background:#f4f6fb;font-family:Arial,Helvetica,sans-serif;color:#1f2937">
<div style="max-width:560px;margin:0 auto;padding:32px 20px">
<div style="background:#fff;border-radius:20px;padding:32px;border:1px solid #e5e7eb">
<p style="font-size:12px;font-weight:700;letter-spacing:2px;color:#2563eb;margin:0 0 16px">KUANTUM AI</p>
<h1 style="font-size:22px;margin:0 0 16px">${input.reminder ? 'Pengingat undangan interview' : 'Undangan interview AI'}</h1>
<p>Halo <strong>${esc(name)}</strong>,</p>
<p>${input.reminder ? 'Ini pengingat bahwa Anda' : 'Anda'} diundang mengikuti interview AI untuk posisi <strong>${esc(input.jobTitle)}</strong> di <strong>${esc(input.companyName)}</strong>.</p>
<p>Durasi sekitar ${input.lengthMinutes} menit, dalam Bahasa Indonesia, langsung dari browser. Izinkan akses mikrofon saat diminta.</p>
${button}
<table style="width:100%;background:#f9fafb;border-radius:12px;padding:16px;font-size:14px">
<tr><td style="color:#6b7280;padding:4px 0">Kode akses</td><td style="font-weight:700;font-family:monospace;font-size:16px;text-align:right">${esc(input.accessCode)}</td></tr>
${expiry ? `<tr><td style="color:#6b7280;padding:4px 0">Berlaku sampai</td><td style="text-align:right">${esc(expiry)}</td></tr>` : ''}
</table>
<p style="font-size:13px;color:#6b7280;margin-top:24px">Tips: cari tempat yang tenang dan gunakan headset bila ada. Jika tombol tidak berfungsi, salin link ini ke browser:<br>${input.interviewUrl ? esc(input.interviewUrl) : '-'}</p>
</div>
<p style="font-size:11px;color:#9ca3af;text-align:center;margin-top:16px">Email ini dikirim otomatis oleh Kuantum AI atas nama tim rekrutmen.</p>
</div></body></html>`;

  return { subject, html, text };
}
