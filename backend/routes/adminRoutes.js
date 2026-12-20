const express = require('express');
const { body, param, query } = require('express-validator');
const { protect } = require('../middleware/authMiddleware');
const adminOnly = require('../middleware/adminMiddleware');
const validate = require('../middleware/validate');
const AppError = require('../utils/AppError');
const {
  getSummary,
  getUsers,
  getItems,
  getClaims,
  updateItemModeration,
} = require('../controllers/adminController');

const router = express.Router();

router.use(protect, adminOnly);

router.get('/summary', getSummary);
router.get('/users', getUsers);
router.get(
  '/items',
  [
    query('flagged')
      .optional({ values: 'falsy' })
      .isIn(['true', 'false'])
      .withMessage('Flagged filter must be true or false.'),
  ],
  validate,
  getItems
);
router.get('/claims', getClaims);

router.patch(
  '/items/:id/status',
  [
    param('id').isMongoId().withMessage('Item ID must be a valid MongoDB ID.'),
    body('status')
      .optional()
      .isIn(['active', 'resolved', 'removed'])
      .withMessage('Status must be active, resolved, or removed.'),
    body('isFlagged')
      .optional()
      .isBoolean()
      .withMessage('Flag status must be a boolean.')
      .bail()
      .toBoolean(),
    (req, res, next) => {
      const allowedFields = new Set(['status', 'isFlagged']);
      const invalidFields = Object.keys(req.body || {}).filter(
        (field) => !allowedFields.has(field)
      );
      if (invalidFields.length) {
        return next(
          new AppError(`Unsupported moderation fields: ${invalidFields.join(', ')}.`, 400)
        );
      }
      return next();
    },
  ],
  validate,
  updateItemModeration
);

module.exports = router;
