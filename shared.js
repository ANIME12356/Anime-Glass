// Preferências compartilhadas pelas duas páginas.
const defaults = { theme: 'dark', opacity: 19, blur: 18, stars: true, sound: false, volume: 30, city: '', engine: 'Google', color: '#ffffff', mascot: false };
function load(key, fallback) {
  try { return JSON.parse(localStorage.getItem(key)) ?? fallback; }
  catch { return fallback; }
}
function save(key, value) {
  try { localStorage.setItem(key, JSON.stringify(value)); return true; }
  catch { return false; }
}
let prefs = { ...defaults, ...load('ag.preferences', {}) };
const originalSites = [['Google','google.com'],['YouTube','youtube.com'],['GitHub','github.com'],['ChatGPT','chatgpt.com'],['Roblox','roblox.com'],['Wikipedia','wikipedia.org']];
function getSites() { return load('ag.sites', originalSites); }
function safeUrl(value) {
  try {
    const url = new URL(/^https?:\/\//i.test(value) ? value : 'https://' + value);
    return ['http:', 'https:'].includes(url.protocol) && url.hostname.includes('.') ? url.href : null;
  } catch { return null; }
}
function applyPrefs() {
  document.documentElement.style.setProperty('--glass-alpha', prefs.opacity / 100);
  document.documentElement.style.setProperty('--glass-blur', prefs.blur + 'px');
  document.documentElement.style.setProperty('--home-color', prefs.color);
  document.body.classList.toggle('no-stars', !prefs.stars);
  document.body.dataset.theme = prefs.theme;
}
// IndexedDB mantém mídias maiores fora do localStorage.
function mediaDB() {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open('AnimeGlassMedia', 1);
    request.onupgradeneeded = () => request.result.createObjectStore('media');
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}
async function media(key, value) {
  const db = await mediaDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction('media', value === undefined ? 'readonly' : 'readwrite');
    const store = tx.objectStore('media');
    const req = value === undefined ? store.get(key) : value === null ? store.delete(key) : store.put(value, key);
    tx.oncomplete = () => { resolve(req.result); db.close(); };
    tx.onerror = () => { reject(tx.error); db.close(); };
  });
}
async function wallpaper() {
  try {
    const file = await media('wallpaper');
    if (!file) return;
    const url = URL.createObjectURL(file);
    if (file.type.startsWith('video/')) {
      const video = document.createElement('video');
      video.className = 'video-wall'; video.src = url; video.muted = true; video.loop = true; video.autoplay = true; video.playsInline = true;
      document.body.prepend(video);
      video.play().catch(() => {});
    } else {
      document.body.style.backgroundImage = `linear-gradient(#17112c22,#17112c55),url("${url}"),linear-gradient(135deg,#34325e,#a779a7)`;
    }
  } catch { /* Mantém o fundo original. */ }
}
let audioContext;
document.addEventListener('pointerdown', async (event) => {
  if (!prefs.sound || !event.target.closest('button,a,label')) return;
  try {
    const file = await media('sound');
    if (file) {
      const url = URL.createObjectURL(file);
      const sound = new Audio(url); sound.volume = prefs.volume / 100;
      sound.onended = () => URL.revokeObjectURL(url);
      sound.play().catch(() => URL.revokeObjectURL(url));
    } else {
      audioContext ||= new AudioContext();
      await audioContext.resume();
      const osc = audioContext.createOscillator(), gain = audioContext.createGain();
      osc.frequency.value = 650; gain.gain.value = prefs.volume / 700;
      osc.connect(gain); gain.connect(audioContext.destination);
      gain.gain.exponentialRampToValueAtTime(.0001, audioContext.currentTime + .09);
      osc.start(); osc.stop(audioContext.currentTime + .1);
    }
  } catch { /* Áudio depende da permissão do navegador. */ }
});
applyPrefs();
if (document.body.classList.contains('home')) wallpaper();
