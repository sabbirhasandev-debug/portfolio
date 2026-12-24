import 'dotenv/config';
import express from 'express';
import crypto from 'crypto';
import { neon } from '@neondatabase/serverless';
import { v2 as cloudinary } from 'cloudinary';

const E = process.env;
if (!E.DATABASE_URL || !E.ADMIN_PASSWORD) throw new Error('Set DATABASE_URL and ADMIN_PASSWORD in .env');
const sql = neon(E.DATABASE_URL);
await sql`CREATE TABLE IF NOT EXISTS portfolio (id int PRIMARY KEY, data jsonb NOT NULL)`;

const app = express();
app.use(express.json({ limit: '500kb' }));
app.use(express.static('public', { extensions: ['html'] }));

const hash = s => crypto.createHash('sha256').update(String(s)).digest();
let fails = 0;
setInterval(() => (fails = 0), 15 * 60 * 1000).unref();
function auth(req, res, next) {
  if (fails >= 20) return res.status(429).json({ error: 'Too many tries. Wait 15 minutes.' });
  if (!crypto.timingSafeEqual(hash(req.get('x-password')), hash(E.ADMIN_PASSWORD))) {
    fails++;
    return res.status(401).json({ error: 'Wrong password' });
  }
  next();
}
const wrap = fn => (req, res) => fn(req, res).catch(e => {
  console.error(e);
  res.status(500).json({ error: 'Server error. Check the server log.' });
});

app.get('/api/content', wrap(async (req, res) => {
  const rows = await sql`SELECT data FROM portfolio WHERE id = 1`;
  res.json(rows[0]?.data ?? {});
}));
app.get('/api/check', auth, (req, res) => res.json({ ok: true }));
app.put('/api/content', auth, wrap(async (req, res) => {
  const json = JSON.stringify(req.body);
  await sql`INSERT INTO portfolio (id, data) VALUES (1, ${json}::jsonb)
            ON CONFLICT (id) DO UPDATE SET data = EXCLUDED.data`;
  res.json({ ok: true });
}));
app.post('/api/sign', auth, (req, res) => {
  const params = { folder: 'portfolio', timestamp: Math.round(Date.now() / 1000) };
  res.json({
    ...params,
    signature: cloudinary.utils.api_sign_request(params, E.CLOUDINARY_API_SECRET),
    api_key: E.CLOUDINARY_API_KEY,
    cloud: E.CLOUDINARY_CLOUD_NAME
  });
});
app.listen(E.PORT || 3000, () => console.log('http://localhost:' + (E.PORT || 3000)));
