const listeners = new Set();
let toastSeq = 0;

function emit(type, message) {
  const item = { id: ++toastSeq, type, message };
  listeners.forEach((fn) => fn(item));
}

export function subscribeToasts(fn) {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

export const adminToast = {
  success: (message) => emit('success', message),
  error: (message) => emit('error', message),
};
