// Relógio, data e partículas da versão original.
const clock = document.querySelector('#clock');
const date = document.querySelector('#date');
function tick() {
  const now = new Date();
  clock.textContent = now.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
  date.textContent = now.toLocaleDateString('pt-BR', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
}
tick();
setInterval(tick, 1000);
for (let i = 0; i < 18; i++) {
  const s = document.createElement('i');
  s.className = 'star';
  s.style.left = Math.random() * 100 + '%';
  s.style.animationDuration = 8 + Math.random() * 12 + 's';
  s.style.animationDelay = -Math.random() * 20 + 's';
  document.querySelector('.stars').append(s);
}
const $ = id => document.getElementById(id);
function record(name, url) {
  save('ag.history', [{name, url}, ...load('ag.history', []).filter(x => x.url !== url)].slice(0, 15));
  renderHistory();
}
function renderHistory() {
  const root = $('history'); root.replaceChildren();
  const entries = load('ag.history', []);
  if (!entries.length) root.textContent = 'Nenhum acesso recente';
  for (const item of entries) {
    const a = document.createElement('a'); a.href = item.url; a.textContent = item.name; root.append(a);
  }
}
function renderSites() {
  $('links').replaceChildren();
  for (const [name, domain] of getSites()) {
    const url = safeUrl(domain); if (!url) continue;
    const a = document.createElement('a'), img = document.createElement('img'), label = document.createElement('span');
    a.href = url; img.src = 'https://www.google.com/s2/favicons?domain=' + encodeURIComponent(new URL(url).hostname) + '&sz=64';
    img.alt = ''; label.textContent = name; a.append(img, label);
    a.addEventListener('click', () => record(name, url)); $('links').append(a);
  }
  const add = document.createElement('button'); add.className = 'add-site'; add.innerHTML = '<span>+</span>Adicionar';
  add.onclick = () => $('addDialog').showModal(); $('links').append(add);
}
$('cancelAdd').onclick = () => $('addDialog').close();
$('saveAdd').onclick = () => {
  const name = $('siteName').value.trim(), url = safeUrl($('siteUrl').value.trim());
  if (!name || !url) { $('siteError').textContent = 'Informe um nome e um endereço válido.'; return; }
  if (!save('ag.sites', [...getSites(), [name, url]])) { $('siteError').textContent = 'Não foi possível salvar.'; return; }
  $('siteName').value = ''; $('siteUrl').value = ''; $('siteError').textContent = ''; $('addDialog').close(); renderSites();
};
$('search').onsubmit = event => {
  event.preventDefault(); const q = $('search').elements.q.value.trim(); if (!q) return;
  const engines = { Google: 'https://www.google.com/search?q=', Bing: 'https://www.bing.com/search?q=', DuckDuckGo: 'https://duckduckgo.com/?q=' };
  const url = (engines[prefs.engine] || engines.Google) + encodeURIComponent(q); record(q, url); location.href = url;
};
$('clearHistory').onclick = () => { save('ag.history', []); renderHistory(); };
renderSites(); renderHistory();
// Clima por cidade, sem solicitar localização precisa.
async function weather() {
  if (!prefs.city.trim()) return;
  $('weatherDetail').textContent = 'Consultando clima…';
  try {
    const geo = await fetch('https://geocoding-api.open-meteo.com/v1/search?count=5&language=pt&name=' + encodeURIComponent(prefs.city)).then(r => r.json());
    const place = geo.results?.find(p => p.country_code === 'BR') || geo.results?.[0]; if (!place) throw Error();
    const data = await fetch(`https://api.open-meteo.com/v1/forecast?latitude=${place.latitude}&longitude=${place.longitude}&current=temperature_2m,weather_code`).then(r => r.json());
    const code = data.current.weather_code;
    const desc = code === 0 ? 'Céu limpo' : code <= 3 ? 'Nublado' : code <= 48 ? 'Neblina' : code <= 67 ? 'Chuva' : code <= 77 ? 'Neve' : code <= 82 ? 'Pancadas de chuva' : code <= 86 ? 'Neve' : 'Trovoadas';
    $('weatherValue').textContent = Math.round(data.current.temperature_2m) + '°C'; $('weatherDetail').textContent = place.name + ' · ' + desc;
  } catch { $('weatherDetail').textContent = 'Clima indisponível. Tente atualizar.'; }
}
$('weatherRefresh').onclick = weather; weather();
// Biblioteca de áudio local, com persistência quando disponível.
const audio = $('audio'); let tracks = [], index = 0, objectUrl;
function selectTrack(i) {
  if (!tracks.length) return;
  index = (i + tracks.length) % tracks.length;
  if (objectUrl) URL.revokeObjectURL(objectUrl);
  objectUrl = URL.createObjectURL(tracks[index]); audio.src = objectUrl; $('trackName').textContent = tracks[index].name;
}
function play() { audio.play().catch(() => { $('trackName').textContent = 'Não foi possível reproduzir esta faixa.'; }); }
$('musicFiles').onchange = async event => {
  tracks = Array.from(event.target.files); if (!tracks.length) return; selectTrack(0);
  try { await media('tracks', tracks); } catch { $('trackName').textContent += ' · sessão atual'; }
};
$('play').onclick = () => { if (!tracks.length) { $('musicFiles').click(); return; } if (audio.paused) play(); else audio.pause(); };
$('prev').onclick = () => { selectTrack(index - 1); if (tracks.length) play(); };
$('next').onclick = () => { selectTrack(index + 1); if (tracks.length) play(); };
audio.onended = () => { if (index + 1 < tracks.length) { selectTrack(index + 1); play(); } };
audio.onplay = () => { $('play').textContent = 'Ⅱ'; $('play').ariaLabel = 'Pausar'; };
audio.onpause = () => { $('play').textContent = '▶'; $('play').ariaLabel = 'Reproduzir'; };
function time(n) { return Number.isFinite(n) ? Math.floor(n / 60) + ':' + String(Math.floor(n % 60)).padStart(2, '0') : '0:00'; }
function progress() { $('elapsed').textContent = time(audio.currentTime); $('duration').textContent = time(audio.duration); $('progress').value = audio.duration ? audio.currentTime / audio.duration * 100 : 0; }
audio.ontimeupdate = progress; audio.onloadedmetadata = progress;
$('progress').oninput = () => { if (Number.isFinite(audio.duration)) audio.currentTime = audio.duration * $('progress').value / 100; };
media('tracks').then(files => { if (files?.length && !tracks.length) { tracks = files; selectTrack(0); } }).catch(() => {});
