const $ = (s) => document.querySelector(s);
const scenes = [...document.querySelectorAll('.scene')];
const mediaManifest = window.FDA_MEDIA;
if (!mediaManifest) throw new Error('The local media manifest did not load.');
const names = [
  'THE ARRIVAL','THE WELCOME DESK','THE ARCHIVE','THE PRIVATE CINEMA',
  'INTERMISSION','THE LISTENING ROOM','THE NIGHT WALK','THE DINING ROOM',
  'THE GIFT ATELIER','THE LITTLE COLLECTION','BEFORE MIDNIGHT','THE FIREWORKS','THE LAST LETTER'
];
let current = 0, maxUnlocked = 0;
const completed = new Set();
const toast = (message) => {
  const el = $('#toast');
  if (!el) return;
  el.textContent = message;
  el.classList.add('show');
  clearTimeout(toast.timer);
  toast.timer = setTimeout(() => el.classList.remove('show'), 2300);
};
const mediaDebug = (label, details) => {
  if (['localhost', '127.0.0.1', '[::1]'].includes(location.hostname)) {
    console.debug(`[FDA media] ${label}`, details);
  }
};
function updateMediaStatus(element, message, isError = false) {
  element.textContent = message;
  element.classList.toggle('hidden', !message);
  element.classList.toggle('media-status-error', isError);
}
const mediaReadyMessage = (label, duration) => Number.isFinite(duration)
  ? `${label} siap diputar.`
  : `${label} siap, tetapi durasinya belum tersedia.`;

function sceneReady() {
  const id = scenes[current].id;
  if (id === 'welcome') return !!document.querySelector('.choice.selected');
  if (id === 'archive') return bookPage === 2;
  if (id === 'cinema') return $('#auditorium').classList.contains('opened');
  if (id === 'promenade') return walkChosen;
  if (id === 'dining') return orderConfirmed;
  if (id === 'gifts') return giftOpened.size === 3;
  if (id === 'fireworks') return fireworksLaunched;
  if (id === 'letter') return letterOpened;
  return true;
}
function renderDirectory() {
  document.querySelectorAll('.map-location').forEach(location => {
    const index = Number(location.dataset.mapIndex);
    const available = index <= maxUnlocked;
    const active = index === current;
    location.classList.toggle('visited', completed.has(index) || index === current);
    location.classList.toggle('locked', !available);
    location.classList.toggle('active', active);
    location.setAttribute('aria-disabled', String(!available));
  });
}
function showScene(index) {
  current = Math.max(0, Math.min(index, scenes.length - 1));
  const film = $('#personalVideo');
  if (film && scenes[current] && scenes[current].id !== 'cinema') {
    film.pause();
  }
  if (typeof listeningAudio !== 'undefined' && scenes[current] && scenes[current].id !== 'listening') {
    listeningAudio.pause();
  }
  scenes.forEach((scene, i) => scene.classList.toggle('active', i === current));
  $('#topChapter').textContent = `${String(current + 1).padStart(2, '0')} / ${String(scenes.length).padStart(2, '0')}`;
  $('#journeyName').textContent = names[current];
  $('#progressFill').style.width = `${((current + 1) / scenes.length) * 100}%`;
  $('#backButton').disabled = current === 0;
  $('#backButton').style.opacity = current === 0 ? '.35' : '1';
  $('#continueButton').style.display = current === scenes.length - 1 ? 'none' : '';
  $('#continueButton').innerHTML = current === scenes.length - 1 ? 'Selesai ♡' : 'Lanjutkan perjalanan <span>↗</span>';
  renderDirectory();
  window.scrollTo({ top: 0, behavior: 'smooth' });
}
function nextScene() {
  if (!sceneReady()) {
    const messages = {
      welcome: 'Pilih jawaban abang dulu, ya.',
      archive: 'Buku kecilnya dibuka sampai dua spread-nya dulu.',
      cinema: 'Tiket, snack, dan studio-nya belum selesai nih.',
      promenade: 'Pilih dulu mau jawab apa.',
      dining: 'Pilih menu sampai selesai, nanti makanannya dianter.',
      gifts: 'Buka ketiga kadonya dulu, baru kita lanjut.',
      fireworks: 'Nyalain kembang apinya dulu ✦',
      letter: 'Suratnya belum dibuka nih.'
    };
    toast(messages[scenes[current].id] || 'Sebentar, selesain yang ini dulu ya.');
    return;
  }
  completed.add(current);
  maxUnlocked = Math.max(maxUnlocked, current + 1);
  showScene(current + 1);
}
$('#continueButton').addEventListener('click', nextScene);
$('#backButton').addEventListener('click', () => showScene(current - 1));
document.querySelectorAll('[data-next]').forEach(button => button.addEventListener('click', nextScene));
$('#openDirectory').addEventListener('click', () => {
  $('#directory').classList.remove('hidden');
  $('#directoryMap')?.classList.remove('map-opening');
  void $('#directoryMap')?.offsetWidth;
  $('#directoryMap')?.classList.add('map-opening');
});
$('#closeDirectory').addEventListener('click', () => $('#directory').classList.add('hidden'));
document.addEventListener('keydown', event => {
  if (event.key === 'Escape') $('#directory').classList.add('hidden');
});

