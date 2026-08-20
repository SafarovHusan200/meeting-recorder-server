const fs = require('fs/promises');
const path = require('path');
const Meeting = require('../models/Meeting');
const Chunk = require('../models/Chunk');
const AppError = require('../utils/AppError');
const asyncHandler = require('../utils/asyncHandler');

const UPLOAD_DIR = process.env.UPLOAD_DIR || 'uploads';

async function safeUnlink(filePath) {
  if (!filePath) return;
  try {
    await fs.unlink(filePath);
  } catch (err) {
    if (err.code !== 'ENOENT') throw err;
  }
}

const uploadChunk = asyncHandler(async (req, res) => {
  const { meetingId } = req.params;
  const tempPath = req.file && req.file.path;

  try {
    if (!req.file) {
      throw new AppError('audio file is required', 400);
    }

    const chunkIndexRaw = req.body.chunkIndex;
    const chunkIndex = Number(chunkIndexRaw);
    if (chunkIndexRaw === undefined || !Number.isInteger(chunkIndex) || chunkIndex < 0) {
      throw new AppError('chunkIndex must be a non-negative integer', 400);
    }

    const meeting = await Meeting.findById(meetingId);
    if (!meeting) {
      throw new AppError('Meeting not found', 404);
    }

    const finalPath = path.join(UPLOAD_DIR, meetingId, `chunk-${chunkIndex}.m4a`);
    const fileUrl = `/uploads/${meetingId}/chunk-${chunkIndex}.m4a`;
    const stats = await fs.stat(tempPath);

    let existingChunk = await Chunk.findOne({ meetingId, chunkIndex });

    if (existingChunk) {
      await fs.rename(tempPath, finalPath);
      existingChunk.sizeBytes = stats.size;
      existingChunk.filePath = finalPath;
      existingChunk.fileUrl = fileUrl;
      existingChunk.uploadedAt = new Date();
      await existingChunk.save();

      return res.status(200).json(existingChunk);
    }

    await fs.rename(tempPath, finalPath);

    let chunk;
    try {
      chunk = await Chunk.create({
        meetingId,
        chunkIndex,
        filePath: finalPath,
        fileUrl,
        sizeBytes: stats.size,
      });
    } catch (err) {
      if (err.code === 11000) {
        // Concurrent retry of the same chunk already created the doc first.
        chunk = await Chunk.findOneAndUpdate(
          { meetingId, chunkIndex },
          { filePath: finalPath, fileUrl, sizeBytes: stats.size, uploadedAt: new Date() },
          { new: true }
        );
        return res.status(200).json(chunk);
      }
      throw err;
    }

    await Meeting.findByIdAndUpdate(meetingId, { $inc: { chunkCount: 1 } });

    res.status(201).json(chunk);
  } catch (err) {
    await safeUnlink(tempPath);
    throw err;
  }
});

const deleteChunk = asyncHandler(async (req, res) => {
  const { meetingId, chunkIndex: chunkIndexRaw } = req.params;
  const chunkIndex = Number(chunkIndexRaw);
  if (!Number.isInteger(chunkIndex) || chunkIndex < 0) {
    throw new AppError('chunkIndex must be a non-negative integer', 400);
  }

  const chunk = await Chunk.findOneAndDelete({ meetingId, chunkIndex });
  if (!chunk) {
    throw new AppError('Chunk not found', 404);
  }

  await safeUnlink(chunk.filePath);
  await Meeting.findByIdAndUpdate(meetingId, { $inc: { chunkCount: -1 } });

  res.status(204).send();
});

module.exports = { uploadChunk, deleteChunk };
