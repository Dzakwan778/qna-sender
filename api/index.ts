import express, { type Request, type Response } from 'express';
import { createClient } from '@supabase/supabase-js';

const MAX_SENDER_LENGTH = 50;
const MAX_MESSAGE_LENGTH = 1000;
const RATE_LIMIT_WINDOW_MS = 60_000;
const RATE_LIMIT_MAX_REQUESTS = 10;

interface RateLimitEntry {
  count: number;
  resetAt: number;
}

const rateLimitStore = new Map<string, RateLimitEntry>();

function getClientIp(req: Request): string {
  const forwarded = req.headers['x-forwarded-for'];
  if (typeof forwarded === 'string' && forwarded.trim().length > 0) {
    return forwarded.split(',')[0].trim();
  }
  return req.ip || req.socket.remoteAddress || 'unknown';
}

function isRateLimited(ip: string): boolean {
  const now = Date.now();
  if (rateLimitStore.size > 200) {
    for (const [key, value] of rateLimitStore.entries()) {
      if (now > value.resetAt) {
        rateLimitStore.delete(key);
      }
    }
  }

  const existing = rateLimitStore.get(ip);
  if (!existing || now > existing.resetAt) {
    rateLimitStore.set(ip, { count: 1, resetAt: now + RATE_LIMIT_WINDOW_MS });
    return false;
  }

  if (existing.count >= RATE_LIMIT_MAX_REQUESTS) {
    return true;
  }

  existing.count += 1;
  return false;
}

function getSupabaseCredentials(): { url: string; anonKey: string } | null {
  const url = (
    process.env.SUPABASE_URL ||
    process.env.NEXT_PUBLIC_SUPABASE_URL ||
    ''
  ).trim();
  const anonKey = (
    process.env.SUPABASE_ANON_KEY ||
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ||
    ''
  ).trim();

  if (!url || !anonKey) {
    return null;
  }

  try {
    const parsed = new URL(url);
    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
      return null;
    }
  } catch {
    return null;
  }

  return { url, anonKey };
}

const app = express();
app.set('trust proxy', 1);
app.use(express.json({ limit: '16kb' }));

const router = express.Router();

router.get('/config', (_req: Request, res: Response) => {
  const ownerName = (process.env.OWNER_DISPLAY_NAME || '').trim();
  res.json({ ownerName });
});

router.post('/messages', async (req: Request, res: Response) => {
  const clientIp = getClientIp(req);
  if (isRateLimited(clientIp)) {
    res.status(429).json({
      error: 'Terlalu banyak pengiriman dalam waktu singkat. Coba lagi dalam satu menit.',
    });
    return;
  }

  const body = req.body as Record<string, unknown> | undefined;
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    res.status(400).json({ error: 'Format permintaan tidak valid.' });
    return;
  }

  const rawMessage = body.message;
  const rawSender = body.senderName;

  if (typeof rawMessage !== 'string') {
    res.status(400).json({ error: 'Pesan wajib diisi berupa teks.' });
    return;
  }

  const trimmedMessage = rawMessage.trim();
  if (trimmedMessage.length === 0) {
    res.status(400).json({ error: 'Isi pesan tidak boleh kosong.' });
    return;
  }

  if (trimmedMessage.length > MAX_MESSAGE_LENGTH) {
    res.status(400).json({
      error: `Pesan maksimal ${MAX_MESSAGE_LENGTH} karakter.`,
    });
    return;
  }

  let normalizedSender = 'Anonim';
  if (rawSender !== undefined && rawSender !== null) {
    if (typeof rawSender !== 'string') {
      res.status(400).json({ error: 'Nama atau inisial harus berupa teks.' });
      return;
    }
    const trimmedSender = rawSender.trim();
    if (trimmedSender.length > MAX_SENDER_LENGTH) {
      res.status(400).json({
        error: `Nama atau inisial maksimal ${MAX_SENDER_LENGTH} karakter.`,
      });
      return;
    }
    if (trimmedSender.length > 0) {
      normalizedSender = trimmedSender;
    }
  }

  const creds = getSupabaseCredentials();
  if (!creds) {
    res.status(503).json({
      error:
        'Koneksi database Supabase belum dikonfigurasi. Tambahkan SUPABASE_URL dan SUPABASE_ANON_KEY pada Environment Variables.',
    });
    return;
  }

  const supabase = createClient(creds.url, creds.anonKey, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
    },
  });

  const { error } = await supabase.from('messages').insert({
    sender_name: normalizedSender,
    message: trimmedMessage,
  });

  if (error) {
    console.error('Supabase insert error:', error.code || error.message);
    res.status(500).json({
      error: 'Pesan gagal dikirim ke database. Pastikan tabel dan policy RLS sudah aktif.',
    });
    return;
  }

  res.status(201).json({
    ok: true,
    senderName: normalizedSender,
  });
});

app.use('/api', router);
app.use('/', router);

export default app;