
const request = require('supertest');
const express = require('express');
const os = require('os');
const jwt = require('jsonwebtoken');
const { MongoClient, ObjectId } = require('mongodb');
const path = require('path');
const fs = require('fs');

process.env.SECRET_KEY = 'test_super_secret_jwt_key';

const { createResourceController } = require('../controllers/resourceController');
const routes = require('../routes/routes');

let client;
let db;
let app;
let user;
let admin;
let userToken;
let adminToken;

const TEST_DB_NAME = 'taxora_test';
const MONGO_URI = 'mongodb://127.0.0.1:27017';

const collections = [
    'users',
    'income',
    'expenses',
    'withholding',
    'notifications',
    'support-tickets',
    'calculations',
    'documents',
    'preparationPacks',
    'announcements',
    'tax-rules',
    'content',
    'roles',
    'settings',
    'audit-logs', 'currency-rates', 'currency-conversions', 'privacy-requests',
    'demo-payments', 'demo-submissions', 'preparationPacks'
];

const makeToken = id => jwt.sign(
    { id: String(id) },
    process.env.SECRET_KEY,
    { expiresIn: '1h' }
);

beforeAll(async () => {
    client = new MongoClient(MONGO_URI, {
        runtimeAdapters: { os }
    });

    await client.connect();
    db = client.db(TEST_DB_NAME);

    app = express();
    app.use(express.json());
    app.use(express.urlencoded({ extended: true }));

    app.use('/api', (req, res, next) => {
        req.db = db;
        next();
    });

    app.use('/api', routes);
});

beforeEach(async () => {
    for (const name of collections) {
        await db.collection(name).deleteMany({});
    }

    const userResult = await db.collection('users').insertOne({
        username: 'testuser',
        email: 'testuser@example.com',
        password: 'hashedpassword',
        role: 'user',
        status: 'active',
        isVerified: true,
        createdAt: new Date()
    });

    const adminResult = await db.collection('users').insertOne({
        username: 'testadmin',
        email: 'admin@example.com',
        password: 'hashedpassword',
        role: 'admin',
        status: 'active',
        isVerified: true,
        createdAt: new Date()
    });

    user = userResult.insertedId;
    admin = adminResult.insertedId;

    userToken = makeToken(user);
    adminToken = makeToken(admin);
});

afterAll(async () => {
    await client.close();
});

const userRequest = () => request(app)
    .get('/api/income')
    .set('Authorization', `Bearer ${userToken}`);

const authRequest = method => url =>
    request(app)[method](url)
        .set('Authorization', `Bearer ${userToken}`);

const adminRequest = method => url =>
    request(app)[method](url)
        .set('Authorization', `Bearer ${adminToken}`);