const mapDescriptions = {
  0: ['THE ARRIVAL', 'Mulai dari pintu établissement, dengan sedikit salju di luar.'],
  2: ['THE SCRAPBOOK', 'Dua halaman yang menyimpan hal-hal kecil dari malam ini.'],
  3: ['THE PRIVATE CINEMA', 'Satu tiket, sedikit snack, dan film buat berdua.'],
  7: ['THE DINING ROOM', 'Makan malam kecil di Paris versi malam ini.'],
  8: ['THE GIFT ATELIER', 'Tiga hadiah yang dibuka satu per satu.'],
  9: ['THE LITTLE COLLECTION', 'Voucher dan keepsakes yang bisa disimpan atau diambil.'],
  12: ['THE FINAL LETTER', 'Sepucuk surat sebelum malam ini benar-benar berakhir.']
};
document.querySelectorAll('.map-location').forEach(location => {
  location.addEventListener('click', () => {
    const index = Number(location.dataset.mapIndex);
    if (index > maxUnlocked) {
      toast('Lokasi ini belum bisa dibuka. Ikutin perjalanan dulu ya.');
      return;
    }
    const detail = $('#directoryDetail');
    const text = mapDescriptions[index] || [names[index], 'Satu bagian kecil dari perjalanan malam ini.'];
    detail.innerHTML = `<span>${text[0]}</span><strong>${text[1]}</strong><small>${index === current ? 'YOU ARE HERE' : 'CLICK OPEN ↗'}</small>`;
    detail.classList.remove('detail-pulse');
    void detail.offsetWidth;
    detail.classList.add('detail-pulse');
  });
  location.addEventListener('dblclick', () => {
    const index = Number(location.dataset.mapIndex);
    if (index <= maxUnlocked) {
      $('#directory').classList.add('hidden');
      showScene(index);
    }
  });
});

// Reception conversation.
document.querySelectorAll('.choice').forEach(button => {
  button.addEventListener('click', () => {
    document.querySelectorAll('.choice').forEach(item => item.classList.remove('selected'));
    button.classList.add('selected');
    $('#welcomeResponse').textContent = `“${button.dataset.reply}”`;
    maxUnlocked = Math.max(maxUnlocked, 2);
  });
});

// Scrapbook: cover + two complete, single-image landscape spreads.
let bookPage = 0;
function updateBook() {
  $('#scrapbook').classList.toggle('open', bookPage > 0);
  $('#bookStatus').textContent = bookPage === 0 ? 'COVER · 0 / 2' : `SPREAD ${bookPage} / 2`;
  $('#spreadPhoto').src = `assets/media/scrapbook-0${bookPage || 1}.png`;
  $('#spreadPhoto').alt = `Scrapbook spread ${bookPage || 1}`;
  $('#bookPrev').disabled = bookPage === 0;
  $('#bookNext').disabled = bookPage === 2;
  $('#bookNext').textContent = '›';
}
function turnBook(direction) {
  if (direction === 1 && bookPage === 2) return;
  bookPage = Math.max(0, Math.min(2, bookPage + direction));
  const spread = $('#spread');
  spread.classList.remove('turning');
  void spread.offsetWidth;
  spread.classList.add('turning');
  updateBook();
  if (bookPage === 2) maxUnlocked = Math.max(maxUnlocked, 3);
}
$('#bookNext').addEventListener('click', () => turnBook(1));
$('#bookPrev').addEventListener('click', () => turnBook(-1));
$('#bookCover').addEventListener('click', () => { if (bookPage === 0) turnBook(1); });
$('#spread').addEventListener('click', event => {
  if (bookPage > 0 && !event.target.closest('button')) turnBook(1);
});
let spreadTouchStart = null;
$('#spread').addEventListener('touchstart', event => {
  spreadTouchStart = event.changedTouches[0].clientX;
}, { passive: true });
$('#spread').addEventListener('touchend', event => {
  if (spreadTouchStart === null) return;
  const distance = event.changedTouches[0].clientX - spreadTouchStart;
  if (Math.abs(distance) > 45) turnBook(distance < 0 ? 1 : -1);
  spreadTouchStart = null;
}, { passive: true });
updateBook();

// Cinema ticket, concessions, tray, and explicit auditorium entrance.
const snacks = [
  { id:'popcorn', name:'Butter popcorn', detail:'yang klasik aja', image:'assets/media/popcorn.svg' },
  { id:'drink', name:'Cherry soda', detail:'dingin dan sedikit manis', image:'assets/media/drink.svg' },
  { id:'pretzel', name:'Warm pretzel', detail:'buat nemenin film', image:'assets/media/pretzel.svg' }
];
const chosenSnacks = new Set();
function renderSnacks() {
  $('#snackOptions').innerHTML = '';
  snacks.forEach(snack => {
    const button = document.createElement('button');
    button.className = 'snack-option' + (chosenSnacks.has(snack.id) ? ' selected' : '');
    button.innerHTML = `<img src="${snack.image}" alt=""><strong>${snack.name}</strong><small>${snack.detail}</small><span>${chosenSnacks.has(snack.id) ? 'ADDED ✓' : 'ADD TO TRAY +'}</span>`;
    button.addEventListener('click', () => {
      chosenSnacks.has(snack.id) ? chosenSnacks.delete(snack.id) : chosenSnacks.add(snack.id);
      renderSnacks();
      renderSnackTray();
    });
    $('#snackOptions').appendChild(button);
  });
}
function renderSnackTray() {
  const tray = $('#snackTray');
  tray.innerHTML = '';
  const selected = snacks.filter(snack => chosenSnacks.has(snack.id));
  if (!selected.length) {
    tray.innerHTML = '<p>tray-nya masih kosong. pilih snack dulu ya.</p>';
    return;
  }
  selected.forEach(snack => {
    const item = document.createElement('div');
    item.className = 'tray-snack';
    item.innerHTML = `<img src="${snack.image}" alt=""><span>${snack.name}</span>`;
    tray.appendChild(item);
  });
}
renderSnacks();
$('#getTicket').addEventListener('click', () => {
  $('#ticketAction').classList.add('hidden');
  $('#issuedTicket').classList.remove('hidden');
  $('#concession').classList.remove('hidden');
  $('#concession').scrollIntoView({ behavior: 'smooth', block: 'start' });
  toast('Satu tiket buat abang. Sekarang pilih snack-nya, yuk.');
});
$('#enterCinema').addEventListener('click', () => {
  const auditorium = $('#auditorium');
  const video = $('#personalVideo');
  auditorium.classList.remove('hidden');
  $('#cinemaEntry').classList.add('hidden');
  $('#filmScreen').classList.add('has-video');
  video.pause();
  if (video.src !== mediaManifest.cinema.video) video.src = mediaManifest.cinema.video;
  video.poster = mediaManifest.cinema.poster;
  video.load();
  updateMediaStatus($('#filmMediaStatus'), 'Memuat video…');
  requestAnimationFrame(() => {
    auditorium.scrollIntoView({ behavior: 'smooth', block: 'start' });
    setTimeout(() => auditorium.classList.add('opened'), 500);
  });
  completed.add(3);
  maxUnlocked = Math.max(maxUnlocked, 4);
});
const personalVideo = $('#personalVideo');
const filmMediaStatus = $('#filmMediaStatus');
const videoReadyStatus = () => personalVideo.paused ? mediaReadyMessage('Video', personalVideo.duration) : '';
$('#cinemaPoster').src = mediaManifest.cinema.poster;
personalVideo.poster = mediaManifest.cinema.poster;
personalVideo.addEventListener('loadstart', () => updateMediaStatus(filmMediaStatus, 'Memuat video…'));
personalVideo.addEventListener('loadedmetadata', () => {
  mediaDebug('Video metadata loaded', { src: personalVideo.currentSrc, duration: personalVideo.duration });
  updateMediaStatus(filmMediaStatus, videoReadyStatus());
});
personalVideo.addEventListener('loadeddata', () => updateMediaStatus(filmMediaStatus, videoReadyStatus()));
personalVideo.addEventListener('canplay', () => updateMediaStatus(filmMediaStatus, videoReadyStatus()));
personalVideo.addEventListener('play', () => updateMediaStatus(filmMediaStatus, ''));
personalVideo.addEventListener('pause', () => {
  if (personalVideo.currentTime > 0 && !personalVideo.ended) updateMediaStatus(filmMediaStatus, 'Video dijeda.');
});
personalVideo.addEventListener('ended', () => updateMediaStatus(filmMediaStatus, 'Film selesai.'));
personalVideo.addEventListener('error', () => {
  const code = personalVideo.error?.code;
  const messages = {
    2: 'Video gagal dimuat. File tidak ditemukan atau koneksi terputus.',
    3: 'Video tidak dapat didekode oleh browser.',
    4: 'Format atau codec video tidak didukung browser.'
  };
  const message = messages[code] || 'Video gagal dimuat. Coba muat ulang halaman.';
  mediaDebug('Video media error', {
    src: personalVideo.currentSrc,
    code,
    networkState: personalVideo.networkState,
    readyState: personalVideo.readyState
  });
  updateMediaStatus(filmMediaStatus, message, true);
  toast(message);
});
const enterButton = $('#enterCinema');
const entryObserver = new MutationObserver(() => {
  if ($('#issuedTicket').classList.contains('hidden')) return;
  if (chosenSnacks.size > 0) $('#cinemaEntry').classList.remove('hidden');
  else $('#cinemaEntry').classList.add('hidden');
});
entryObserver.observe($('#snackTray'), { childList: true, subtree: true });

