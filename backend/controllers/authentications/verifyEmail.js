const crypto = require('crypto');
const jwt = require('jsonwebtoken');
const { sendVerificationEmail } = require('../../utils/email');

exports.verifyEmail = async (req, res) => {
  try {
    const token = String(req.query.token || '');

    if (!token) {
      return res.status(400).json({ success: false, message: 'Verification token is required' });
    }

    const user = await req.db.collection('users').findOne({
      verificationToken: token,
      verificationExpiry: { $gt: new Date() }
    });

    if (!user) {
      return res.status(400).json({ success: false, message: 'Invalid or expired verification token' });
    }

    await req.db.collection('users').updateOne(
      { _id: user._id },
      {
        $set: { isVerified: true, status: 'active', updatedAt: new Date() },
        $unset: { verificationToken: '', verificationExpiry: '' }
      }
    );

    const jwtToken = jwt.sign(
      { id: user._id.toString(), username: user.username, email: user.email, role: user.role },
      process.env.SECRET_KEY,
      { expiresIn: '7d' }
    );

    const safeUser = { ...user, isVerified: true, status: 'active' };
    delete safeUser.password;
    delete safeUser.verificationToken;
    delete safeUser.verificationExpiry;
    delete safeUser.resetPasswordToken;
    delete safeUser.resetPasswordExpiry;
    delete safeUser.twoFactorSecret;
    delete safeUser.apiKeys;
    delete safeUser.sessions;
    delete safeUser.tokenVersion;

    return res.status(200).json({
      success: true,
      message: 'Email verified successfully.',
      token: jwtToken,
      user: safeUser
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: 'Server error' });
  }
};

exports.resendVerification = async (req, res) => {
  try {
    const email = String(req.body.email || '').trim().toLowerCase();

    if (!email) {
      return res.status(400).json({ success: false, message: 'Email is required' });
    }

    const user = await req.db.collection('users').findOne({ email });

    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }

    if (user.isVerified) {
      return res.status(400).json({ success: false, message: 'Email already verified' });
    }

    const verificationToken = crypto.randomBytes(32).toString('hex');
    const verificationExpiry = new Date(Date.now() + 24 * 60 * 60 * 1000);

    await req.db.collection('users').updateOne(
      { _id: user._id },
      { $set: { verificationToken, verificationExpiry, updatedAt: new Date() } }
    );

    await sendVerificationEmail(email, verificationToken);

    return res.status(200).json({ success: true, message: 'Verification email sent successfully.' });
  } catch (error) {
    return res.status(500).json({ success: false, message: 'Server error' });
  }
};
