const express = require('express');
const { body, query } = require('express-validator');
const router = express.Router();
const recordService = require('../services/recordService');
const { authenticate, authorize } = require('../middleware/auth');
const { validate } = require('../middleware/errorHandler');

router.use(authenticate);

//  Fix #5: defined AND actually used in validation below
const VALID_CATEGORIES = [
  'salary', 'freelance', 'investment', 'rental', 'other_income',
  'food', 'transport', 'housing', 'utilities', 'healthcare',
  'entertainment', 'education', 'shopping', 'travel', 'other_expense'
];

/**
 * GET /api/records — viewer, analyst, admin
 */
router.get('/',
  authorize('viewer','analyst','admin'),
  [
    query('page').optional().isInt({ min: 1 }).toInt(),
    query('limit').optional().isInt({ min: 1, max: 100 }).toInt(),
    query('type').optional().isIn(['income','expense']),
    query('category').optional().isString(),
    query('dateFrom').optional().isDate().withMessage('dateFrom must be YYYY-MM-DD'),
    query('dateTo').optional().isDate().withMessage('dateTo must be YYYY-MM-DD'),
    query('search').optional().isString(),
    query('sort').optional().isIn(['date','amount','category','created_at']),
    query('order').optional().isIn(['asc','desc'])
  ],
  validate,
  async (req, res, next) => {
    try {
      const { page, limit, sort, order, ...filters } = req.query;
      const result = await recordService.listRecords(filters, { page, limit, sort, order });  //  await
      res.json(result);
    } catch (err) { next(err); }
  }
);

/**
 * GET /api/records/:id — viewer, analyst, admin
 */
router.get('/:id',
  authorize('viewer','analyst','admin'),
  async (req, res, next) => {
    try {
      const record = await recordService.getRecordById(req.params.id);  //  await
      res.json(record);
    } catch (err) { next(err); }
  }
);

/**
 * POST /api/records — analyst, admin
 */
router.post('/',
  authorize('analyst','admin'),
  [
    body('amount').isFloat({ gt: 0 }).withMessage('Amount must be a positive number'),
    body('type').isIn(['income','expense']).withMessage('Type must be income or expense'),
    body('category')                                                     //  Fix #5: now validated
      .notEmpty().withMessage('Category is required')
      .isIn(VALID_CATEGORIES).withMessage(`Category must be one of: ${VALID_CATEGORIES.join(', ')}`),
    body('date').isDate().withMessage('Date must be YYYY-MM-DD'),
    body('notes').optional().isString().isLength({ max: 500 }).withMessage('Notes max 500 chars')
  ],
  validate,
  async (req, res, next) => {
    try {
      const record = await recordService.createRecord(req.body, req.user.id);  //  await
      res.status(201).json(record);
    } catch (err) { next(err); }
  }
);

/**
 * PATCH /api/records/:id — analyst, admin
 */
router.patch('/:id',
  authorize('analyst','admin'),
  [
    body('amount').optional().isFloat({ gt: 0 }).withMessage('Amount must be a positive number'),
    body('type').optional().isIn(['income','expense']).withMessage('Type must be income or expense'),
    body('category').optional()                                          //  Fix #5: validated on update too
      .notEmpty().withMessage('Category cannot be empty')
      .isIn(VALID_CATEGORIES).withMessage(`Category must be one of: ${VALID_CATEGORIES.join(', ')}`),
    body('date').optional().isDate().withMessage('Date must be YYYY-MM-DD'),
    body('notes').optional().isString().isLength({ max: 500 }).withMessage('Notes max 500 chars')
  ],
  validate,
  async (req, res, next) => {
    try {
      const record = await recordService.updateRecord(req.params.id, req.body);  // await
      res.json(record);
    } catch (err) { next(err); }
  }
);

/**
 * DELETE /api/records/:id — admin only (soft delete)
 */
router.delete('/:id',
  authorize('admin'),
  async (req, res, next) => {
    try {
      await recordService.deleteRecord(req.params.id);  //  await
      res.status(204).send();
    } catch (err) { next(err); }
  }
);

module.exports = router;