// Listening room.
const tracks = mediaManifest.songs;
let track = 0;
try {
  const savedTrack = Number(localStorage.getItem('fta-track'));
  if (Number.isInteger(savedTrack) && savedTrack >= 0 && savedTrack < tracks.length) track = savedTrack;
} catch (_) {}

const listeningAudio = $('#listeningAudio');
const audioMediaStatus = $('#audioMediaStatus');
const audioReadyStatus = () => listeningAudio.paused
  ? mediaReadyMessage('Audio', listeningAudio.duration)
  : 'Sedang diputar.';
let playRequestId = 0;
function formatTime(seconds) {
  if (!Number.isFinite(seconds) || seconds < 0) return '0:00';
  const minutes = Math.floor(seconds / 60);
  const remainder = Math.floor(seconds % 60);
  return `${minutes}:${String(remainder).padStart(2,'0')}`;
}
function setTrack(nextTrack, preservePause = true) {
  const bounded = (nextTrack + tracks.length) % tracks.length;
  if (bounded === track && listeningAudio.getAttribute('src')) return;
  playRequestId += 1;
  listeningAudio.pause();
  listeningAudio.currentTime = 0;
  track = bounded;
  const item = tracks[track];
  listeningAudio.src = item.audio;
  $('#trackTitle').textContent = item.title;
  $('#trackArtist').textContent = item.artist;
  $('#trackPosition').textContent = `NOW PLAYING · ${String(track + 1).padStart(2,'0')} / 03`;
  $('#trackCover').src = item.cover;
  $('#trackCover').alt = `Cover ${item.artist} - ${item.title}`;
  $('#vinylCover').src = item.cover;
  $('#vinylCover').alt = `Cover ${item.artist} - ${item.title}`;
  $('#trackProgress').style.width = '0%';
  $('#trackProgressBar').setAttribute('aria-valuenow', '0');
  $('#trackProgressBar').setAttribute('aria-valuetext', `0:00 / ${formatTime(listeningAudio.duration)}`);
  $('#trackCurrentTime').textContent = '0:00';
  $('#trackDuration').textContent = '0:00';
  $('#playTrack').textContent = '▶';
  $('#playTrack').setAttribute('aria-label', 'Play');
  $('#vinyl').classList.remove('playing');
  updateMediaStatus(audioMediaStatus, 'Pilih play untuk memuat lagu.');
  document.querySelectorAll('.track-item').forEach(button => button.classList.toggle('active', Number(button.dataset.track) === track));
  try { localStorage.setItem('fta-track', String(track)); } catch (_) {}
  if (!preservePause) void toggleTrack();
}
async function toggleTrack() {
  if (listeningAudio.paused) {
    const requestId = ++playRequestId;
    const requestedTrack = track;
    if (!listeningAudio.getAttribute('src')) listeningAudio.src = tracks[track].audio;
    updateMediaStatus(audioMediaStatus, 'Memuat audio…');
    try {
      await listeningAudio.play();
    } catch (error) {
      if (requestId !== playRequestId || requestedTrack !== track) return;
      if (error?.name === 'AbortError') {
        mediaDebug('Audio play request was interrupted', { src: listeningAudio.currentSrc });
        return;
      }
      const message = error?.name === 'NotAllowedError'
        ? 'Browser menahan pemutaran. Tekan play lagi untuk mencoba.'
        : error?.name === 'NotSupportedError'
          ? 'Format audio tidak didukung browser.'
          : 'Audio gagal diputar. Periksa koneksi lalu coba lagi.';
      mediaDebug('Audio play rejected', {
        name: error?.name,
        message: error?.message,
        src: listeningAudio.currentSrc
      });
      updateMediaStatus(audioMediaStatus, message, true);
      toast(message);
    }
  } else {
    listeningAudio.pause();
  }
}
listeningAudio.addEventListener('pause', () => {
  $('#playTrack').textContent = '▶';
  $('#playTrack').setAttribute('aria-label', 'Play');
  $('#vinyl').classList.remove('playing');
  if (!listeningAudio.error) {
    updateMediaStatus(audioMediaStatus, listeningAudio.currentTime > 0 && !listeningAudio.ended
      ? 'Lagu dijeda.'
      : 'Pilih play untuk memuat lagu.');
  }
});
listeningAudio.addEventListener('play', () => {
  $('#playTrack').textContent = 'Ⅱ';
  $('#playTrack').setAttribute('aria-label', 'Pause');
  $('#vinyl').classList.add('playing');
  updateMediaStatus(audioMediaStatus, 'Sedang diputar.');
});
listeningAudio.addEventListener('loadstart', () => updateMediaStatus(audioMediaStatus, 'Memuat audio…'));
listeningAudio.addEventListener('loadedmetadata', () => {
  $('#trackDuration').textContent = formatTime(listeningAudio.duration);
  mediaDebug('Audio metadata loaded', { src: listeningAudio.currentSrc, duration: listeningAudio.duration });
  updateMediaStatus(audioMediaStatus, audioReadyStatus());
});
listeningAudio.addEventListener('loadeddata', () => updateMediaStatus(audioMediaStatus, audioReadyStatus()));
listeningAudio.addEventListener('canplay', () => {
  $('#trackDuration').textContent = formatTime(listeningAudio.duration);
  updateMediaStatus(audioMediaStatus, audioReadyStatus());
});
listeningAudio.addEventListener('timeupdate', () => {
  const duration = listeningAudio.duration || 0;
  const progress = duration ? (listeningAudio.currentTime / duration) * 100 : 0;
  $('#trackProgress').style.width = `${progress}%`;
  $('#trackProgressBar').setAttribute('aria-valuenow', String(Math.round(progress)));
  $('#trackProgressBar').setAttribute('aria-valuetext', `${formatTime(listeningAudio.currentTime)} / ${formatTime(duration)}`);
  $('#trackCurrentTime').textContent = formatTime(listeningAudio.currentTime);
});
listeningAudio.addEventListener('ended', () => {
  $('#playTrack').textContent = '▶';
  $('#playTrack').setAttribute('aria-label', 'Play');
  $('#vinyl').classList.remove('playing');
  $('#trackProgress').style.width = '100%';
  $('#trackProgressBar').setAttribute('aria-valuenow', '100');
  $('#trackProgressBar').setAttribute('aria-valuetext', `${formatTime(listeningAudio.duration)} / ${formatTime(listeningAudio.duration)}`);
  updateMediaStatus(audioMediaStatus, 'Lagu selesai.');
});
listeningAudio.addEventListener('error', () => {
  const code = listeningAudio.error?.code;
  if (code === 1) {
    mediaDebug('Audio loading was aborted', { src: listeningAudio.currentSrc });
    return;
  }
  const messages = {
    2: 'Audio gagal dimuat. File tidak ditemukan atau koneksi terputus.',
    3: 'Audio tidak dapat didekode oleh browser.',
    4: 'Format audio tidak didukung browser.'
  };
  const message = messages[code] || 'Audio gagal dimuat. Coba muat ulang halaman.';
  mediaDebug('Audio media error', {
    src: listeningAudio.currentSrc,
    code,
    networkState: listeningAudio.networkState,
    readyState: listeningAudio.readyState
  });
  updateMediaStatus(audioMediaStatus, message, true);
  toast(message);
});
const trackProgressBar = $('#trackProgressBar');
function seekTrack(progress) {
  if (!listeningAudio.duration) return;
  listeningAudio.currentTime = Math.max(0, Math.min(1, progress)) * listeningAudio.duration;
}
trackProgressBar.addEventListener('click', event => {
  const bounds = event.currentTarget.getBoundingClientRect();
  seekTrack((event.clientX - bounds.left) / bounds.width);
});
trackProgressBar.addEventListener('keydown', event => {
  if (!listeningAudio.duration) return;
  if (event.key === 'ArrowLeft') seekTrack((listeningAudio.currentTime - 5) / listeningAudio.duration);
  else if (event.key === 'ArrowRight') seekTrack((listeningAudio.currentTime + 5) / listeningAudio.duration);
  else if (event.key === 'Home') seekTrack(0);
  else if (event.key === 'End') seekTrack(1);
  else return;
  event.preventDefault();
});
$('#playTrack').addEventListener('click', toggleTrack);
$('#nextTrack').addEventListener('click', () => setTrack(track + 1, true));
$('#prevTrack').addEventListener('click', () => setTrack(track - 1, true));
document.querySelectorAll('.track-item').forEach(button => {
  button.addEventListener('click', () => setTrack(Number(button.dataset.track), true));
});
setTrack(track, true);

