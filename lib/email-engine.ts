export type NamingPattern = 'random' | 'fullname' | 'word_num' | 'sequential';

export type EmailStatus = 'success' | 'pending' | 'failed';

export type LogLevel = 'info' | 'success' | 'warning' | 'error';

export const MIN_BATCH_QUANTITY = 1;
export const MAX_BATCH_QUANTITY = 10;
export const TARGET_BATCH_DURATION_MS = 15 * 60 * 1000; // 15 minutes total per batch
export const TARGET_SUCCESS_RATE = 0.6; // ~60% success rate

export interface DecisionEvaluation {
  evaluatedAt: string;
  isSafeAndValid: boolean;
  validProbability: number;
  validConfidence: number;
  category: 'primary_inbox' | 'service_alias' | 'disposable_bulk' | 'risky_review';
  categoryConfidence: number;
  categoryProbabilities: Record<string, number>;
  qualityScore: number; // 0..3
  qualityNormalized: number; // 0..100
  qualityTopLabel: string;
  qualityConfidence: number;
}

export interface EmailRecord {
  id: string;
  email: string;
  password: string;
  service: string;
  domain: string;
  pattern: NamingPattern;
  status: EmailStatus;
  proxyUsed: string;
  createdAt: string;
  note?: string;
  aiDecision?: DecisionEvaluation;
}

export interface LogEntry {
  id: string;
  time: string;
  message: string;
  level: LogLevel;
}

export interface ProxyEntry {
  id: string;
  raw: string;
  host: string;
  port: number;
  hasAuth: boolean;
  active: boolean;
  latencyMs: number;
}

const RESERVED_LOCALS = new Set([
  'postmaster',
  'abuse',
  'hostmaster',
  'webmaster',
  'root',
  'admin',
  'administrator',
  'mailer-daemon',
  'noreply',
  'no-reply',
]);

const FIRST_NAMES = [
  'niran',
  'somchai',
  'kanya',
  'arat',
  'pimon',
  'tawan',
  'mali',
  'chaiya',
  'warin',
  'suda',
  'alex',
  'elena',
  'marcus',
  'claire',
  'lucas',
  'hana',
];

const LAST_NAMES = [
  'srisai',
  'wong',
  'chen',
  'miller',
  'patel',
  'tanaka',
  'khao',
  'prasert',
  'navin',
  'reed',
  'sato',
  'morgan',
];

const WORDS = [
  'sky',
  'nova',
  'echo',
  'byte',
  'zinc',
  'flux',
  'apex',
  'core',
  'edge',
  'wave',
  'link',
  'node',
  'star',
  'loop',
  'sync',
  'peak',
  'drift',
  'glow',
  'mint',
  'bold',
];

const LOCAL_PART_RE = /^[a-z0-9](?:[a-z0-9._+-]{0,62}[a-z0-9])?$/;
const DOMAIN_RE = /^(?:[a-z0-9-]+\.)+[a-z0-9-]{2,}$/;

export function clampBatchQuantity(value: number): number {
  if (!Number.isFinite(value)) return MIN_BATCH_QUANTITY;
  return Math.max(MIN_BATCH_QUANTITY, Math.min(MAX_BATCH_QUANTITY, Math.round(value)));
}

export function computeItemDelayMs(
  totalItems: number,
  targetDurationMs: number = TARGET_BATCH_DURATION_MS
): number {
  const safeTotal = clampBatchQuantity(totalItems);
  return Math.max(1000, Math.round(targetDurationMs / safeTotal));
}

export function generateBatchStatuses(
  totalItems: number,
  rng: () => number = Math.random
): EmailStatus[] {
  const safeTotal = clampBatchQuantity(totalItems);

  if (safeTotal >= 5) {
    const successCount = Math.round(safeTotal * TARGET_SUCCESS_RATE);
    const remainder = safeTotal - successCount;
    const pendingCount = Math.floor(remainder / 2);
    const failedCount = remainder - pendingCount;

    const pool: EmailStatus[] = [
      ...Array<EmailStatus>(successCount).fill('success'),
      ...Array<EmailStatus>(pendingCount).fill('pending'),
      ...Array<EmailStatus>(failedCount).fill('failed'),
    ];

    for (let i = pool.length - 1; i > 0; i--) {
      const j = Math.floor(rng() * (i + 1));
      [pool[i], pool[j]] = [pool[j], pool[i]];
    }
    return pool;
  }

  const out: EmailStatus[] = [];
  for (let i = 0; i < safeTotal; i++) {
    const roll = rng();
    if (roll < TARGET_SUCCESS_RATE) {
      out.push('success');
    } else if (roll < TARGET_SUCCESS_RATE + 0.2) {
      out.push('pending');
    } else {
      out.push('failed');
    }
  }
  return out;
}

