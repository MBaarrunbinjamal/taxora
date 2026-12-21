const express = require('express');
const router = express.Router();
const auth = require('../middleware/auth');
const adminAuth = require('../middleware/Adminauth');
const { requirePermission } = require('../middleware/rbac');
const loginController = require('../controllers/authentications/login');
const registerController = require('../controllers/authentications/register');
const verifyEmailController = require('../controllers/authentications/verifyEmail');
const passwordController = require('../controllers/authentications/forgotPassword');
const { createResourceController } = require('../controllers/resourceController');
const demoController = require('../controllers/demoController');
const adminController = require('../controllers/adminController');
const documentsController = require('../controllers/documentsController');
const exportController = require('../controllers/exportController');
const feature = require('../controllers/featureController');
const currency = require('../controllers/currencyController');
const adminWorkflow = require('../controllers/adminWorkflowController');
const rbac = require('../controllers/rbacController');
const contactController = require('../controllers/contactController');

// Public authentication routes.
router.post('/auth/register', registerController.register);
router.post('/auth/login', loginController.login);
router.get('/auth/verify-email', verifyEmailController.verifyEmail);
router.post('/auth/resend-verification', verifyEmailController.resendVerification);
router.post('/auth/forgot-password', passwordController.forgotPassword);
router.post('/auth/reset-password', passwordController.resetPassword);
router.post('/contact', contactController.submitContact);

// Authenticated identity and profile.
router.get('/auth/me', auth, (req, res) => res.json({ success: true, user: req.user }));
router.post('/auth/logout', auth, loginController.logout);
router.get('/profile', auth, requirePermission('profile.read'), (req, res) => {
  const user = req.user;
  return res.json({ success: true, data: {
    username: user.username,
    name: user.fullName || user.username,
    fullName: user.fullName || '',
    email: user.email,
    role: user.role,
    occupation: user.occupation || '',
    taxpayerCategory: user.taxpayerCategory || '',
    country: user.country || 'Pakistan',
    preferredCurrency: user.preferredCurrency || 'PKR',
    defaultTaxYear: user.defaultTaxYear || 'FY2025-26'
  } });
});
router.put('/profile', auth, requirePermission('profile.update'), async (req, res) => {
  try {
    const username = String(req.body.username || req.body.name || req.user.username || '').trim();
    if (username.length < 3 || username.length > 40) return res.status(400).json({ success: false, message: 'Username must be between 3 and 40 characters' });
    const duplicate = await req.db.collection('users').findOne({ username, _id: { $ne: req.userId } });
    if (duplicate) return res.status(409).json({ success: false, message: 'Username is already in use' });
    const allowed = ['fullName', 'occupation', 'taxpayerCategory', 'country', 'preferredCurrency', 'defaultTaxYear'];
    const fields = { username, updatedAt: new Date() };
    for (const key of allowed) {
      if (req.body[key] === undefined) continue;
      if (typeof req.body[key] !== 'string' || req.body[key].trim().length > 150) return res.status(400).json({ success: false, message: `Invalid ${key}` });
      fields[key] = req.body[key].trim();
    }
    if (fields.preferredCurrency && !/^[A-Z]{3}$/i.test(fields.preferredCurrency)) return res.status(400).json({ success: false, message: 'Preferred currency must be a 3-letter code' });
    await req.db.collection('users').updateOne({ _id: req.userId }, { $set: fields });
    return res.json({ success: true, message: 'Profile updated', data: { ...fields, email: req.user.email, role: req.user.role } });
  } catch (error) {
    console.error('Update profile:', error);
    return res.status(500).json({ success: false, message: 'Could not update profile' });
  }
});

