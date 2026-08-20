require('dotenv').config();

const fs = require('fs');
const path = require('path');
const express = require('express');
const cors = require('cors');

const connectDB = require('./config/db');
const meetingRoutes = require('./routes/meetingRoutes');
const basicAuth = require('./middlewares/basicAuth');
const { notFoundHandler, errorHandler } = require('./middlewares/errorHandler');

const PORT = process.env.PORT || 3000;
const UPLOAD_DIR = process.env.UPLOAD_DIR || 'uploads';

if (!process.env.AUTH_USERNAME || !process.env.AUTH_PASSWORD) {
  console.error('AUTH_USERNAME and AUTH_PASSWORD must be set in .env to protect the dashboard');
  process.exit(1);
}

fs.mkdirSync(UPLOAD_DIR, { recursive: true });

const app = express();

// Correctly resolve req.ip from X-Forwarded-For when deployed behind a
// reverse proxy (e.g. Nginx) — falls back to the socket address otherwise.
app.set('trust proxy', true);

app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

app.get('/health', (req, res) => res.status(200).json({ status: 'ok' }));

// Mounted before the protected static middlewares below: mobile-client
// write endpoints (create meeting, upload chunk, finish) stay unauthenticated,
// while the GET routes inside meetingRoutes require basicAuth themselves.
app.use('/api/meetings', meetingRoutes);

// Reached only for requests /api/meetings didn't handle — the dashboard
// and the recorded audio files, both gated behind the .env credentials.
app.use('/uploads', basicAuth, express.static(path.resolve(UPLOAD_DIR)));
app.use(basicAuth, express.static(path.join(__dirname, 'public')));

app.use(notFoundHandler);
app.use(errorHandler);

async function start() {
  await connectDB();
  app.listen(PORT, () => {
    console.log(`Server listening on port ${PORT}`);
  });
}

start().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});

module.exports = app;
