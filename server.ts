import 'dotenv/config';
import express, { type Request, type Response } from 'express';
import fs from 'fs';
import path from 'path';
import { createServer as createViteServer } from 'vite';
import {
  createCaptchaChallenge,
  requestOtpCode,
  verifyOtpCode,
} from './server/otpService';
import {
  getPaymentEscrowProviders,
  simulateClickEscrowPayment,
  updateSimulatedClickTransaction,
} from './server/paymentAdapter';
import { createSmsProvider } from './server/smsAdapter';

const PORT = Number(process.env.PORT) || 3000;
const IS_PROD = process.env.NODE_ENV === 'production';
const PRIMARY_DOMAIN = (process.env.PRIMARY_DOMAIN || 'chorvalive.uz').toLowerCase();
const ALLOWED_ORIGINS = new Set(
  (process.env.ALLOWED_ORIGINS || `https://${PRIMARY_DOMAIN},https://www.${PRIMARY_DOMAIN}`)
    .split(',')
    .map((o) => o.trim())
    .filter(Boolean)
);

function getClientIp(req: Request): string {
  const forwarded = req.headers['x-forwarded-for'];
  if (typeof forwarded === 'string' && forwarded.length > 0) {
    return forwarded.split(',')[0].trim();
  }
  return req.ip || req.socket.remoteAddress || 'unknown';
}

function verifySameOriginOrHeader(req: Request): boolean {
  const origin = req.headers.origin;
  if (origin && ALLOWED_ORIGINS.has(origin)) {
    return true;
  }
  if (req.headers['x-requested-with'] === 'MOLBOZOR') {
    return true;
  }
  const host = (req.headers['x-forwarded-host'] || req.headers.host || '').toString();
  if (!origin || !host) return true;
  try {
    return new URL(origin).host === host;
  } catch {
    return false;
  }
}

