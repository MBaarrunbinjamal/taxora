const USER_COLLECTIONS = [
  'income', 'expenses', 'withholding', 'documents', 'calculations', 'notifications',
  'support-tickets', 'currency-conversions', 'preparationPacks', 'demo-payments',
  'demo-submissions', 'privacy-requests'
];

const DEFAULT_PREFERENCES = {
  inApp: true,
  email: false,
  taxReminders: true,
  documentReminders: true,
  securityAlerts: true
};

function asDate(value) {
  if (!value) return null;
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return undefined;
  const date = new Date(`${value}T00:00:00.000Z`);
  return Number.isNaN(date.getTime()) || date.toISOString().slice(0, 10) !== value ? undefined : date;
}

function buildDateFilter(from, to, fields = ['paymentDate', 'date', 'createdAt']) {
  const start = from ? asDate(from) : null;
  const end = to ? asDate(to) : null;
  if (start === undefined || end === undefined) throw new Error('Dates must use a valid YYYY-MM-DD format');
  if (!start && !end) return {};
  if (start && end && start > end) throw new Error('Start date cannot be after end date');

  const dateRange = {};
  const stringRange = {};
  if (start) { dateRange.$gte = start; stringRange.$gte = start.toISOString().slice(0, 10); }
  if (end) {
    const endOfDay = new Date(end);
    endOfDay.setUTCHours(23, 59, 59, 999);
    dateRange.$lte = endOfDay;
    stringRange.$lte = endOfDay.toISOString();
  }
  return { $or: fields.flatMap(field => [{ [field]: dateRange }, { [field]: stringRange }]) };
}

function amountOf(row, keys) {
  for (const key of keys) {
    if (row[key] === undefined || row[key] === null || row[key] === '') continue;
    const value = Number(row[key]);
    if (Number.isFinite(value)) return value;
  }
  return 0;
}

function sum(rows, keys) {
  return rows.reduce((total, row) => total + amountOf(row, keys), 0);
}

function csvCell(value) {
  let text = String(value instanceof Date ? value.toISOString() : value ?? '');
  if (/^[\s\u0000-\u001f]*[=+\-@]/.test(text)) text = `'${text}`;
  return `"${text.replace(/"/g, '""')}"`;
}

async function writeAudit(req, action, target, extra = {}) {
  try {
    await req.db.collection('audit-logs').insertOne({ actorId: req.userId, action, target, ...extra, createdAt: new Date() });
  } catch (error) {
    console.error('TAXORA audit write failed:', action, error.message);
  }
}

exports.reportSummary = async (req, res) => {
  try {
    const filter = buildDateFilter(req.query.from, req.query.to);
    const [income, expenses, withholding] = await Promise.all(
      ['income', 'expenses', 'withholding'].map(name =>
        req.db.collection(name).find({ userId: req.userId, ...filter }).toArray()
      )
    );
    const groupByCurrency = (rows, keys) => rows.reduce((acc, row) => {
      const currency = String(row.currency || 'PKR').toUpperCase();
      acc[currency] = (acc[currency] || 0) + amountOf(row, keys);
      return acc;
    }, {});

    return res.json({
      success: true,
      data: {
        generatedAt: new Date(),
        period: { from: req.query.from || null, to: req.query.to || null },
        incomeTotal: sum(income, ['grossAmount', 'amount']),
        expenseTotal: sum(expenses, ['amount']),
        withholdingTotal: sum(withholding, ['deductedAmount', 'amount']),
        totalsByCurrency: {
          income: groupByCurrency(income, ['grossAmount', 'amount']),
          expenses: groupByCurrency(expenses, ['amount']),
          withholding: groupByCurrency(withholding, ['deductedAmount', 'amount'])
        },
        recordCounts: { income: income.length, expenses: expenses.length, withholding: withholding.length },
        ruleSetVersion: null,
        disclaimer: 'Figures are based on user-entered records and are not verified tax assessments.',
        demoMode: true
      }
    });
  } catch (error) {
    console.error('Report summary:', error);
    return res.status(400).json({ success: false, message: error.message || 'Could not generate report summary' });
  }
};

