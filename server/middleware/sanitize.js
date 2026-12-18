// Basic NoSQL-injection guard: removes keys like "$ne" or "a.b" from body, query and params
// so input such as { "email": { "$gt": "" } } can never become a MongoDB operator.
const clean = (value) => {
  if (value && typeof value === 'object') {
    Object.keys(value).forEach((key) => {
      if (key.startsWith('$') || key.includes('.')) {
        delete value[key];
      } else {
        clean(value[key]);
      }
    });
  }
};

module.exports = (req, res, next) => {
  clean(req.body);
  clean(req.query);
  clean(req.params);
  next();
};
