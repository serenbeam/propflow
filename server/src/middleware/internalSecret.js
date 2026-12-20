import crypto from 'node:crypto';
import { config } from '../config.js';

function digest(value) {
  return crypto.createHash('sha256').update(String(value)).digest();
}

export function requireInternalSecret(req, res, next) {
  const provided = req.headers['x-internal-secret'];

  if (!provided) {
    return res.status(401).json({
      error: { code: 'UNAUTHORIZED', message: 'Missing internal secret' },
    });
  }

  const providedDigest = digest(provided);
  const expectedDigest = digest(config.n8nSharedSecret);

  if (
    providedDigest.length !== expectedDigest.length ||
    !crypto.timingSafeEqual(providedDigest, expectedDigest)
  ) {
    return res.status(401).json({
      error: { code: 'UNAUTHORIZED', message: 'Invalid internal secret' },
    });
  }

  return next();
}
