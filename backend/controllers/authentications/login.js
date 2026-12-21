const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');

exports.login = async (req, res) => {
  try {
    const identifier = String(req.body.identifier || req.body.email || req.body.username || '').trim();
    const password = req.body.password;

    if (!identifier || !password) {
      return res.status(400).json({ success: false, message: 'Username/email and password are required' });
    }

    const normalized = identifier.toLowerCase();
    const user = await req.db.collection('users').findOne({
      $or: [{ username: identifier }, { email: normalized }]
    });

    if (!user) {
      return res.status(401).json({ success: false, message: 'Invalid credentials' });
    }

    if (!user.isVerified) {
      return res.status(403).json({ success: false, message: 'Please verify your email first' });
    }

    if (user.status === 'inactive' || user.status === 'suspended') {
      return res.status(403).json({ success: false, message: 'Account is deactivated' });
    }

    if (!user.password) {
      return res.status(400).json({
        success: false,
        message: 'This account uses Google Sign-In. Please continue with Google.'
      });
    }

    const matched = await bcrypt.compare(password, user.password);

    if (!matched) {
      return res.status(401).json({ success: false, message: 'Invalid credentials' });
    }

    const token = jwt.sign(
      { id: user._id.toString(), username: user.username, role: user.role },
      process.env.SECRET_KEY,
      { expiresIn: '7d' }
    );

    const safeUser = { ...user };
    delete safeUser.password;
    delete safeUser.verificationToken;
    delete safeUser.verificationExpiry;
    delete safeUser.resetPasswordToken;
    delete safeUser.resetPasswordExpiry;
    delete safeUser.twoFactorSecret;
    delete safeUser.apiKeys;
    delete safeUser.sessions;
    delete safeUser.tokenVersion;

    return res.json({ success: true, message: 'Login successful', token, user: safeUser });
  } catch (error) {
    return res.status(500).json({ success: false, message: 'Server error' });
  }
};

exports.logout = async (req, res) => {
  res.json({ success: true, message: 'Logged out successfully' });
};