// City walk dialogue: Edrick speaks on the left; Esgoe speaks and chooses on the right.
let walkState = 'start';
let walkChosen = false;
let walkHistory = [];
try {
  const savedWalk = JSON.parse(localStorage.getItem('fta-walk') || 'null');
  if (savedWalk && Array.isArray(savedWalk.history)) {
    walkState = typeof savedWalk.state === 'string' ? savedWalk.state : 'start';
    walkChosen = !!savedWalk.complete;
    walkHistory = savedWalk.history;
  }
} catch (_) {}

const walkBranches = {
  start: { npc: 'Abang, masih mau jalan sebentar atau udah mulai lapar?', choices: [
    ['walk_more','Masih mau jalan sedikit.'], ['hungry','Kayaknya mulai lapar.'], ['find_place','Cari tempat yang bagus dulu.'],
    ['you_choose','Terserah adek aja.'], ['show_place','Ada tempat yang pengin aku tunjukin.']
  ]},
  walk_more: { npc: 'Oke. Kita ambil jalan yang muter dikit. Ada musisi di ujung sana, masuk angin gak apa-apa?', choices: [
    ['musician','Mampir dengar sebentar.'], ['late_dinner','Tapi gak terlalu lama, ya.'], ['hot_chocolate','Sekalian cari hot chocolate.']
  ]},
  hungry: { npc: 'Paham. Lampu restoran sudah kelihatan dari sini. Cari yang paling dekat aja?', choices: [
    ['restaurant_walk','Ayo, jalan ke sana.'], ['seat_choice','Cari meja yang dekat jendela.']
  ]},
  find_place: { npc: 'Boleh. Ada tiga tempat yang dilewatin jalan ini. Mau abang liat yang mana?', choices: [
    ['place_bistro','Bistro kecil di sudut.'], ['place_cafe','Café dengan lampu hangat.'], ['place_window','Restoran dekat jendela.']
  ]},
  you_choose: { npc: 'Berarti abang yang pilih. Ada satu tempat hangat yang belum terlalu rame, gimana?', choices: [
    ['restaurant_walk','Deal. Abang yang tentukan.'], ['seat_choice','Boleh, tapi meja di pinggir jendela.']
  ]},
  show_place: { npc: 'Oh, abang ada tempat sendiri? Yaudah, tunjukin jalannya. Aku ikut aja.', choices: [
    ['restaurant_walk','Lewat jalan ini aja.'], ['place_window','Tempatnya ada di seberang sana.']
  ]}
};

