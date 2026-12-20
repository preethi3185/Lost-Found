const express = require('express');
const { body } = require('express-validator');
const { protect } = require('../middleware/authMiddleware');
const validate = require('../middleware/validate');
const {
  register,
  login,
  getCurrentUser,
} = require('../controllers/authController');

const router = express.Router();

const passwordValidation = body('password')
  .isString()
  .withMessage('Password must be a string.')
  .bail()
  .isLength({ min: 6 })
  .withMessage('Password must be at least 6 characters.')
  .bail()
  .custom((password) => {
    const length = Buffer.byteLength(password, 'utf8');
    return length <= 72;
  })
  .withMessage('Password must be at most 72 UTF-8 bytes.');

router.post(
  '/register',
  [
    body('name')
      .isString()
      .withMessage('Name must be a string.')
      .bail()
      .trim()
      .notEmpty()
      .withMessage('Name is required.')
      .bail()
      .isLength({ max: 80 })
      .withMessage('Name must be at most 80 characters.'),
    body('email')
      .isString()
      .withMessage('Email must be a string.')
      .bail()
      .trim()
      .isEmail()
      .withMessage('A valid email is required.'),
    passwordValidation,
  ],
  validate,
  register
);

router.post(
  '/login',
  [
    body('email')
      .isString()
      .withMessage('Email must be a string.')
      .bail()
      .trim()
      .isEmail()
      .withMessage('A valid email is required.'),
    body('password')
      .isString()
      .withMessage('Password must be a string.'),
  ],
  validate,
  login
);

router.get('/me', protect, getCurrentUser);

module.exports = router;
