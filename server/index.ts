import { createServer as createViteServer } from 'vite';
import { createApiApp } from './app.ts';

async function bootstrap() {
  const app = createApiApp();
  const port = Number(process.env.PORT || 5179);

  const vite = await createViteServer({
    server: { middlewareMode: true },
    appType: 'spa',
  });

  app.use(vite.middlewares);

  app.listen(port, '0.0.0.0', () => {
    console.log(`WorkLife server & Android Live Preview ready on http://localhost:${port}`);
  });
}

void bootstrap();
