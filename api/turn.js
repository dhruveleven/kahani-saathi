// Vercel serverless function: POST /api/turn
import { handleTurn, clientIp } from '../server/turn.js';

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  if (req.method !== 'POST') return res.status(405).json({ error: 'method' });
  let body = req.body;
  if (typeof body === 'string') {
    try { body = JSON.parse(body); } catch { body = null; }
  }
  const out = await handleTurn(body, clientIp(req.headers));
  return res.status(out.status).json(out.body);
}