function saveWalkState() {
  try { localStorage.setItem('fta-walk', JSON.stringify({ state: walkState, complete: walkChosen, history: walkHistory })); } catch (_) {}
}
function appendWalkMessage(id, text, speaker) {
  if (walkHistory.some(message => message.id === id)) return;
  walkHistory.push({ id, text, speaker });
  saveWalkState();
  const bubble = document.createElement('div');
  bubble.className = `chat-bubble ${speaker === 'esgoe' ? 'reply esgoe' : 'edrick'}`;
  bubble.dataset.messageId = id;
  bubble.textContent = `“${text}”`;
  bubble.classList.add('entered');
  $('#walkChat').appendChild(bubble);
  bubble.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
}
function renderWalkHistory() {
  $('#walkChat').innerHTML = '';
  walkHistory.forEach(message => {
    const bubble = document.createElement('div');
    bubble.className = `chat-bubble ${message.speaker === 'esgoe' ? 'reply esgoe' : 'edrick'}`;
    bubble.dataset.messageId = message.id;
    bubble.textContent = `“${message.text}”`;
    $('#walkChat').appendChild(bubble);
  });
}
function showWalkTyping(callback) {
  const typing = document.createElement('div');
  typing.className = 'chat-bubble typing edrick';
  typing.dataset.typing = 'walk';
  typing.innerHTML = '<span></span><span></span><span></span>';
  $('#walkChat').appendChild(typing);
  typing.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  setTimeout(() => { typing.remove(); callback(); }, 650);
}
function addWalkChoices(items, handler) {
  const existing = $('#walkChat').querySelector('.chat-choices');
  if (existing) existing.remove();
  const choices = document.createElement('div');
  choices.className = 'chat-choices';
  items.forEach(([next, label], index) => {
    const button = document.createElement('button');
    button.className = 'chat-choice';
    button.type = 'button';
    button.dataset.choiceId = `${walkState}-${next}-${index}`;
    button.textContent = label;
    button.addEventListener('click', () => handler(next, label, button.dataset.choiceId));
    choices.appendChild(button);
  });
  $('#walkChat').appendChild(choices);
  choices.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
}
function edrickReply(text, id) {
  appendWalkMessage(id, text, 'edrick');
}
function esgoeChoice(text, id) {
  appendWalkMessage(id, text, 'esgoe');
}
function offerRestaurantWalk() {
  walkState = 'restaurant';
  saveWalkState();
  addWalkChoices([['restaurant_walk','Ayo jalan ke sana.'],['seat_choice','Cari meja dekat jendela.']], chooseWalk);
}
function beginRestaurantArrival() {
  $('#promenade').classList.add('restaurant-arrival');
  $('#walkCaption').textContent = 'KITA SUDAH SAMPAI · DEPAN RESTORAN';
  showWalkTyping(() => {
    edrickReply('Udah sampai. Sebentar, aku buka pintunya dulu.', `restaurant-door-${walkHistory.length}`);
    addWalkChoices([['enter_restaurant','Masuk sekarang']], chooseWalk);
  });
}
function chooseWalk(next, label, choiceId) {
  $('#walkChat').querySelectorAll('.chat-choice').forEach(button => button.disabled = true);
  esgoeChoice(label, `esgoe-${choiceId}`);
  showWalkTyping(() => {
    const idSuffix = `${choiceId}-${walkHistory.length}`;
    if (next === 'musician') {
      $('#walkCaption').textContent = 'SUARA MUSIK · UJUNG JALAN';
      $('#promenade').classList.add('musician-pause');
      edrickReply('Musisi itu lagi main lagu yang enak. Duduk sebentar lima menit aja?', `musician-${idSuffix}`);
      addWalkChoices([['late_dinner','Boleh, cuma sebentar.'],['restaurant_walk','Kayaknya kita lanjut ke restoran.']], chooseWalk);
    } else if (next === 'hot_chocolate') {
      $('#walkCaption').textContent = 'HOT CHOCOLATE · MASIH HANGAT';
      edrickReply('Boleh. Cari yang hangat dulu, nanti makan beratnya tetap kita cari.', `chocolate-${idSuffix}`);
      offerRestaurantWalk();
    } else if (next === 'late_dinner') {
      $('#walkCaption').textContent = 'MENUJU RESTORAN · LAMPU HANGAT DI DEPAN';
      edrickReply('Oke, lima menit. Setelah itu kita cari meja biar gak kelamaan berdiri.', `late-${idSuffix}`);
      offerRestaurantWalk();
    } else if (next === 'place_bistro') {
      $('#walkCaption').textContent = 'BISTRO KECIL · DEKAT SUDUT JALAN';
      edrickReply('Bistronya kecil tapi ramai. Dari situ banyak yang kelihatan nyaman.', `bistro-${idSuffix}`);
      offerRestaurantWalk();
    } else if (next === 'place_cafe') {
      $('#walkCaption').textContent = 'CAFÉ · MEJA DEKAT JENDELA';
      edrickReply('Lampunya hangat. Mau duduk dekat jendela atau di pojok, abang?', `cafe-${idSuffix}`);
      addWalkChoices([['seat_choice','Dekat jendela.'],['restaurant_walk','Di mana aja, asal sama adek.']], chooseWalk);
    } else if (next === 'place_window') {
      $('#walkCaption').textContent = 'RESTORAN · MEJA DI DEPAN JENDELA';
      edrickReply('Meja dekat jendela itu favorit abang ya? Aku catetin deh.', `window-${idSuffix}`);
      offerRestaurantWalk();
    } else if (next === 'seat_choice') {
      $('#walkCaption').textContent = 'DEPAN RESTORAN · MEJA SUDAH DIPIKIRKAN';
      edrickReply('Sip, meja dekat jendela sudah aku tahan buat abang.', `seat-${idSuffix}`);
      beginRestaurantArrival();
    } else if (next === 'restaurant_walk') {
      $('#walkCaption').textContent = 'BERJALAN MENUJU RESTORAN';
      edrickReply('Ayo jalan pelan-pelan. Lampu restorannya kelihatan di ujung sana.', `walk-${idSuffix}`);
      beginRestaurantArrival();
    } else if (next === 'enter_restaurant') {
      walkChosen = true; walkState = 'complete'; saveWalkState();
      edrickReply('Masuk, abang. Meja kita ada di dalam.', `enter-${idSuffix}`);
      $('#walkContinue').classList.remove('hidden');
      $('#walkCaption').textContent = 'PINTU RESTORAN · SIAP MASUK';
      maxUnlocked = Math.max(maxUnlocked, 7);
    } else if (walkBranches[next]) {
      walkState = next; saveWalkState();
      edrickReply(walkBranches[next].npc, `state-${next}-${idSuffix}`);
      addWalkChoices(walkBranches[next].choices, chooseWalk);
    }
  });
}
function renderWalkState() {
  renderWalkHistory();
  if (walkChosen || walkState === 'complete') {
    $('#walkContinue').classList.remove('hidden');
  } else if (walkHistory.length === 0) {
    edrickReply(walkBranches.start.npc, 'start-intro');
  }
  if (!walkChosen) {
    const state = walkBranches[walkState] || walkBranches.start;
    addWalkChoices(state.choices, chooseWalk);
  }
}
$('#walkContinue').addEventListener('click', nextScene);
renderWalkState();

