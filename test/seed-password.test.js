const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { after, test } = require('node:test');

const databaseDirectory = fs.mkdtempSync(path.join(os.tmpdir(), 'online-teaching-seed-'));
const previousDatabaseFile = process.env.DB_FILE;
process.env.DB_FILE = path.join(databaseDirectory, 'test.db');

const db = require('../src/db');
const { verifyPassword } = require('../src/auth');
const { seed } = require('../src/seed');

after(() => {
  db.close();
  fs.rmSync(databaseDirectory, { recursive: true, force: true });
  if (previousDatabaseFile === undefined) delete process.env.DB_FILE;
  else process.env.DB_FILE = previousDatabaseFile;
});

test('seeded demo accounts use and rotate to the configured password', () => {
  const previousEnvironment = {
    NODE_ENV: process.env.NODE_ENV,
    DEMO_PASSWORD: process.env.DEMO_PASSWORD
  };
  process.env.NODE_ENV = 'test';
  process.env.DEMO_PASSWORD = 'first-test-secret';

  try {
    assert.equal(seed({ force: true }), true);
    let teacher = db.prepare(
      "SELECT password_hash FROM users WHERE email = 'sarantuya@bilig.mn' AND role = 'teacher'"
    ).get();
    assert.ok(verifyPassword('first-test-secret', teacher.password_hash));

    process.env.DEMO_PASSWORD = 'rotated-test-secret';
    assert.equal(seed(), false);
    teacher = db.prepare(
      "SELECT password_hash FROM users WHERE email = 'sarantuya@bilig.mn' AND role = 'teacher'"
    ).get();
    assert.ok(verifyPassword('rotated-test-secret', teacher.password_hash));
    assert.equal(verifyPassword('first-test-secret', teacher.password_hash), false);
  } finally {
    if (previousEnvironment.NODE_ENV === undefined) delete process.env.NODE_ENV;
    else process.env.NODE_ENV = previousEnvironment.NODE_ENV;
    if (previousEnvironment.DEMO_PASSWORD === undefined) delete process.env.DEMO_PASSWORD;
    else process.env.DEMO_PASSWORD = previousEnvironment.DEMO_PASSWORD;
  }
});
