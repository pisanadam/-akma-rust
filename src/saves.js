// Dünya kayıtları (her dünya ayrı bir kayıt yuvası)
const LIST = 'yaban_worlds_v1';
const DATA = 'yaban_world_v1_';

export function listWorlds() {
  try { return JSON.parse(localStorage.getItem(LIST)) || []; } catch (e) { return []; }
}

function writeList(l) { try { localStorage.setItem(LIST, JSON.stringify(l)); } catch (e) { /* depolama yok */ } }

export function upsertMeta(meta) {
  const l = listWorlds();
  const i = l.findIndex((w) => w.id === meta.id);
  if (i >= 0) l[i] = meta; else l.unshift(meta);
  l.sort((a, b) => (b.last || 0) - (a.last || 0));
  writeList(l);
}

export function loadWorldData(id) {
  try { return JSON.parse(localStorage.getItem(DATA + id)); } catch (e) { return null; }
}

export function saveWorldData(id, data) {
  try { localStorage.setItem(DATA + id, JSON.stringify(data)); return true; } catch (e) { return false; }
}

export function deleteWorld(id) {
  writeList(listWorlds().filter((w) => w.id !== id));
  try { localStorage.removeItem(DATA + id); } catch (e) { /* */ }
}
