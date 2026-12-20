export class AppError extends Error {
  constructor(status, code, message, fields = undefined) {
    super(message);
    this.name = 'AppError';
    this.status = status;
    this.code = code;
    this.fields = fields;
  }
}

export function notFoundHandler(req, res) {
  res.status(404).json({
    error: { code: 'NOT_FOUND', message: 'Not found' },
  });
}

// eslint-disable-next-line no-unused-vars
export function errorHandler(err, req, res, next) {
  if (err instanceof AppError) {
    const body = { error: { code: err.code, message: err.message } };
    if (err.fields) {
      body.error.fields = err.fields;
    }
    return res.status(err.status).json(body);
  }

  // Log without PII or secrets (PF-105 discipline: never log body/headers).
  console.error('[error]', err?.message ?? err);

  res.status(500).json({
    error: { code: 'INTERNAL_ERROR', message: 'Internal server error' },
  });
}
