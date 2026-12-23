export function read(key) {
  try { return window.localStorage.getItem(key); } catch { return null; }
}

export function write(key, value) {
  try { window.localStorage.setItem(key, value); } catch { /* The in-memory state still works. */ }
}
