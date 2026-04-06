const express = require('express');
const { body } = require('express-validator');
const router = express.Router();
const authService = require('../services/authService');
const { validate } = require('../middleware/errorHandler');
const { authenticate } = require('../middleware/auth');

/**
 * POST /api/auth/register
 */
router.post('/register',
  [
    body('name').trim().notEmpty().withMessage('Name is required'),
    body('email').isEmail().normalizeEmail().withMessage('Valid email required'),
    body('password').isLength({ min: 6 }).withMessage('Password must be at least 6 characters'),
    body('role').optional().isIn(['viewer','analyst','admin']).withMessage('Invalid role')
  ],
  validate,
  async (req, res, next) => {
    try {
      const result = await authService.register(req.body);   // ✅ await added
      res.status(201).json({ message: 'Registration successful', ...result });
    } catch (err) { next(err); }
  }
);

/**
 * POST /api/auth/login
 */
router.post('/login',
  [
    body('email').isEmail().normalizeEmail().withMessage('Valid email required'),
    body('password').notEmpty().withMessage('Password required')
  ],
  validate,
  async (req, res, next) => {
    try {
      const result = await authService.login(req.body);      // ✅ await added
      res.json({ message: 'Login successful', ...result });
    } catch (err) { next(err); }
  }
);

/**
 * GET /api/auth/me
 */
router.get('/me', authenticate, (req, res) => {
  res.json({ user: req.user });
});

module.exports = router;
