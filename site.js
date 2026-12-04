const $ = selector => document.querySelector(selector);
const all = selector => [...document.querySelectorAll(selector)];
const dialog = $('#viewer');
let language = 'en';
try { if (localStorage.getItem('language') === 'pt') language = 'pt'; } catch {}
const local = (en, pt) => language === 'pt' ? pt : en;
let format = 'all';
let index = 0;
let track = null;
let musicStatus = 'loading';

// Os textos em inglês ficam no HTML. data-pt contém a versão brasileira.
for (const node of all('[data-pt]')) node.dataset.en = node.textContent;
function translate() {
  document.documentElement.lang = local('en', 'pt-BR');
  for (const node of all('[data-pt]')) node.textContent = node.dataset[language];
  for (const button of all('[data-lang]')) button.setAttribute('aria-pressed', String(button.dataset.lang === language));
  renderGallery();
  if (location.hash === "#clipes") renderClips();
  renderMusic();
  showPage();
}
for (const button of all('[data-lang]')) button.onclick = () => {
  language = button.dataset.lang;
  try { localStorage.setItem('language', language); } catch {}
  translate();
};
function showPage() {
  const pages = all('main section');
  const active = pages.find(page => '#' + page.id === location.hash) || pages[0];
  for (const page of pages) page.hidden = page !== active;
  for (const link of all('nav a')) {
    if (link.hash === '#' + active.id) {
      link.setAttribute('aria-current', 'page');
      document.title = 'maxvwll · ' + link.textContent;
    } else link.removeAttribute('aria-current');
  }
  if (active.id === 'clipes') renderClips();
  if (active.id !== 'clipes') all('video').forEach(video => video.pause());
  if (dialog.open) dialog.close();
}
window.addEventListener('hashchange', showPage);

// O visualizador percorre apenas as imagens do filtro atual.
const filtered = () => wallpapers.filter(item => format === 'all' || item.format === format);
function renderGallery() {
  const gallery = $('#gallery');
  gallery.replaceChildren();
  if (filtered().length === 0) {
    gallery.textContent = local('No wallpapers here yet.', 'Ainda não tem wallpaper por aqui.');
  }
  filtered().forEach((item, position) => {
    const button = document.createElement('button');
    button.className = 'thumb';
    const img = new Image();
    img.loading = 'lazy';
    img.src = item.thumb || item.file;
    img.alt = '';
    const caption = document.createElement('span');
    caption.textContent = item[language];
    button.append(img, caption);
    button.onclick = () => {
      index = position;
      renderViewer();
      dialog.showModal();
      $('#close').focus();
    };
    gallery.append(button);
  });
  for (const button of all('[data-filter]')) button.setAttribute('aria-pressed', String(format === button.dataset.filter));
}
for (const button of all('[data-filter]')) button.onclick = () => {
  format = button.dataset.filter;
  renderGallery();
};
function renderViewer() {
  const items = filtered();
  const item = items[index];
  $('#filename').textContent = item.file.split('/').pop() + ' [' + (index + 1) + '/' + items.length + ']';
  $('#full').src = $('#original').href = $('#download').href = item.file;
  $('#full').alt = item[language];
  $('#prev').disabled = $('#next').disabled = items.length < 2;
}
function step(direction) {
  const count = filtered().length;
  index = (index + direction + count) % count;
  renderViewer();
}
$('#prev').onclick = () => step(-1);
$('#next').onclick = () => step(1);
$('#close').onclick = () => dialog.close();
dialog.addEventListener('keydown', event => {
  if (event.key === 'ArrowRight') step(1);
  if (event.key === 'ArrowLeft') step(-1);
});
dialog.onclick = event => {
  if (event.target !== dialog) return;
  const box = dialog.getBoundingClientRect();
  if (event.clientX < box.left || event.clientX > box.right || event.clientY < box.top || event.clientY > box.bottom) dialog.close();
};
function renderClips() {
  const container = $('#clips');
  // Os vídeos e suas capas só entram no DOM quando a seção é aberta.
  if (!container.childElementCount) {
    for (const id of clips) {
      const video = document.createElement('video');
      video.controls = true;
      video.playsInline = true;
      video.preload = 'none';
      video.src = 'assets/clips/' + id + '.mp4';
      video.poster = 'assets/clips/' + id + '.jpg';
      container.append(video);
    }
  }
  [...container.children].forEach((video, pos) => {
    video.setAttribute('aria-label', local('Clip ', 'Clipe ') + (pos + 1));
  });
}

// O proxy público consulta o Last.fm. Nenhuma credencial fica no site.
const profile = 'https://www.last.fm/user/mxw6';
function renderMusic() {
  const messages = {
    loading: local('Checking Last.fm…','Consultando o Last.fm…'),
    unavailable: local('Last.fm offline','Last.fm indisponível'),
    empty: local('No tracks yet','Nenhuma faixa ainda'),
    live: local('Now playing','Tocando agora'),
    recent: local('Last played','Última faixa')
  };
  $('.music').classList.toggle('playing', musicStatus === 'live');
  $('#music-state').textContent = messages[musicStatus];
  $('#song').textContent = track?.name || 'Last.fm';
  $('#song').href = track?.url?.startsWith('https://www.last.fm/') ? track.url : profile;
  $('#artist').textContent = track?.artist?.['#text'] || '';
  const image = track?.image?.findLast(item => item['#text']?.startsWith('https://'))?.['#text'];
  const cover = $('#cover');
  cover.hidden = !image;
  cover.onerror = () => { cover.hidden = true; };
  if (image) cover.src = image;
}
let fetching = false;
async function refreshMusic() {
  if (document.hidden || fetching) return;
  fetching = true;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 9000);
  try {
    const response = await fetch('https://lastfm-last-played.biancarosa.com.br/mxw6/latest-song', {signal: controller.signal});
    if (!response.ok) throw Error('Last.fm');
    const data = await response.json();
    if (!('track' in data)) throw Error('Unexpected response');
    track = data.track;
    const playing = track?.['@attr']?.nowplaying;
    musicStatus = track?.name ? (String(playing) === 'true' ? 'live' : 'recent') : 'empty';
  } catch {
    track = null;
    musicStatus = 'unavailable';
  } finally {
    fetching = false;
    clearTimeout(timer);
    renderMusic();
  }
}
translate();
refreshMusic();
setInterval(refreshMusic, 60000);
document.addEventListener('visibilitychange', refreshMusic);