async function startServer() {
  const app = express();
  app.set('trust proxy', 1);
  app.disable('x-powered-by');
  app.use(express.json({ limit: '64kb' }));

  // Baseline security headers & canonical chorvalive.uz redirect
  app.use((req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');
    if (IS_PROD) {
      res.setHeader('Strict-Transport-Security', 'max-age=31536000; includeSubDomains');
      const host = (req.headers['x-forwarded-host'] || req.headers.host || '')
        .toString()
        .toLowerCase();
      if (host === `www.${PRIMARY_DOMAIN}`) {
        res.redirect(301, `https://${PRIMARY_DOMAIN}${req.originalUrl}`);
        return;
      }
    }
    next();
  });

  const smsProvider = createSmsProvider();

  // Health & system capability endpoint
  app.get('/api/health', (_req: Request, res: Response) => {
    res.json({
      ok: true,
      service: 'chorvalive-api',
      domain: PRIMARY_DOMAIN,
      timestamp: new Date().toISOString(),
    });
  });

  // CAPTCHA challenge for SMS OTP protection
  app.get('/api/auth/captcha', (_req: Request, res: Response) => {
    const challenge = createCaptchaChallenge();
    res.setHeader('Cache-Control', 'no-store');
    res.json(challenge);
  });

  // Send 6-digit SMS OTP (+998) with rate limit & CAPTCHA verification
  app.post('/api/auth/otp/send', async (req: Request, res: Response) => {
    if (!verifySameOriginOrHeader(req)) {
      res.status(403).json({ ok: false, error: 'Forbidden origin' });
      return;
    }
    const { phone, captchaToken, captchaAnswer } = (req.body || {}) as {
      phone?: string;
      captchaToken?: string;
      captchaAnswer?: string;
    };

    try {
      const result = await requestOtpCode({
        rawPhone: String(phone || ''),
        ip: getClientIp(req),
        captchaToken: String(captchaToken || ''),
        captchaAnswer: String(captchaAnswer || ''),
        provider: smsProvider,
      });
      res.setHeader('Cache-Control', 'no-store');
      res.status(result.status).json(result);
    } catch (err) {
      console.error('OTP send error:', err);
      res.status(502).json({
        ok: false,
        error: "SMS provayder bilan aloqada xatolik yuz berdi. Keyinroq urinib ko'ring.",
      });
    }
  });

  // Verify 6-digit SMS OTP and issue HttpOnly device session cookie
  app.post('/api/auth/otp/verify', (req: Request, res: Response) => {
    if (!verifySameOriginOrHeader(req)) {
      res.status(403).json({ ok: false, error: 'Forbidden origin' });
      return;
    }
    const { phone, code } = (req.body || {}) as { phone?: string; code?: string };
    const result = verifyOtpCode({
      rawPhone: String(phone || ''),
      code: String(code || ''),
      allowStaticTestOtp: smsProvider.name === 'test',
    });

    if (result.ok && result.verificationReceipt) {
      res.setHeader(
        'Set-Cookie',
        `mb_phone_session=${encodeURIComponent(result.verificationReceipt)}; Path=/; Max-Age=86400; HttpOnly; Secure; SameSite=None; Partitioned`
      );
    }
    res.setHeader('Cache-Control', 'no-store');
    res.status(result.status).json(result);
  });

  // Clear server-side device cookie on logout
  app.post('/api/auth/logout-device', (req: Request, res: Response) => {
    if (!verifySameOriginOrHeader(req)) {
      res.status(403).json({ ok: false, error: 'Forbidden origin' });
      return;
    }
    res.setHeader(
      'Set-Cookie',
      'mb_phone_session=; Path=/; Max-Age=0; HttpOnly; Secure; SameSite=None; Partitioned'
    );
    res.json({ ok: true });
  });

  // Escrow-ready payment providers status (Click/Payme/Uzcard)
  app.get('/api/payments/providers', (_req: Request, res: Response) => {
    res.json({ providers: getPaymentEscrowProviders() });
  });

  // Mock/Test Click payment simulation (works without Click API keys)
  app.post('/api/payments/click/simulate', (req: Request, res: Response) => {
    if (!verifySameOriginOrHeader(req)) {
      res.status(403).json({ ok: false, error: 'Forbidden origin' });
      return;
    }
    const { amountUzs, referenceId, description, payerPhone } = (req.body || {}) as {
      amountUzs?: number;
      referenceId?: string;
      description?: string;
      payerPhone?: string;
    };
    const result = simulateClickEscrowPayment({
      amountUzs: Number(amountUzs || 0),
      referenceId: String(referenceId || ''),
      description: String(description || ''),
      payerPhone: String(payerPhone || ''),
    });
    res.setHeader('Cache-Control', 'no-store');
    res.status(result.status).json(result);
  });

  // Mock/Test Click escrow release or refund
  app.post('/api/payments/click/status', (req: Request, res: Response) => {
    if (!verifySameOriginOrHeader(req)) {
      res.status(403).json({ ok: false, error: 'Forbidden origin' });
      return;
    }
    const { transactionId, action } = (req.body || {}) as {
      transactionId?: string;
      action?: 'released' | 'refunded';
    };
    const safeAction = action === 'refunded' ? 'refunded' : 'released';
    const result = updateSimulatedClickTransaction(String(transactionId || ''), safeAction);
    res.setHeader('Cache-Control', 'no-store');
    res.status(result.status).json(result);
  });

  // Mount Vite middleware in dev or serve static production build
  if (!IS_PROD) {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req: Request, res: Response) => {
      const indexPath = path.join(distDir, 'index.html');
      if (fs.existsSync(indexPath)) {
        res.sendFile(indexPath);
      } else {
        res.status(404).send('Build not found');
      }
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.info(`MOLBOZOR server listening on http://0.0.0.0:${PORT} (SMS: ${smsProvider.name})`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start MOLBOZOR server:', err);
  process.exit(1);
});