// Dinner menu: choices render onto the actual table after the order is confirmed.
const menus = {
  starter: [
    ['Burrata & tomatoes','fresh, creamy, sedikit herby','starter.svg'],
    ['Mushroom soup','hangat dan comforting','starter.svg'],
    ['Crispy potatoes','simple, salty, good','starter.svg']
  ],
  main: [
    ['Creamy truffle pasta','rich, creamy, lots of parmesan','main.svg'],
    ['Herb roasted chicken','juicy dengan roasted herbs','main.svg'],
    ['Mushroom risotto','slow-cooked and buttery','main.svg']
  ],
  drink: [
    ['Iced peach tea','light, fruity, refreshing','drink-dish.svg'],
    ['Vanilla latte','soft and cozy','drink-dish.svg'],
    ['Sparkling berry','bubbly, sweet, no alcohol','drink-dish.svg']
  ],
  dessert: [
    ['Crème brûlée','crisp top, creamy inside','dessert.svg'],
    ['Chocolate tart','dark chocolate kind of mood','dessert.svg'],
    ['Strawberry mille-feuille','flaky, sweet, pretty','dessert.svg']
  ]
};
const selected = {};
let orderConfirmed = false;
function renderMenu(category) {
  document.querySelectorAll('.menu-tab').forEach(button => button.classList.toggle('active', button.dataset.menu === category));
  $('#menuItems').innerHTML = '';
  menus[category].forEach((item, index) => {
    const button = document.createElement('button');
    button.className = 'menu-item' + (selected[category] === index ? ' selected' : '');
    button.innerHTML = `<img class="menu-art" src="assets/media/${item[2]}" alt=""><strong>${item[0]}</strong><small>${item[1]}</small><span>${selected[category] === index ? 'SELECTED ✓' : 'PILIH MENU'}</span>`;
    button.addEventListener('click', () => {
      selected[category] = index;
      orderConfirmed = false;
      $('#servedMessage').classList.add('hidden');
      renderMenu(category);
      updateOrder();
    });
    $('#menuItems').appendChild(button);
  });
}
function updateOrder() {
  const labels = Object.keys(selected).map(key => menus[key][selected[key]][0]);
  $('#orderSummary').textContent = labels.length ? labels.join(' · ') : 'Belum pilih apa-apa';
}
document.querySelectorAll('.menu-tab').forEach(button => button.addEventListener('click', () => renderMenu(button.dataset.menu)));
function placeDish(id, category) {
  const target = $(id);
  if (selected[category] === undefined) { target.innerHTML = ''; return; }
  const item = menus[category][selected[category]];
  target.innerHTML = `<img src="assets/media/${item[2]}" alt="${item[0]}"><span>${item[0]}</span>`;
  target.classList.remove('serving');
  void target.offsetWidth;
  target.classList.add('serving');
}
$('#confirmOrder').addEventListener('click', () => {
  if (Object.keys(selected).length < 4) {
    toast('Pilih starter, main course, minum, sama dessert dulu ya.');
    return;
  }
  orderConfirmed = true;
  placeDish('#servedStarter','starter');
  placeDish('#servedMain','main');
  placeDish('#servedDrink','drink');
  placeDish('#servedDessert','dessert');
  $('#servedTable').classList.add('served');
  $('#servedMessage').classList.remove('hidden');
  $('#servedTable').scrollIntoView({ behavior: 'smooth', block: 'center' });
  maxUnlocked = Math.max(maxUnlocked, 8);
  toast('Pesanannya udah dianter. Selamat makan, abang.');
});
renderMenu('starter');
updateOrder();