// User-owned CRUD resources. Every query is scoped to the authenticated user.
const userResources = [
  ['income', 'income'],
  ['expenses', 'expenses'],
  ['withholding', 'withholding'],
  ['notifications', 'notifications'],
  ['support-tickets', 'support'],
  ['calculations', 'calculations']
];
for (const [name, permissionPrefix] of userResources) {
  const controller = createResourceController(name);
  router.get(`/${name}`, auth, requirePermission(`${permissionPrefix}.read`), controller.list);
  router.get(`/${name}/:id`, auth, requirePermission(`${permissionPrefix}.read`), controller.get);
  router.post(`/${name}`, auth, requirePermission(`${permissionPrefix}.create`), controller.create);
  router.put(`/${name}/:id`, auth, requirePermission(`${permissionPrefix}.update`), controller.update);
  router.patch(`/${name}/:id`, auth, requirePermission(`${permissionPrefix}.update`), controller.update);
  router.delete(`/${name}/:id`, auth, requirePermission(`${permissionPrefix}.delete`), controller.remove);
}

// Documents are stored under the user's ownership and never served publicly.
router.get('/documents', auth, requirePermission('documents.read'), documentsController.list);
router.post('/documents/upload', auth, requirePermission('documents.create'), documentsController.upload);
router.get('/documents/:id/download', auth, requirePermission('documents.read'), documentsController.download);
router.delete('/documents/:id', auth, requirePermission('documents.delete'), documentsController.remove);

// Core user workspace.
router.get('/dashboard', auth, requirePermission('dashboard.read'), demoController.dashboard);
router.post('/tax/calculate-demo', auth, requirePermission('tax.calculate'), demoController.calculateDemoTax);
router.get('/reports/summary-legacy', auth, requirePermission('reports.read'), demoController.reports);
router.get('/reports/export-income.csv', auth, requirePermission('reports.export'), exportController.exportCsv);
router.post('/tax-preparation/pack', auth, requirePermission('tax_preparation.create'), demoController.prepareTaxPack);

// User features.
router.get('/reports/summary', auth, requirePermission('reports.read'), feature.reportSummary);
router.get('/reports/export.csv', auth, requirePermission('reports.export'), feature.exportReportCsv);
router.get('/currency-conversions', auth, requirePermission('currency.read'), feature.listCurrencyConversions);
router.post('/currency-conversions', auth, requirePermission('currency.create'), feature.saveCurrencyConversion);
router.get('/currency/rate', auth, requirePermission('currency.read'), currency.convert);
router.get('/currency/list', auth, requirePermission('currency.read'), currency.currencies);
router.put('/onboarding', auth, requirePermission('profile.update'), feature.updateOnboarding);
router.get('/notification-preferences', auth, requirePermission('profile.read'), feature.getNotificationPreferences);
router.put('/notification-preferences', auth, requirePermission('profile.update'), feature.updateNotificationPreferences);
router.post('/privacy-requests', auth, requirePermission('privacy.create'), feature.createPrivacyRequest);
router.get('/privacy-requests', auth, requirePermission('privacy.read'), feature.listMyPrivacyRequests);
router.get('/privacy/export', auth, requirePermission('privacy.read'), feature.exportPersonalData);
router.post('/payments/demo', auth, requirePermission('payments.demo'), feature.createDemoPayment);
router.post('/tax/submissions/demo', auth, requirePermission('tax.submission.demo'), feature.createDemoSubmission);

// Admin overview and platform operations.
router.get('/admin/overview', adminAuth, requirePermission('dashboard.read'), adminController.overview);
router.get('/admin/analytics', adminAuth, requirePermission('dashboard.read'), adminController.analytics);
router.get('/admin/users', adminAuth, requirePermission('users.read'), adminController.listUsers);
router.patch('/admin/users/:id/status', adminAuth, requirePermission('users.update'), adminController.updateUserStatus);
router.patch('/admin/users/:id/role', adminAuth, requirePermission('roles.manage'), adminController.updateUserRole);
router.get('/admin/audit-logs', adminAuth, requirePermission('audit.read'), adminController.auditLogs);
router.get('/admin/support-tickets', adminAuth, requirePermission('support.read'), adminController.supportTickets);
router.patch('/admin/support-tickets/:id/status', adminAuth, requirePermission('support.update'), adminController.updateTicketStatus);
router.patch('/admin/support-tickets/:id/workflow', adminAuth, requirePermission('support.update'), adminWorkflow.updateSupportTicket);

