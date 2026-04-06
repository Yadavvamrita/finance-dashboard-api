const express = require('express');
const { body, query } = require('express-validator');
const router = express.Router();
const userService = require('../services/userService');
const { authenticate, authorize } = require('../middleware/auth');
const { validate } = require('../middleware/errorHandler');

router.use(authenticate);

/**
 * GET /api/users — admin only
 */
router.get('/',
  authorize('admin'),
  [
    query('page').optional().isInt({ min: 1 }).toInt(),
    query('limit').optional().isInt({ min: 1, max: 100 }).toInt(),
    query('role').optional().isIn(['viewer','analyst','admin']),
    query('status').optional().isIn(['active','inactive'])
  ],
  validate,
  async (req, res, next) => {
    try {
      const result = await userService.listUsers(req.query);  //  await added
      res.json(result);
    } catch (err) { next(err); }
  }
);

/**
 * GET /api/users/:id — admin only
 */
router.get('/:id',
  authorize('admin'),
  async (req, res, next) => {
    try {
      const user = await userService.getUserById(req.params.id);  //  await added
      res.json(user);
    } catch (err) { next(err); }
  }
);

/**
 * POST /api/users — admin only
 */
router.post('/',
  authorize('admin'),
  [
    body('name').trim().notEmpty().withMessage('Name is required'),
    body('email').isEmail().normalizeEmail().withMessage('Valid email required'),
    body('password').isLength({ min: 6 }).withMessage('Password must be at least 6 characters'),
    body('role').isIn(['viewer','analyst','admin']).withMessage('Role must be viewer, analyst, or admin')
  ],
  validate,
  async (req, res, next) => {
    try {
      const user = await userService.createUser(req.body);  //  await added
      res.status(201).json(user);
    } catch (err) { next(err); }
  }
);

/**
 * PATCH /api/users/:id — admin only
 */
router.patch('/:id',
  authorize('admin'),
  [
    body('name').optional().trim().notEmpty().withMessage('Name cannot be empty'),
    body('role').optional().isIn(['viewer','analyst','admin']).withMessage('Invalid role'),
    body('status').optional().isIn(['active','inactive']).withMessage('Status must be active or inactive')
  ],
  validate,
  async (req, res, next) => {
    try {
      const user = await userService.updateUser(req.params.id, req.body);  //  await added
      res.json(user);
    } catch (err) { next(err); }
  }
);

/**
 * DELETE /api/users/:id — admin only
 */
router.delete('/:id',
  authorize('admin'),
  async (req, res, next) => {
    try {
      await userService.deleteUser(req.params.id, req.user.id);  //  await added
      res.status(204).send();
    } catch (err) { next(err); }
  }
);

module.exports = router;
