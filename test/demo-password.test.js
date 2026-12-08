const assert = require('node:assert/strict');
const path = require('node:path');
const test = require('node:test');
const ejs = require('ejs');
const util = require('../src/util');
const { getDemoPassword } = require('../src/demo-password');

function withEnvironment(values, callback) {
  const previous = Object.fromEntries(
    Object.keys(values).map((key) => [key, process.env[key]])
  );

  for (const [key, value] of Object.entries(values)) {
    if (value === undefined) delete process.env[key];
    else process.env[key] = value;
  }

  try {
    return callback();
  } finally {
    for (const [key, value] of Object.entries(previous)) {
      if (value === undefined) delete process.env[key];
      else process.env[key] = value;
    }
  }
}

test('requires a configured password in production', () => {
  withEnvironment({ NODE_ENV: 'production', DEMO_PASSWORD: '' }, () => {
    assert.throws(getDemoPassword, /DEMO_PASSWORD must be configured/);
  });
});

test('uses the hosting secret in production', () => {
  withEnvironment({ NODE_ENV: 'production', DEMO_PASSWORD: 'unit-test-secret' }, () => {
    assert.equal(getDemoPassword(), 'unit-test-secret');
  });
});

test('retains a local-only demo password when no environment secret is set', () => {
  withEnvironment({ NODE_ENV: 'development', DEMO_PASSWORD: undefined }, () => {
    assert.ok(getDemoPassword());
  });
});

test('hides demo login controls in production markup', async () => {
  const html = await ejs.renderFile(path.join(__dirname, '..', 'views', 'login.ejs'), {
    title: 'Test',
    bodyClass: 'auth-body',
    user: null,
    currentPath: '/login',
    query: {},
    flash: null,
    h: util,
    demoLoginEnabled: false,
    demoPassword: null,
    error: null,
    values: { email: '' },
    next: ''
  });

  assert.doesNotMatch(html, /class="demo-box"|data-demo-password/);
});

test('keeps quick-login autofill available in local markup', async () => {
  const html = await ejs.renderFile(path.join(__dirname, '..', 'views', 'login.ejs'), {
    title: 'Test',
    bodyClass: 'auth-body',
    user: null,
    currentPath: '/login',
    query: {},
    flash: null,
    h: util,
    demoLoginEnabled: true,
    demoPassword: 'unit-test-local-secret',
    error: null,
    values: { email: '' },
    next: ''
  });

  assert.match(html, /data-demo-password="unit-test-local-secret"/);
});
