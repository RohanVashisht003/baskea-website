const mongoose = require('mongoose');

const orderSchema = new mongoose.Schema(
  {
    orderNumber: { type: String, required: true, unique: true },
    customer: {
      name: { type: String, required: true },
      phone: { type: String, required: true },
      email: { type: String, default: '' },
      address: { type: String, required: true },
      landmark: { type: String, default: '' },
      city: { type: String, default: '' },
      pincode: { type: String, default: '' },
      liveLocation: {
        lat: { type: Number, default: null },
        lng: { type: Number, default: null },
        mapUrl: { type: String, default: '' },
      },
    },
    items: [
      {
        id: String,
        name: String,
        price: Number,
        quantity: Number,
        customNote: String,
      },
    ],
    totalAmount: { type: Number, required: true },
    paymentMethod: { type: String, enum: ['COD', 'ONLINE'], default: 'COD' },
    paymentStatus: { type: String, enum: ['PENDING', 'PAID'], default: 'PENDING' },
    orderStatus: {
      type: String,
      enum: ['Confirmed', 'Preparing', 'Dispatched', 'Delivered', 'Cancelled'],
      default: 'Confirmed',
    },
    giftMessage: { type: String, default: '' },
    createdAtMs: { type: Number, default: () => Date.now() },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Order', orderSchema);
