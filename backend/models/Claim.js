const mongoose = require('mongoose');

const claimSchema = new mongoose.Schema(
  {
    item: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Item',
      required: true,
      index: true,
    },
    claimedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    message: {
      type: String,
      required: true,
      trim: true,
      minlength: 10,
      maxlength: 1500,
    },
    identifyingDetails: {
      type: String,
      required: true,
      trim: true,
      minlength: 3,
      maxlength: 1000,
    },
    supportingInfo: {
      type: String,
      trim: true,
      maxlength: 1000,
      default: '',
    },
    status: {
      type: String,
      enum: ['pending', 'approved', 'rejected', 'cancelled'],
      default: 'pending',
    },
  },
  { timestamps: true }
);

claimSchema.index(
  { item: 1, claimedBy: 1 },
  { unique: true, partialFilterExpression: { status: 'pending' } }
);
claimSchema.index({ item: 1, status: 1, createdAt: -1 });
claimSchema.index({ claimedBy: 1, status: 1, createdAt: -1 });

module.exports = mongoose.model('Claim', claimSchema);