// Stories live only on this device (IndexedDB). Setup lives in localStorage.
const DB = 'kahani-saathi';
const STORE = 'stories';
let dbp = null;

function db() {
  if (!dbp) {
    dbp = new Promise((resolve, reject) => {
      const req = indexedDB.open(DB, 1);
      req.onupgradeneeded = () => req.result.createObjectStore(STORE, { keyPath: 'id' });
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
    });
  }
  return dbp;
}

function tx(mode, fn) {
  return db().then((d) => new Promise((resolve, reject) => {
    const t = d.transaction(STORE, mode);
    const out = fn(t.objectStore(STORE));
    t.oncomplete = () => resolve(out?.result ?? out);
    t.onerror = () => reject(t.error);
  }));
}

export const saveStory = (story) => tx('readwrite', (s) => s.put(story));
export const deleteStory = (id) => tx('readwrite', (s) => s.delete(id));
export const getStory = (id) => tx('readonly', (s) => s.get(id));
export async function listStories() {
  const all = await tx('readonly', (s) => s.getAll());
  return (all || []).sort((a, b) => b.createdAt - a.createdAt);
}

const SETTINGS_KEY = 'kahani-settings';
export function getSettings() {
  try {
    const s = JSON.parse(localStorage.getItem(SETTINGS_KEY)) || null;
    if (s && !['hi', 'en'].includes(s.lang)) s.lang = 'hi'; // Gujarati was removed; older setups fall back to Hindi
    return s;
  } catch { return null; }
}
export function setSettings(s) {
  try { localStorage.setItem(SETTINGS_KEY, JSON.stringify(s)); } catch {}
}