exports.exportReportCsv = async (req, res) => {
  try {
    const kind = String(req.query.type || 'all').toLowerCase();
    const allowed = ['all', 'income', 'expenses', 'withholding'];
    if (!allowed.includes(kind)) return res.status(400).json({ success: false, message: 'Invalid report type' });

    const names = kind === 'all' ? ['income', 'expenses', 'withholding'] : [kind];
    const filter = buildDateFilter(req.query.from, req.query.to);
    const rows = [];
    for (const name of names) {
      const docs = await req.db.collection(name)
        .find({ userId: req.userId, ...filter }).sort({ createdAt: -1 }).toArray();
      for (const doc of docs) {
        const keys = name === 'income' ? ['grossAmount', 'amount'] : name === 'withholding' ? ['deductedAmount', 'amount'] : ['amount'];
        rows.push({
          Type: name,
          Date: doc.paymentDate || doc.date || doc.createdAt || '',
          Source: doc.source || doc.platform || '',
          Payer: doc.payer || doc.vendor || doc.client || '',
          Description: doc.description || doc.businessPurpose || '',
          Amount: amountOf(doc, keys),
          Currency: doc.currency || 'PKR',
          Reference: doc.reference || doc.transactionReference || ''
        });
      }
    }

    const headers = ['Type', 'Date', 'Source', 'Payer', 'Description', 'Amount', 'Currency', 'Reference'];
    const csv = [headers, ...rows.map(row => headers.map(header => row[header]))]
      .map(row => row.map(csvCell).join(',')).join('\r\n');
    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', `attachment; filename="taxora-${kind}-report.csv"`);
    return res.send('\uFEFF' + csv);
  } catch (error) {
    console.error('CSV report export:', error);
    return res.status(400).json({ success: false, message: error.message || 'Could not export report' });
  }
};

exports.saveCurrencyConversion = async (req, res) => {
  try {
    const fromCurrency = String(req.body.fromCurrency || '').trim().toUpperCase();
    const toCurrency = String(req.body.toCurrency || '').trim().toUpperCase();
    const amount = Number(req.body.amount);
    const exchangeRate = Number(req.body.exchangeRate);
    const conversionDate = req.body.conversionDate ? asDate(String(req.body.conversionDate)) : new Date();

    if (!/^[A-Z]{3}$/.test(fromCurrency) || !/^[A-Z]{3}$/.test(toCurrency) ||
      !Number.isFinite(amount) || amount < 0 || amount > 1e15 ||
      !Number.isFinite(exchangeRate) || exchangeRate <= 0 || !conversionDate) {
      return res.status(400).json({ success: false, message: 'Provide valid currencies, amount, date and positive exchange rate' });
    }

    const record = {
      userId: req.userId, fromCurrency, toCurrency, amount, exchangeRate,
      convertedAmount: Number((amount * exchangeRate).toFixed(6)),
      conversionDate, rateSource: 'user-entered', createdAt: new Date()
    };
    const result = await req.db.collection('currency-conversions').insertOne(record);
    return res.status(201).json({ success: true, data: { _id: result.insertedId, ...record } });
  } catch (error) {
    console.error('Save currency conversion:', error);
    return res.status(500).json({ success: false, message: 'Could not save currency conversion' });
  }
};

exports.listCurrencyConversions = async (req, res) => {
  try {
    const data = await req.db.collection('currency-conversions').find({ userId: req.userId }).sort({ createdAt: -1 }).limit(100).toArray();
    return res.json({ success: true, count: data.length, data });
  } catch (error) {
    return res.status(500).json({ success: false, message: 'Could not load currency conversions' });
  }
};