// Simple admin resources. Tax rules and content use the workflow endpoints below.
for (const name of ['announcements', 'settings']) {
  const controller = createResourceController(name, { admin: true });
  const permission = name === 'announcements' ? 'settings' : 'settings';
  router.get(`/admin/${name}`, adminAuth, requirePermission(`${permission}.read`), controller.list);
  router.get(`/admin/${name}/:id`, adminAuth, requirePermission(`${permission}.read`), controller.get);
  router.post(`/admin/${name}`, adminAuth, requirePermission(`${permission}.update`), controller.create);
  router.put(`/admin/${name}/:id`, adminAuth, requirePermission(`${permission}.update`), controller.update);
  router.patch(`/admin/${name}/:id`, adminAuth, requirePermission(`${permission}.update`), controller.update);
  router.delete(`/admin/${name}/:id`, adminAuth, requirePermission(`${permission}.update`), controller.remove);
}

// RBAC management.
router.get('/admin/rbac/roles', adminAuth, requirePermission('roles.read'), rbac.listRoles);
router.put('/admin/rbac/roles/:name', adminAuth, requirePermission('roles.manage'), rbac.upsertRole);
router.patch('/admin/rbac/users/:userId/permissions', adminAuth, requirePermission('roles.manage'), rbac.setUserPermissions);

// Workflow-protected tax rules, content, privacy and manual currency rates.
const setResource = name => (req, res, next) => { req.params.resource = name; next(); };
router.get('/admin/tax-rules', adminAuth, requirePermission('tax_rules.read'), setResource('tax-rules'), adminWorkflow.adminResourceList);
router.post('/admin/tax-rules', adminAuth, requirePermission('tax_rules.create'), setResource('tax-rules'), adminWorkflow.saveAdminResource);
router.put('/admin/tax-rules/:id', adminAuth, requirePermission('tax_rules.update'), setResource('tax-rules'), adminWorkflow.saveAdminResource);
router.post('/admin/tax-rules/:id/submit-review', adminAuth, requirePermission('tax_rules.update'), adminWorkflow.submitTaxRuleForReview);
router.patch('/admin/tax-rules/:id/review', adminAuth, requirePermission('tax_rules.review'), adminWorkflow.reviewTaxRule);
router.post('/admin/tax-rules/:id/publish', adminAuth, requirePermission('tax_rules.publish'), adminWorkflow.publishTaxRule);
router.get('/admin/content', adminAuth, requirePermission('content.read'), setResource('content'), adminWorkflow.adminResourceList);
router.post('/admin/content', adminAuth, requirePermission('content.create'), setResource('content'), adminWorkflow.saveAdminResource);
router.put('/admin/content/:id', adminAuth, requirePermission('content.update'), setResource('content'), adminWorkflow.saveAdminResource);
router.post('/admin/content/:id/submit-review', adminAuth, requirePermission('content.update'), adminWorkflow.submitContentForReview);
router.patch('/admin/content/:id/review', adminAuth, requirePermission('content.review'), adminWorkflow.reviewContent);
router.post('/admin/content/:id/publish', adminAuth, requirePermission('content.publish'), adminWorkflow.publishContent);
router.get('/admin/privacy-requests', adminAuth, requirePermission('privacy.read'), adminWorkflow.listPrivacyRequests);
router.patch('/admin/privacy-requests/:id', adminAuth, requirePermission('privacy.manage'), adminWorkflow.updatePrivacyRequest);
router.get('/admin/currency-rates', adminAuth, requirePermission('settings.read'), currency.listRates);
router.put('/admin/currency-rates', adminAuth, requirePermission('settings.update'), currency.saveRate);

router.use('/', require('./advancedRoutes'));

module.exports = router;