describe('User Resource APIs', () => {
    const resources = [
        'income',
        'expenses',
        'withholding',
        'notifications',
        'support-tickets',
        'calculations'
    ];

    it.each(resources)('%s should reject requests without authentication', async resource => {
        const res = await request(app).get(`/api/${resource}`);

        expect(res.statusCode).toBe(401);
        expect(res.body.success).toBe(false);
    });

    it.each(resources)('%s should create a record', async resource => {
        const res = await authRequest('post')(`/api/${resource}`)
            .send({
                title: 'Test Record',
                amount: 5000,
                description: 'Automated test'
            });

        expect(res.statusCode).toBe(201);
        expect(res.body.success).toBe(true);
        expect(res.body.data.userId.toString()).toBe(user.toString());
    });

    it.each(resources)('%s should list only the current user records', async resource => {
        await db.collection(resource).insertMany([
            {
                userId: user,
                title: 'My Record',
                createdAt: new Date()
            },
            {
                userId: admin,
                title: 'Other User Record',
                createdAt: new Date()
            }
        ]);

        const res = await authRequest('get')(`/api/${resource}`);

        expect(res.statusCode).toBe(200);
        expect(res.body.count).toBe(1);
        expect(res.body.data[0].title).toBe('My Record');
    });

    it.each(resources)('%s should retrieve a record by ID', async resource => {
        const result = await db.collection(resource).insertOne({
            userId: user,
            title: 'Single Record',
            createdAt: new Date()
        });

        const res = await authRequest('get')(
            `/api/${resource}/${result.insertedId}`
        );

        expect(res.statusCode).toBe(200);
        expect(res.body.data.title).toBe('Single Record');
    });

    it.each(resources)('%s should update a record', async resource => {
        const result = await db.collection(resource).insertOne({
            userId: user,
            title: 'Old Title',
            createdAt: new Date()
        });

        const res = await authRequest('put')(
            `/api/${resource}/${result.insertedId}`
        ).send({ title: 'Updated Title' });

        expect(res.statusCode).toBe(200);
        expect(res.body.success).toBe(true);

        const updated = await db.collection(resource).findOne({
            _id: result.insertedId
        });

        expect(updated.title).toBe('Updated Title');
    });

    it.each(resources)('%s should delete a record', async resource => {
        const result = await db.collection(resource).insertOne({
            userId: user,
            title: 'Delete Me'
        });

        const res = await authRequest('delete')(
            `/api/${resource}/${result.insertedId}`
        );

        expect(res.statusCode).toBe(200);

        const deleted = await db.collection(resource).findOne({
            _id: result.insertedId
        });

        expect(deleted).toBeNull();
    });

    it.each(resources)('%s should prevent access to another user record', async resource => {
        const result = await db.collection(resource).insertOne({
            userId: admin,
            title: 'Private Record'
        });

        const res = await authRequest('get')(
            `/api/${resource}/${result.insertedId}`
        );

        expect(res.statusCode).toBe(404);
    });

    it('should reject invalid record IDs', async () => {
        const res = await userRequest().then(() =>
            request(app)
                .get('/api/income/invalid-id')
                .set('Authorization', `Bearer ${userToken}`)
        );

        expect(res.statusCode).toBe(400);
    });

    it('should not allow changing reserved user fields', async () => {
        const result = await db.collection('income').insertOne({
            userId: user,
            title: 'Original'
        });

        const res = await authRequest('put')(
            `/api/income/${result.insertedId}`
        ).send({
            title: 'Updated',
            userId: admin.toString(),
            role: 'admin',
            password: 'newpassword'
        });

        expect(res.statusCode).toBe(200);

        const updated = await db.collection('income').findOne({
            _id: result.insertedId
        });

        expect(updated.userId.toString()).toBe(user.toString());
        expect(updated.role).toBeUndefined();
        expect(updated.password).toBeUndefined();
    });

    it('should reject empty record creation', async () => {
        const res = await authRequest('post')('/api/income').send({});

        expect(res.statusCode).toBe(400);
    });

    it('should reject empty record updates', async () => {
        const result = await db.collection('income').insertOne({
            userId: user,
            title: 'Original'
        });

        const res = await authRequest('put')(
            `/api/income/${result.insertedId}`
        ).send({});

        expect(res.statusCode).toBe(400);
    });
});

describe('Documents APIs', () => {
    it('should list only the current user documents', async () => {
        await db.collection('documents').insertMany([
            { userId: user, filename: 'mine.pdf', createdAt: new Date() },
            { userId: admin, filename: 'other.pdf', createdAt: new Date() }
        ]);

        const res = await authRequest('get')('/api/documents');

        expect(res.statusCode).toBe(200);
        expect(res.body.count).toBe(1);
        expect(res.body.data[0].filename).toBe('mine.pdf');
    });

    it('should upload a PDF document', async () => {
        const res = await request(app)
            .post('/api/documents/upload')
            .set('Authorization', `Bearer ${userToken}`)
            .attach('file', Buffer.from('%PDF-1.4\n1 0 obj\n<<>>\nendobj\n%%EOF'), {
                filename: 'test.pdf',
                contentType: 'application/pdf'
            });

        expect(res.statusCode).toBe(201);
        expect(res.body.success).toBe(true);
        expect(res.body.data.filename).toBe('test.pdf');

        const saved = await db.collection('documents').findOne({
            filename: 'test.pdf',
            userId: user
        });

        expect(saved).not.toBeNull();

        if (saved?.storedName) {
            const filePath = path.join(
                __dirname,
                '..',
                'uploads',
                saved.storedName
            );

            if (fs.existsSync(filePath)) {
                fs.unlinkSync(filePath);
            }

            await db.collection('documents').deleteOne({
                _id: saved._id
            });
        }
    });

    it('should reject unsupported file types', async () => {
        const res = await request(app)
            .post('/api/documents/upload')
            .set('Authorization', `Bearer ${userToken}`)
            .attach('file', Buffer.from('test'), {
                filename: 'test.exe',
                contentType: 'application/octet-stream'
            });

        expect(res.statusCode).toBe(400);
    });

    it('should reject upload without a file', async () => {
        const res = await request(app)
            .post('/api/documents/upload')
            .set('Authorization', `Bearer ${userToken}`);

        expect(res.statusCode).toBe(400);
    });

    it('should not download another user document', async () => {
        const result = await db.collection('documents').insertOne({
            userId: admin,
            filename: 'private.pdf',
            storedName: 'private.pdf'
        });

        const res = await authRequest('get')(
            `/api/documents/${result.insertedId}/download`
        );

        expect(res.statusCode).toBe(404);
    });

    it('should reject invalid document IDs', async () => {
        const res = await authRequest('delete')('/api/documents/invalid-id');

        expect(res.statusCode).toBe(400);
    });

    it('should delete a document record', async () => {
        const result = await db.collection('documents').insertOne({
            userId: user,
            filename: 'test.pdf',
            storedName: 'missing-test-file.pdf'
        });

        const res = await authRequest('delete')(
            `/api/documents/${result.insertedId}`
        );

        expect(res.statusCode).toBe(200);

        const deleted = await db.collection('documents').findOne({
            _id: result.insertedId
        });

        expect(deleted).toBeNull();
    });
});

