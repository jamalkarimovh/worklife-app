import fs from 'node:fs';
import path from 'node:path';
import express from 'express';
import { createApiApp } from './app.ts';

async function bootstrap() {
  const app = createApiApp();
  const port = Number(process.env.PORT || 5179);
  const isProd = process.env.NODE_ENV === 'production' || process.argv.includes('--prod');
  const distDir = path.resolve(process.cwd(), 'dist');

  if (isProd && fs.existsSync(distDir)) {
    app.use(express.static(distDir));
    app.get('*', (req, res, next) => {
      if (req.path.startsWith('/api/')) {
        next();
        return;
      }
      res.sendFile(path.join(distDir, 'index.html'));
    });
  } else {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  app.listen(port, '0.0.0.0', () => {
    console.log(`WorkLife server (${isProd ? 'production' : 'dev'}) ready on http://localhost:${port}`);
  });
}

void bootstrap();