// Gift Atelier.
let storedGifts = [];
try {
  storedGifts = JSON.parse(localStorage.getItem('fta-gifts') || '[]');
} catch (_) {
  storedGifts = [];
}
const giftOpened = new Set(Array.isArray(storedGifts) ? storedGifts : []);

function setArtworkImage(image, candidates, label) {
  let index = 0;
  const tryNext = () => {
    if (index >= candidates.length) {
      image.removeAttribute('src');
      image.alt = '';
      return;
    }
    const candidate = candidates[index++];
    const probe = new Image();
    probe.onload = () => {
      image.src = candidate;
      image.alt = label;
      image.closest('.museum-frame, .flower-bucket-art')?.classList.remove('artwork-not-found');
    };
    probe.onerror = tryNext;
    probe.src = candidate;
  };
  tryNext();
}

setArtworkImage($('#museImage'), [
  'assets/media/gifts/gift-muse.png'
], 'Ilustrasi muse untuk hadiah pertama');
setArtworkImage($('#bouquetImage'), [
  'assets/media/gifts/gift-bouquet.png'
], 'Bucket bunga untuk hadiah kedua');
setArtworkImage($('#giftChocolateImage'), [
  'assets/media/gifts/gift-chocolate.png'
], 'Artwork kotak cokelat yang diberikan dengan tangan');

function updateGiftProgress() {
  $('#giftProgress').textContent = `${giftOpened.size} / 3 little gifts opened`;
  document.querySelectorAll('.gift').forEach(gift => {
    const index = Number(gift.dataset.gift);
    const opened = giftOpened.has(index);
    const available = index === 1 || giftOpened.has(index - 1) || opened;
    gift.classList.toggle('gift-opened', opened);
    gift.classList.toggle('gift-locked', !available);
    gift.disabled = !available;
    gift.setAttribute('aria-label', opened
      ? `Gift ${String(index).padStart(2,'0')} sudah dibuka`
      : available
        ? `Buka Gift ${String(index).padStart(2,'0')}`
        : `Gift ${String(index).padStart(2,'0')} masih terkunci`);
  });
  try {
    localStorage.setItem('fta-gifts', JSON.stringify([...giftOpened]));
  } catch (_) {}
  if (giftOpened.size === 3) {
    $('#giftCompletion').classList.remove('hidden');
    $('#giftCompletion').setAttribute('aria-hidden', 'false');
  } else {
    $('#giftCompletion').classList.add('hidden');
    $('#giftCompletion').setAttribute('aria-hidden', 'true');
  }
}
updateGiftProgress();

document.querySelectorAll('.gift').forEach(gift => {
  gift.addEventListener('click', () => {
    const index = Number(gift.dataset.gift);
    openGiftExperience(index);
  });
});

function openGiftExperience(index) {
  const opened = giftOpened.has(index);
  const available = index === 1 || giftOpened.has(index - 1) || opened;
  if (!available) {
    toast('Hadiah ini masih terkunci. Buka hadiah sebelumnya dulu ya.');
    return;
  }
  $('#giftShelf').classList.add('shelf-away');
  setTimeout(() => {
    $('#giftShelf').classList.add('hidden');
    const view = $(`#giftView${index}`);
    view.classList.remove('hidden');
    view.setAttribute('aria-hidden', 'false');
    void view.offsetWidth;
    view.classList.add('is-opening');

    if (index === 1) {
      setTimeout(() => $('#museUnwrapping')?.classList.add('unwrapped'), 650);
      setTimeout(() => $('#museArtwork')?.classList.add('revealed'), 1450);
      setTimeout(() => {
        giftOpened.add(1);
        updateGiftProgress();
        document.querySelector('[data-next-gift="2"]')?.classList.remove('hidden');
      }, 1450);
    }
    if (index === 2) {
      setTimeout(() => $('#bouquetReveal')?.classList.add('revealed'), 550);
      setTimeout(() => document.querySelector('.giving-hands')?.classList.add('revealed'), 900);
      setTimeout(() => {
        giftOpened.add(2);
        updateGiftProgress();
        document.querySelector('[data-next-gift="3"]')?.classList.remove('hidden');
      }, 900);
    }
    if (index === 3) {
      setTimeout(() => $('#openChocolate')?.focus(), 250);
      if (giftOpened.has(3)) {
        $('#chocolateBox')?.classList.remove('closed');
        $('#chocolateBox')?.classList.add('open','opened-away');
        $('#chocolateArtwork')?.classList.add('revealed');
        setTimeout(() => $('#giftCompleteButton')?.classList.remove('hidden'), 250);
      }
    }
  }, 280);
}

document.querySelectorAll('[data-close-gift]').forEach(button => {
  button.addEventListener('click', () => {
    const view = button.closest('.gift-view');
    view.classList.remove('is-opening');
    view.setAttribute('aria-hidden', 'true');
    setTimeout(() => {
      view.classList.add('hidden');
      $('#giftShelf').classList.remove('hidden');
      void $('#giftShelf').offsetWidth;
      $('#giftShelf').classList.remove('shelf-away');
    }, 180);
  });
});

document.querySelectorAll('[data-next-gift]').forEach(button => {
  button.addEventListener('click', () => {
    const target = Number(button.dataset.nextGift);
    const currentView = button.closest('.gift-view');
    currentView.classList.remove('is-opening');
    currentView.setAttribute('aria-hidden', 'true');
    setTimeout(() => {
      currentView.classList.add('hidden');
      openGiftExperience(target);
    }, 180);
  });
});

$('#giftCompleteButton')?.addEventListener('click', () => {
  const view = $('#giftView3');
  view.classList.remove('is-opening');
  view.setAttribute('aria-hidden', 'true');
  setTimeout(() => {
    view.classList.add('hidden');
    $('#giftShelf').classList.remove('hidden');
    $('#giftShelf').classList.remove('shelf-away');
  }, 180);
});

