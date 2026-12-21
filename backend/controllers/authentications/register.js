const bcrypt = require('bcryptjs');
const crypto = require('crypto');
const { sendVerificationEmail } = require('../../utils/email');

exports.register = async (req, res) => {
  try {
    const username = String(req.body.username || '').trim();
    const email = String(req.body.email || '').trim().toLowerCase();
    const password = req.body.password;
    const confirmPassword = req.body.confirmPassword;

    if (!username || !email || !password || !confirmPassword) {
      return res.status(400).json({ success: false, message: 'All fields are required' });
    }

    if (password !== confirmPassword) {
      return res.status(400).json({ success: false, message: 'Passwords do not match' });
    }

    if (password.length < 6) {
      return res.status(400).json({ success: false, message: 'Password must be at least 6 characters' });
    }

    const existingUser = await req.db.collection('users').findOne({
      $or: [{ username }, { email }]
    });

    if (existingUser) {
      return res.status(400).json({ success: false, message: 'Username or email already exists' });
    }

    const passwordHash = await bcrypt.hash(password, 10);
    const verificationToken = crypto.randomBytes(32).toString('hex');
    const now = new Date();

    const newUser = {
      username,
      email,
      password: passwordHash,
      role: 'user',
      status: 'pending',
      isVerified: false,
      verificationToken,
      verificationExpiry: new Date(now.getTime() + 24 * 60 * 60 * 1000),
      createdAt: now,
      updatedAt: now
    };

    const result = await req.db.collection('users').insertOne(newUser);

    sendVerificationEmail(email, verificationToken).catch(() => {});

    return res.status(201).json({
      success: true,
      message: 'User registered successfully. Please verify your email.',
      user: { id: result.insertedId, username, email }
    });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(400).json({ success: false, message: 'Username or email already exists' });
    }
    return res.status(500).json({ success: false, message: 'Server error' });
  }
};