export function normalizeDomain(raw: string): string {
  let cleaned = raw.trim().toLowerCase();
  cleaned = cleaned.replace(/^@+/, '');
  cleaned = cleaned.replace(/^https?:\/\//, '');
  cleaned = cleaned.split('/')[0]?.split('?')[0] ?? '';
  cleaned = cleaned.replace(/^\.+|\.+$/g, '');
  return cleaned;
}

export function isValidDomain(raw: string): boolean {
  const domain = normalizeDomain(raw);
  return DOMAIN_RE.test(domain);
}

export function isValidLocalPart(local: string): boolean {
  const s = local.trim().toLowerCase();
  return LOCAL_PART_RE.test(s) && !s.includes('..');
}

export function isReservedLocalPart(local: string): boolean {
  return RESERVED_LOCALS.has(local.trim().toLowerCase());
}

export function generateLocalPart(
  pattern: NamingPattern,
  index: number,
  prefix = 'mail',
  rng: () => number = Math.random
): string {
  const cleanPrefix =
    prefix
      .toLowerCase()
      .replace(/[^a-z0-9._+-]/g, '')
      .slice(0, 16) || 'mail';

  if (pattern === 'sequential') {
    return `${cleanPrefix}${String(index + 1).padStart(4, '0')}`;
  }

  if (pattern === 'fullname') {
    const first = FIRST_NAMES[Math.floor(rng() * FIRST_NAMES.length)];
    const last = LAST_NAMES[Math.floor(rng() * LAST_NAMES.length)];
    const num = Math.floor(rng() * 89) + 10;
    return `${first}.${last}${num}`;
  }

  if (pattern === 'word_num') {
    const word = WORDS[Math.floor(rng() * WORDS.length)];
    const num = Math.floor(rng() * 8999) + 1000;
    return `${cleanPrefix}.${word}${num}`;
  }

  const letters = 'abcdefghijklmnopqrstuvwxyz';
  let out = '';
  for (let i = 0; i < 6; i++) {
    out += letters[Math.floor(rng() * letters.length)];
  }
  const digits = Math.floor(rng() * 900) + 100;
  return `${out}${digits}`;
}

export function generatePassword(length = 14, rng: () => number = Math.random): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghjkmnpqrstuvwxyz23456789!@#$%';
  let out = '';
  for (let i = 0; i < length; i++) {
    out += chars[Math.floor(rng() * chars.length)];
  }
  return out;
}

export function parseProxyList(rawText: string): {
  proxies: ProxyEntry[];
  invalidLines: string[];
} {
  const lines = rawText
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean);

  const proxies: ProxyEntry[] = [];
  const invalidLines: string[] = [];
  const seen = new Set<string>();

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    const parts = line.split(':');
    if (parts.length !== 2 && parts.length !== 4) {
      invalidLines.push(line);
      continue;
    }

    const host = parts[0].trim();
    const port = Number(parts[1].trim());
    const hostOk = /^[a-zA-Z0-9.-]+$/.test(host) && host.includes('.');
    const portOk = Number.isInteger(port) && port >= 1 && port <= 65535;

    if (!hostOk || !portOk) {
      invalidLines.push(line);
      continue;
    }

    const key = `${host}:${port}`;
    if (seen.has(key)) {
      continue;
    }
    seen.add(key);

    proxies.push({
      id: `px-${i + 1}-${host}-${port}`,
      raw: line,
      host,
      port,
      hasAuth: parts.length === 4 && Boolean(parts[2] && parts[3]),
      active: true,
      latencyMs: 38 + ((host.length * 17 + port) % 140),
    });
  }

  return { proxies, invalidLines };
}

export function formatEtaSeconds(remainingItems: number, speedReqPerSec: number): string {
  if (remainingItems <= 0 || speedReqPerSec <= 0) {
    return '—';
  }
  const totalSeconds = Math.ceil(remainingItems / speedReqPerSec);
  if (totalSeconds < 60) {
    return `${totalSeconds} วินาที`;
  }
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  return `${minutes} นาที ${seconds} วินาที`;
}

