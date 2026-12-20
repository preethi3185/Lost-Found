const mongoose = require('mongoose');
const Claim = require('../models/Claim');
const Item = require('../models/Item');
const User = require('../models/User');
const AppError = require('../utils/AppError');
const asyncHandler = require('../utils/asyncHandler');

const populateClaim = (query) =>
  query
    .populate({
      path: 'item',
      select: 'title type location status postedBy',
      populate: { path: 'postedBy', select: 'name' },
    })
    .populate({ path: 'claimedBy', select: 'name' });

const publicClaim = (claim) => {
  const data = typeof claim.toObject === 'function' ? claim.toObject() : { ...claim };
  delete data.__v;
  return data;
};

const itemOwnerId = (item) => item?.postedBy?._id || item?.postedBy;

const canAccessClaim = (user, claim) =>
  user.role === 'admin' ||
  String(claim.claimedBy?._id || claim.claimedBy) === String(user._id) ||
  String(itemOwnerId(claim.item)) === String(user._id);

const sendClaim = (res, claim, message = 'Claim retrieved successfully.', statusCode = 200) =>
  res.status(statusCode).json({
    success: true,
    message,
    data: { claim: publicClaim(claim) },
  });

const getPopulatedClaim = async (id) => populateClaim(Claim.findById(id));

const createClaim = asyncHandler(async (req, res) => {
  const { itemId, message, identifyingDetails, supportingInfo = '' } = req.body;
  const item = await Item.findById(itemId);
  if (!item || item.status === 'removed') {
    throw new AppError('Item not found.', 404);
  }
  if (String(item.postedBy?._id || item.postedBy) === String(req.user._id)) {
    throw new AppError('You cannot claim your own item.', 403);
  }
  if (item.type !== 'found' || !['active', 'open'].includes(item.status)) {
    throw new AppError('Claims can only be submitted for active found items.', 409);
  }

  const existingClaim = await Claim.exists({
    item: item._id,
    claimedBy: req.user._id,
    status: 'pending',
  });
  if (existingClaim) {
    throw new AppError('You already have a pending claim for this item.', 409);
  }

  let claim;
  try {
    claim = await Claim.create({
      item: item._id,
      claimedBy: req.user._id,
      message,
      identifyingDetails,
      supportingInfo,
      status: 'pending',
    });
  } catch (error) {
    if (error.code === 11000) {
      throw new AppError('You already have a pending claim for this item.', 409);
    }
    throw error;
  }

  sendClaim(res, await getPopulatedClaim(claim._id), 'Claim submitted successfully.', 201);
});

const getMyClaims = asyncHandler(async (req, res) => {
  const claims = await populateClaim(
    Claim.find({ claimedBy: req.user._id }).sort({ createdAt: -1 })
  );
  res.status(200).json({
    success: true,
    message: 'Your claims retrieved successfully.',
    data: claims.map(publicClaim),
  });
});

const getReceivedClaims = asyncHandler(async (req, res) => {
  const ownedItems = await Item.find({ postedBy: req.user._id }).select('_id');
  const itemIds = ownedItems.map((item) => item._id);
  const claims = await populateClaim(
    Claim.find({ item: { $in: itemIds } }).sort({ createdAt: -1 })
  );
  res.status(200).json({
    success: true,
    message: 'Claims for your items retrieved successfully.',
    data: claims.map(publicClaim),
  });
});

const getClaimById = asyncHandler(async (req, res) => {
  const claim = await getPopulatedClaim(req.params.id);
  if (!claim || !claim.item) {
    throw new AppError('Claim not found.', 404);
  }
  if (!canAccessClaim(req.user, claim)) {
    throw new AppError('You are not allowed to view this claim.', 403);
  }

  const data = publicClaim(claim);
  const isClaimant =
    String(claim.claimedBy?._id || claim.claimedBy) === String(req.user._id);
  if (isClaimant && claim.status === 'approved') {
    const finder = await User.findById(itemOwnerId(claim.item)).select('name email');
    if (finder) {
      data.finder = { name: finder.name, email: finder.email };
    }
  }

  res.status(200).json({
    success: true,
    message: 'Claim retrieved successfully.',
    data: { claim: data },
  });
});

const reviewClaim = asyncHandler(async (req, res) => {
  const session = await mongoose.startSession();
  try {
    await session.withTransaction(async () => {
      const claim = await Claim.findById(req.params.id)
        .session(session)
        .populate({
          path: 'item',
          select: 'type status postedBy',
        });
      if (!claim || !claim.item) {
        throw new AppError('Claim not found.', 404);
      }
      if (
        req.user.role !== 'admin' &&
        String(itemOwnerId(claim.item)) !== String(req.user._id)
      ) {
        throw new AppError('Only the item owner or an admin can review this claim.', 403);
      }
      if (claim.status !== 'pending') {
        throw new AppError('Only pending claims can be reviewed.', 409);
      }

      if (req.body.decision === 'approved') {
        if (
          claim.item.type !== 'found' ||
          !['active', 'open'].includes(claim.item.status)
        ) {
          throw new AppError('This item is no longer available to resolve.', 409);
        }
        claim.item.status = 'resolved';
        await claim.item.save({ session });
        await Claim.updateMany(
          {
            item: claim.item._id,
            _id: { $ne: claim._id },
            status: 'pending',
          },
          { $set: { status: 'rejected' } },
          { session }
        );
      }

      claim.status = req.body.decision;
      await claim.save({ session });
    });
  } finally {
    await session.endSession();
  }

  sendClaim(
    res,
    await getPopulatedClaim(req.params.id),
    `Claim ${req.body.decision}.`
  );
});

const cancelClaim = asyncHandler(async (req, res) => {
  const claim = await Claim.findById(req.params.id);
  if (!claim) {
    throw new AppError('Claim not found.', 404);
  }
  if (String(claim.claimedBy) !== String(req.user._id)) {
    throw new AppError('Only the person who submitted this claim can cancel it.', 403);
  }
  if (claim.status !== 'pending') {
    throw new AppError('Only pending claims can be cancelled.', 409);
  }

  claim.status = 'cancelled';
  await claim.save();
  sendClaim(res, await getPopulatedClaim(claim._id), 'Claim cancelled successfully.');
});

module.exports = {
  createClaim,
  getMyClaims,
  getReceivedClaims,
  getClaimById,
  reviewClaim,
  cancelClaim,
};
