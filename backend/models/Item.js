const mongoose = require('mongoose');
const categories = require('../utils/categories');

const itemSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: true,
      trim: true,
      minlength: 3,
      maxlength: 100,
    },
    description: {
      type: String,
      required: true,
      trim: true,
      minlength: 10,
      maxlength: 1000,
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
      enum: [
        'active',
        'resolved',
        'removed',
        'open',
        'claimed',
        'returned',
      ],
      default: 'active',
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
    imageUrl: {
      type: String,
      trim: true,
      default: '',
    },
    isFlagged: {
      type: Boolean,
      default: false,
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