const logging = (req, res, next) => {
  console.log(`${new Date().toISOString()} - ${req.method} ${req.url} - User: ${req.user?.id || 'anonymous'}`);
  next();
};

module.exports = logging;