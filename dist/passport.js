// All legacy games use the Storage interface. Share one volatile view with
// same-origin child pages. Never modify or enumerate the old browser passport.
(() => {
  'use strict';
  if (window.MikoPassport) return;
  function volatile(read, change) {
    const values = new Map();
    return Object.freeze({
      get length() { return values.size; },
      key(i) { return [...values.keys()][i] ?? null; },
      getItem(key) {
        key = String(key);
        if (values.has(key)) return values.get(key);
        try { return read?.getItem(key) ?? null; } catch { return null; }
      },
      setItem(key, value) {
        key = String(key);
        value = String(value);
        if (values.get(key) === value) return;
        values.set(key, value);
        change?.(key, value);
      },
      removeItem(key) {
        values.set(String(key), null);
        change?.(String(key), null);
      },
      clear() { for (const key of values.keys()) this.removeItem(key); }
    });
  }
  let shared, old;
  try {
    if (parent !== window && parent.MikoPassport) shared = parent.MikoPassport;
  } catch { /* External hosts never receive direct access to browser storage. */ }
  try { old = window.localStorage; } catch { /* Private browsing. */ }
  if (!shared) {
    const session = volatile();
    const listeners = new Set();
    let save, active;
    let status = '体验模式 · 未存档';
    const pending = new Map();
    // Serialize writes so a slow response cannot overwrite a newer checkpoint.
    // Updates stay in memory until the service acknowledges the whole batch.
    async function flush() {
      if (active) return active;
      if (!save || !pending.size) return;
      shared.report('正在保存…');
      active = Promise.resolve().then(async () => {
        try {
          while (pending.size) {
            const batch = new Map(pending);
            await save(Object.fromEntries(batch));
            for (const [key, value] of batch) {
              if (pending.get(key) === value) pending.delete(key);
            }
          }
          shared.report('已保存到云端');
        } catch {
          shared.report('未保存 · 点击重试');
        } finally {
          active = null;
        }
      });
      return active;
    }
    const data = volatile(old, (key, value) => {
      if (!save) return;
      pending.set(key, value);
      void flush();
    });
    window.addEventListener('online', flush);
    shared = Object.freeze({
      data, session, flush,
      get pending() { return pending.size > 0; },
      get connected() { return !!save; },
      get status() { return status; },
      observe(fn) { listeners.add(fn); fn(status); return () => listeners.delete(fn); },
      report(message) { status = message; for (const fn of listeners) fn(status); },
      connect(entries, write) {
        if (save || typeof write !== 'function') throw Error('Invalid storage adapter');
        for (const [key, value] of Object.entries(entries)) {
          if (value === null) data.removeItem(key);
          else if (typeof value === 'string') data.setItem(key, value);
        }
        save = write;
        this.report('云存档已连接');
      }
    });
  }
  Object.defineProperties(window, {
    MikoPassport: { value: shared },
    localStorage: { value: shared.data },
    sessionStorage: { value: shared.session }
  });
  let detach;
  function status() {
    detach?.();
    detach = shared.observe((label) => {
      for (const area of document.querySelectorAll('[data-save-status], #save-note')) {
        area.textContent = label;
      }
    });
  }
  document.addEventListener('DOMContentLoaded', status, { once: true });
  window.addEventListener('pageshow', status);
  window.addEventListener('pagehide', () => detach?.());
})();
