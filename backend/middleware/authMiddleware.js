const jwt = require('jsonwebtoken');
const User = require('../models/User');
const AppError = require('../utils/AppError');
const asyncHandler = require('../utils/asyncHandler');

const protect = asyncHandler(async (req, res, next) => {
  const authorization = req.get('authorization');
  const [scheme, token] = authorization ? authorization.split(' ') : [];

  if (scheme !== 'Bearer' || !token) {
    throw new AppError('Authentication required.', 401);
  }

  let payload;
  try {
    payload = jwt.verify(token, process.env.JWT_SECRET);
  } catch (error) {
    if (
      error.name === 'JsonWebTokenError' ||
      error.name === 'TokenExpiredError'
    ) {
      throw new AppError('Invalid or expired token.', 401);
    }

    throw error;
  }

  if (typeof payload === 'string' || typeof payload.id !== 'string') {
    throw new AppError('Invalid or expired token.', 401);
  }

  const user = await User.findById(payload.id);
  if (!user) {
    throw new AppError('Invalid or expired token.', 401);
  }

  req.user = user;
  next();
});

module.exports = { protect };
