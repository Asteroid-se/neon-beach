// Uygulamanın küçük ortak durumu: oturum, profilim, üyeler.
const listeners = new Set();

export const state = {
  session: null,
  user: null,
  profile: null,
  members: [],
};

export function setState(patch) {
  Object.assign(state, patch);
  listeners.forEach((fn) => fn(state));
}

export function subscribe(fn) {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

export function isAdmin() {
  return state.profile?.role === 'admin';
}
