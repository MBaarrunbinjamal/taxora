const { ObjectId } = require('mongodb');
const { DEFAULT_ROLE_PERMISSIONS, ALL_PERMISSIONS, cleanPermissions } = require('../middleware/rbac');

const audit = async (req, action, details = {}) => {
  await req.db.collection('audit-logs').insertOne({
    actorId: req.userId,
    action,
    ...details,
    createdAt: new Date()
  });
};

function validatePermissions(value) {
  return Array.isArray(value) &&
    value.length <= ALL_PERMISSIONS.size &&
    value.every(permission => typeof permission === 'string' && ALL_PERMISSIONS.has(permission));
}

exports.listRoles = async (req, res) => {
  try {
    const roles = await req.db.collection('roles').find({ name: { $ne: 'super_admin' } }).sort({ name: 1 }).toArray();
    return res.json({ success: true, data: roles, defaults: DEFAULT_ROLE_PERMISSIONS, availablePermissions: [...ALL_PERMISSIONS].sort() });
  } catch (error) {
    console.error('List RBAC roles:', error);
    return res.status(500).json({ success: false, message: 'Could not load roles' });
  }
};

exports.upsertRole = async (req, res) => {
  try {
    const name = String(req.body.name || req.params.name || '').trim().toLowerCase();
    const permissions = req.body.permissions;

    if (!/^[a-z][a-z0-9_-]{1,30}$/.test(name) || name === 'super_admin') {
      return res.status(400).json({ success: false, message: 'Provide a valid non-reserved role name' });
    }
    if (!validatePermissions(permissions)) {
      return res.status(400).json({ success: false, message: 'Permissions contain unsupported values' });
    }

    const uniquePermissions = cleanPermissions(permissions);
    await req.db.collection('roles').updateOne(
      { name },
      {
        $set: { name, permissions: uniquePermissions, updatedAt: new Date(), updatedBy: req.userId },
        $setOnInsert: { createdAt: new Date() }
      },
      { upsert: true }
    );
    await audit(req, 'rbac.role.upsert', { role: name, permissions: uniquePermissions });

    return res.json({ success: true, message: 'Role permissions saved', data: { name, permissions: uniquePermissions } });
  } catch (error) {
    console.error('Upsert RBAC role:', error);
    return res.status(500).json({ success: false, message: 'Could not save role' });
  }
};

exports.setUserPermissions = async (req, res) => {
  try {
    if (!ObjectId.isValid(req.params.userId) || !validatePermissions(req.body.permissions)) {
      return res.status(400).json({ success: false, message: 'Invalid user ID or unsupported permissions' });
    }

    const targetId = new ObjectId(req.params.userId);
    const target = await req.db.collection('users').findOne({ _id: targetId }, { projection: { role: 1 } });
    if (!target) return res.status(404).json({ success: false, message: 'User not found' });
    if (target.role === 'super_admin') return res.status(403).json({ success: false, message: 'Super administrator permissions are reserved' });

    const permissions = cleanPermissions(req.body.permissions);
    await req.db.collection('users').updateOne(
      { _id: targetId },
      { $set: { permissions, permissionsUpdatedAt: new Date(), permissionsUpdatedBy: req.userId } }
    );
    await audit(req, 'rbac.user.permissions.updated', { targetUserId: targetId, permissions });

    return res.json({ success: true, message: 'User permissions updated', data: { userId: req.params.userId, permissions } });
  } catch (error) {
    console.error('Set user permissions:', error);
    return res.status(500).json({ success: false, message: 'Could not update user permissions' });
  }
};