exports.updateOnboarding = async (req, res) => {
  try {
    const stringFields = ['fullName', 'occupation', 'taxpayerCategory', 'country', 'preferredCurrency', 'defaultTaxYear'];
    const fields = {};
    for (const key of stringFields) {
      if (req.body?.[key] === undefined) continue;
      if (typeof req.body[key] !== 'string' || req.body[key].trim().length > 150) {
        return res.status(400).json({ success: false, message: `Invalid ${key}` });
      }
      fields[key] = req.body[key].trim();
    }
    if (fields.preferredCurrency && !/^[A-Z]{3}$/i.test(fields.preferredCurrency)) {
      return res.status(400).json({ success: false, message: 'preferredCurrency must be a 3-letter currency code' });
    }
    if (req.body?.onboardingCompleted !== undefined) {
      if (typeof req.body.onboardingCompleted !== 'boolean') return res.status(400).json({ success: false, message: 'onboardingCompleted must be boolean' });
      fields.onboardingCompleted = req.body.onboardingCompleted;
    }
    if (req.body?.onboardingStep !== undefined) {
      if (!Number.isInteger(req.body.onboardingStep) || req.body.onboardingStep < 0 || req.body.onboardingStep > 20) {
        return res.status(400).json({ success: false, message: 'onboardingStep must be an integer between 0 and 20' });
      }
      fields.onboardingStep = req.body.onboardingStep;
    }
    if (!Object.keys(fields).length) return res.status(400).json({ success: false, message: 'No valid onboarding fields supplied' });

    fields.updatedAt = new Date();
    await req.db.collection('users').updateOne({ _id: req.userId }, { $set: fields });
    await writeAudit(req, 'profile.onboarding.update', String(req.userId), { fields: Object.keys(fields) });
    return res.json({ success: true, message: 'Onboarding details saved', data: fields });
  } catch (error) {
    console.error('Update onboarding:', error);
    return res.status(500).json({ success: false, message: 'Could not save onboarding details' });
  }
};

exports.getNotificationPreferences = async (req, res) => {
  try {
    const user = await req.db.collection('users').findOne({ _id: req.userId }, { projection: { notificationPreferences: 1 } });
    return res.json({ success: true, data: { ...DEFAULT_PREFERENCES, ...(user?.notificationPreferences || {}) } });
  } catch (error) {
    return res.status(500).json({ success: false, message: 'Could not load preferences' });
  }
};

exports.updateNotificationPreferences = async (req, res) => {
  try {
    const updates = {};
    for (const key of Object.keys(DEFAULT_PREFERENCES)) {
      if (req.body?.[key] !== undefined) {
        if (typeof req.body[key] !== 'boolean') return res.status(400).json({ success: false, message: `${key} must be boolean` });
        updates[`notificationPreferences.${key}`] = req.body[key];
      }
    }
    if (!Object.keys(updates).length) return res.status(400).json({ success: false, message: 'Provide at least one boolean preference' });
    updates.updatedAt = new Date();
    await req.db.collection('users').updateOne({ _id: req.userId }, { $set: updates });
    return res.json({ success: true, message: 'Notification preferences updated' });
  } catch (error) {
    return res.status(500).json({ success: false, message: 'Could not update preferences' });
  }
};

exports.createPrivacyRequest = async (req, res) => {
  try {
    const type = String(req.body.type || '').toLowerCase();
    if (!['export', 'correction', 'deletion'].includes(type)) return res.status(400).json({ success: false, message: 'Request type must be export, correction or deletion' });
    const details = String(req.body.details || '').trim();
    if (details.length > 2000) return res.status(400).json({ success: false, message: 'Details cannot exceed 2000 characters' });
    const doc = { userId: req.userId, type, details, status: 'pending', createdAt: new Date(), updatedAt: new Date() };
    const result = await req.db.collection('privacy-requests').insertOne(doc);
    await writeAudit(req, `privacy.${type}.requested`, String(result.insertedId));
    return res.status(201).json({ success: true, message: 'Privacy request submitted for review. This does not itself delete or change account data.', data: { _id: result.insertedId, ...doc } });
  } catch (error) {
    return res.status(500).json({ success: false, message: 'Could not create privacy request' });
  }
};

