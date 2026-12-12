import express from 'express';
import cors from 'cors';
import multer from 'multer';
import { quizRouter } from '../routes/quizRoute.js';
import { authRouter } from '../routes/authRoutes.js';
import { classRouter } from '../routes/classRoutes.js';

/**
 * Builds the Express app without connecting to anything or listening on a port,
 * so tests can run it directly. `src/server.js` connects the database and starts it.
 */
export function createApp() {
  const app = express();
  app.disable('x-powered-by');

  // CORS_ORIGIN="https://app.example.com,http://localhost:5173" limits which sites may call the API.
  // Left unset (local development) every origin is allowed.
  const origins = (process.env.CORS_ORIGIN ?? '').split(',').map((o) => o.trim()).filter(Boolean);
  app.use(cors(origins.length ? { origin: origins } : undefined));
  app.use(express.json({ limit: '1mb' }));

  app.get('/', (req, res) => {
    res.json({ message: 'Welcome to your MERN application' });
  });

  app.use('/quiz', quizRouter);
  app.use('/auth', authRouter);
  app.use('/class', classRouter);

  app.use((req, res) => {
    res.status(404).json({ error: 'Not found' });
  });

  // Anything thrown or rejected in a route lands here, so it answers with JSON instead of hanging or leaking a stack trace.
  // eslint-disable-next-line no-unused-vars
  app.use((error, req, res, next) => {
    if (error instanceof multer.MulterError) {
      const message = error.code === 'LIMIT_FILE_SIZE' ? 'That image is too large (8 MB max).' : 'The upload was rejected.';
      return res.status(400).json({ error: message });
    }
    if (error?.status && error.status < 500) {
      return res.status(error.status).json({ error: error.message });
    }
    if (error?.type === 'entity.parse.failed') {
      return res.status(400).json({ error: 'The request body is not valid JSON.' });
    }
    console.error(`${req.method} ${req.originalUrl} failed:`, error);
    return res.status(500).json({ error: 'Something went wrong on the server.' });
  });

  return app;
}
