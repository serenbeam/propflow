export function validate({ body, query, params } = {}) {
  return (req, res, next) => {
    try {
      if (body) {
        req.body = body.parse(req.body);
      }
      if (query) {
        req.query = query.parse(req.query);
      }
      if (params) {
        req.params = params.parse(req.params);
      }
      next();
    } catch (err) {
      if (err?.name === 'ZodError') {
        const fields = {};
        for (const issue of err.issues) {
          const key = issue.path.join('.') || '_';
          if (!fields[key]) {
            fields[key] = [];
          }
          fields[key].push(issue.message);
        }
        return res.status(422).json({
          error: { code: 'VALIDATION_ERROR', message: 'Validation failed', fields },
        });
      }
      next(err);
    }
  };
}
