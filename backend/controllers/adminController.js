const { ObjectId } = require('mongodb');

async function audit(req, action, details = {}) {
  try {
    await req.db.collection('audit-logs').insertOne({ actorId: req.userId, action, ...details, createdAt: new Date() });
  } catch (error) {
    console.error('Admin audit write failed:', error.message);
  }
}

exports.overview = async (req, res) => {
  try {
    const db = req.db;
    const [registeredUsers, openTickets, incomeRecords, expenseRecords, withholdingRecords] = await Promise.all([
      db.collection('users').countDocuments(),
      db.collection('support-tickets').countDocuments({ status: { $nin: ['resolved', 'closed'] } }),
      db.collection('income').countDocuments(),
      db.collection('expenses').countDocuments(),
      db.collection('withholding').countDocuments()
    ]);
    return res.json({ success: true, data: { registeredUsers, openTickets, incomeRecords, expenseRecords, withholdingRecords, demoMode: true } });
  } catch (error) {
    console.error('Admin overview:', error);
    return res.status(500).json({ success: false, message: 'Admin overview failed' });
  }
};

exports.analytics = async (req, res) => {
  try {
    const db = req.db;
    const [users, income, expenses, withholding, tickets, documents] = await Promise.all([
      db.collection('users').countDocuments(),
      db.collection('income').countDocuments(),
      db.collection('expenses').countDocuments(),
      db.collection('withholding').countDocuments(),
      db.collection('support-tickets').countDocuments(),
      db.collection('documents').countDocuments()
    ]);
    return res.json({ success: true, data: { users, incomeRecords: income, expenseRecords: expenses, withholdingRecords: withholding, financialRecords: income + expenses + withholding, supportTickets: tickets, documents, demoMode: true } });
  } catch (error) {
    return res.status(500).json({ success: false, message: 'Analytics failed' });
  }
};

exports.listUsers = async (req, res) => {
  try {
    const users = await req.db.collection('users').find({}, {
      projection: {
        password: 0, verificationToken: 0, verificationExpiry: 0,
        resetPasswordToken: 0, resetPasswordExpiry: 0, permissions: 0,
        twoFactorSecret: 0, apiKeys: 0, sessions: 0, tokenVersion: 0
      }
    }).sort({ createdAt: -1 }).limit(200).toArray();
    return res.json({ success: true, count: users.length, data: users });
  } catch (error) {
    return res.status(500).json({ success: false, message: 'Could not load users' });
  }
};

exports.updateUserStatus = async (req, res) => {
  try {
    if (!ObjectId.isValid(req.params.id)) return res.status(400).json({ success: false, message: 'Invalid user ID' });
    const status = String(req.body.status || '');
    if (!['active', 'inactive', 'suspended', 'pending'].includes(status)) return res.status(400).json({ success: false, message: 'Invalid account status' });
    const targetId = new ObjectId(req.params.id);
    if (String(req.userId) === String(targetId)) return res.status(400).json({ success: false, message: 'You cannot change your own account status' });
    const target = await req.db.collection('users').findOne({ _id: targetId }, { projection: { role: 1 } });
    if (!target) return res.status(404).json({ success: false, message: 'User not found' });
    if (target.role === 'super_admin') return res.status(403).json({ success: false, message: 'Super administrator status is protected' });
    await req.db.collection('users').updateOne({ _id: targetId }, { $set: { status, updatedAt: new Date() } });
    await audit(req, 'user.status.update', { targetId, status });
    return res.json({ success: true, message: 'User status updated' });
  } catch (error) {
    return res.status(500).json({ success: false, message: 'Could not update user status' });
  }
};

exports.updateUserRole = async (req, res) => {
  try {
    if (!ObjectId.isValid(req.params.id)) return res.status(400).json({ success: false, message: 'Invalid user ID' });
    const role = String(req.body.role || '').trim().toLowerCase();
    if (!/^[a-z][a-z0-9_-]{1,30}$/.test(role) || role === 'super_admin') return res.status(400).json({ success: false, message: 'Provide a valid role; super_admin is reserved' });
    if (!['user', 'admin'].includes(role)) {
      const roleExists = await req.db.collection('roles').findOne({ name: role });
      if (!roleExists) return res.status(400).json({ success: false, message: 'Role does not exist' });
    }
    const targetId = new ObjectId(req.params.id);
    if (String(req.userId) === String(targetId)) return res.status(400).json({ success: false, message: 'You cannot change your own role' });
    if (role === 'admin' && req.user.role !== 'super_admin') return res.status(403).json({ success: false, message: 'Only a super administrator can grant admin access' });
    const target = await req.db.collection('users').findOne({ _id: targetId }, { projection: { role: 1 } });
    if (!target) return res.status(404).json({ success: false, message: 'User not found' });
    if (target.role === 'super_admin') return res.status(403).json({ success: false, message: 'Super administrator role is protected' });
    await req.db.collection('users').updateOne({ _id: targetId }, { $set: { role, permissions: [], updatedAt: new Date() } });
    await audit(req, 'user.role.update', { targetId, role });
    return res.json({ success: true, message: 'User role updated' });
  } catch (error) {
    return res.status(500).json({ success: false, message: 'Could not update user role' });
  }
};

exports.auditLogs = async (req, res) => {
  try {
    const data = await req.db.collection('audit-logs').find({}).sort({ createdAt: -1 }).limit(200).toArray();
    return res.json({ success: true, count: data.length, data });
  } catch (error) {
    return res.status(500).json({ success: false, message: 'Could not load audit logs' });
  }
};

exports.supportTickets = async (req, res) => {
  try {
    const data = await req.db.collection('support-tickets').find({}).sort({ createdAt: -1 }).limit(200).toArray();
    return res.json({ success: true, count: data.length, data });
  } catch (error) {
    return res.status(500).json({ success: false, message: 'Could not load support tickets' });
  }
};

exports.updateTicketStatus = async (req, res) => {
  try {
    if (!ObjectId.isValid(req.params.id)) return res.status(400).json({ success: false, message: 'Invalid ticket ID' });
    const status = String(req.body.status || '');
    if (!['new', 'in-progress', 'waiting-for-user', 'escalated', 'resolved', 'closed'].includes(status)) {
      return res.status(400).json({ success: false, message: 'Invalid ticket status' });
    }
    const result = await req.db.collection('support-tickets').updateOne(
      { _id: new ObjectId(req.params.id) },
      { $set: { status, updatedAt: new Date(), assignedAdmin: req.userId } }
    );
    if (!result.matchedCount) return res.status(404).json({ success: false, message: 'Ticket not found' });
    await audit(req, 'support.ticket.status.update', { targetId: new ObjectId(req.params.id), status });
    return res.json({ success: true, message: 'Ticket status updated' });
  } catch (error) {
    return res.status(500).json({ success: false, message: 'Could not update ticket status' });
  }
};
