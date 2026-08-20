const express = require('express');
const {
  createMeeting,
  getMeeting,
  listMeetings,
  finishMeeting,
} = require('../controllers/meetingController');
const { uploadChunk } = require('../controllers/chunkController');
const validateObjectId = require('../middlewares/validateObjectId');
const basicAuth = require('../middlewares/basicAuth');
const upload = require('../middlewares/upload');

const router = express.Router();

// Read routes back the dashboard, so they require the same login as the
// dashboard itself. Write routes below are called by the unauthenticated
// mobile client and stay open.
router.post('/', createMeeting);
router.get('/', basicAuth, listMeetings);
router.get('/:meetingId', basicAuth, validateObjectId('meetingId'), getMeeting);
router.post('/:meetingId/finish', validateObjectId('meetingId'), finishMeeting);
router.post(
  '/:meetingId/chunks',
  validateObjectId('meetingId'),
  upload.single('audio'),
  uploadChunk
);

module.exports = router;
