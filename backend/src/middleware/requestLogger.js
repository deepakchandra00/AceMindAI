// Request logging middleware for debugging
const requestLogger = (req, res, next) => {
  if (req.path.includes('/generate')) {
    console.log(`📝 ${req.method} ${req.path}`);
    console.log('Body:', JSON.stringify(req.body, null, 2));
    console.log('Headers:', {
      'content-type': req.headers['content-type'],
      'authorization': req.headers.authorization ? 'Bearer ***' : 'None'
    });
  }
  next();
};

module.exports = requestLogger;