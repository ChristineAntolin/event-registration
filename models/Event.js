const mongoose = require('mongoose');

const eventSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, 'Event title is required.'],
      trim: true,
      minlength: [3, 'Event title must be at least 3 characters.'],
      maxlength: [100, 'Event title is too long (max 100).'],
    },
    description: { type: String, trim: true, maxlength: [500, 'Description is too long (max 500).'] },
    venue: { type: String, required: [true, 'Venue is required.'], trim: true, maxlength: 100 },
    date: { type: Date, required: [true, 'Event date and time is required.'] },
    capacity: {
      type: Number,
      required: [true, 'Capacity is required.'],
      min: [1, 'Capacity must be at least 1.'],
      max: [10000, 'Capacity is too large.'],
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Event', eventSchema);
