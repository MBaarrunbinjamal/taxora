const os = require('os');
const { MongoClient } = require('mongodb');
const request = require('supertest');
const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');


process.env.SECRET_KEY = 'test_super_secret_jwt_key';
process.env.FRONTEND_URL = 'http://localhost:3000';

jest.setTimeout(60000);

jest.mock('../utils/email', () => ({
    sendVerificationEmail: jest.fn().mockResolvedValue(true),
    sendResetPasswordEmail: jest.fn().mockResolvedValue(true),
}));

const { sendVerificationEmail, sendResetPasswordEmail } = require('../utils/email');
const { register } = require('../controllers/authentications/register');
const { login, logout } = require('../controllers/authentications/login');
const { verifyEmail, resendVerification } = require('../controllers/authentications/verifyEmail');
const { forgotPassword, resetPassword } = require('../controllers/authentications/forgotPassword');
const authMiddleware = require('../middleware/auth');
const adminAuthMiddleware = require('../middleware/Adminauth');

let client;
let db;
let app;

const TEST_DB_NAME = 'taxora_test';
const MONGO_URI = 'mongodb://127.0.0.1:27017';

beforeAll(async () => {
   client = new MongoClient(MONGO_URI, {
    runtimeAdapters: {
        os: os
    }
});

await client.connect();
db = client.db(TEST_DB_NAME);

    app = express();
    app.use(express.json());

    app.use((req, res, next) => {
        req.db = db;
        next();
    });

    app.post('/api/auth/register', register);
    app.post('/api/auth/login', login);
    app.post('/api/auth/logout', logout);
    app.get('/api/auth/verify-email', verifyEmail);
    app.post('/api/auth/resend-verification', resendVerification);
    app.post('/api/auth/forgot-password', forgotPassword);
    app.post('/api/auth/reset-password', resetPassword);

    app.get('/api/protected/user', authMiddleware, (req, res) => {
        res.status(200).json({
            success: true,
            userId: req.userId
        });
    });

    app.get('/api/protected/admin', adminAuthMiddleware, (req, res) => {
        res.status(200).json({
            success: true,
            role: req.user.role
        });
    });
}, 60000);

beforeEach(async () => {
    await db.collection('users').deleteMany({});
    jest.clearAllMocks();
});

afterAll(async () => {
    if (client) {
        await client.close();
    }
}, 60000);

describe('POST /api/auth/register', () => {
    it('should register a new user successfully and send verification email', async () => {
        const res = await request(app)
            .post('/api/auth/register')
            .send({
                username: 'baarrun',
                email: 'baarrun@example.com',
                password: 'Password123!',
                confirmPassword: 'Password123!'
            });

        expect(res.statusCode).toBe(201);
        expect(res.body.success).toBe(true);
        expect(res.body.user.email).toBe('baarrun@example.com');

        const dbUser = await db.collection('users').findOne({
            email: 'baarrun@example.com'
        });

        expect(dbUser).not.toBeNull();
        expect(dbUser.isVerified).toBe(false);
        expect(dbUser.status).toBe('pending');
        expect(dbUser.verificationToken).toBeDefined();
        expect(sendVerificationEmail).toHaveBeenCalledTimes(1);
    });

    it('should fail if required fields are missing', async () => {
        const res = await request(app)
            .post('/api/auth/register')
            .send({
                username: 'baarrun',
                email: 'baarrun@example.com'
            });

        expect(res.statusCode).toBe(400);
        expect(res.body.message).toBe('All fields are required');
    });

    it('should fail if passwords do not match', async () => {
        const res = await request(app)
            .post('/api/auth/register')
            .send({
                username: 'baarrun',
                email: 'baarrun@example.com',
                password: 'Password123!',
                confirmPassword: 'WrongPassword!'
            });

        expect(res.statusCode).toBe(400);
        expect(res.body.message).toBe('Passwords do not match');
    });

    it('should fail if username or email already exists', async () => {
        await db.collection('users').insertOne({
            username: 'baarrun',
            email: 'baarrun@example.com',
            password: 'hashedpassword'
        });

        const res = await request(app)
            .post('/api/auth/register')
            .send({
                username: 'baarrun',
                email: 'other@example.com',
                password: 'Password123!',
                confirmPassword: 'Password123!'
            });

        expect(res.statusCode).toBe(400);
        expect(res.body.message).toBe('Username or email already exists');
    });
});