describe('Dashboard API', () => {
    it('should return dashboard totals for the logged-in user', async () => {
        await db.collection('income').insertMany([
            { userId: user, amount: 10000 },
            { userId: user, amount: 5000 },
            { userId: admin, amount: 90000 }
        ]);

        await db.collection('expenses').insertOne({
            userId: user,
            amount: 2000
        });

        await db.collection('withholding').insertOne({
            userId: user,
            amount: 1000
        });

        const res = await authRequest('get')('/api/dashboard');

        expect(res.statusCode).toBe(200);
        expect(res.body.data.totalIncome).toBe(15000);
        expect(res.body.data.totalExpenses).toBe(2000);
        expect(res.body.data.totalWithholding).toBe(1000);
        expect(res.body.data.demoMode).toBe(true);
    });

    it('should require authentication', async () => {
        const res = await request(app).get('/api/dashboard');

        expect(res.statusCode).toBe(401);
    });
});

describe('Tax Calculator API', () => {
    it('should calculate demo tax for valid input', async () => {
        const res = await authRequest('post')('/api/tax/calculate-demo')
            .send({
                annualIncome: 1000000,
                withholding: 50000,
                currency: 'PKR',
                taxYear: 'Demo 2026'
            });

        expect(res.statusCode).toBe(200);
        expect(res.body.success).toBe(true);
        expect(res.body.data.estimatedTax).toBe(0);
        expect(res.body.data.estimatedBalance).toBe(-50000);
        expect(res.body.data.ruleVersion).toBe('DEMO-NOT-A-TAX-RULE');

        const saved = await db.collection('calculations').findOne({
            userId: user
        });

        expect(saved).not.toBeNull();
        expect(saved.annualIncome).toBe(1000000);
    });

    it('should reject negative income', async () => {
        const res = await authRequest('post')('/api/tax/calculate-demo')
            .send({ annualIncome: -1000 });

        expect(res.statusCode).toBe(400);
    });

    it('should reject invalid income', async () => {
        const res = await authRequest('post')('/api/tax/calculate-demo')
            .send({ annualIncome: 'invalid' });

        expect(res.statusCode).toBe(400);
    });

    it('should reject negative withholding', async () => {
        const res = await authRequest('post')('/api/tax/calculate-demo')
            .send({
                annualIncome: 100000,
                withholding: -500
            });

        expect(res.statusCode).toBe(400);
    });

    it('should require authentication', async () => {
        const res = await request(app)
            .post('/api/tax/calculate-demo')
            .send({ annualIncome: 100000 });

        expect(res.statusCode).toBe(401);
    });
});

