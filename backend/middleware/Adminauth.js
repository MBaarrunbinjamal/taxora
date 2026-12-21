const auth = require('./auth');

module.exports = (req, res, next) => {
  auth(req, res, error => {
    if (error) return next(error);

    if (!req.user || !['admin', 'super_admin'].includes(req.user.role)) {
      return res.status(403).json({ success: false, message: 'Access denied, admin only' });
    }

    next();
  });
};
