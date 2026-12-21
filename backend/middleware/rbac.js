
const DEFAULT_ROLE_PERMISSIONS = {
  super_admin: ['*'],

  admin: [
    'dashboard.read',
    'users.read', 'users.update',
    'support.read', 'support.update',
    'reports.read', 'reports.export',
    'tax_rules.read', 'tax_rules.create', 'tax_rules.update',
    'tax_rules.review', 'tax_rules.publish',
    'content.read', 'content.create', 'content.update',
    'content.review', 'content.publish',
    'roles.read', 'roles.manage',
    'audit.read',
    'settings.read', 'settings.update',
    'privacy.read', 'privacy.manage',
    'currency_rates.read', 'currency_rates.manage'
  ],

  support: [
    'dashboard.read',
    'support.read', 'support.update',
    'users.read', 'privacy.read'
  ],

  reviewer: [
    'dashboard.read',
    'tax_rules.read', 'tax_rules.review',
    'content.read', 'content.review',
    'reports.read'
  ],

  user: [
    'profile.read', 'profile.update',

    'income.read', 'income.create',
    'income.update', 'income.delete',

    'expenses.read', 'expenses.create',
    'expenses.update', 'expenses.delete',

    'withholding.read', 'withholding.create',
    'withholding.update', 'withholding.delete',

    'reports.read', 'reports.export',

    'documents.read', 'documents.create',
    'documents.delete',

    'notifications.read', 'notifications.update',
    'calculations.read', 'calculations.create',
    'support.read', 'support.create'
  ]
};

const ALL_PERMISSIONS = new Set(
  Object.values(DEFAULT_ROLE_PERMISSIONS)
    .flat()
    .filter(permission => permission !== '*')
);

function cleanPermissions(permissions, allowWildcard = false) {
  if (!Array.isArray(permissions)) return [];

  return [...new Set(
    permissions.filter(permission => {
      if (typeof permission !== 'string') return false;

      if (permission === '*') return allowWildcard;

      return ALL_PERMISSIONS.has(permission);
    })
  )];
}

async function resolvePermissions(req) {
  const role = String(req.user?.role || 'user').toLowerCase();

  // Wildcard is exclusive to super_admin.
  if (role === 'super_admin') {
    return ['*'];
  }

  // Use custom permissions only when non-empty.
  const customPermissions = req.user?.permissions;

  if (
    Array.isArray(customPermissions) &&
    customPermissions.length > 0
  ) {
    return cleanPermissions(customPermissions);
  }

  // Try database role configuration.
  if (req.db) {
    const roleDoc = await req.db.collection('roles').findOne({
      $or: [
        { name: role },
        { key: role }
      ]
    });

    if (
      Array.isArray(roleDoc?.permissions) &&
      roleDoc.permissions.length > 0
    ) {
      return cleanPermissions(roleDoc.permissions);
    }
  }

  // Fall back to default role permissions.
  return cleanPermissions(DEFAULT_ROLE_PERMISSIONS[role] || []);
}

function requirePermission(permission) {
  return async (req, res, next) => {
    try {
      if (!req.user) {
        return res.status(401).json({
          success: false,
          message: 'Authentication required'
        });
      }

      const permissions = await resolvePermissions(req);

      if (
        permissions.includes('*') ||
        permissions.includes(permission)
      ) {
        return next();
      }

      return res.status(403).json({
        success: false,
        message: `Permission denied: ${permission}`
      });
    } catch (error) {
      console.error('RBAC permission error:', error);

      return res.status(500).json({
        success: false,
        message: 'Could not verify permissions'
      });
    }
  };
}

module.exports = {
  requirePermission,
  resolvePermissions,
  DEFAULT_ROLE_PERMISSIONS,
  ALL_PERMISSIONS,
  cleanPermissions
};