describe('Reports APIs', () => {
    beforeEach(async () => {
        await db.collection('income').insertMany([
            { userId: user, amount: 10000 },
            { userId: user, amount: 5000 },
            { userId: admin, amount: 90000 }
        ]);

        await db.collection('expenses').insertOne({
            userId: user,
            amount: 2000
        });

        await db.collection('withholding').insertOne({
            userId: user,
            amount: 1000
        });
    });

    it('should return report summary', async () => {
        const res = await authRequest('get')('/api/reports/summary');

        expect(res.statusCode).toBe(200);
        expect(res.body.data.incomeTotal).toBe(15000);
        expect(res.body.data.expenseTotal).toBe(2000);
        expect(res.body.data.withholdingTotal).toBe(1000);
        expect(res.body.data.demoMode).toBe(true);
    });

    it('should export income as CSV', async () => {
        const res = await authRequest('get')('/api/reports/export.csv');

        expect(res.statusCode).toBe(200);
        expect(res.headers['content-type']).toContain('text/csv');
        expect(res.text).toContain('"Type","Date","Source","Payer"');
        expect(res.text).toContain('10000');
        expect(res.text).not.toContain('90000');
    });

    it('should require authentication for reports', async () => {
        const res = await request(app).get('/api/reports/summary');

        expect(res.statusCode).toBe(401);
    });
});

describe('Tax Preparation API', () => {
    it('should generate a preparation pack', async () => {
        await db.collection('income').insertOne({
            userId: user,
            amount: 50000
        });

        const res = await authRequest('post')('/api/tax-preparation/pack')
            .send({ taxYear: 'Demo 2026' });

        expect(res.statusCode).toBe(201);
        expect(res.body.success).toBe(true);
        expect(res.body.data.user.email).toBe('testuser@example.com');
        expect(res.body.data.income).toHaveLength(1);
        expect(res.body.data.notice).toContain('does not submit a return to FBR');

        const saved = await db.collection('preparationPacks').findOne({
            userId: user
        });

        expect(saved).not.toBeNull();
    });

    it('should require authentication', async () => {
        const res = await request(app)
            .post('/api/tax-preparation/pack')
            .send({});

        expect(res.statusCode).toBe(401);
    });
});

