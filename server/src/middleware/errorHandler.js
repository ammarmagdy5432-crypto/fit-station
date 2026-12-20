import { ZodError } from 'zod';

export function errorHandler(err, _req, res, _next) {
  if (err instanceof ZodError) {
    return res.status(400).json({
      error: 'Validation failed',
      details: err.errors.map((e) => ({
        path: e.path.join('.'),
        message: e.message,
      })),
    });
  }

  if (err?.code === 'P2002') {
    return res.status(409).json({
      error: 'A record with this unique value already exists',
      fields: err.meta?.target || [],
    });
  }

  if (err?.code === 'P2025') {
    return res.status(404).json({ error: 'Requested record not found' });
  }

  if (err?.message?.includes('Only JPG, PNG, and WEBP')) {
    return res.status(400).json({ error: err.message });
  }

  const status = err.statusCode || 500;
  console.error('[API Error]', err);
  res.status(status).json({
    error: status === 500 ? 'Internal server error' : err.message,
  });
}
