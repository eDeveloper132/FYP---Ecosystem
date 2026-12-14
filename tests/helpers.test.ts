import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  calculateWorkingDays,
  formatMonthYear,
  isValidDateRange,
  parseIsoDateStart
} from '../helpers/leave-date.helper.js';
import {
  isValidEmail,
  validateSaasifyLogin,
  validateSaasifySignup
} from '../helpers/saasify-validation.helper.js';
import { comparePassword, hashPassword } from '../helpers/password.helper.js';

describe('helpers/leave-date.helper', () => {
  it('excludes Saturdays and Sundays when calculating working days', () => {
    // 2026-12-14 (Mon) through 2026-12-20 (Sun) => 5 working days
    assert.equal(calculateWorkingDays('2026-12-14', '2026-12-20'), 5);
    // Weekend only: 2026-12-19 (Sat) to 2026-12-20 (Sun) => 0 working days
    assert.equal(calculateWorkingDays('2026-12-19', '2026-12-20'), 0);
    // Single weekday: 2026-12-16 (Wed) => 1 working day
    assert.equal(calculateWorkingDays('2026-12-16', '2026-12-16'), 1);
    // Reversed range => 0
    assert.equal(calculateWorkingDays('2026-12-20', '2026-12-14'), 0);
  });

  it('validates date ranges and formats month/year', () => {
    assert.equal(isValidDateRange('2026-12-14', '2026-12-18'), true);
    assert.equal(isValidDateRange('2026-12-18', '2026-12-14'), false);
    assert.equal(parseIsoDateStart('not-a-date'), null);
    assert.equal(formatMonthYear(2026, 12), 'December 2026');
  });
});

describe('helpers/saasify-validation.helper', () => {
  it('validates signup and login payloads cleanly', () => {
    assert.equal(isValidEmail('user@example.com'), true);
    assert.equal(isValidEmail('invalid-email'), false);

    const goodSignup = validateSaasifySignup({
      email: '  Test@Example.com ',
      password: 'StrongPassword123!',
      name: '  Jane Doe  '
    });
    assert.equal(goodSignup.success, true);
    assert.equal(goodSignup.data?.email, 'test@example.com');
    assert.equal(goodSignup.data?.name, 'Jane Doe');
    assert.equal(goodSignup.data?.role, 'user');

    const badSignup = validateSaasifySignup({
      email: 'bad',
      password: 'short',
      name: 'A',
      role: 'superhacker'
    });
    assert.equal(badSignup.success, false);
    assert.ok(badSignup.issues?.email);
    assert.ok(badSignup.issues?.password);
    assert.ok(badSignup.issues?.name);
    assert.ok(badSignup.issues?.role);

    const badLogin = validateSaasifyLogin({ email: 'bad', password: '123' });
    assert.equal(badLogin.success, false);
  });
});

describe('helpers/password.helper', () => {
  it('hashes and verifies passwords with bcrypt', async () => {
    const hash = await hashPassword('UniqueTestPass!2026');
    assert.notEqual(hash, 'UniqueTestPass!2026');
    assert.equal(await comparePassword('UniqueTestPass!2026', hash), true);
    assert.equal(await comparePassword('WrongPassword!2026', hash), false);
  });
});
