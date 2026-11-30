export interface SmsSendResult {
  provider: string;
  messageId: string;
  testMode: boolean;
}

export interface SmsProvider {
  readonly name: string;
  sendSms(phone: string, message: string): Promise<SmsSendResult>;
}

class TestSmsProvider implements SmsProvider {
  readonly name = 'test';

  async sendSms(phone: string, _message: string): Promise<SmsSendResult> {
    const masked = phone.slice(0, 7) + '****' + phone.slice(-2);
    console.info(`[SMS:TEST] OTP queued for ${masked}`);
    return {
      provider: this.name,
      messageId: `test_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
      testMode: true,
    };
  }
}

class EskizSmsProvider implements SmsProvider {
  readonly name = 'eskiz';
  private token: string | null = null;
  private tokenExpiresAt = 0;

  constructor(
    private readonly email: string,
    private readonly password: string,
    private readonly from: string
  ) {}

  private async getToken(): Promise<string> {
    if (this.token && Date.now() < this.tokenExpiresAt) {
      return this.token;
    }
    const form = new URLSearchParams();
    form.set('email', this.email);
    form.set('password', this.password);

    const res = await fetch('https://notify.eskiz.uz/api/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: form.toString(),
    });
    if (!res.ok) {
      throw new Error(`Eskiz auth failed (${res.status})`);
    }
    const json = (await res.json()) as { data?: { token?: string } };
    if (!json.data?.token) {
      throw new Error('Eskiz auth response missing token');
    }
    this.token = json.data.token;
    this.tokenExpiresAt = Date.now() + 20 * 24 * 60 * 60 * 1000;
    return this.token;
  }

  async sendSms(phone: string, message: string): Promise<SmsSendResult> {
    const token = await this.getToken();
    const cleanPhone = phone.replace(/^\+/, '');
    const form = new URLSearchParams();
    form.set('mobile_phone', cleanPhone);
    form.set('message', message);
    form.set('from', this.from);

    const res = await fetch('https://notify.eskiz.uz/api/message/sms/send', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/x-www-form-urlencoded',
      },
      body: form.toString(),
    });
    if (!res.ok) {
      throw new Error(`Eskiz SMS send failed (${res.status})`);
    }
    const json = (await res.json()) as { id?: string | number };
    return {
      provider: this.name,
      messageId: String(json.id || `eskiz_${Date.now()}`),
      testMode: false,
    };
  }
}

class PlaymobileSmsProvider implements SmsProvider {
  readonly name = 'playmobile';

  constructor(
    private readonly login: string,
    private readonly password: string,
    private readonly originator: string
  ) {}

  async sendSms(phone: string, message: string): Promise<SmsSendResult> {
    const cleanPhone = phone.replace(/^\+/, '');
    const messageId = `mb_${Date.now()}`;
    const basicAuth = Buffer.from(`${this.login}:${this.password}`).toString('base64');

    const res = await fetch('https://send.smsxabar.uz/broker-api/send', {
      method: 'POST',
      headers: {
        Authorization: `Basic ${basicAuth}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        messages: [
          {
            recipient: cleanPhone,
            'message-id': messageId,
            sms: {
              originator: this.originator,
              content: { text: message },
            },
          },
        ],
      }),
    });

    if (!res.ok) {
      throw new Error(`Playmobile SMS send failed (${res.status})`);
    }

    return {
      provider: this.name,
      messageId,
      testMode: false,
    };
  }
}

export function createSmsProvider(): SmsProvider {
  const mode = (process.env.SMS_PROVIDER || 'test').toLowerCase();

  if (mode === 'eskiz' && process.env.ESKIZ_EMAIL && process.env.ESKIZ_PASSWORD) {
    return new EskizSmsProvider(
      process.env.ESKIZ_EMAIL,
      process.env.ESKIZ_PASSWORD,
      process.env.ESKIZ_FROM || '4546'
    );
  }

  if (mode === 'playmobile' && process.env.PLAYMOBILE_LOGIN && process.env.PLAYMOBILE_PASSWORD) {
    return new PlaymobileSmsProvider(
      process.env.PLAYMOBILE_LOGIN,
      process.env.PLAYMOBILE_PASSWORD,
      process.env.PLAYMOBILE_ORIGINATOR || '3700'
    );
  }

  return new TestSmsProvider();
}
