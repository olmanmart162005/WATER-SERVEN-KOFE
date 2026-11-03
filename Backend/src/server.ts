import { buildApp } from './app.js';
import { loadConfig } from './config/env.js';
import { createSecurityRuntime } from './security/runtime.js';

const config = loadConfig(process.env);
const security = await createSecurityRuntime(process.env, config.corsOrigins);
const app = await buildApp(config, { security: security?.runtime });
if (security) app.addHook('onClose', () => security.close());
for (const signal of ['SIGINT', 'SIGTERM'] as const) {
  process.once(signal, () => { void app.close(); });
}

try {
  await app.listen({ host: config.host, port: config.port });
} catch (err) {
  app.log.error(err);
  await app.close();
  process.exit(1);
}
