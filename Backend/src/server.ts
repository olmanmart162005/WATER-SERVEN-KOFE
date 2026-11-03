import { buildApp } from './app.js';
import { loadConfig } from './config/env.js';

const config = loadConfig(process.env);
const app = await buildApp(config);

try {
  await app.listen({ host: config.host, port: config.port });
} catch (err) {
  app.log.error(err);
  process.exit(1);
}