describe('Email Verification & Resend', () => {
    it('should verify email with valid token and return JWT', async () => {
        const token = 'valid_verify_token_123';

        await db.collection('users').insertOne({
            username: 'baarrun',
            email: 'baarrun@example.com',
            password: 'hashedpassword',
            role: 'user',
            status: 'pending',
            isVerified: false,
            verificationToken: token,
            verificationExpiry: new Date(Date.now() + 3600000)
        });

        const res = await request(app)
            .get(`/api/auth/verify-email?token=${token}`);

        expect(res.statusCode).toBe(200);
        expect(res.body.success).toBe(true);
        expect(res.body.token).toBeDefined();
        expect(res.body.user.isVerified).toBe(true);
        expect(res.body.user.status).toBe('active');
        expect(res.body.user.password).toBeUndefined();

        const updatedUser = await db.collection('users').findOne({
            email: 'baarrun@example.com'
        });

        expect(updatedUser.isVerified).toBe(true);
        expect(updatedUser.verificationToken).toBeUndefined();
    });

    it('should fail if verification token is missing', async () => {
        const res = await request(app)
            .get('/api/auth/verify-email');

        expect(res.statusCode).toBe(400);
        expect(res.body.message).toBe('Verification token is required');
    });

    it('should fail if verification token is expired or invalid', async () => {
        const expiredToken = 'expired_token_123';

        await db.collection('users').insertOne({
            email: 'baarrun@example.com',
            verificationToken: expiredToken,
            verificationExpiry: new Date(Date.now() - 3600000)
        });

        const res = await request(app)
            .get(`/api/auth/verify-email?token=${expiredToken}`);

        expect(res.statusCode).toBe(400);
        expect(res.body.message).toBe('Invalid or expired verification token');
    });

    it('should resend verification email for unverified user', async () => {
        await db.collection('users').insertOne({
            email: 'baarrun@example.com',
            isVerified: false
        });

        const res = await request(app)
            .post('/api/auth/resend-verification')
            .send({
                email: 'baarrun@example.com'
            });

        expect(res.statusCode).toBe(200);
        expect(res.body.success).toBe(true);
        expect(sendVerificationEmail).toHaveBeenCalledTimes(1);
    });

    it('should fail if email is already verified', async () => {
        await db.collection('users').insertOne({
            email: 'baarrun@example.com',
            isVerified: true
        });

        const res = await request(app)
            .post('/api/auth/resend-verification')
            .send({
                email: 'baarrun@example.com'
            });

        expect(res.statusCode).toBe(400);
        expect(res.body.message).toBe('Email already verified');
    });
});

describe('Login & Logout', () => {
    it('should login verified active user with email', async () => {
        const hashedPassword = await bcrypt.hash('Password123!', 10);

        await db.collection('users').insertOne({
            username: 'baarrun',
            email: 'baarrun@example.com',
            password: hashedPassword,
            isVerified: true,
            status: 'active',
            role: 'user'
        });

        const res = await request(app)
            .post('/api/auth/login')
            .send({
                identifier: 'baarrun@example.com',
                password: 'Password123!'
            });

        expect(res.statusCode).toBe(200);
        expect(res.body.success).toBe(true);
        expect(res.body.token).toBeDefined();
        expect(res.body.user.password).toBeUndefined();
    });

    it('should login verified active user with username', async () => {
        const hashedPassword = await bcrypt.hash('Password123!', 10);

        await db.collection('users').insertOne({
            username: 'baarrun',
            email: 'baarrun@example.com',
            password: hashedPassword,
            isVerified: true,
            status: 'active'
        });

        const res = await request(app)
            .post('/api/auth/login')
            .send({
                identifier: 'baarrun',
                password: 'Password123!'
            });

        expect(res.statusCode).toBe(200);
        expect(res.body.success).toBe(true);
    });

    it('should block unverified user', async () => {
        const hashedPassword = await bcrypt.hash('Password123!', 10);

        await db.collection('users').insertOne({
            username: 'baarrun',
            email: 'baarrun@example.com',
            password: hashedPassword,
            isVerified: false,
            status: 'pending'
        });

        const res = await request(app)
            .post('/api/auth/login')
            .send({
                identifier: 'baarrun@example.com',
                password: 'Password123!'
            });

        expect(res.statusCode).toBe(403);
        expect(res.body.message).toBe('Please verify your email first');
    });

    it('should block deactivated user', async () => {
        const hashedPassword = await bcrypt.hash('Password123!', 10);

        await db.collection('users').insertOne({
            username: 'baarrun',
            email: 'baarrun@example.com',
            password: hashedPassword,
            isVerified: true,
            status: 'inactive'
        });

        const res = await request(app)
            .post('/api/auth/login')
            .send({
                identifier: 'baarrun@example.com',
                password: 'Password123!'
            });

        expect(res.statusCode).toBe(403);
        expect(res.body.message).toBe('Account is deactivated');
    });

    it('should reject Google Sign-In account without password', async () => {
        await db.collection('users').insertOne({
            username: 'googleuser',
            email: 'google@example.com',
            isVerified: true,
            status: 'active'
        });

        const res = await request(app)
            .post('/api/auth/login')
            .send({
                identifier: 'google@example.com',
                password: 'Password123!'
            });

        expect(res.statusCode).toBe(400);
        expect(res.body.message).toMatch(/Google Sign-In/);
    });

    it('should reject wrong password', async () => {
        const hashedPassword = await bcrypt.hash('Password123!', 10);

        await db.collection('users').insertOne({
            username: 'baarrun',
            email: 'baarrun@example.com',
            password: hashedPassword,
            isVerified: true,
            status: 'active'
        });

        const res = await request(app)
            .post('/api/auth/login')
            .send({
                identifier: 'baarrun',
                password: 'WrongPassword!'
            });

        expect(res.statusCode).toBe(401);
        expect(res.body.message).toBe('Invalid credentials');
    });

    it('should logout successfully', async () => {
        const res = await request(app)
            .post('/api/auth/logout');

        expect(res.statusCode).toBe(200);
        expect(res.body.message).toBe('Logged out successfully');
    });
});

