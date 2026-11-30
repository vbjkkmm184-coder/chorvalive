import crypto from 'crypto';

export interface EscrowProviderInfo {
  id: 'click' | 'payme' | 'uzcard' | 'manual_escrow';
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

const mockTransactions = new Map<string, SimulatedClickTransaction>();

export function isClickLiveConfigured(): boolean {
  return Boolean(process.env.CLICK_SERVICE_ID && process.env.CLICK_SECRET_KEY);
}

export function getPaymentEscrowProviders(): EscrowProviderInfo[] {
  const clickLive = isClickLiveConfigured();
  return [
    {
      id: 'click',
      name: 'Click Evolution',
      configured: true,
      mode: clickLive ? 'live' : 'test_mock',
    },
    {
      id: 'payme',
      name: 'Payme Business',
      configured: Boolean(process.env.PAYME_MERCHANT_ID && process.env.PAYME_SECRET_KEY),
      mode: process.env.PAYME_MERCHANT_ID ? 'live' : 'escrow_ready',
    },
    {
      id: 'uzcard',
      name: 'Uzcard / Humo Escrow',
      configured: Boolean(process.env.UZCARD_MERCHANT_KEY),
      mode: process.env.UZCARD_MERCHANT_KEY ? 'live' : 'escrow_ready',
    },
    {
      id: 'manual_escrow',
      name: 'Kelishuv + 7 kunlik Sinov kafolati',
      configured: true,
      mode: 'live',
    },
  ];
}

export function simulateClickEscrowPayment(params: {
  amountUzs: number;
  referenceId: string;
  description: string;
  payerPhone?: string;
}): { ok: boolean; status: number; error?: string; transaction?: SimulatedClickTransaction } {
  const amount = Math.round(Number(params.amountUzs));
  if (!Number.isFinite(amount) || amount < 1000 || amount > 10000000000) {
    return {
      ok: false,
      status: 400,
      error: "To'lov summasi 1 000 so'mdan 10 000 000 000 so'mgacha bo'lishi kerak.",
    };
  }

  const ref = String(params.referenceId || '').trim().slice(0, 128);
  if (ref.length < 2) {
    return {
      ok: false,
      status: 400,
      error: "Buyurtma identifikatori ko'rsatilishi shart.",
    };
  }

  const desc = String(params.description || 'MOLBOZOR Escrow to\'lovi').trim().slice(0, 200);
  const phone = String(params.payerPhone || '').trim().slice(0, 32);
  const now = new Date().toISOString();
  const txId = `CLK-TEST-${crypto.randomBytes(4).toString('hex').toUpperCase()}`;

  const tx: SimulatedClickTransaction = {
    transactionId: txId,
    provider: 'click',
    mode: 'test_mock',
    referenceId: ref,
    description: desc,
    amountUzs: amount,
    payerPhone: phone,
    status: 'held_in_escrow',
    createdAt: now,
    updatedAt: now,
  };

  mockTransactions.set(txId, tx);
  if (mockTransactions.size > 500) {
    const oldestKey = mockTransactions.keys().next().value;
    if (oldestKey) mockTransactions.delete(oldestKey);
  }

  return {
    ok: true,
    status: 200,
    transaction: tx,
  };
}

export function updateSimulatedClickTransaction(
  transactionId: string,
  nextStatus: 'released' | 'refunded'
): { ok: boolean; status: number; error?: string; transaction?: SimulatedClickTransaction } {
  const tx = mockTransactions.get(String(transactionId || '').trim());
  if (!tx) {
    return {
      ok: false,
      status: 404,
      error: 'Test Click tranzaksiyasi topilmadi.',
    };
  }
  tx.status = nextStatus;
  tx.updatedAt = new Date().toISOString();
  return {
    ok: true,
    status: 200,
    transaction: tx,
  };
}
