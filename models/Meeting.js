const mongoose = require('mongoose');

const meetingSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      default: 'Untitled meeting',
      trim: true,
    },
    status: {
      type: String,
      enum: ['recording', 'completed'],
      default: 'recording',
    },
    createdBy: {
      type: String,
      default: null,
    },
    deviceName: {
      type: String,
      default: null,
    },
    ipAddress: {
      type: String,
      default: null,
    },
    finishedAt: {
      type: Date,
      default: null,
    },
    chunkCount: {
      type: Number,
      default: 0,
    },
  },
  {
    timestamps: { createdAt: true, updatedAt: false },
  }
);

module.exports = mongoose.model('Meeting', meetingSchema);
