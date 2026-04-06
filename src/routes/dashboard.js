const express = require('express');
const { query } = require('express-validator');
const router = express.Router();
const dashboardService = require('../services/dashboardService');
const { authenticate, authorize } = require('../middleware/auth');
const { validate } = require('../middleware/errorHandler');

router.use(authenticate);
router.use(authorize('viewer', 'analyst', 'admin'));

/**
 * GET /api/dashboard/summary
 */
router.get('/summary', async (req, res, next) => {
  try {
    const data = await dashboardService.getSummary();       // ✅ await added
    res.json(data);
  } catch (err) { next(err); }
});

/**
 * GET /api/dashboard/categories
 */
router.get('/categories',
  [query('type').optional().isIn(['income', 'expense'])],
  validate,
  async (req, res, next) => {
    try {
      const data = await dashboardService.getCategoryBreakdown(req.query);  //  await
      res.json(data);
    } catch (err) { next(err); }
  }
);

/**
 * GET /api/dashboard/trends/monthly
 */
router.get('/trends/monthly',
  [
    query('year').optional().isInt({ min: 2000, max: 2100 }).toInt(),
    query('months').optional().isInt({ min: 1, max: 24 }).toInt()
  ],
  validate,
  async (req, res, next) => {
    try {
      const data = await dashboardService.getMonthlyTrends(req.query);  //  await
      res.json(data);
    } catch (err) { next(err); }
  }
);

/**
 * GET /api/dashboard/trends/weekly
 */
router.get('/trends/weekly',
  [query('weeks').optional().isInt({ min: 1, max: 52 }).toInt()],
  validate,
  async (req, res, next) => {
    try {
      const data = await dashboardService.getWeeklyTrends(req.query);  //  await
      res.json(data);
    } catch (err) { next(err); }
  }
);

/**
 * GET /api/dashboard/recent
 */
router.get('/recent',
  [query('limit').optional().isInt({ min: 1, max: 50 }).toInt()],
  validate,
  async (req, res, next) => {
    try {
      const data = await dashboardService.getRecentActivity(req.query);  //  await
      res.json(data);
    } catch (err) { next(err); }
  }
);

/**
 * GET /api/dashboard/top-categories
 */
router.get('/top-categories',
  [
    query('limit').optional().isInt({ min: 1, max: 20 }).toInt(),
    query('type').optional().isIn(['income', 'expense'])
  ],
  validate,
  async (req, res, next) => {
    try {
      const data = await dashboardService.getTopCategories(req.query);  //  await
      res.json(data);
    } catch (err) { next(err); }
  }
);

module.exports = router;
