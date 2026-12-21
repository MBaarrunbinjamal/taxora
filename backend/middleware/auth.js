const jwt = require('jsonwebtoken');
const { ObjectId } = require('mongodb');

module.exports = async (req, res, next) => {
  try {
    const header = req.get('Authorization') || '';
    const token = header.startsWith('Bearer ') ? header.slice(7) : null;

    if (!token) {
      return res.status(401).json({ success: false, message: 'No token, authorization denied' });
    }

    const decoded = jwt.verify(token, process.env.SECRET_KEY);

    if (!ObjectId.isValid(decoded.id)) {
      return res.status(401).json({ success: false, message: 'Invalid token' });
    }

    const user = await req.db.collection('users').findOne(
      { _id: new ObjectId(decoded.id) },
      {
        projection: {
          password: 0,
          verificationToken: 0,
          verificationExpiry: 0,
          resetPasswordToken: 0,
          resetPasswordExpiry: 0,
          twoFactorSecret: 0,
          apiKeys: 0,
          sessions: 0,
          tokenVersion: 0
        }
      }
    );

    if (!user) {
      return res.status(401).json({ success: false, message: 'User not found' });
    }

    if (user.status === 'inactive' || user.status === 'suspended') {
      return res.status(403).json({ success: false, message: 'Account is deactivated' });
    }

    req.user = user;
    req.userId = user._id;
    next();
  } catch (error) {
    if (error.name === 'JsonWebTokenError') {
      return res.status(401).json({ success: false, message: 'Invalid token' });
    }

    if (error.name === 'TokenExpiredError') {
      return res.status(401).json({ success: false, message: 'Token expired' });
    }

    return res.status(500).json({ success: false, message: 'Server error' });
  }
};
