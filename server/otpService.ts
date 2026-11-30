import crypto from 'crypto';
import type { SmsProvider } from './smsAdapter';

const OTP_TTL_MS = 3 * 60 * 1000; // 3 minutes
const PHONE_WINDOW_MS = 60 * 60 * 1000; // 1 hour
const MAX_SMS_PER_PHONE_HOUR = 5;
const MAX_SMS_PER_IP_HOUR = 15;
const RESEND_COOLDOWN_MS = 45 * 1000; // 45s cooldown in live mode
const TEST_RESEND_COOLDOWN_MS = 5 * 1000; // 5s cooldown in test mode
const MAX_WRONG_ATTEMPTS = 5;
const LOCK_DURATION_MS = 15 * 60 * 1000; // 15 min temporary lock
const CAPTCHA_TTL_MS = 5 * 60 * 1000;
export const TEST_STATIC_OTP = '123456';

const UZ_PHONE_REGEX = /^\+998\d{9}$/;

interface OtpRecord {
  salt: string;
  codeHash: string;
  expiresAt: number;
  used: boolean;
  attempts: number;
  createdAt: number;
}

const SIGNING_SECRET =
  process.env.OTP_SIGNING_SECRET && process.env.OTP_SIGNING_SECRET.length >= 16
    ? process.env.OTP_SIGNING_SECRET
    : crypto.randomBytes(32).toString('hex');

const otpStore = new Map<string, OtpRecord>();
const phoneSendHistory = new Map<string, number[]>();
const ipSendHistory = new Map<string, number[]>();
const lockedPhones = new Map<string, number>();
const usedCaptchaIds = new Set<string>();

function hmacSign(payload: string): string {
  return crypto.createHmac('sha256', SIGNING_SECRET).update(payload).digest('hex');
}

function hashOtp(code: string, salt: string): string {
  return crypto.scryptSync(code, salt, 32).toString('hex');
}

function pruneWindow(timestamps: number[], windowMs: number, now: number): number[] {
  return timestamps.filter((ts) => now - ts < windowMs);
}

export function normalizeUzPhone(raw: string): string {
  const cleaned = raw.replace(/[\s\-()]/g, '');
  if (cleaned.startsWith('998') && cleaned.length === 12) {
    return `+${cleaned}`;
  }
  return cleaned;
}

export function isValidUzPhone(phone: string): boolean {
  return UZ_PHONE_REGEX.test(phone);
}

export function createCaptchaChallenge(): {
  captchaToken: string;
  question: string;
  expiresInSec: number;
} {
  const a = crypto.randomInt(2, 15);
  const b = crypto.randomInt(1, 10);
  const answer = a + b;
  const nonce = crypto.randomBytes(8).toString('hex');
  const expiresAt = Date.now() + CAPTCHA_TTL_MS;
  const payload = `${nonce}.${answer}.${expiresAt}`;
  const sig = hmacSign(payload);
  return {
    captchaToken: `${Buffer.from(payload).toString('base64url')}.${sig}`,
    question: `${a} + ${b} = ?`,
    expiresInSec: Math.round(CAPTCHA_TTL_MS / 1000),
  };
}

export function verifyCaptchaChallenge(token: string, userAnswer: string): boolean {
  if (!token || typeof token !== 'string' || !userAnswer) return false;
  const parts = token.split('.');
  if (parts.length !== 2) return false;

  const [b64Payload, sig] = parts;
  let payload: string;
  try {
    payload = Buffer.from(b64Payload, 'base64url').toString('utf8');
  } catch {
    return false;
  }

  const expectedSig = hmacSign(payload);
  const sigBuf = Buffer.from(sig, 'hex');
  const expBuf = Buffer.from(expectedSig, 'hex');
  if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
    return false;
  }

  const [nonce, answerStr, expiresStr] = payload.split('.');
  const expiresAt = Number(expiresStr);
  if (!nonce || !Number.isFinite(expiresAt) || Date.now() > expiresAt) {
    return false;
  }
  if (usedCaptchaIds.has(nonce)) {
    return false;
  }
  if (String(userAnswer).trim() !== answerStr) {
    return false;
  }
  usedCaptchaIds.add(nonce);
  if (usedCaptchaIds.size > 5000) {
    usedCaptchaIds.clear();
  }
  return true;
}

