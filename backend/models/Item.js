const mongoose = require('mongoose');
const categories = require('../utils/categories');

const itemSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: true,
      trim: true,
      maxlength: 120,
    },
    description: {
      type: String,
      required: true,
      trim: true,
      maxlength: 2000,
    },
    category: {
      type: String,
      required: true,
      enum: categories,
    },
    type: {
      type: String,
      required: true,
      enum: ['lost', 'found'],
    },
    status: {
      type: String,
      enum: ['open', 'claimed', 'returned'],
      default: 'open',
    },
    location: {
      type: String,
      required: true,
      trim: true,
      maxlength: 200,
    },
    eventDate: {
      type: Date,
      required: true,
      validate: {
        validator: (date) => date <= new Date(),
        message: 'Event date cannot be in the future.',
      },
    },
    images: [{ type: String, trim: true }],
    postedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
  },
  { timestamps: true }
);

itemSchema.index({ type: 1, category: 1, status: 1, createdAt: -1 });

module.exports = mongoose.model('Item', itemSchema);