// Parses req.body (or req.query) with a zod schema and replaces it with the
// parsed result, so handlers only ever see clean, typed data.
export function validateBody(schema) {
  return (req, res, next) => {
    req.body = schema.parse(req.body ?? {});
    next();
  };
}

export function validateQuery(schema) {
  return (req, res, next) => {
    // req.query is a getter in Express 5, so store the parsed copy separately
    req.validQuery = schema.parse(req.query);
    next();
  };
}
