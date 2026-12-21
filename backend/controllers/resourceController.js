const { ObjectId } = require('mongodb');

const USER_ALLOWED_FIELDS = {
  income: ['title', 'amount', 'grossAmount', 'currency', 'date', 'paymentDate', 'source', 'platform', 'payer', 'client', 'description', 'category', 'reference', 'transactionReference', 'businessPurpose'],
  expenses: ['title', 'amount', 'currency', 'date', 'paymentDate', 'vendor', 'category', 'description', 'businessPurpose', 'reference'],
  withholding: ['title', 'amount', 'deductedAmount', 'currency', 'date', 'paymentDate', 'payer', 'source', 'certificateNumber', 'reference', 'description'],
  notifications: ['title', 'message', 'type', 'link', 'read'],
  'support-tickets': ['title', 'subject', 'message', 'description', 'priority', 'category'],
  calculations: ['title', 'amount', 'description', 'annualIncome', 'taxYear', 'regime', 'inputs', 'result', 'disclaimer']
};

const ADMIN_ALLOWED_FIELDS = {
  announcements: ['title', 'message', 'audience', 'publishAt', 'status'],
  settings: ['key', 'value', 'description']
};

const RESERVED_FIELDS = new Set([
  '_id', 'userId', 'createdAt', 'updatedAt', 'createdBy', 'updatedBy',
  'role', 'permissions', 'password', 'verificationToken', 'resetPasswordToken',
  'internalNotes', 'assignedAdmin', 'reviewedBy', 'publishedBy', 'submittedBy'
]);

function sanitizeValue(value, depth = 0) {
  if (depth > 5) throw new Error('Nested data is too deep');
  if (value === null || typeof value === 'boolean' || typeof value === 'number') {
    if (typeof value === 'number' && !Number.isFinite(value)) throw new Error('Invalid numeric value');
    return value;
  }
  if (typeof value === 'string') return value.slice(0, 10000);
  if (Array.isArray(value)) return value.slice(0, 100).map(item => sanitizeValue(item, depth + 1));
  if (typeof value === 'object') {
    const result = {};
    for (const [key, child] of Object.entries(value)) {
      if (key.startsWith('$') || key.includes('.') || ['__proto__', 'prototype', 'constructor'].includes(key)) continue;
      result[key] = sanitizeValue(child, depth + 1);
    }
    return result;
  }
  throw new Error('Unsupported field value');
}

function sanitizeBody(body, allowedFields) {
  const result = {};
  for (const [key, value] of Object.entries(body || {})) {
    if (!allowedFields.includes(key) || RESERVED_FIELDS.has(key)) continue;
    result[key] = sanitizeValue(value);
  }
  return result;
}

function escapeRegex(value) {
  return String(value).replace(/[.*+?^${}()|[\]\\]/g, '\\$&').slice(0, 100);
}

function publicUserRecord(collectionName, item) {
  if (collectionName !== 'support-tickets') return item;
  const { internalNotes, assignedAdmin, reviewedBy, ...safe } = item;
  return safe;
}

exports.createResourceController = (collectionName, options = {}) => {
  const allowedFields = options.admin ? ADMIN_ALLOWED_FIELDS[collectionName] : USER_ALLOWED_FIELDS[collectionName];
  const collection = req => req.db.collection(collectionName);
  const filterFor = req => options.admin ? {} : { userId: req.userId };

  if (!allowedFields) {
    const unavailable = () => (req, res) => res.status(404).json({ success: false, message: 'Resource is not available through generic CRUD' });
    return { list: unavailable(), get: unavailable(), create: unavailable(), update: unavailable(), remove: unavailable() };
  }

  return {
    list: async (req, res) => {
      try {
        const filter = { ...filterFor(req) };
        if (req.query.search) {
          const search = new RegExp(escapeRegex(req.query.search), 'i');
          filter.$or = ['title', 'name', 'source', 'payer', 'vendor', 'category', 'description', 'subject']
            .map(key => ({ [key]: search }));
        }
        if (req.query.status) filter.status = String(req.query.status).slice(0, 40);
        const limit = Math.min(Math.max(Number.parseInt(req.query.limit, 10) || 100, 1), 200);
        const items = await collection(req).find(filter).sort({ createdAt: -1 }).limit(limit).toArray();
        return res.json({ success: true, count: items.length, data: items.map(item => publicUserRecord(collectionName, item)) });
      } catch (error) {
        console.error(`List ${collectionName}:`, error);
        return res.status(500).json({ success: false, message: 'Could not load records' });
      }
    },

    get: async (req, res) => {
      try {
        if (!ObjectId.isValid(req.params.id)) return res.status(400).json({ success: false, message: 'Invalid record ID' });
        const item = await collection(req).findOne({ _id: new ObjectId(req.params.id), ...filterFor(req) });
        if (!item) return res.status(404).json({ success: false, message: 'Record not found' });
        return res.json({ success: true, data: publicUserRecord(collectionName, item) });
      } catch (error) {
        return res.status(500).json({ success: false, message: 'Could not load record' });
      }
    },

    create: async (req, res) => {
      try {
        const data = sanitizeBody(req.body, allowedFields);
        if (!Object.keys(data).length) return res.status(400).json({ success: false, message: 'No supported record fields supplied' });
        const now = new Date();
        const doc = { ...data, ...(options.admin ? { createdBy: req.userId } : { userId: req.userId }), createdAt: now, updatedAt: now };
        const result = await collection(req).insertOne(doc);
        return res.status(201).json({ success: true, message: 'Record created', data: publicUserRecord(collectionName, { _id: result.insertedId, ...doc }) });
      } catch (error) {
        console.error(`Create ${collectionName}:`, error);
        return res.status(400).json({ success: false, message: error.message || 'Could not create record' });
      }
    },

    update: async (req, res) => {
      try {
        if (!ObjectId.isValid(req.params.id)) return res.status(400).json({ success: false, message: 'Invalid record ID' });
        const data = sanitizeBody(req.body, allowedFields);
        if (!Object.keys(data).length) return res.status(400).json({ success: false, message: 'No supported update fields supplied' });
        data.updatedAt = new Date();
        const result = await collection(req).findOneAndUpdate(
          { _id: new ObjectId(req.params.id), ...filterFor(req) },
          { $set: data },
          { returnDocument: 'after' }
        );
        const updated = result?.value || result;
        if (!updated?._id) return res.status(404).json({ success: false, message: 'Record not found' });
        return res.json({ success: true, message: 'Record updated', data: publicUserRecord(collectionName, updated) });
      } catch (error) {
        console.error(`Update ${collectionName}:`, error);
        return res.status(400).json({ success: false, message: error.message || 'Could not update record' });
      }
    },

    remove: async (req, res) => {
      try {
        if (!ObjectId.isValid(req.params.id)) return res.status(400).json({ success: false, message: 'Invalid record ID' });
        const result = await collection(req).deleteOne({ _id: new ObjectId(req.params.id), ...filterFor(req) });
        if (!result.deletedCount) return res.status(404).json({ success: false, message: 'Record not found' });
        return res.json({ success: true, message: 'Record deleted' });
      } catch (error) {
        return res.status(500).json({ success: false, message: 'Could not delete record' });
      }
    }
  };
};
