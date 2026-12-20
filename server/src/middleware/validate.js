import ApiError from '../utils/ApiError.js';

// Usage: router.post('/x', validate(schema), handler)
export default function validate(schema) {
  return (req, res, next) => {
    const result = schema.safeParse(req.body);
    if (!result.success) {
      const details = result.error.issues.map((i) => ({
        field: i.path.join('.'),
        message: i.message,
      }));
      return next(new ApiError(400, details[0]?.message || 'Validation failed', details));
    }
    req.body = result.data;
    next();
  };
}