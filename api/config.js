// Vercel serverless function: GET /api/config
import { config } from '../server/turn.js';

export default function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  return res.status(200).json(config());
}
