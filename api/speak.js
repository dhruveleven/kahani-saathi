// Vercel serverless function: POST /api/speak (streams Shishupaal's voice as raw PCM)
import { handleSpeak, clientIp } from '../server/turn.js';

export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'method' });
  let body = req.body;
  if (typeof body === 'string') {
    try { body = JSON.parse(body); } catch { body = null; }
  }
  await handleSpeak(body, clientIp(req.headers), res);
}
