const Item = require('../models/Item');
const AppError = require('../utils/AppError');
const asyncHandler = require('../utils/asyncHandler');
const categories = require('../utils/categories');
const { storeItemImage } = require('../middleware/itemImageUpload');

const escapeRegex = (value) => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const publicItem = (item) => {
  const data = typeof item.toObject === 'function' ? item.toObject() : { ...item };
  const postedBy = data.postedBy;

  if (postedBy && typeof postedBy === 'object' && postedBy._id) {
    data.postedBy = {
      _id: String(postedBy._id),
      ...(postedBy.name ? { name: postedBy.name } : {}),
    };
  } else if (postedBy) {
    data.postedBy = String(postedBy);
  }

  if (data.status === 'open') data.status = 'active';
  if (data.status === 'returned') data.status = 'resolved';
  if (!data.imageUrl && Array.isArray(data.images)) {
    data.imageUrl = data.images[0] || '';
  }

  delete data.__v;
  return data;
};

const isOwnerOrAdmin = (user, item) => {
  const ownerId = item.postedBy?._id || item.postedBy;
  return (
    user.role === 'admin' ||
    (ownerId && String(ownerId) === String(user._id))
  );
};

const populatePoster = async (item) => {
  await item.populate('postedBy', 'name');
  return item;
};

const createItem = asyncHandler(async (req, res) => {
  const { title, description, category, type, location, eventDate } = req.body || {};
  const imageUrl = req.file ? await storeItemImage(req.file) : '';
  const item = await Item.create({
    title,
    description,
    category,
    type,
    location,
    eventDate,
    imageUrl,
    postedBy: req.user._id,
    status: 'active',
    isFlagged: false,
  });

  await populatePoster(item);
  res.status(201).json({
    success: true,
    message: 'Item created successfully.',
    data: { item: publicItem(item) },
  });
});

const getItems = asyncHandler(async (req, res) => {
  const page = Number.parseInt(req.query.page, 10) || 1;
  const limit = Number.parseInt(req.query.limit, 10) || 10;
  const filter = { status: { $in: ['active', 'open'] } };
  const skip = (page - 1) * limit;
  const type = String(req.query.type || '').trim();
  const category = String(req.query.category || '').trim();
  const location = String(req.query.location || '').trim();
  const search = String(req.query.search || '').trim();

  if (type) filter.type = type;
  if (category) filter.category = category;
  if (location) {
    filter.location = {
      $regex: escapeRegex(location),
      $options: 'i',
    };
  }
  if (search) {
    const escapedSearch = escapeRegex(search);
    filter.$or = [
      { title: { $regex: escapedSearch, $options: 'i' } },
      { description: { $regex: escapedSearch, $options: 'i' } },
    ];
  }

  const [items, total] = await Promise.all([
    Item.find(filter)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .populate('postedBy', 'name'),
    Item.countDocuments(filter),
  ]);

  res.status(200).json({
    success: true,
    message: 'Items retrieved successfully.',
    data: items.map(publicItem),
    page,
    totalPages: Math.ceil(total / limit),
    total,
  });
});

const getCategories = asyncHandler(async (req, res) => {
  res.status(200).json({
    success: true,
    data: { categories },
  });
});

const getMyItems = asyncHandler(async (req, res) => {
  const items = await Item.find({ postedBy: req.user._id })
    .sort({ createdAt: -1 })
    .populate('postedBy', 'name');

  res.status(200).json({
    success: true,
    message: 'Your items retrieved successfully.',
    data: items.map(publicItem),
  });
});

const getItemById = asyncHandler(async (req, res) => {
  const item = await Item.findById(req.params.id);
  if (!item || item.status === 'removed') {
    throw new AppError('Item not found.', 404);
  }

  await populatePoster(item);
  res.status(200).json({
    success: true,
    message: 'Item retrieved successfully.',
    data: { item: publicItem(item) },
  });
});

const updateItem = asyncHandler(async (req, res) => {
  const item = await Item.findById(req.params.id);
  if (!item || item.status === 'removed') {
    throw new AppError('Item not found.', 404);
  }
  if (!isOwnerOrAdmin(req.user, item)) {
    throw new AppError('You are not allowed to update this item.', 403);
  }

  const editableFields = ['title', 'description', 'category', 'location', 'eventDate'];
  const body = req.body || {};
  const updates = {};
  for (const field of editableFields) {
    if (body[field] !== undefined) updates[field] = body[field];
  }
  if (req.file) updates.imageUrl = await storeItemImage(req.file);
  if (Object.keys(updates).length === 0) {
    throw new AppError('Provide at least one editable item field.', 400);
  }

  item.set(updates);
  await item.save();
  await populatePoster(item);

  res.status(200).json({
    success: true,
    message: 'Item updated successfully.',
    data: { item: publicItem(item) },
  });
});

const deleteItem = asyncHandler(async (req, res) => {
  const item = await Item.findById(req.params.id);
  if (!item || item.status === 'removed') {
    throw new AppError('Item not found.', 404);
  }
  if (!isOwnerOrAdmin(req.user, item)) {
    throw new AppError('You are not allowed to remove this item.', 403);
  }

  item.status = 'removed';
  await item.save();
  await populatePoster(item);

  res.status(200).json({
    success: true,
    message: 'Item removed successfully.',
    data: { item: publicItem(item) },
  });
});

const flagItem = asyncHandler(async (req, res) => {
  const item = await Item.findById(req.params.id);
  if (!item || item.status === 'removed') {
    throw new AppError('Item not found.', 404);
  }
  if (String(item.postedBy?._id || item.postedBy) === String(req.user._id)) {
    throw new AppError('You cannot flag your own item.', 403);
  }

  if (!item.isFlagged) {
    item.isFlagged = true;
    await item.save();
  }
  await populatePoster(item);

  res.status(200).json({
    success: true,
    message: 'Item flagged for review.',
    data: { item: publicItem(item) },
  });
});

module.exports = {
  createItem,
  getItems,
  getCategories,
  getMyItems,
  getItemById,
  updateItem,
  deleteItem,
  flagItem,
};
