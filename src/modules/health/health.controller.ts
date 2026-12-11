import type { Request, Response } from 'express';
import { emailStatus } from '../email/email.service.js';

export function get(_req: Request, res: Response): void {
  res.json({ ok: true, service: 'kuantum-api', email: emailStatus() });
}
