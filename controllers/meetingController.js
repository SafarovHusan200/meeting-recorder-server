const fs = require('fs/promises');
const path = require('path');
const Meeting = require('../models/Meeting');
const Chunk = require('../models/Chunk');
const AppError = require('../utils/AppError');
const asyncHandler = require('../utils/asyncHandler');

const UPLOAD_DIR = process.env.UPLOAD_DIR || 'uploads';

function escapeRegex(str) {
  return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function normalizeIp(ip) {
  return ip && ip.startsWith('::ffff:') ? ip.slice(7) : ip;
}

const createMeeting = asyncHandler(async (req, res) => {
  const { title, createdBy, deviceName } = req.body;

  const meeting = await Meeting.create({
    title,
    createdBy,
    deviceName,
    ipAddress: normalizeIp(req.ip),
    status: 'recording',
  });

  res.status(201).json(meeting);
});

const getMeeting = asyncHandler(async (req, res) => {
  const { meetingId } = req.params;

  const meeting = await Meeting.findById(meetingId).lean();
  if (!meeting) {
    throw new AppError('Meeting not found', 404);
  }

  const chunks = await Chunk.find({ meetingId }).sort({ chunkIndex: 1 }).lean();

  res.status(200).json({ ...meeting, chunks });
});

const listMeetings = asyncHandler(async (req, res) => {
  const page = Math.max(parseInt(req.query.page, 10) || 1, 1);
  const limit = Math.min(Math.max(parseInt(req.query.limit, 10) || 20, 1), 100);
  const skip = (page - 1) * limit;

  const { search, status, from, to } = req.query;
  const filter = {};
  if (status === 'recording' || status === 'completed') {
    filter.status = status;
  }
  if (search && search.trim()) {
    filter.title = { $regex: escapeRegex(search.trim()), $options: 'i' };
  }

  if (from || to) {
    const createdAt = {};
    if (from) {
      const fromDate = new Date(from);
      if (isNaN(fromDate.getTime())) throw new AppError('Invalid "from" date', 400);
      createdAt.$gte = fromDate;
    }
    if (to) {
      const toDate = new Date(to);
      if (isNaN(toDate.getTime())) throw new AppError('Invalid "to" date', 400);
      createdAt.$lte = toDate;
    }
    filter.createdAt = createdAt;
  }

  const [meetings, total] = await Promise.all([
    Meeting.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit).lean(),
    Meeting.countDocuments(filter),
  ]);

  res.status(200).json({
    data: meetings,
    page,
    limit,
    total,
    totalPages: Math.ceil(total / limit),
  });
});

const finishMeeting = asyncHandler(async (req, res) => {
  const { meetingId } = req.params;

  const meeting = await Meeting.findById(meetingId);
  if (!meeting) {
    throw new AppError('Meeting not found', 404);
  }

  meeting.status = 'completed';
  meeting.finishedAt = new Date();
  await meeting.save();

  // TODO: merge chunk-*.m4a files for this meeting into a single audio file

  res.status(200).json(meeting);
});

const deleteMeeting = asyncHandler(async (req, res) => {
  const { meetingId } = req.params;

  const meeting = await Meeting.findById(meetingId);
  if (!meeting) {
    throw new AppError('Meeting not found', 404);
  }

  await Chunk.deleteMany({ meetingId });
  await meeting.deleteOne();
  await fs.rm(path.join(UPLOAD_DIR, meetingId), { recursive: true, force: true });

  res.status(204).send();
});

module.exports = { createMeeting, getMeeting, listMeetings, finishMeeting, deleteMeeting };
