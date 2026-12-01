const $ = id => document.getElementById(id);
function status(message) { $('status').textContent = message; }
function update() {
  applyPrefs();
  $('theme').textContent = prefs.theme === 'dark' ? '☀' : '☾';
  $('themeSelect').value = prefs.theme;
  $('opacityOut').textContent = prefs.opacity + '%';
  $('blurOut').textContent = prefs.blur + 'px';
  status(save('ag.preferences', prefs) ? 'Preferências salvas.' : 'Não foi possível salvar.');
}
$('theme').onclick = () => { prefs.theme = prefs.theme === 'dark' ? 'light' : 'dark'; update(); };
$('themeSelect').onchange = e => { prefs.theme = e.target.value; update(); };
for (const key of ['opacity','blur','volume','color','stars','sound','engine']) {
  const input = $(key);
  input.value = prefs[key];
  if (input.type === 'checkbox') input.checked = prefs[key];
  input.oninput = () => {
    prefs[key] = input.type === 'checkbox' ? input.checked : input.type === 'range' ? Number(input.value) : input.value;
    update();
  };
}
$('city').value = prefs.city;
$('saveCity').onclick = () => { prefs.city = $('city').value.trim(); update(); };
for (const [id, key] of [['wall','wallpaper'],['soundFile','sound']]) {
  $(id).onchange = async e => {
    if (!e.target.files[0]) return;
    try { await media(key, e.target.files[0]); status('Arquivo salvo.'); }
    catch { status('Não foi possível armazenar o arquivo.'); }
  };
}
for (const [id,key] of [['removeWall','wallpaper'],['removeSound','sound']]) {
  $(id).onclick = async () => { try { await media(key,null); status('Arquivo removido.'); } catch { status('Falha ao remover.'); } };
}
function manage() {
  $('manageSites').replaceChildren();
  getSites().forEach(([name], i) => {
    const row = document.createElement('div'); row.className = 'manage-row';
    const text = document.createElement('span'); text.textContent = name;
    const button = document.createElement('button'); button.textContent = 'Remover';
    button.onclick = () => { save('ag.sites', getSites().filter((_,j) => j !== i)); manage(); };
    row.append(text,button); $('manageSites').append(row);
  });
}
$('resetSites').onclick = () => { save('ag.sites', originalSites); manage(); };
manage(); update();