$('#openChocolate')?.addEventListener('click', () => {
  const box = $('#chocolateBox');
  if (box.classList.contains('open')) return;
  box.classList.remove('closed');
  box.classList.add('open');
  setTimeout(() => {
    $('#chocolateArtwork')?.classList.add('revealed');
    giftOpened.add(3);
    updateGiftProgress();
    box.classList.add('opened-away');
  }, 900);
  setTimeout(() => $('#giftCompleteButton')?.classList.remove('hidden'), 1450);
});

$('#enterCollection')?.addEventListener('click', () => {
  completed.add(8);
  maxUnlocked = Math.max(maxUnlocked, 9);
  showScene(9);
});

const voucherData = {
  hug: ['01', 'A Little Hug', 'Satu pelukan hangat, kapan pun kamu minta.', '♡'],
  movie: ['02', 'Your Movie Pick', 'Abang pilih filmnya, malam ini aku ikut nonton.', '▶'],
  dessert: ['03', 'One Dessert', 'Satu dessert pilihan abang, kita cari yang paling enak.', '◆'],
  song: ['04', 'A Song Tonight', 'Satu lagu khusus buat malam yang lagi kamu jalani.', '♫'],
  walk: ['05', 'Little Walk Together', 'Jalan sebentar, tanpa tujuan, cukup ditemanin aja.', '⌁'],
  treat: ['06', 'One Special Treat', 'Satu kejutan kecil. Kamu boleh pilih waktunya.', '✦']
};
let redeemedVouchers = new Set();
try {
  redeemedVouchers = new Set(JSON.parse(localStorage.getItem('fta-vouchers') || '[]'));
} catch (_) {
  redeemedVouchers = new Set();
}
let activeVoucher = null;

function updateVoucherCards() {
  document.querySelectorAll('.voucher-card').forEach(card => {
    const redeemed = redeemedVouchers.has(card.dataset.voucher);
    card.classList.toggle('redeemed', redeemed);
    card.querySelector('span').textContent = redeemed ? '✓' : String(voucherData[card.dataset.voucher][0]).padStart(2, '0');
  });
}
updateVoucherCards();

document.querySelectorAll('.voucher-card').forEach(card => {
  card.addEventListener('click', () => {
    activeVoucher = card.dataset.voucher;
    const data = voucherData[activeVoucher];
    $('#voucherNumber').textContent = `COLLECTIBLE ${data[0]}`;
    $('#voucherTitle').textContent = data[1];
    $('#voucherDescription').textContent = data[2];
    $('#voucherIllustration').textContent = data[3];
    const redeemed = redeemedVouchers.has(activeVoucher);
    $('#voucherStatus').textContent = redeemed ? 'REDEEMED' : 'AVAILABLE';
    $('#voucherStatus').classList.toggle('redeemed', redeemed);
    $('#redeemVoucher').textContent = redeemed ? 'Kembalikan menjadi available' : 'Tandai sebagai redeemed';
    $('#voucherModal').classList.remove('hidden');
    $('#voucherModal').setAttribute('aria-hidden', 'false');
  });
});
$('#closeVoucher')?.addEventListener('click', () => {
  $('#voucherModal').classList.add('hidden');
  $('#voucherModal').setAttribute('aria-hidden', 'true');
});
$('#redeemVoucher')?.addEventListener('click', () => {
  if (!activeVoucher) return;
  if (redeemedVouchers.has(activeVoucher)) redeemedVouchers.delete(activeVoucher);
  else redeemedVouchers.add(activeVoucher);
  try {
    localStorage.setItem('fta-vouchers', JSON.stringify([...redeemedVouchers]));
  } catch (_) {}
  updateVoucherCards();
  const redeemed = redeemedVouchers.has(activeVoucher);
  $('#voucherStatus').textContent = redeemed ? 'REDEEMED' : 'AVAILABLE';
  $('#voucherStatus').classList.toggle('redeemed', redeemed);
  $('#redeemVoucher').textContent = redeemed ? 'Kembalikan menjadi available' : 'Tandai sebagai redeemed';
});

// Countdown, with next-year rollover.
function updateCountdown() {
  const now = new Date();
  let target = new Date(2027, 0, 1, 0, 0, 0);
  if (now >= target) target = new Date(2028, 0, 1, 0, 0, 0);
  const diff = Math.max(0, target - now);
  $('#hours').textContent = String(Math.floor(diff / 3600000)).padStart(2,'0');
  $('#minutes').textContent = String(Math.floor(diff % 3600000 / 60000)).padStart(2,'0');
  $('#seconds').textContent = String(Math.floor(diff % 60000 / 1000)).padStart(2,'0');
}
updateCountdown();
setInterval(updateCountdown, 1000);

// Fireworks.
let fireworksLaunched = false;
$('#launchFireworks').addEventListener('click', () => {
  fireworksLaunched = true;
  $('#fireworksSky').classList.add('launched');
  $('#fireworksDialogue').classList.remove('hidden');
  $('#fireworksNote').textContent = 'happy new year, abang. ✦';
  $('#launchFireworks').textContent = 'one more wish ✦';
  maxUnlocked = Math.max(maxUnlocked, 11);
});

// Letter.
let letterOpened = false;
$('#openLetter').addEventListener('click', () => {
  letterOpened = true;
  $('#envelope').classList.add('open');
  setTimeout(() => {
    $('#letterPaper').classList.remove('hidden');
  }, 850);
  $('#openLetter').disabled = true;
  maxUnlocked = 12;
});

$('#closeLetterReading')?.addEventListener('click', () => {
  $('#letterPaper').classList.add('hidden');
  $('#envelope').classList.remove('open');
  $('#openLetter').disabled = false;
});
$('#rereadLetter')?.addEventListener('click', () => {
  $('#letterPaper').classList.remove('hidden');
  $('#letterPaper').scrollTo({ top: 0, behavior: 'smooth' });
});

showScene(0);
