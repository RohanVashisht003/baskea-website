const mongoose = require('mongoose');

const corporateInquirySchema = new mongoose.Schema(
  {
    inquiryId: {
      type: String,
      required: true,
      unique: true,
      trim: true,
    },
    personName: {
      type: String,
      required: true,
      trim: true,
    },
    corporateName: {
      type: String,
      required: true,
      trim: true,
    },
    phone: {
      type: String,
      required: true,
      trim: true,
    },
    email: {
      type: String,
      required: true,
      trim: true,
      lowercase: true,
    },
    address: {
      type: String,
      required: true,
      trim: true,
    },
    quantity: {
      type: String,
      required: true,
      trim: true,
    },
    requirement: {
      type: String,
      required: true,
      trim: true,
    },
    status: {
      type: String,
      enum: ['New', 'Contacted', 'Quoted', 'Confirmed', 'Closed'],
      default: 'New',
    },
    createdAtMs: {
      type: Number,
      default: () => Date.now(),
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model('CorporateInquiry', corporateInquirySchema);
