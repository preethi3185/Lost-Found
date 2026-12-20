const express = require('express');
const { body, param, query } = require('express-validator');
const { protect } = require('../middleware/authMiddleware');
const validate = require('../middleware/validate');
const categories = require('../utils/categories');
const AppError = require('../utils/AppError');
const { uploadItemImage } = require('../middleware/itemImageUpload');
const {
  createItem,
  getItems,
  getCategories,
  getMyItems,
  getItemById,
  updateItem,
  deleteItem,
  flagItem,
} = require('../controllers/itemController');

const router = express.Router();

const titleValidation = (optional = false) => {
  const validation = body('title');
  if (optional) validation.optional();
  return validation
    .isString()
    .withMessage('Title must be a string.')
    .bail()
    .trim()
    .isLength({ min: 3, max: 100 })
    .withMessage('Title must be between 3 and 100 characters.');
};

const descriptionValidation = (optional = false) => {
  const validation = body('description');
  if (optional) validation.optional();
  return validation
    .isString()
    .withMessage('Description must be a string.')
    .bail()
    .trim()
    .isLength({ min: 10, max: 1000 })
    .withMessage('Description must be between 10 and 1000 characters.');
};

const categoryValidation = (optional = false) => {
  const validation = body('category');
  if (optional) validation.optional();
  return validation
    .isString()
    .withMessage('Category must be a string.')
    .bail()
    .isIn(categories)
    .withMessage('Choose a valid item category.');
};

const locationValidation = (optional = false) => {
  const validation = body('location');
  if (optional) validation.optional();
  return validation
    .isString()
    .withMessage('Location must be a string.')
    .bail()
    .trim()
    .notEmpty()
    .withMessage('Location is required.')
    .bail()
    .isLength({ max: 200 })
    .withMessage('Location must be at most 200 characters.');
};

const eventDateValidation = (optional = false) => {
  const validation = body('eventDate');
  if (optional) validation.optional();
  return validation
    .isISO8601({ strict: true })
    .withMessage('Provide a valid event date.')
    .bail()
    .toDate()
    .custom((date) => date <= new Date())
    .withMessage('Event date cannot be in the future.');
};

const rejectNonEditableFields = (req, res, next) => {
  const editableFields = new Set([
    'title',
    'description',
    'category',
    'location',
    'eventDate',
  ]);
  const invalidFields = Object.keys(req.body || {}).filter(
    (field) => !editableFields.has(field)
  );

  if (invalidFields.length) {
    return next(
      new AppError(
        `These fields cannot be changed through this endpoint: ${invalidFields.join(', ')}.`,
        400
      )
    );
  }

  return next();
};

router.get(
  '/',
  [
    query('page').optional().isInt({ min: 1 }).withMessage('Page must be a positive integer.'),
    query('limit').optional().isInt({ min: 1, max: 50 }).withMessage('Limit must be between 1 and 50.'),
    query('type')
      .optional({ values: 'falsy' })
      .isIn(['lost', 'found'])
      .withMessage('Type must be lost or found.'),
    query('category')
      .optional({ values: 'falsy' })
      .isIn(categories)
      .withMessage('Choose a valid item category.'),
    query('location')
      .optional({ values: 'falsy' })
      .isString()
      .withMessage('Location filter must be a string.')
      .bail()
      .isLength({ max: 200 })
      .withMessage('Location filter must be at most 200 characters.'),
    query('search')
      .optional({ values: 'falsy' })
      .isString()
      .withMessage('Search must be a string.')
      .bail()
      .isLength({ max: 100 })
      .withMessage('Search must be at most 100 characters.'),
  ],
  validate,
  getItems
);

router.get('/categories', getCategories);

router.get('/mine', protect, getMyItems);

router.get(
  '/:id',
  [param('id').isMongoId().withMessage('Item ID must be a valid MongoDB ID.')],
  validate,
  getItemById
);

router.post(
  '/:id/flag',
  protect,
  [param('id').isMongoId().withMessage('Item ID must be a valid MongoDB ID.')],
  validate,
  flagItem
);

router.post(
  '/',
  protect,
  uploadItemImage,
  [
    titleValidation(),
    descriptionValidation(),
    categoryValidation(),
    body('type')
      .isString()
      .withMessage('Item type must be a string.')
      .bail()
      .isIn(['lost', 'found'])
      .withMessage('Item type must be lost or found.'),
    locationValidation(),
    eventDateValidation(),
  ],
  validate,
  createItem
);

router.patch(
  '/:id',
  protect,
  [
    param('id').isMongoId().withMessage('Item ID must be a valid MongoDB ID.'),
    uploadItemImage,
    rejectNonEditableFields,
    titleValidation(true),
    descriptionValidation(true),
    categoryValidation(true),
    locationValidation(true),
    eventDateValidation(true),
  ],
  validate,
  updateItem
);

router.delete(
  '/:id',
  protect,
  [param('id').isMongoId().withMessage('Item ID must be a valid MongoDB ID.')],
  validate,
  deleteItem
);

module.exports = router;