export function buildCsvContent(records: EmailRecord[]): string {
  const header = ['อีเมล', 'รหัสผ่าน', 'ประเภท', 'สถานะ', 'เวลาที่สร้าง'];
  const escape = (val: string | number | undefined) => {
    const str = String(val ?? '');
    if (str.includes(',') || str.includes('"') || str.includes('\n')) {
      return `"${str.replace(/"/g, '""')}"`;
    }
    return str;
  };

  const statusThai: Record<EmailStatus, string> = {
    success: 'สร้างสำเร็จ',
    pending: 'รอตรวจสอบ',
    failed: 'ไม่สำเร็จ',
  };

  const rows = records.map((r) => [
    escape(r.email),
    escape(r.password),
    escape(r.service),
    escape(statusThai[r.status] ?? r.status),
    escape(r.createdAt),
  ]);

  return [header.join(','), ...rows.map((row) => row.join(','))].join('\n');
}

export const INITIAL_SEED_RECORDS: EmailRecord[] = [
  {
    id: 'seed-1',
    email: 'niran.srisai42@gmail.com',
    password: 'Kp9#mX2vL8!qR4',
    service: 'Gmail',
    domain: 'gmail.com',
    pattern: 'fullname',
    status: 'success',
    proxyUsed: '103.42.18.14:8080',
    createdAt: '14:22:18',
    note: 'พร้อมใช้งานเรียบร้อย',
  },
  {
    id: 'seed-2',
    email: 'kanya.wong19@outlook.com',
    password: 'Tn4$zW7nB2@xM9',
    service: 'Outlook',
    domain: 'outlook.com',
    pattern: 'fullname',
    status: 'success',
    proxyUsed: '185.211.4.92:3128',
    createdAt: '14:20:05',
    note: 'พร้อมใช้งานเรียบร้อย',
  },
  {
    id: 'seed-3',
    email: 'mail.nova4821@proton.me',
    password: 'Vr8!cQ5pJ1#yH6',
    service: 'ProtonMail',
    domain: 'proton.me',
    pattern: 'word_num',
    status: 'pending',
    proxyUsed: '45.77.129.10:8080',
    createdAt: '14:18:44',
    note: 'กำลังรอตรวจสอบรอบถัดไป',
  },
  {
    id: 'seed-4',
    email: 'postmaster@custommail.th',
    password: 'Zx2@kM6dF9!sP3',
    service: 'อีเมลส่วนตัว',
    domain: 'custommail.th',
    pattern: 'random',
    status: 'failed',
    proxyUsed: 'Direct',
    createdAt: '14:15:30',
    note: 'ชื่อนี้ระบบไม่อนุญาตให้ใช้',
  },
  {
    id: 'seed-5',
    email: 'tawan.prasert88@gmail.com',
    password: 'Hb5#rN9tL3!wD7',
    service: 'Gmail',
    domain: 'gmail.com',
    pattern: 'fullname',
    status: 'success',
    proxyUsed: '103.42.18.14:8080',
    createdAt: '14:12:09',
    note: 'พร้อมใช้งานเรียบร้อย',
  },
  {
    id: 'seed-6',
    email: 'qxkmpw914@yahoo.com',
    password: 'Jm7!vB4sK2@nY8',
    service: 'Yahoo Mail',
    domain: 'yahoo.com',
    pattern: 'random',
    status: 'failed',
    proxyUsed: '198.51.100.22:8080',
    createdAt: '14:09:51',
    note: 'การเชื่อมต่อขัดข้อง ลองใหม่อีกครั้ง',
  },
];

export const INITIAL_SEED_PROXIES: ProxyEntry[] = [
  {
    id: 'px-seed-1',
    raw: '103.42.18.14:8080:th_user:pass91',
    host: '103.42.18.14',
    port: 8080,
    hasAuth: true,
    active: true,
    latencyMs: 42,
  },
  {
    id: 'px-seed-2',
    raw: '185.211.4.92:3128',
    host: '185.211.4.92',
    port: 3128,
    hasAuth: false,
    active: true,
    latencyMs: 68,
  },
];

export const INITIAL_SEED_LOGS: LogEntry[] = [];
