const User = require('../models/User');
const AppError = require('../utils/AppError');
const asyncHandler = require('../utils/asyncHandler');
const generateToken = require('../utils/generateToken');

const publicUser = (user) => ({
  id: user.id || String(user._id),
  name: user.name,
  email: user.email,
  role: user.role,
});

const register = asyncHandler(async (req, res) => {
  const { name, email, password } = req.body;
  let user;

  try {
    user = await User.create({
      name,
      email: email.trim().toLowerCase(),
      password,
    });
  } catch (error) {
    if (error.code === 11000 && error.keyPattern && error.keyPattern.email) {
      throw new AppError('An account with this email already exists.', 400);
    }

    throw error;
  }

  res.status(201).json({
    token: generateToken(user.id || String(user._id)),
    user: publicUser(user),
  });
});

const login = asyncHandler(async (req, res) => {
  const { email, password } = req.body;
  const user = await User.findOne({ email: email.trim().toLowerCase() }).select(
    '+password'
  );

  if (!user || !(await user.comparePassword(password))) {
    throw new AppError('Invalid email or password', 401);
  }

  res.status(200).json({
    token: generateToken(user.id || String(user._id)),
    user: publicUser(user),
  });
});

const getCurrentUser = asyncHandler(async (req, res) => {
  res.status(200).json({
    user: publicUser(req.user),
  });
});

module.exports = { register, login, getCurrentUser };