exports.exportPersonalData = async (req, res) => {
  try {
    const data = {};
    for (const name of USER_COLLECTIONS) {
      const rows = await req.db.collection(name).find({ userId: req.userId }).toArray();
      data[name] = name === 'support-tickets' ? rows.map(row => {
        const { internalNotes, assignedAdmin, reviewedBy, ...publicRow } = row;
        return publicRow;
      }) : rows;
    }
    const user = await req.db.collection('users').findOne({ _id: req.userId }, {
      projection: {
        password: 0, verificationToken: 0, verificationExpiry: 0,
        resetPasswordToken: 0, resetPasswordExpiry: 0,
        permissions: 0, permissionsUpdatedBy: 0, twoFactorSecret: 0,
        apiKeys: 0, sessions: 0, tokenVersion: 0
      }
    });
    await writeAudit(req, 'privacy.data.exported', String(req.userId));
    return res.json({ success: true, generatedAt: new Date(), user, data, notice: 'This export contains records currently stored in TAXORA. Sensitive authentication and staff-only fields are excluded.' });
  } catch (error) {
    console.error('Personal data export:', error);
    return res.status(500).json({ success: false, message: 'Could not export personal data' });
  }
};

exports.createDemoPayment = async (req, res) => {
  try {
    const amount = Number(req.body.amount);
    const currency = String(req.body.currency || 'PKR').trim().toUpperCase();
    if (!Number.isFinite(amount) || amount <= 0 || amount > 1e12 || !/^[A-Z]{3}$/.test(currency)) {
      return res.status(400).json({ success: false, message: 'Enter a valid positive amount and 3-letter currency code' });
    }
    const record = {
      userId: req.userId, amount, currency, status: 'Paid (Demo)', provider: 'TAXORA-DEMO',
      reference: `TXD-${Date.now()}-${Math.random().toString(36).slice(2, 7).toUpperCase()}`,
      disclaimer: 'Simulated payment only. No money was charged.', createdAt: new Date()
    };
    const result = await req.db.collection('demo-payments').insertOne(record);
    await writeAudit(req, 'payment.demo.created', String(result.insertedId));
    return res.status(201).json({ success: true, data: { _id: result.insertedId, ...record } });
  } catch (error) {
    return res.status(500).json({ success: false, message: 'Could not create demo payment' });
  }
};

exports.createDemoSubmission = async (req, res) => {
  try {
    const taxYear = String(req.body.taxYear || 'Demo tax year').trim();
    if (!taxYear || taxYear.length > 40) return res.status(400).json({ success: false, message: 'Provide a valid tax year' });
    const record = {
      userId: req.userId, taxYear, status: 'Submitted (Demo)', reference: `TAXORA-DEMO-${Date.now()}`,
      disclaimer: 'Demo submission only. This has not been filed with FBR or any government authority.', createdAt: new Date()
    };
    const result = await req.db.collection('demo-submissions').insertOne(record);
    await writeAudit(req, 'tax.submission.demo.created', String(result.insertedId));
    return res.status(201).json({ success: true, data: { _id: result.insertedId, ...record } });
  } catch (error) {
    return res.status(500).json({ success: false, message: 'Could not create demo submission' });
  }
};

exports.listMyPrivacyRequests = async (req, res) => {
  try {
    const data = await req.db.collection('privacy-requests').find({ userId: req.userId }).sort({ createdAt: -1 }).limit(100).toArray();
    return res.json({ success: true, count: data.length, data });
  } catch (error) {
    return res.status(500).json({ success: false, message: 'Could not load privacy requests' });
  }
};
