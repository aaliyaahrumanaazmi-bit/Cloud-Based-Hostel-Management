/**
 * Zod request validation middleware.
 * Validates req.body, req.query, or req.params and replaces it with parsed output.
 */
export function validate(schema, target = 'body') {
  return (req, _res, next) => {
    try {
      req[target] = schema.parse(req[target]);
      next();
    } catch (err) {
      next(err);
    }
  };
}
