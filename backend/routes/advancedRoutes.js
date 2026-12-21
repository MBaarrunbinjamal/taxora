const express = require('express');
const router = express.Router();
const auth = require('../middleware/auth');
const { requirePermission } = require('../middleware/rbac');
const reports = require('../controllers/reportExportController');

router.get('/reports/export.pdf', auth, requirePermission('reports.export'), reports.exportPdf);
router.get('/reports/export.xlsx', auth, requirePermission('reports.export'), reports.exportXlsx);

module.exports = router;
