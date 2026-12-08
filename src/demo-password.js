const LOCAL_DEMO_PASSWORD = 'local-development-only';

function getDemoPassword() {
  const configured = process.env.DEMO_PASSWORD;
  if (typeof configured === 'string' && configured.trim()) return configured;

  if (process.env.NODE_ENV === 'production') {
    throw new Error('DEMO_PASSWORD must be configured when NODE_ENV=production.');
  }

  return LOCAL_DEMO_PASSWORD;
}

module.exports = { getDemoPassword };
