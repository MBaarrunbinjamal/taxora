const express = require('express');
const { MongoClient } = require('mongodb');
const cors = require('cors');
require('dotenv').config();

const app = express();
const PORT = Number(process.env.PORT) || 5000;
const allowedOrigins = (process.env.FRONTEND_URL || 'http://localhost:3000')
  .split(',')
  .map(value => value.trim())
  .filter(Boolean);

const corsOptions = {
  origin(origin, callback) {
    if (!origin || allowedOrigins.includes(origin)) return callback(null, true);
    return callback(new Error('Origin is not allowed by TAXORA CORS policy'));
  },
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization']
};

app.use(cors(corsOptions));
app.use(express.json({ limit: '2mb' }));
app.use(express.urlencoded({ extended: true, limit: '2mb' }));

let client;
let db;
let server;

app.get('/api/health', async (req, res) => {
  try {
    if (!db) return res.status(503).json({ success: false, status: 'starting', message: 'Database is not connected' });
    await db.command({ ping: 1 });
    return res.json({ success: true, status: 'ok', database: 'connected', message: 'TAXORA API is running' });
  } catch (error) {
    return res.status(503).json({ success: false, status: 'unavailable', database: 'disconnected' });
  }
});

app.use('/api', (req, res, next) => {
  if (!db) return res.status(503).json({ success: false, message: 'Database is connecting. Try again shortly.' });
  req.db = db;
  next();
});

app.use('/api', require('./routes/routes'));
app.use((req, res) => res.status(404).json({ success: false, message: 'Route not found' }));
app.use((error, req, res, next) => {
  if (res.headersSent) return next(error);
  console.error('Unhandled API error:', error);
  const status = error.status || (error.message?.includes('CORS') ? 403 : 500);
  return res.status(status).json({ success: false, message: status === 500 ? 'Internal server error' : error.message });
});

async function start() {
  if (!process.env.MONGO_URL || !process.env.DB_NAME || !process.env.SECRET_KEY) {
    throw new Error('Missing MONGO_URL, DB_NAME or SECRET_KEY in backend/.env');
  }

  client = new MongoClient(process.env.MONGO_URL, { maxPoolSize: 10, serverSelectionTimeoutMS: 10000 });
  await client.connect();
  db = client.db(process.env.DB_NAME);
  await db.command({ ping: 1 });
  await db.collection('users').createIndex({ email: 1 }, { unique: true });
  await db.collection('users').createIndex({ username: 1 }, { unique: true });
  await db.collection('currency-rates').createIndex({ code: 1 }, { unique: true });
  server = app.listen(PORT, () => process.stdout.write(`TAXORA API running on http://localhost:${PORT}\n`));
}

async function shutdown(signal) {
  process.stdout.write(`${signal} received. Closing TAXORA API...\n`);
  if (server) await new Promise(resolve => server.close(resolve));
  if (client) await client.close().catch(() => {});
  process.exit(0);
}

start().catch(async error => {
  process.stderr.write(`Backend startup failed: ${error.message}\n`);
  if (client) await client.close().catch(() => {});
  process.exit(1);
});

process.on('SIGINT', () => shutdown('SIGINT'));
process.on('SIGTERM', () => shutdown('SIGTERM'));

module.exports = app;