export async function requestOtpCode(params: {
  rawPhone: string;
  ip: string;
  captchaToken: string;
  captchaAnswer: string;
  provider: SmsProvider;
}): Promise<{
  ok: boolean;
  status: number;
  error?: string;
  retryAfterSec?: number;
  expiresInSec?: number;
  remainingHourQuota?: number;
  provider?: string;
  testMode?: boolean;
  devOtpCode?: string;
}> {
  const now = Date.now();
  const phone = normalizeUzPhone(params.rawPhone);
  const isTestProvider = params.provider.name === 'test';

  if (!isValidUzPhone(phone)) {
    return {
      ok: false,
      status: 400,
      error: "Telefon raqam +998XXXXXXXXX formatida bo'lishi kerak.",
    };
  }

  if (!verifyCaptchaChallenge(params.captchaToken, params.captchaAnswer)) {
    return {
      ok: false,
      status: 400,
      error: "CAPTCHA javobi noto'g'ri yoki muddati tugagan. Qayta urinib ko'ring.",
    };
  }

  const lockedUntil = lockedPhones.get(phone);
  if (lockedUntil && now < lockedUntil) {
    return {
      ok: false,
      status: 429,
      error: "Ko'p noto'g'ri urinishlar sababli raqam vaqtincha bloklandi.",
      retryAfterSec: Math.ceil((lockedUntil - now) / 1000),
    };
  }

  const cooldownMs = isTestProvider ? TEST_RESEND_COOLDOWN_MS : RESEND_COOLDOWN_MS;
  const existingOtp = otpStore.get(phone);
  if (existingOtp && now - existingOtp.createdAt < cooldownMs) {
    const wait = Math.ceil((cooldownMs - (now - existingOtp.createdAt)) / 1000);
    return {
      ok: false,
      status: 429,
      error: `Yangi SMS so'rash uchun ${wait} soniya kuting.`,
      retryAfterSec: wait,
    };
  }

  const ipHist = pruneWindow(ipSendHistory.get(params.ip) || [], PHONE_WINDOW_MS, now);
  if (!isTestProvider && ipHist.length >= MAX_SMS_PER_IP_HOUR) {
    return {
      ok: false,
      status: 429,
      error: "Ushbu IP manzildan soatlik SMS limiti tugadi. Keyinroq urinib ko'ring.",
      retryAfterSec: 300,
    };
  }

  const phoneHist = pruneWindow(phoneSendHistory.get(phone) || [], PHONE_WINDOW_MS, now);
  if (!isTestProvider && phoneHist.length >= MAX_SMS_PER_PHONE_HOUR) {
    return {
      ok: false,
      status: 429,
      error: "Bu raqamga soatiga ko'pi bilan 5 ta SMS yuborilishi mumkin.",
      retryAfterSec: 600,
    };
  }

  const code = isTestProvider ? TEST_STATIC_OTP : String(crypto.randomInt(100000, 1000000));
  const salt = crypto.randomBytes(16).toString('hex');
  const codeHash = hashOtp(code, salt);

  const smsText = `MOLBOZOR tasdiqlash kodi: ${code}. Kod 3 daqiqa amal qiladi. Uni hech kimga bermang.`;
  const sendRes = await params.provider.sendSms(phone, smsText);

  otpStore.set(phone, {
    salt,
    codeHash,
    expiresAt: now + OTP_TTL_MS,
    used: false,
    attempts: 0,
    createdAt: now,
  });

  phoneHist.push(now);
  phoneSendHistory.set(phone, phoneHist);
  ipHist.push(now);
  ipSendHistory.set(params.ip, ipHist);

  return {
    ok: true,
    status: 200,
    expiresInSec: Math.round(OTP_TTL_MS / 1000),
    remainingHourQuota: Math.max(0, MAX_SMS_PER_PHONE_HOUR - phoneHist.length),
    provider: sendRes.provider,
    testMode: sendRes.testMode,
    devOtpCode: sendRes.testMode ? code : undefined,
  };
}

export function verifyOtpCode(params: {
  rawPhone: string;
  code: string;
  allowStaticTestOtp?: boolean;
}): {
  ok: boolean;
  status: number;
  error?: string;
  phone?: string;
  verificationReceipt?: string;
  remainingAttempts?: number;
  testMode?: boolean;
} {
  const now = Date.now();
  const phone = normalizeUzPhone(params.rawPhone);
  const cleanCode = String(params.code || '').trim();

  if (!isValidUzPhone(phone) || !/^\d{6}$/.test(cleanCode)) {
    return {
      ok: false,
      status: 400,
      error: "6 xonali tasdiqlash kodini to'g'ri kiriting.",
    };
  }

  // In mock/test mode (no live Eskiz/PlayMobile key), accept static test OTP 123456 directly
  if (params.allowStaticTestOtp && cleanCode === TEST_STATIC_OTP) {
    otpStore.delete(phone);
    const receiptPayload = `${phone}.${now}`;
    const sig = hmacSign(receiptPayload);
    return {
      ok: true,
      status: 200,
      phone,
      testMode: true,
      verificationReceipt: `${Buffer.from(receiptPayload).toString('base64url')}.${sig}`,
    };
  }

  const lockedUntil = lockedPhones.get(phone);
  if (lockedUntil && now < lockedUntil) {
    return {
      ok: false,
      status: 429,
      error: "Raqam vaqtincha bloklangan. 15 daqiqadan so'ng urinib ko'ring.",
    };
  }

  const record = otpStore.get(phone);
  if (!record || record.used) {
    return {
      ok: false,
      status: 400,
      error: "Tasdiqlash kodi topilmadi yoki allaqachon ishlatilgan.",
    };
  }

  if (now > record.expiresAt) {
    otpStore.delete(phone);
    return {
      ok: false,
      status: 400,
      error: "Tasdiqlash kodi muddati (3 daqiqa) tugadi. Yangi kod so'rang.",
    };
  }

  const candidateHash = hashOtp(cleanCode, record.salt);
  const a = Buffer.from(candidateHash, 'hex');
  const b = Buffer.from(record.codeHash, 'hex');

  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
    record.attempts += 1;
    if (record.attempts >= MAX_WRONG_ATTEMPTS) {
      lockedPhones.set(phone, now + LOCK_DURATION_MS);
      otpStore.delete(phone);
      return {
        ok: false,
        status: 429,
        error: "5 marta noto'g'ri kod kiritildi. Raqam 15 daqiqaga bloklandi.",
        remainingAttempts: 0,
      };
    }
    return {
      ok: false,
      status: 400,
      error: "Tasdiqlash kodi noto'g'ri.",
      remainingAttempts: MAX_WRONG_ATTEMPTS - record.attempts,
    };
  }

  record.used = true;
  otpStore.delete(phone);

  const receiptPayload = `${phone}.${now}`;
  const sig = hmacSign(receiptPayload);

  return {
    ok: true,
    status: 200,
    phone,
    verificationReceipt: `${Buffer.from(receiptPayload).toString('base64url')}.${sig}`,
  };
}
