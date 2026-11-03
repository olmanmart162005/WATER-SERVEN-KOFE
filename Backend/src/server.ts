import { buildApp } from './app.js';

const app = await buildApp({ nodeEnv: 'development' });

try {
  await app.listen({ host: '0.0.0.0', port: 3000 });
} catch (err) {
  app.log.error(err);
  process.exit(1);
}