describe('Forgot & Reset Password', () => {
    it('should generate reset token and send email', async () => {
        await db.collection('users').insertOne({
            email: 'baarrun@example.com'
        });

        const res = await request(app)
            .post('/api/auth/forgot-password')
            .send({
                email: 'baarrun@example.com'
            });

        expect(res.statusCode).toBe(200);
        expect(res.body.success).toBe(true);
        expect(sendResetPasswordEmail).toHaveBeenCalledTimes(1);

        const updatedUser = await db.collection('users').findOne({
            email: 'baarrun@example.com'
        });

        expect(updatedUser.resetPasswordToken).toBeDefined();
        expect(updatedUser.resetPasswordExpiry).toBeDefined();
    });

    it('should return 404 for unknown email', async () => {
        const res = await request(app)
            .post('/api/auth/forgot-password')
            .send({
                email: 'unknown@example.com'
            });

        expect(res.statusCode).toBe(404);
        expect(res.body.message).toBe('User not found');
    });

    it('should reset password with valid token', async () => {
        const resetToken = 'valid_reset_token_xyz';

        await db.collection('users').insertOne({
            email: 'baarrun@example.com',
            password: 'old_hashed_password',
            resetPasswordToken: resetToken,
            resetPasswordExpiry: new Date(Date.now() + 3600000)
        });

        const res = await request(app)
            .post('/api/auth/reset-password')
            .send({
                token: resetToken,
                newPassword: 'NewStrongPassword123'
            });

        expect(res.statusCode).toBe(200);
        expect(res.body.message).toBe('Password reset successfully');

        const updatedUser = await db.collection('users').findOne({
            email: 'baarrun@example.com'
        });

        expect(updatedUser.resetPasswordToken).toBeNull();

        const isNewPassValid = await bcrypt.compare(
            'NewStrongPassword123',
            updatedUser.password
        );

        expect(isNewPassValid).toBe(true);
    });

    it('should reject password shorter than 6 characters', async () => {
        const res = await request(app)
            .post('/api/auth/reset-password')
            .send({
                token: 'any_token',
                newPassword: '123'
            });

        expect(res.statusCode).toBe(400);
        expect(res.body.message).toBe('Password must be at least 6 characters');
    });

    it('should reject expired or invalid reset token', async () => {
        await db.collection('users').insertOne({
            email: 'baarrun@example.com',
            resetPasswordToken: 'expired_reset',
            resetPasswordExpiry: new Date(Date.now() - 10000)
        });

        const res = await request(app)
            .post('/api/auth/reset-password')
            .send({
                token: 'expired_reset',
                newPassword: 'ValidPassword123'
            });

        expect(res.statusCode).toBe(400);
        expect(res.body.message).toBe('Invalid or expired reset token');
    });
});

describe('Auth & Admin Middlewares', () => {
    it('should deny access if no token is provided', async () => {
        const res = await request(app)
            .get('/api/protected/user');

        expect(res.statusCode).toBe(401);
        expect(res.body.message).toBe('No token, authorization denied');
    });

    it('should deny access if token is invalid', async () => {
        const res = await request(app)
            .get('/api/protected/user')
            .set('Authorization', 'Bearer invalid.jwt.token');

        expect(res.statusCode).toBe(401);
        expect(res.body.message).toBe('Invalid token');
    });

    it('should allow valid user token on user route', async () => {
        const insertRes = await db.collection('users').insertOne({
            username: 'baarrun',
            role: 'user'
        });

        const token = jwt.sign(
            { id: insertRes.insertedId.toString() },
            process.env.SECRET_KEY
        );

        const res = await request(app)
            .get('/api/protected/user')
            .set('Authorization', `Bearer ${token}`);

        expect(res.statusCode).toBe(200);
        expect(res.body.success).toBe(true);
    });

    it('should block regular user from admin route', async () => {
        const insertRes = await db.collection('users').insertOne({
            username: 'baarrun',
            role: 'user'
        });

        const token = jwt.sign(
            { id: insertRes.insertedId.toString() },
            process.env.SECRET_KEY
        );

        const res = await request(app)
            .get('/api/protected/admin')
            .set('Authorization', `Bearer ${token}`);

        expect(res.statusCode).toBe(403);
        expect(res.body.message).toBe('Access denied, admin only');
    });

    it('should allow admin user on admin route', async () => {
        const insertRes = await db.collection('users').insertOne({
            username: 'adminuser',
            role: 'admin'
        });

        const token = jwt.sign(
            { id: insertRes.insertedId.toString() },
            process.env.SECRET_KEY
        );

        const res = await request(app)
            .get('/api/protected/admin')
            .set('Authorization', `Bearer ${token}`);

        expect(res.statusCode).toBe(200);
        expect(res.body.role).toBe('admin');
    });
});
