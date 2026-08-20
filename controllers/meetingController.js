const Meeting = require('../models/Meeting');
const Chunk = require('../models/Chunk');
const AppError = require('../utils/AppError');
const asyncHandler = require('../utils/asyncHandler');

const createMeeting = asyncHandler(async (req, res) => {
  const { title, createdBy } = req.body;

  const meeting = await Meeting.create({
    title,
    createdBy,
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

  const [meetings, total] = await Promise.all([
    Meeting.find().sort({ createdAt: -1 }).skip(skip).limit(limit).lean(),
    Meeting.countDocuments(),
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

module.exports = { createMeeting, getMeeting, listMeetings, finishMeeting };
