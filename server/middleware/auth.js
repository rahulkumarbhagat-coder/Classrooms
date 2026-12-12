import { User } from '../models/User.js';

/**
 * Checks a Firebase ID token and returns its claims. Firebase Admin is loaded lazily, only once a
 * token is actually presented, so requests without one are refused without needing any credentials.
 * Tests replace this with `setTokenVerifier`.
 */
let verifyToken = async (token) => {
  const { default: admin } = await import('../firebase/config/firebase-admin.js');
  return admin.auth().verifyIdToken(token);
};

export const setTokenVerifier = (fn) => {
  verifyToken = fn;
};

/** Wraps an async handler so a rejected promise reaches the error handler instead of hanging the request (Express 4). */
export const asyncHandler = (fn) => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);

/** 401 unless the request carries a valid Firebase ID token. Sets `req.user` (the token's claims). */
export const authMiddleware = async (req, res, next) => {
  const header = req.headers.authorization;
  if (!header?.startsWith('Bearer ')) {
    return res.status(401).json({ error: 'No token provided' });
  }

  try {
    req.user = await verifyToken(header.slice('Bearer '.length));
  } catch (error) {
    return res.status(401).json({ error: 'Invalid token' });
  }
  return next();
};

/** Loads the signed-in person's profile into `req.dbUser`. 404 if they signed up with Firebase but have no profile yet. */
export const loadUser = asyncHandler(async (req, res, next) => {
  const user = await User.findOne({ firebaseUid: req.user.uid });
  if (!user) {
    return res.status(404).json({ error: 'User not found' });
  }
  req.dbUser = user;
  return next();
});

const roleGate = (allowTeacher, message) => (req, res, next) =>
  req.dbUser.isTeacher === allowTeacher ? next() : res.status(403).json({ error: message });

/** Any signed-in person who has a profile. */
export const requireUser = [authMiddleware, loadUser];
/** Teachers only. */
export const requireTeacher = [authMiddleware, loadUser, roleGate(true, 'Only teachers can do this')];
/** Students only. */
export const requireStudent = [authMiddleware, loadUser, roleGate(false, 'Only students can do this')];
