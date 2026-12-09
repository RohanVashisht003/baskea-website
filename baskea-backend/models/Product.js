const mongoose = require('mongoose');

const productSchema = new mongoose.Schema(
  {
    slugId: {
      type: String,
      required: true,
      unique: true,
      trim: true,
    },
    name: {
      type: String,
      required: true,
      trim: true,
    },
    tagline: {
      type: String,
      default: '',
      trim: true,
    },
    description: {
      type: String,
      default: '',
      trim: true,
    },
    price: {
      type: Number,
      required: true,
      min: 0,
    },
    originalPrice: {
      type: Number,
      default: 0,
      min: 0,
    },
    category: {
      type: String,
      required: true,
      trim: true,
    },
    badge: {
      type: String,
      default: 'Handcrafted',
      trim: true,
    },
    weight: {
      type: String,
      default: '',
      trim: true,
    },
    isBoxOnly: {
      type: Boolean,
      default: false,
    },
    inStock: {
      type: Boolean,
      default: true,
    },
    images: {
      type: [String],
      default: [],
    },
    accentGradient: {
      type: String,
      default: 'from-[#1B3B2B] via-[#274E3A] to-[#3A6850]',
    },
    iconAccent: {
      type: String,
      default: '#C5A059',
    },
    contents: {
      type: [String],
      default: [],
    },
    specs: {
      type: [
        {
          label: { type: String, trim: true },
          value: { type: String, trim: true },
        },
      ],
      default: [],
    },
    sortOrder: {
      type: Number,
      default: 0,
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Product', productSchema);
