const crypto = require('crypto');

function safeEqual(a, b) {
  const aHash = crypto.createHash('sha256').update(a).digest();
  const bHash = crypto.createHash('sha256').update(b).digest();
  return crypto.timingSafeEqual(aHash, bHash);
}

function unauthorized(res, message) {
  res.set('WWW-Authenticate', 'Basic realm="Meeting Recorder Dashboard"');
  return res.status(401).json({ error: message });
}

function basicAuth(req, res, next) {
  const expectedUser = process.env.AUTH_USERNAME;
  const expectedPass = process.env.AUTH_PASSWORD;

  const header = req.headers.authorization || '';
  const [scheme, encoded] = header.split(' ');

  if (scheme !== 'Basic' || !encoded) {
    return unauthorized(res, 'Authentication required');
  }

  let decoded;
  try {
    decoded = Buffer.from(encoded, 'base64').toString('utf8');
  } catch (err) {
    return unauthorized(res, 'Invalid credentials');
  }

  const sepIndex = decoded.indexOf(':');
  const user = sepIndex === -1 ? decoded : decoded.slice(0, sepIndex);
  const pass = sepIndex === -1 ? '' : decoded.slice(sepIndex + 1);

  if (safeEqual(user, expectedUser) && safeEqual(pass, expectedPass)) {
    return next();
  }

  return unauthorized(res, 'Invalid credentials');
}

module.exports = basicAuth;