describe('Admin APIs', () => {
    it('should deny regular users access to admin overview', async () => {
        const res = await authRequest('get')('/api/admin/overview');

        expect(res.statusCode).toBe(403);
    });

    it('should return admin overview', async () => {
        const res = await adminRequest('get')('/api/admin/overview');

        expect(res.statusCode).toBe(200);
        expect(res.body.success).toBe(true);
        expect(res.body.data.registeredUsers).toBe(2);
    });

    it('should return admin analytics', async () => {
        const res = await adminRequest('get')('/api/admin/analytics');

        expect(res.statusCode).toBe(200);
        expect(res.body.data.users).toBe(2);
        expect(res.body.data.demoMode).toBe(true);
    });

    it('should list users without password or private tokens', async () => {
        const res = await adminRequest('get')('/api/admin/users');

        expect(res.statusCode).toBe(200);
        expect(res.body.count).toBe(2);

        for (const item of res.body.data) {
            expect(item.password).toBeUndefined();
            expect(item.verificationToken).toBeUndefined();
            expect(item.resetPasswordToken).toBeUndefined();
        }
    });

    it('should update a user status', async () => {
        const target = await db.collection('users').insertOne({
            username: 'targetuser',
            email: 'target@example.com',
            role: 'user',
            status: 'active'
        });

        const res = await adminRequest('patch')(
            `/api/admin/users/${target.insertedId}/status`
        ).send({ status: 'suspended' });

        expect(res.statusCode).toBe(200);

        const updated = await db.collection('users').findOne({
            _id: target.insertedId
        });

        expect(updated.status).toBe('suspended');

        const log = await db.collection('audit-logs').findOne({
            action: 'user.status.update'
        });

        expect(log).not.toBeNull();
    });

    it('should reject an invalid user status', async () => {
        const target = await db.collection('users').insertOne({
            username: 'targetuser',
            email: 'target@example.com'
        });

        const res = await adminRequest('patch')(
            `/api/admin/users/${target.insertedId}/status`
        ).send({ status: 'unknown' });

        expect(res.statusCode).toBe(400);
    });

    it('should prevent an admin from changing their own status', async () => {
        const res = await adminRequest('patch')(
            `/api/admin/users/${admin}/status`
        ).send({ status: 'inactive' });

        expect(res.statusCode).toBe(400);
    });

    it('should prevent a regular admin from granting admin access', async () => {
        const target = await db.collection('users').insertOne({
            username: 'targetuser',
            email: 'target@example.com',
            role: 'user'
        });

        const res = await adminRequest('patch')(
            `/api/admin/users/${target.insertedId}/role`
        ).send({ role: 'admin' });

        expect(res.statusCode).toBe(403);

        const updated = await db.collection('users').findOne({
            _id: target.insertedId
        });

        expect(updated.role).toBe('user');
    });

    it('should reject invalid user roles', async () => {
        const target = await db.collection('users').insertOne({
            username: 'targetuser',
            email: 'target@example.com'
        });

        const res = await adminRequest('patch')(
            `/api/admin/users/${target.insertedId}/role`
        ).send({ role: 'super_admin' });

        expect(res.statusCode).toBe(400);
    });

    it('should prevent an admin from changing their own role', async () => {
        const res = await adminRequest('patch')(
            `/api/admin/users/${admin}/role`
        ).send({ role: 'user' });

        expect(res.statusCode).toBe(400);
    });

    it('should list audit logs', async () => {
        await db.collection('audit-logs').insertOne({
            action: 'test.action',
            createdAt: new Date()
        });

        const res = await adminRequest('get')('/api/admin/audit-logs');

        expect(res.statusCode).toBe(200);
        expect(res.body.count).toBe(1);
    });

    it('should list support tickets for admin', async () => {
        await db.collection('support-tickets').insertOne({
            userId: user,
            title: 'Help needed',
            status: 'new',
            createdAt: new Date()
        });

        const res = await adminRequest('get')('/api/admin/support-tickets');

        expect(res.statusCode).toBe(200);
        expect(res.body.count).toBe(1);
    });

    it('should update a support ticket status', async () => {
        const ticket = await db.collection('support-tickets').insertOne({
            userId: user,
            title: 'Help needed',
            status: 'new'
        });

        const res = await adminRequest('patch')(
            `/api/admin/support-tickets/${ticket.insertedId}/status`
        ).send({ status: 'resolved' });

        expect(res.statusCode).toBe(200);

        const updated = await db.collection('support-tickets').findOne({
            _id: ticket.insertedId
        });

        expect(updated.status).toBe('resolved');
    });

    it('should reject invalid support ticket status', async () => {
        const ticket = await db.collection('support-tickets').insertOne({
            userId: user,
            status: 'new'
        });

        const res = await adminRequest('patch')(
            `/api/admin/support-tickets/${ticket.insertedId}/status`
        ).send({ status: 'unknown' });

        expect(res.statusCode).toBe(400);
    });

    it('should allow admin CRUD for admin resources', async () => {
        const created = await adminRequest('post')('/api/admin/announcements')
            .send({ title: 'System Update', message: 'Test announcement' });

        expect(created.statusCode).toBe(201);

        const id = created.body.data._id;

        const fetched = await adminRequest('get')(
            `/api/admin/announcements/${id}`
        );

        expect(fetched.statusCode).toBe(200);

        const updated = await adminRequest('put')(
            `/api/admin/announcements/${id}`
        ).send({ title: 'Updated Announcement' });

        expect(updated.statusCode).toBe(200);

        const deleted = await adminRequest('delete')(
            `/api/admin/announcements/${id}`
        );

        expect(deleted.statusCode).toBe(200);
    });

    it('should deny regular users access to admin resources', async () => {
        const res = await authRequest('get')('/api/admin/settings');

        expect(res.statusCode).toBe(403);
    });

    it('should reject admin endpoints without a token', async () => {
        const res = await request(app).get('/api/admin/users');

        expect(res.statusCode).toBe(401);
    });
});

describe('Other API Route Checks', () => {
    it('should return 404 for an unknown API route', async () => {
        const res = await request(app)
            .get('/api/this-route-does-not-exist');

        expect(res.statusCode).toBe(404);
    });

    it('should return 401 for the current user endpoint without a token', async () => {
        const res = await request(app).get('/api/auth/me');

        expect(res.statusCode).toBe(401);
    });

    it('should return the authenticated user from /auth/me', async () => {
        const res = await authRequest('get')('/api/auth/me');

        expect(res.statusCode).toBe(200);
        expect(res.body.user.email).toBe('testuser@example.com');
        expect(res.body.user.password).toBeUndefined();
    });
});
