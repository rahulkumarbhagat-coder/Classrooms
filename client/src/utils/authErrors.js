export const SERVER_UNREACHABLE =
  'We can’t reach the server right now. Please try again in a moment. (Running locally? Make sure the backend is started.)'

/** fetch() rejects with a TypeError when the server can't be reached at all (offline, refused, CORS). */
export const isNetworkError = (err) => err instanceof TypeError

/** Turns Firebase auth error codes into something a human can act on. */
export const friendlyAuthError = (err, fallback = 'Something went wrong. Please try again.') => {
  if (isNetworkError(err)) return SERVER_UNREACHABLE
  switch (err?.code) {
    case 'auth/invalid-credential':
    case 'auth/wrong-password':
    case 'auth/user-not-found':
      return 'That email and password don’t match. Please check and try again.'
    case 'auth/too-many-requests':
      return 'Too many attempts. Please wait a few minutes and try again.'
    case 'auth/email-already-in-use':
      return 'An account with this email already exists. Try logging in instead.'
    case 'auth/weak-password':
      return 'Choose a stronger password (at least 6 characters).'
    case 'auth/invalid-email':
      return 'That email address doesn’t look right.'
    case 'auth/network-request-failed':
      return 'Network problem. Check your connection and try again.'
    case 'auth/user-disabled':
      return 'This account has been disabled.'
    case 'auth/expired-action-code':
    case 'auth/invalid-action-code':
      return 'This link is invalid or has expired. Request a new one.'
    case 'auth/popup-closed-by-user':
    case 'auth/cancelled-popup-request':
      return ''
    default:
      return err?.message && !String(err.message).startsWith('Firebase:') ? err.message : fallback
  }
}
