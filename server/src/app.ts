import fs from 'node:fs';
import path from 'node:path';
import cookieParser from 'cookie-parser';
import cors from 'cors';
import express, { type Express } from 'express';
import helmet from 'helmet';
import { env } from './config/env';
import { errorHandler, notFoundHandler } from './middleware/errorHandler';
import { apiLimiter } from './middleware/rateLimiters';
import { apiRouter } from './routes';

/** True when the Origin header points at the same host that serves the request. */
function isSameHost(origin: string, host: string | undefined): boolean {
  if (!host) return false;
  try {
    return new URL(origin).host.toLowerCase() === host.toLowerCase();
  } catch {
    return false;
  }
}

export function createApp(): Express {
  const app = express();

  // Render/Vercel terminate TLS in front of the app; trust one proxy hop for correct IPs.
  app.set('trust proxy', 1);
  app.disable('x-powered-by');

  app.use(
    helmet({
      // The canvas editor loads pattern tiles from this API and exports them to PNG,
      // so the browser must be allowed to read them from another origin.
      crossOriginResourcePolicy: { policy: 'cross-origin' },
      crossOriginEmbedderPolicy: false,
      contentSecurityPolicy: {
        directives: {
          defaultSrc: ["'self'"],
          scriptSrc: ["'self'"],
          // Tailwind and React write inline style attributes on the editor canvas.
          styleSrc: ["'self'", "'unsafe-inline'"],
          // Room photos may come from Cloudinary; canvas export uses blob: and data: images.
          imgSrc: ["'self'", 'data:', 'blob:', 'https://res.cloudinary.com'],
          fontSrc: ["'self'", 'data:'],
          connectSrc: ["'self'", 'https://res.cloudinary.com', 'https://api.cloudinary.com'],
          objectSrc: ["'none'"],
          baseUri: ["'self'"],
          formAction: ["'self'"],
          frameAncestors: ["'none'"],
        },
      },
    }),
  );

  // One origin in production. The CORS delegate sees the request host too, so a
  // production domain works even before CLIENT_URL is filled in.
  app.use(
    cors((req, callback) => {
      const origin = req.header('Origin');
      const allowed =
        !origin || env.corsOrigins.includes(origin) || isSameHost(origin, req.headers.host);
      if (!allowed) {
        callback(new Error(`Origin ${origin} is not allowed by CORS`));
        return;
      }
      callback(null, {
        origin: origin ?? false,
        credentials: true,
        methods: ['GET', 'POST', 'PATCH', 'PUT', 'DELETE', 'OPTIONS'],
      });
    }),
  );

  // Pattern tiles and other static assets sit behind CORS so a canvas can use them.
  app.use('/static', express.static(path.resolve(__dirname, '../public'), { maxAge: '7d' }));
  // Uploaded room photos. Names are random UUIDs, so the folder cannot be listed by guessing.
  app.use('/uploads', express.static(path.resolve(process.cwd(), env.uploadDir), { maxAge: '7d' }));

  app.use(express.json({ limit: '1mb' }));
  app.use(express.urlencoded({ extended: false, limit: '1mb' }));
  app.use(cookieParser());

  app.use('/api/v1', apiLimiter, apiRouter);

  // One-service deployment: serve the built React app and let the router handle its paths.
  // From server/dist/app.js the client build sits at ../../client/dist.
  const clientDir = path.resolve(__dirname, env.clientDist ?? '../../client/dist');
  if (fs.existsSync(path.join(clientDir, 'index.html'))) {
    app.use(express.static(clientDir, { index: false }));
    // Express 4 wildcard. Unknown /api, /uploads and /static paths fall through to the JSON 404.
    app.get('*', (req, res, next) => {
      if (/^\/(api|uploads|static)(\/|$)/.test(req.path)) return next();
      return res.sendFile(path.join(clientDir, 'index.html'));
    });
  }

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}
