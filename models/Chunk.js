const mongoose = require('mongoose');

const chunkSchema = new mongoose.Schema(
  {
    meetingId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Meeting',
      required: true,
    },
    chunkIndex: {
      type: Number,
      required: true,
    },
    filePath: {
      type: String,
      required: true,
    },
    fileUrl: {
      type: String,
      required: true,
    },
    sizeBytes: {
      type: Number,
      required: true,
    },
    uploadedAt: {
      type: Date,
      default: Date.now,
    },
  },
  { timestamps: false }
);

chunkSchema.index({ meetingId: 1, chunkIndex: 1 }, { unique: true });

module.exports = mongoose.model('Chunk', chunkSchema);
