// Tam ekran aç/kapat (tarayıcı sürümü için; APK zaten tam ekran)
export function isFullscreen() {
  return !!(document.fullscreenElement || document.webkitFullscreenElement);
}
export function canFullscreen() {
  const d = document.documentElement;
  return !window.AndroidApp && !!(d.requestFullscreen || d.webkitRequestFullscreen) && (document.fullscreenEnabled !== false || document.webkitFullscreenEnabled);
}
export function toggleFullscreen() {
  try {
    if (isFullscreen()) {
      (document.exitFullscreen || document.webkitExitFullscreen).call(document);
    } else {
      const d = document.documentElement;
      const r = (d.requestFullscreen || d.webkitRequestFullscreen).call(d, { navigationUI: 'hide' });
      if (r && r.then) r.then(() => { try { if (screen.orientation && screen.orientation.lock) screen.orientation.lock('landscape').catch(() => {}); } catch (e) { /* */ } }).catch(() => {});
    }
  } catch (e) { /* desteklenmiyor */ }
}
