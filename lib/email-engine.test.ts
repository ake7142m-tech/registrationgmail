import test from 'node:test';
import assert from 'node:assert/strict';
import {
  MAX_BATCH_QUANTITY,
  TARGET_BATCH_DURATION_MS,
  clampBatchQuantity,
  computeItemDelayMs,
  generateBatchStatuses,
  normalizeDomain,
  isValidDomain,
  isValidLocalPart,
  isReservedLocalPart,
  generateLocalPart,
  parseProxyList,
  formatEtaSeconds,
  buildCsvContent,
  INITIAL_SEED_RECORDS,
} from './email-engine';

test('clampBatchQuantity enforces 1..10 limit per batch', () => {
  assert.equal(MAX_BATCH_QUANTITY, 10);
  assert.equal(clampBatchQuantity(0), 1);
  assert.equal(clampBatchQuantity(-5), 1);
  assert.equal(clampBatchQuantity(7), 7);
  assert.equal(clampBatchQuantity(10), 10);
  assert.equal(clampBatchQuantity(50), 10);
  assert.equal(clampBatchQuantity(Number.NaN), 1);
});

test('computeItemDelayMs paces total batch duration to ~15 minutes', () => {
  assert.equal(TARGET_BATCH_DURATION_MS, 15 * 60 * 1000);
  const delay10 = computeItemDelayMs(10);
  assert.equal(delay10 * 10, 900_000);
  const delay5 = computeItemDelayMs(5);
  assert.equal(delay5 * 5, 900_000);
  const delayAboveCap = computeItemDelayMs(50);
  assert.equal(delayAboveCap * 10, 900_000);
});

test('generateBatchStatuses yields ~60% success rate', () => {
  const outcomes10 = generateBatchStatuses(10, () => 0.42);
  assert.equal(outcomes10.length, 10);
  assert.equal(outcomes10.filter((s) => s === 'success').length, 6);

  const outcomes6 = generateBatchStatuses(6, () => 0.3);
  assert.equal(outcomes6.length, 6);
  assert.equal(outcomes6.filter((s) => s === 'success').length, 4);

  // Average over 200 small batches of 3 should be close to 60%
  let step = 0;
  const deterministicRng = () => {
    step = (step + 0.13) % 1;
    return step;
  };
  let ok = 0;
  let total = 0;
  for (let i = 0; i < 200; i++) {
    const batch = generateBatchStatuses(3, deterministicRng);
    ok += batch.filter((s) => s === 'success').length;
    total += batch.length;
  }
  const rate = ok / total;
  assert.ok(rate >= 0.5 && rate <= 0.7, `Expected ~0.6 success rate, got ${rate}`);
});

test('normalizeDomain strips protocol, @, path, and whitespace', () => {
  assert.equal(normalizeDomain('  @Gmail.COM '), 'gmail.com');
  assert.equal(normalizeDomain('https://example.co.th/dashboard?x=1'), 'example.co.th');
  assert.equal(isValidDomain('@gmail.com'), true);
  assert.equal(isValidDomain('invalid_domain'), false);
});

test('isValidLocalPart and isReservedLocalPart enforce RFC & reserved rules', () => {
  assert.equal(isValidLocalPart('niran.srisai42'), true);
  assert.equal(isValidLocalPart('bad..dots'), false);
  assert.equal(isValidLocalPart('-leadingdash'), false);
  assert.equal(isReservedLocalPart('postmaster'), true);
  assert.equal(isReservedLocalPart('niran.srisai'), false);
});

test('generateLocalPart generates deterministic sequential and valid names', () => {
  assert.equal(generateLocalPart('sequential', 0, 'ops'), 'ops0001');
  assert.equal(generateLocalPart('sequential', 14, 'ops'), 'ops0015');

  const fixedRng = () => 0.25;
  const full = generateLocalPart('fullname', 0, 'mail', fixedRng);
  assert.equal(isValidLocalPart(full), true);
  assert.ok(full.includes('.'));

  const rnd = generateLocalPart('random', 0, 'mail', fixedRng);
  assert.equal(isValidLocalPart(rnd), true);
});

test('parseProxyList parses ip:port and ip:port:user:pass and rejects invalid lines', () => {
  const input = [
    '192.168.1.1:8080:user:pass',
    '10.0.0.1:3128',
    '10.0.0.1:3128',
    'bad-line-no-port',
    '99.88.77.66:99999',
  ].join('\n');

  const { proxies, invalidLines } = parseProxyList(input);
  assert.equal(proxies.length, 2);
  assert.equal(proxies[0].hasAuth, true);
  assert.equal(proxies[1].hasAuth, false);
  assert.equal(invalidLines.length, 2);
});

test('formatEtaSeconds formats remaining duration in Thai', () => {
  assert.equal(formatEtaSeconds(0, 5), '—');
  assert.equal(formatEtaSeconds(25, 5), '5 วินาที');
  assert.equal(formatEtaSeconds(125, 2), '1 นาที 3 วินาที');
});

test('buildCsvContent exports Thai headers and escaped rows', () => {
  const csv = buildCsvContent(INITIAL_SEED_RECORDS.slice(0, 2));
  const lines = csv.split('\n');
  assert.equal(lines.length, 3);
  assert.ok(lines[0].startsWith('อีเมล,รหัสผ่าน,ประเภท,สถานะ'));
  assert.ok(lines[1].includes('niran.srisai42@gmail.com'));
});
