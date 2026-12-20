const express = require('express');
const { body, param } = require('express-validator');
const { protect } = require('../middleware/authMiddleware');
const validate = require('../middleware/validate');
const {
  createClaim,
  getMyClaims,
  getReceivedClaims,
  getClaimById,
  reviewClaim,
  cancelClaim,
} = require('../controllers/claimController');

const router = express.Router();

router.use(protect);

router.post(
  '/',
  [
    body('itemId')
      .isMongoId()
      .withMessage('Provide a valid item ID.'),
    body('message')
      .isString()
      .withMessage('A message is required.')
      .bail()
      .trim()
      .isLength({ min: 10, max: 1500 })
      .withMessage('Message must be between 10 and 1500 characters.'),
    body('identifyingDetails')
      .isString()
      .withMessage('Identifying details are required.')
      .bail()
      .trim()
      .isLength({ min: 3, max: 1000 })
      .withMessage('Identifying details must be between 3 and 1000 characters.'),
    body('supportingInfo')
      .optional()
      .isString()
      .withMessage('Supporting information must be a string.')
      .bail()
      .trim()
      .isLength({ max: 1000 })
      .withMessage('Supporting information must be at most 1000 characters.'),
  ],
  validate,
  createClaim
);

router.get('/mine', getMyClaims);
router.get('/received', getReceivedClaims);

router.patch(
  '/:id/review',
  [
    param('id').isMongoId().withMessage('Claim ID must be a valid MongoDB ID.'),
    body('decision')
      .isIn(['approved', 'rejected'])
      .withMessage('Decision must be approved or rejected.'),
  ],
  validate,
  reviewClaim
);

router.patch(
  '/:id/cancel',
  [param('id').isMongoId().withMessage('Claim ID must be a valid MongoDB ID.')],
  validate,
  cancelClaim
);

router.get(
  '/:id',
  [param('id').isMongoId().withMessage('Claim ID must be a valid MongoDB ID.')],
  validate,
  getClaimById
);

module.exports = router;
