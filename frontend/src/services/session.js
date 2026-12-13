// The login session is kept in sessionStorage (one per browser tab), so you
// can be logged in as a customer in one tab and as kitchen staff in another
// – handy for demonstrating real-time updates in the video.
const TOKEN_KEY = 'token';
const USER_KEY = 'user';

export function saveSession(token, user) {
  sessionStorage.setItem(TOKEN_KEY, token);
  sessionStorage.setItem(USER_KEY, JSON.stringify(user));
}

export function getToken() {
  return sessionStorage.getItem(TOKEN_KEY);
}

export function getStoredUser() {
  try {
    return JSON.parse(sessionStorage.getItem(USER_KEY));
  } catch {
    return null;
  }
}

// Called when the server no longer accepts the token. AuthContext listens for
// this event and logs the user out.
export const SESSION_EXPIRED = 'session-expired';

export function announceSessionExpired() {
  window.dispatchEvent(new Event(SESSION_EXPIRED));
}

export function clearSession() {
  sessionStorage.removeItem(TOKEN_KEY);
  sessionStorage.removeItem(USER_KEY);
}
