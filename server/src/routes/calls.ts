import { Router } from 'express';
import { requireAuth } from '../auth.js';

export const callsRouter = Router();
callsRouter.use(requireAuth);

function envList(name: string): string[] {
  return process.env[name]?.split(',').map((s) => s.trim()).filter(Boolean) ?? [];
}

callsRouter.get('/ice-servers', (_req, res) => {
  const stunUrls = envList('STUN_URLS');
  const iceServers: Array<{ urls: string[]; username?: string; credential?: string }> = [
    { urls: stunUrls.length ? stunUrls : ['stun:stun.l.google.com:19302'] },
  ];

  const turnUrls = envList('TURN_URLS');
  if (turnUrls.length) {
    iceServers.push({
      urls: turnUrls,
      username: process.env.TURN_USERNAME,
      credential: process.env.TURN_CREDENTIAL,
    });
  }

  res.json({ iceServers });
});
