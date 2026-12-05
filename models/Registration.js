const mongoose = require('mongoose');
const { decrypt } = require('../utils/crypto');

const registrationSchema = new mongoose.Schema(
  {
    event: { type: mongoose.Schema.Types.ObjectId, ref: 'Event', required: [true, 'Please select an event.'] },
    fullName: { type: String, required: [true, 'Full name is required.'], trim: true, maxlength: 80 },
    email: {
      type: String,
      required: [true, 'Email is required.'],
      lowercase: true,
      trim: true,
      match: [/^\S+@\S+\.\S+$/, 'Please enter a valid email address.'],
    },

    phoneEncrypted: { type: String, required: [true, 'Phone number is required.'] },
    status: { type: String, enum: ['Pending', 'Confirmed', 'Cancelled'], default: 'Pending' },
    registeredBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  },
  { timestamps: true }
);

registrationSchema.index({ event: 1, email: 1 }, { unique: true });

registrationSchema.methods.getPhone = function () {
  return decrypt(this.phoneEncrypted);
};

module.exports = mongoose.model('Registration', registrationSchema);
