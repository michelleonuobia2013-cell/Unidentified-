import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildUniversalSearchResults,
  calculatePaperPortfolioMetrics,
  computeTransferResult,
  evaluatePasswordStrength,
  isRecoveryTokenValid,
  scoreQuizAnswers,
  validateEmail,
  validateUsername,
} from './ecosystemLogic';
import { isValidAvatarUrl, PRESET_AVATARS } from './avatarHelper';

test('validateEmail and validateUsername enforce valid formats', () => {
  assert.equal(validateEmail('michelle@unidentified.app').valid, true);
  assert.equal(validateEmail('invalid-email').valid, false);
  assert.equal(validateUsername('Michelle_01').valid, true);
  assert.equal(validateUsername('ab').valid, false);
  assert.equal(validateUsername('bad name!').valid, false);
});

test('evaluatePasswordStrength requires 8+ chars and mixed character classes', () => {
  assert.equal(evaluatePasswordStrength('short').valid, false);
  assert.equal(evaluatePasswordStrength('passwordonly').valid, false);
  assert.equal(evaluatePasswordStrength('Unidentified2026!').label, 'Elite');
  assert.equal(evaluatePasswordStrength('Unidentified2026!').valid, true);
});

test('computeTransferResult validates balances and rejects overdrafts', () => {
  const ok = computeTransferResult({
    currentBalance: 250750,
    amount: 15000.5,
    recipient: 'Daniel Adeyemi',
  });
  assert.equal(ok.ok, true);
  if (ok.ok) {
    assert.equal(ok.nextBalance, 235749.5);
  }

  const overdraft = computeTransferResult({
    currentBalance: 5000,
    amount: 7500,
    recipient: 'Daniel Adeyemi',
  });
  assert.equal(overdraft.ok, false);
});

test('calculatePaperPortfolioMetrics computes exposure and directional PnL', () => {
  const metrics = calculatePaperPortfolioMetrics(
    [
      { id: '1', symbol: 'BTC', side: 'buy', quantity: 0.5, entryPriceUsd: 90000, createdAt: '' },
      { id: '2', symbol: 'ETH', side: 'sell', quantity: 2, entryPriceUsd: 3500, createdAt: '' },
    ],
    [
      { symbol: 'BTC', name: 'Bitcoin', priceUsd: 99452.17, changePct24h: 2.36, history: [] },
      { symbol: 'ETH', name: 'Ethereum', priceUsd: 3400, changePct24h: -1.1, history: [] },
    ]
  );
  assert.equal(metrics.totalExposureUsd, 56526.09);
  assert.equal(metrics.unrealizedPnlUsd, 4926.09);
});

test('scoreQuizAnswers awards base and perfect bonus U-Coins', () => {
  const perfect = scoreQuizAnswers({ 0: 3, 1: 1, 2: 0 }, [3, 1, 0]);
  assert.equal(perfect.correctCount, 3);
  assert.equal(perfect.percentage, 100);
  assert.equal(perfect.coinsEarned, 325);

  const partial = scoreQuizAnswers({ 0: 3, 1: 0, 2: 0 }, [3, 1, 0]);
  assert.equal(partial.correctCount, 2);
  assert.equal(partial.coinsEarned, 50);
});

test('isRecoveryTokenValid honors expiry timestamp', () => {
  const future = new Date(1000000).toISOString();
  assert.equal(isRecoveryTokenValid(future, 900000), true);
  assert.equal(isRecoveryTokenValid(future, 1000001), false);
});

test('buildUniversalSearchResults ranks exact app and cross-ecosystem matches', () => {
  const hits = buildUniversalSearchResults({
    query: 'Lagos',
    apps: [
      {
        id: 'weather',
        name: 'Weather',
        tagline: 'Lagos & global forecasts',
        description: '',
        category: 'Productivity & Life',
        version: '2.1',
        sizeMb: 12,
        rating: 4.9,
        reviewCount: 40,
        installed: true,
        developer: 'UNIDENTIFIED',
        reviews: [],
      },
    ],
    videos: [],
    tracks: [],
    contacts: [],
    products: [],
  });
  assert.ok(hits.some((h) => h.type === 'location' && h.title.includes('Lagos')));
  assert.ok(hits.some((h) => h.type === 'app' && h.targetAppId === 'weather'));
});

test('isValidAvatarUrl accepts brand presets and base64 images while rejecting unsafe URLs', () => {
  for (const preset of PRESET_AVATARS) {
    assert.equal(isValidAvatarUrl(preset.url), true);
  }
  assert.equal(isValidAvatarUrl('data:image/jpeg;base64,/9j/4AAQSkZJRg=='), true);
  assert.equal(isValidAvatarUrl('javascript:alert(1)'), false);
  assert.equal(isValidAvatarUrl('https://evil.example.com/pic.png'), false);
  assert.equal(isValidAvatarUrl(''), false);
});
