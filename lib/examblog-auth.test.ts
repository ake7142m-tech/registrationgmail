import test from 'node:test';
import assert from 'node:assert/strict';
import { authenticateUser, mockLoginData } from './examblog-auth';

test('authenticateUser matches teacher1 and student1 credentials', () => {
  const teacher = authenticateUser('teacher1', '1234');
  assert.ok(teacher);
  assert.equal(teacher.role, 'Teacher');

  const student = authenticateUser('student1', '1234');
  assert.ok(student);
  assert.equal(student.role, 'Student');
});

test('authenticateUser trims whitespace and rejects empty or wrong credentials', () => {
  assert.equal(authenticateUser(' teacher1 ', ' 1234 ')?.role, 'Teacher');
  assert.equal(authenticateUser('', '1234'), null);
  assert.equal(authenticateUser('teacher1', 'wrong'), null);
  assert.equal(authenticateUser('teacher', '1234'), null);
});

test('mockLoginData resolves asynchronously with matched user or null', async () => {
  const ok = await mockLoginData({ username: 'student1', password: '1234' }, 10);
  assert.equal(ok?.role, 'Student');

  const bad = await mockLoginData({ username: 'nobody', password: '000' }, 10);
  assert.equal(bad, null);
});
