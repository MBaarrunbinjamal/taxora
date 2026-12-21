const { ObjectId } = require('mongodb');

function parseDate(value, endOfDay = false) {
  if (!value) return null;
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    throw new Error('Invalid date. Use YYYY-MM-DD.');
  }
  const date = new Date(`${value}T00:00:00.000Z`);
  if (Number.isNaN(date.getTime()) || date.toISOString().slice(0, 10) !== value) {
    throw new Error('Invalid date. Use YYYY-MM-DD.');
  }
  if (endOfDay) date.setUTCHours(23, 59, 59, 999);
  return date;
}

function dateFilter(from, to) {
  const start = parseDate(from);
  const end = parseDate(to, true);
  if (start && end && start > end) throw new Error('from date must be before to date');
  if (!start && !end) return {};
  const dateRange = {};
  const stringRange = {};
  if (start) { dateRange.$gte = start; stringRange.$gte = start.toISOString().slice(0, 10); }
  if (end) { dateRange.$lte = end; stringRange.$lte = end.toISOString(); }
  return { $or: ['date', 'paymentDate', 'createdAt'].flatMap(field => [{ [field]: dateRange }, { [field]: stringRange }]) };
}

async function collectReportData(db, userId, query = {}) {
  const uid = typeof userId === 'string' ? (ObjectId.isValid(userId) ? new ObjectId(userId) : null) : userId;
  if (!uid) throw new Error('Invalid authenticated user ID');
  const filter = dateFilter(query.from, query.to);
  const names = ['income', 'expenses', 'withholding'];
  const result = {};
  for (const name of names) {
    result[name] = await db.collection(name)
      .find({ userId: uid, ...filter })
      .sort({ createdAt: -1 })
      .toArray();
  }
  return result;
}

function amountOf(row, type) {
  const raw = type === 'income'
    ? (row.grossAmount ?? row.amount)
    : type === 'withholding'
      ? (row.deductedAmount ?? row.amount)
      : row.amount;
  const amount = Number(raw ?? 0);
  return Number.isFinite(amount) ? amount : 0;
}

module.exports = { dateFilter, collectReportData, amountOf };
