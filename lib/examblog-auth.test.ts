import test from 'node:test';
import assert from 'node:assert/strict';
import { authenticateUser, mockLoginData } from './examblog-auth';

test('authenticateUser matches userponapi credentials and rejects old accounts', () => {
  const user = authenticateUser('userponapi', 'ponapipongpang');
  assert.ok(user);
  assert.equal(user.username, 'userponapi');
  assert.equal(user.role, 'Teacher');

  assert.equal(authenticateUser('teacher1', '1234'), null);
  assert.equal(authenticateUser('student1', '1234'), null);
});

test('authenticateUser trims whitespace and rejects empty or wrong credentials', () => {
  assert.equal(authenticateUser(' userponapi ', ' ponapipongpang ')?.username, 'userponapi');
  assert.equal(authenticateUser('', 'ponapipongpang'), null);
  assert.equal(authenticateUser('userponapi', 'wrong'), null);
  assert.equal(authenticateUser('userpon', 'ponapipongpang'), null);
});

test('mockLoginData resolves asynchronously with matched user or null', async () => {
  const ok = await mockLoginData({ username: 'userponapi', password: 'ponapipongpang' }, 10);
  assert.equal(ok?.username, 'userponapi');

  const bad = await mockLoginData({ username: 'nobody', password: '000' }, 10);
  assert.equal(bad, null);
});
