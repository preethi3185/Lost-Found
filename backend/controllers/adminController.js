const Claim = require('../models/Claim');
const Item = require('../models/Item');
const User = require('../models/User');
const AppError = require('../utils/AppError');
const asyncHandler = require('../utils/asyncHandler');

const publicDocument = (document) => {
  const data =
    typeof document.toObject === 'function' ? document.toObject() : { ...document };
  delete data.password;
  delete data.__v;
  return data;
};

const getSummary = asyncHandler(async (req, res) => {
  const [users, activeItems, pendingClaims, flaggedItems] = await Promise.all([
    User.countDocuments(),
    Item.countDocuments({ status: { $in: ['active', 'open'] } }),
    Claim.countDocuments({ status: 'pending' }),
    Item.countDocuments({ isFlagged: true }),
  ]);
  res.status(200).json({
    success: true,
    data: {
      summary: { users, activeItems, pendingClaims, flaggedItems },
    },
  });
});

const getUsers = asyncHandler(async (req, res) => {
  const users = await User.find().sort({ createdAt: -1 });
  res.status(200).json({
    success: true,
    data: users.map(publicDocument),
  });
});

const getItems = asyncHandler(async (req, res) => {
  const filter = req.query.flagged === 'true' ? { isFlagged: true } : {};
  const items = await Item.find(filter)
    .sort({ createdAt: -1 })
    .populate('postedBy', 'name');
  res.status(200).json({
    success: true,
    data: items.map(publicDocument),
  });
});

const getClaims = asyncHandler(async (req, res) => {
  const claims = await Claim.find()
    .sort({ createdAt: -1 })
    .populate({
      path: 'item',
      select: 'title type location status postedBy',
      populate: { path: 'postedBy', select: 'name' },
    })
    .populate({ path: 'claimedBy', select: 'name' });
  res.status(200).json({
    success: true,
    data: claims.map(publicDocument),
  });
});

const updateItemModeration = asyncHandler(async (req, res) => {
  const item = await Item.findById(req.params.id);
  if (!item) {
    throw new AppError('Item not found.', 404);
  }

  const updates = {};
  if (req.body.status !== undefined) updates.status = req.body.status;
  if (req.body.isFlagged !== undefined) updates.isFlagged = req.body.isFlagged;
  if (!Object.keys(updates).length) {
    throw new AppError('Provide a status or flag change.', 400);
  }

  item.set(updates);
  await item.save();
  await item.populate('postedBy', 'name');
  res.status(200).json({
    success: true,
    message: 'Item moderation changes saved.',
    data: { item: publicDocument(item) },
  });
});

module.exports = {
  getSummary,
  getUsers,
  getItems,
  getClaims,
  updateItemModeration,
};
