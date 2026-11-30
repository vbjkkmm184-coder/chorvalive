export interface CaptchaChallengeResponse {
  captchaToken: string;
  question: string;
  expiresInSec: number;
}

export interface OtpSendResponse {
  ok: boolean;
  status?: number;
  error?: string;
  provider?: string;
  expiresInSec?: number;
  retryAfterSec?: number;
  remainingHourQuota?: number;
  testMode?: boolean;
  devOtpCode?: string;
}

export interface OtpVerifyResponse {
  ok: boolean;
  status?: number;
  error?: string;
  phone?: string;
  verificationReceipt?: string;
  remainingAttempts?: number;
}

export interface ApiHealthResponse {
  ok: boolean;
  service: string;
  smsProvider: string;
  timestamp: string;
}

export interface PaymentProviderStatus {
  id: string;
  name: string;
  configured: boolean;
  mode: 'live' | 'test_mock' | 'escrow_ready';
}

export interface SimulatedClickTransaction {
  transactionId: string;
  provider: 'click';
  mode: 'test_mock';
  referenceId: string;
  description: string;
  amountUzs: number;
  payerPhone: string;
  status: 'held_in_escrow' | 'released' | 'refunded';
  createdAt: string;
  updatedAt: string;
}

export interface ClickSimulateResponse {
  ok: boolean;
  status?: number;
  error?: string;
  transaction?: SimulatedClickTransaction;
}

const HEADERS = {
  'Content-Type': 'application/json',
  'X-Requested-With': 'MOLBOZOR',
};

export async function fetchApiHealth(): Promise<ApiHealthResponse> {
  const res = await fetch('/api/health', {
    credentials: 'include',
    headers: { 'X-Requested-With': 'MOLBOZOR' },
  });
  return (await res.json()) as ApiHealthResponse;
}

export async function fetchCaptchaChallenge(): Promise<CaptchaChallengeResponse> {
  const res = await fetch('/api/auth/captcha', {
    credentials: 'include',
    headers: { 'X-Requested-With': 'MOLBOZOR' },
  });
  if (!res.ok) {
    throw new Error('CAPTCHA yuklashda xatolik yuz berdi.');
  }
  return (await res.json()) as CaptchaChallengeResponse;
}

export async function sendPhoneOtp(params: {
  phone: string;
  captchaToken: string;
  captchaAnswer: string;
}): Promise<OtpSendResponse> {
  const res = await fetch('/api/auth/otp/send', {
    method: 'POST',
    credentials: 'include',
    headers: HEADERS,
    body: JSON.stringify(params),
  });
  return (await res.json()) as OtpSendResponse;
}

export async function verifyPhoneOtp(params: {
  phone: string;
  code: string;
}): Promise<OtpVerifyResponse> {
  const res = await fetch('/api/auth/otp/verify', {
    method: 'POST',
    credentials: 'include',
    headers: HEADERS,
    body: JSON.stringify(params),
  });
  return (await res.json()) as OtpVerifyResponse;
}

export async function logoutServerDevice(): Promise<void> {
  await fetch('/api/auth/logout-device', {
    method: 'POST',
    credentials: 'include',
    headers: HEADERS,
  });
}

export async function fetchPaymentProviders(): Promise<PaymentProviderStatus[]> {
  const res = await fetch('/api/payments/providers', {
    credentials: 'include',
    headers: { 'X-Requested-With': 'MOLBOZOR' },
  });
  if (!res.ok) return [];
  const data = (await res.json()) as { providers?: PaymentProviderStatus[] };
  return data.providers || [];
}

export async function simulateClickPayment(params: {
  amountUzs: number;
  referenceId: string;
  description: string;
  payerPhone?: string;
}): Promise<ClickSimulateResponse> {
  const res = await fetch('/api/payments/click/simulate', {
    method: 'POST',
    credentials: 'include',
    headers: HEADERS,
    body: JSON.stringify(params),
  });
  return (await res.json()) as ClickSimulateResponse;
}

export async function updateClickEscrowStatus(params: {
  transactionId: string;
  action: 'released' | 'refunded';
}): Promise<ClickSimulateResponse> {
  const res = await fetch('/api/payments/click/status', {
    method: 'POST',
    credentials: 'include',
    headers: HEADERS,
    body: JSON.stringify(params),
  });
  return (await res.json()) as ClickSimulateResponse;
}
