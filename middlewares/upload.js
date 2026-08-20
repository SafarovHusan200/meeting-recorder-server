const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const multer = require('multer');
const AppError = require('../utils/AppError');

const UPLOAD_DIR = process.env.UPLOAD_DIR || 'uploads';
const MAX_FILE_SIZE = 50 * 1024 * 1024; // 50MB

// chunkIndex arrives as a text field in the same multipart stream as the
// file, and multer parses fields in stream order — so req.body.chunkIndex
// is not guaranteed to be available yet when this runs. Write to a random
// temp name here; the controller renames to the final chunk-<index>.m4a
// path once the full body has been parsed.
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    const meetingDir = path.join(UPLOAD_DIR, req.params.meetingId);
    fs.mkdir(meetingDir, { recursive: true }, (err) => {
      if (err) return cb(err);
      cb(null, meetingDir);
    });
  },
  filename: (req, file, cb) => {
    const tempName = `tmp-${Date.now()}-${crypto.randomBytes(6).toString('hex')}.m4a`;
    cb(null, tempName);
  },
});

const ALLOWED_MIME_TYPES = new Set([
  'audio/m4a',
  'audio/x-m4a',
  'audio/aac',
  'audio/mp4',
  'audio/x-aac',
]);

function fileFilter(req, file, cb) {
  const extOk = path.extname(file.originalname).toLowerCase() === '.m4a';
  const mimeOk = ALLOWED_MIME_TYPES.has(file.mimetype);

  if (extOk || mimeOk) {
    return cb(null, true);
  }
  cb(new AppError('Only .m4a audio files are accepted', 400));
}

const upload = multer({
  storage,
  fileFilter,
  limits: { fileSize: MAX_FILE_SIZE },
});

module.exports = upload;
