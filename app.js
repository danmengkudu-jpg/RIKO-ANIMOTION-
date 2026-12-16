// RIKO AI STUDIO ULTIMATE — app.js
// Kontroler utama: Studio Film Animasi 2D (Multi-Scene, Karakter, Kamera, Keyframe, AI Script)

window.addEventListener('error', function (e) {
  var box = document.getElementById('errBox');
  if (box) {
    box.style.display = 'block';
    box.textContent = 'Error: ' + e.message;
  }
});

var DIMS = {
  '9:16': [720, 1280],
  '16:9': [1280, 720],
  '1:1':  [720, 720]
};

function makeDefaultProject() {
  return {
    title: 'Film Animasi Pertama',
    aspect: '16:9',
    watermark: true,
    characters: [
      { id: 'c1', name: 'Budi', skin: '#fbbf24', hair: '#111827', clothes: '#3b82f6', pants: '#1e40af', voicePitch: 0.8, voiceRate: 0.95 },
      { id: 'c2', name: 'Sari', skin: '#fde68a', hair: '#7c2d12', clothes: '#ec4899', pants: '#831843', voicePitch: 1.3, voiceRate: 1.08 }
    ],
    scenes: [
      {
        id: 'sc1',
        title: 'Pembuka',
        duration: 5,
        location: 'kota',
        time: 'morning',
        weather: 'sunny',
        season: 'tropis',
        transition: 'fade',
        camera: { shot: 'full', angle: 'eye_level', movement: 'zoom_in', intensity: 0.5, targetIndex: 0 },
        characters: [
          {
            id: 'inst1',
            charId: 'c1',
            x: 28, y: 86, size: 62, facing: 'right', pose: 'walk', expression: 'happy',
            keyframes: [
              { t: 0, x: 22, y: 86, pose: 'walk', facing: 'right' },
              { t: 2.4, x: 50, y: 86, pose: 'idle', facing: 'right' },
              { t: 4.8, x: 58, y: 86, pose: 'wave', facing: 'right' }
            ]
          }
        ],
        props: [
          { id: 'p1', shape: 'tree', x: 82, y: 74, size: 58, color: '#15803d', keyframes: [] }
        ],
        texts: [],
        dialogue: {
          speakerId: 'c1', speakerName: 'Budi',
          text: 'Selamat pagi! Ayo kita mulai petualangan.',
          start: 0.4, end: 4.4, bubble: true
        },
        narration: { text: 'Di sebuah kota kecil yang damai...', start: 0, end: 2.4 }
      }
    ]
  };
}

var app = {
  project: makeDefaultProject(),
  sceneIdx: 0,
  selectedCharInstId: null,
  selectedLibraryCharId: 'c1',
  selectedKfIndex: -1,
  playing: false,
  playTime: 0,
  lastTs: 0,
  activeTab: 'scene',
  spokenKeys: {},
  audioUrl: null,
  audioEl: null
};

window.app = app;

var canvas = document.getElementById('preview');
var ctx = canvas ? canvas.getContext('2d') : null;

function saveProjectLocal() {
  try {
    localStorage.setItem('riko_film_project_v2', JSON.stringify(app.project));
    alert('Proyek film disimpan di browser HP ini.');
  } catch (e) {
    alert('Gagal menyimpan: ' + e.message);
  }
}

function loadProjectLocal() {
  var raw = localStorage.getItem('riko_film_project_v2');
  if (!raw) return alert('Belum ada proyek tersimpan.');
  try {
    app.project = JSON.parse(raw);
    if (!app.project.characters) app.project.characters = [];
    if (!app.project.scenes || !app.project.scenes.length) app.project.scenes = makeDefaultProject().scenes;
    app.sceneIdx = 0;
    syncSceneSelection();
    renderUIAll();
  } catch (e) {
    alert('Gagal memuat proyek.');
  }
}

function currentScene() {
  if (!app.project.scenes || app.project.scenes.length === 0) {
    app.project.scenes = [makeDefaultProject().scenes[0]];
  }
  if (app.sceneIdx >= app.project.scenes.length) app.sceneIdx = app.project.scenes.length - 1;
  if (app.sceneIdx < 0) app.sceneIdx = 0;
  return app.project.scenes[app.sceneIdx];
}

function selectedCharInst() {
  var sc = currentScene();
  if (!sc.characters || sc.characters.length === 0) return null;
  for (var i = 0; i < sc.characters.length; i++) {
    if (sc.characters[i].id === app.selectedCharInstId) return sc.characters[i];
  }
  return sc.characters[0];
}

function syncSceneSelection() {
  var sc = currentScene();
  if (sc.characters && sc.characters.length > 0) {
    app.selectedCharInstId = sc.characters[0].id;
  } else {
    app.selectedCharInstId = null;
  }
  app.selectedKfIndex = -1;
}

function resizeCanvas() {
  if (!canvas) return;
  var d = DIMS[app.project.aspect] || DIMS['16:9'];
  canvas.width = d[0];
  canvas.height = d[1];
  canvas.style.aspectRatio = d[0] + ' / ' + d[1];
  drawCurrentFrame();
}

function drawCurrentFrame() {
  if (!window.RikoEngine || !ctx) return;
  var sc = currentScene();
  var localT = Math.max(0, Math.min(sc.duration || 3, app.playTime));
  window.RikoEngine.drawScene(ctx, sc, localT, app.project, { watermark: app.project.watermark });
}

function updatePlayheadUI() {
  var sc = currentScene();
  var dur = Math.max(0.5, sc.duration || 3);
  var slider = document.getElementById('playheadSlider');
  var label = document.getElementById('playheadTime');
  if (slider) {
    slider.max = String(dur);
    slider.value = String(Math.min(dur, app.playTime));
  }
  if (label) {
    label.textContent = app.playTime.toFixed(1) + 's / ' + dur.toFixed(1) + 's';
  }
}

// ================= TABS =================
function switchTab(name) {
  app.activeTab = name;
  var tabs = document.querySelectorAll('.tab');
  for (var i = 0; i < tabs.length; i++) {
    tabs[i].classList.toggle('active', tabs[i].getAttribute('data-tab') === name);
  }
  var views = document.querySelectorAll('.view');
  for (var j = 0; j < views.length; j++) {
    views[j].classList.toggle('hidden', views[j].id !== 'view-' + name);
  }
}

// ================= RENDER UI: SCENE =================
function renderSceneUI() {
  var sc = currentScene();
  var box = document.getElementById('sceneTabs');
  if (box) {
    box.innerHTML = '';
    app.project.scenes.forEach(function (s, i) {
      var d = document.createElement('div');
      d.className = 'pill' + (i === app.sceneIdx ? ' active' : '');
      d.textContent = 'S' + (i + 1) + ': ' + (s.title || 'Scene');
      d.onclick = function () {
        app.sceneIdx = i;
        app.playTime = 0;
        syncSceneSelection();
        renderUIAll();
      };
      box.appendChild(d);
    });
  }

  setVal('scTitle', sc.title || '');
  setVal('scDuration', sc.duration || 3);
  setVal('scLocation', sc.location || 'kota');
  setVal('scTime', sc.time || 'morning');
  setVal('scWeather', sc.weather || 'sunny');
  setVal('scTransition', sc.transition || 'fade');
  setVal('scDialogueText', sc.dialogue ? sc.dialogue.text : '');
  setVal('scDialogueStart', sc.dialogue && sc.dialogue.start !== undefined ? sc.dialogue.start : 0.5);
  setVal('scDialogueEnd', sc.dialogue && sc.dialogue.end !== undefined ? sc.dialogue.end : Math.min(3, (sc.duration || 3) - 0.3));
  setVal('scNarrationText', sc.narration ? sc.narration.text : '');
  setVal('scNarrationStart', sc.narration && sc.narration.start !== undefined ? sc.narration.start : 0);
  setVal('scNarrationEnd', sc.narration && sc.narration.end !== undefined ? sc.narration.end : 2);

  var spk = document.getElementById('scDialogueSpeaker');
  if (spk) {
    spk.innerHTML = '';
    var insts = sc.characters || [];
    insts.forEach(function (inst, idx) {
      var def = window.RikoEngine.resolveCharacterDef(app.project, inst.charId);
      var opt = document.createElement('option');
      opt.value = inst.charId;
      opt.textContent = def.name + ' (Karakter ' + (idx + 1) + ')';
      spk.appendChild(opt);
    });
    if (sc.dialogue && sc.dialogue.speakerId) spk.value = sc.dialogue.speakerId;
  }
}

function setVal(id, val) {
  var el = document.getElementById(id);
  if (el) el.value = val !== undefined && val !== null ? val : '';
}

// ================= RENDER UI: CHARACTER =================
function renderCharacterUI() {
  var libBox = document.getElementById('charLibrary');
  if (libBox) {
    libBox.innerHTML = '';
    (app.project.characters || []).forEach(function (c) {
      var d = document.createElement('div');
      d.className = 'char-card' + (c.id === app.selectedLibraryCharId ? ' active' : '');
      d.innerHTML = '<div style="display:flex;align-items:center;gap:7px;"><span class="char-swatch" style="background:' + (c.clothes || '#3b82f6') + '"></span><span>' + escapeHtml(c.name) + '</span></div>';
      d.onclick = function () {
        app.selectedLibraryCharId = c.id;
        renderCharacterUI();
        fillCharForm();
      };
      libBox.appendChild(d);
    });
  }
  fillCharForm();

  var sc = currentScene();
  var list = document.getElementById('sceneCharList');
  if (list) {
    list.innerHTML = '';
    (sc.characters || []).forEach(function (inst) {
      var def = window.RikoEngine.resolveCharacterDef(app.project, inst.charId);
      var d = document.createElement('div');
      d.className = 'char-card' + (inst.id === app.selectedCharInstId ? ' active' : '');
      d.textContent = def.name + ' [' + (inst.pose || 'idle') + ']';
      d.onclick = function () {
        app.selectedCharInstId = inst.id;
        app.selectedKfIndex = -1;
        renderCharacterUI();
        renderTimelineUI();
      };
      list.appendChild(d);
    });
  }

  var inst = selectedCharInst();
  if (inst) {
    setVal('instX', inst.x !== undefined ? inst.x : 50);
    setVal('instY', inst.y !== undefined ? inst.y : 86);
    setVal('instSize', inst.size !== undefined ? inst.size : 62);
    setVal('instFacing', inst.facing || 'right');
    setVal('instPose', inst.pose || 'idle');
    setVal('instExpr', inst.expression || 'neutral');
  }
}

function fillCharForm() {
  var c = null;
  (app.project.characters || []).forEach(function (x) {
    if (x.id === app.selectedLibraryCharId) c = x;
  });
  if (!c) return;
  setVal('charName', c.name || '');
  setVal('charSkin', c.skin || '#fbbf24');
  setVal('charHair', c.hair || '#111827');
  setVal('charClothes', c.clothes || '#3b82f6');
  setVal('charPants', c.pants || '#1e40af');
}

function escapeHtml(s) {
  return String(s || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

// ================= RENDER UI: CAMERA =================
function renderCameraUI() {
  var sc = currentScene();
  var cam = sc.camera || {};
  setVal('camShot', cam.shot || 'full');
  setVal('camAngle', cam.angle || 'eye_level');
  setVal('camMove', cam.movement || 'static');
  setVal('camIntensity', cam.intensity !== undefined ? cam.intensity : 0.5);
  setVal('camTargetIndex', cam.targetIndex || 0);
}

// ================= RENDER UI: TIMELINE / KEYFRAME =================
function renderTimelineUI() {
  var inst = selectedCharInst();
  var box = document.getElementById('kfList');
  if (!box) return;
  box.innerHTML = '';
  if (!inst) {
    box.innerHTML = '<div class="hint">Pilih/tambah karakter di scene ini terlebih dahulu (tab Karakter).</div>';
    return;
  }
  var kfs = inst.keyframes || [];
  if (kfs.length === 0) {
    box.innerHTML = '<div class="hint">Belum ada keyframe. Atur posisi/pose lalu tap "+ Keyframe di Detik Ini".</div>';
  }
  kfs.slice().sort(function (a, b) { return (a.t || 0) - (b.t || 0); }).forEach(function (kf, idx) {
    var d = document.createElement('div');
    d.className = 'kf-item' + (idx === app.selectedKfIndex ? ' active' : '');
    d.textContent = 't=' + (kf.t || 0).toFixed(1) + 's | x=' + (kf.x !== undefined ? kf.x : '-') + ', y=' + (kf.y !== undefined ? kf.y : '-') + ', pose=' + (kf.pose || '-');
    d.onclick = function () {
      app.selectedKfIndex = idx;
      app.playTime = kf.t || 0;
      updatePlayheadUI();
      drawCurrentFrame();
      renderTimelineUI();
    };
    box.appendChild(d);
  });
}

// ================= RENDER UI: AI & PROJECT =================
function renderProjectUI() {
  setVal('projTitle', app.project.title || '');
  setVal('aspectSel', app.project.aspect || '16:9');
  var wm = document.getElementById('watermarkChk');
  if (wm) wm.checked = app.project.watermark !== false;
  setVal('aiProvider', localStorage.getItem('riko_ai_provider') || 'deepseek');
  setVal('aiApiKey', localStorage.getItem('riko_ai_key') || '');
  setVal('aiModel', localStorage.getItem('riko_ai_model') || '');
}

function renderUIAll() {
  renderSceneUI();
  renderCharacterUI();
  renderCameraUI();
  renderTimelineUI();
  renderProjectUI();
  resizeCanvas();
  updatePlayheadUI();
  switchTab(app.activeTab);
}

// ================= PLAYBACK =================
function stopPlayback() {
  app.playing = false;
  var btn = document.getElementById('btnPlay');
  if (btn) btn.textContent = '▶ Play';
  if (window.RikoEngine) window.RikoEngine.stopSpeak();
}

function playLoop(ts) {
  if (!app.playing) return;
  if (!app.lastTs) app.lastTs = ts;
  var dt = (ts - app.lastTs) / 1000;
  app.lastTs = ts;
  app.playTime += dt;

  var sc = currentScene();
  var dur = Math.max(0.5, sc.duration || 3);
  if (app.playTime >= dur) {
    if (app.sceneIdx < app.project.scenes.length - 1) {
      app.sceneIdx++;
      app.playTime = 0;
      syncSceneSelection();
      renderUIAll();
      sc = currentScene();
      dur = Math.max(0.5, sc.duration || 3);
    } else {
      app.playTime = 0;
      app.spokenKeys = {};
    }
  }

  if (sc.dialogue && sc.dialogue.text && app.playTime >= (sc.dialogue.start || 0) && app.playTime <= (sc.dialogue.end || dur)) {
    var key = sc.id + '_dlg';
    if (!app.spokenKeys[key]) {
      app.spokenKeys[key] = true;
      var spkDef = window.RikoEngine.resolveCharacterDef(app.project, sc.dialogue.speakerId);
      if (window.RikoEngine) {
        window.RikoEngine.speakText(sc.dialogue.text, {
          pitch: spkDef.voicePitch || 1,
          rate: spkDef.voiceRate || 1
        });
      }
    }
  }

  drawCurrentFrame();
  updatePlayheadUI();
  requestAnimationFrame(playLoop);
}

// ================= AI SCRIPT =================
function generateOfflineFilm() {
  var briefEl = document.getElementById('aiBrief');
  var durEl = document.getElementById('aiDuration');
  var brief = ((briefEl && briefEl.value) || 'Petualangan anak di kota').trim();
  var dur = Math.max(6, parseFloat(durEl && durEl.value) || 12);
  var sc1Dur = Math.round(dur * 0.35 * 10) / 10;
  var sc2Dur = Math.round(dur * 0.4 * 10) / 10;
  var sc3Dur = Math.max(2, Math.round((dur - sc1Dur - sc2Dur) * 10) / 10);

  app.project.title = 'Film: ' + brief.slice(0, 30);
  app.project.characters = [
    { id: 'c1', name: 'Budi', skin: '#fbbf24', hair: '#111827', clothes: '#3b82f6', pants: '#1e40af', voicePitch: 0.8, voiceRate: 0.95 },
    { id: 'c2', name: 'Sari', skin: '#fde68a', hair: '#7c2d12', clothes: '#ec4899', pants: '#831843', voicePitch: 1.3, voiceRate: 1.08 }
  ];
  app.project.scenes = [
    {
      id: 'sc_ai_1', title: 'Adegan 1 - Pembuka', duration: sc1Dur,
      location: 'kota', time: 'morning', weather: 'sunny', season: 'tropis', transition: 'fade',
      camera: { shot: 'wide', angle: 'eye_level', movement: 'zoom_in', intensity: 0.5, targetIndex: 0 },
      characters: [
        {
          id: 'i1', charId: 'c1', x: 25, y: 86, size: 60, facing: 'right', pose: 'walk', expression: 'happy',
          keyframes: [
            { t: 0, x: 20, y: 86, pose: 'walk', facing: 'right' },
            { t: sc1Dur * 0.6, x: 52, y: 86, pose: 'idle', facing: 'right' },
            { t: sc1Dur, x: 58, y: 86, pose: 'wave', facing: 'right' }
          ]
        }
      ],
      props: [
        { id: 'p1', shape: 'tree', x: 84, y: 74, size: 58, color: '#15803d', keyframes: [] },
        { id: 'p2', shape: 'house', x: 14, y: 78, size: 55, color: '#fef3c7', keyframes: [] }
      ],
      texts: [],
      dialogue: { speakerId: 'c1', speakerName: 'Budi', text: 'Hari yang cerah untuk memulai cerita!', start: 0.3, end: Math.max(1.5, sc1Dur - 0.3), bubble: true },
      narration: { text: 'Pagi hari di kota kecil...', start: 0, end: Math.min(2.2, sc1Dur) }
    },
    {
      id: 'sc_ai_2', title: 'Adegan 2 - Pertemuan', duration: sc2Dur,
      location: 'taman', time: 'afternoon', weather: 'cloudy', season: 'tropis', transition: 'slide',
      camera: { shot: 'medium', angle: 'eye_level', movement: 'pan_right', intensity: 0.45, targetIndex: 0 },
      characters: [
        {
          id: 'i1', charId: 'c1', x: 35, y: 86, size: 62, facing: 'right', pose: 'talk', expression: 'happy',
          keyframes: [
            { t: 0, x: 30, y: 86, pose: 'walk', facing: 'right' },
            { t: sc2Dur * 0.5, x: 40, y: 86, pose: 'talk', facing: 'right' },
            { t: sc2Dur, x: 42, y: 86, pose: 'point', facing: 'right' }
          ]
        },
        {
          id: 'i2', charId: 'c2', x: 68, y: 88, size: 60, facing: 'left', pose: 'wave', expression: 'happy',
          keyframes: [
            { t: 0, x: 75, y: 88, pose: 'walk', facing: 'left' },
            { t: sc2Dur * 0.5, x: 66, y: 88, pose: 'wave', facing: 'left' },
            { t: sc2Dur, x: 62, y: 88, pose: 'cheer', facing: 'left' }
          ]
        }
      ],
      props: [
        { id: 'p1', shape: 'tree', x: 12, y: 74, size: 56, color: '#15803d', keyframes: [] }
      ],
      texts: [],
      dialogue: { speakerId: 'c2', speakerName: 'Sari', text: 'Hai Budi! Aku sudah menunggu di taman.', start: 0.3, end: Math.max(1.5, sc2Dur - 0.4), bubble: true },
      narration: { text: 'Mereka bertemu di taman kota.', start: 0, end: Math.min(2.4, sc2Dur) }
    },
    {
      id: 'sc_ai_3', title: 'Adegan 3 - Penutup', duration: sc3Dur,
      location: 'gunung', time: 'sunset', weather: 'sunny', season: 'tropis', transition: 'fade',
      camera: { shot: 'close_up', angle: 'low_angle', movement: 'dolly_in', intensity: 0.5, targetIndex: 0 },
      characters: [
        {
          id: 'i1', charId: 'c1', x: 42, y: 88, size: 70, facing: 'right', pose: 'cheer', expression: 'happy',
          keyframes: [
            { t: 0, x: 40, y: 88, pose: 'idle', facing: 'right' },
            { t: sc3Dur, x: 45, y: 88, pose: 'cheer', facing: 'right' }
          ]
        },
        {
          id: 'i2', charId: 'c2', x: 60, y: 88, size: 68, facing: 'left', pose: 'cheer', expression: 'happy',
          keyframes: [
            { t: 0, x: 60, y: 88, pose: 'idle', facing: 'left' },
            { t: sc3Dur, x: 56, y: 88, pose: 'cheer', facing: 'left' }
          ]
        }
      ],
      props: [],
      texts: [
        {
          id: 't1', text: 'TAMAT', x: 50, y: 22, size: 90, color: '#fef08a', align: 'center', rotation: 0, scale: 1, opacity: 0,
          keyframes: [
            { t: 0, opacity: 0, scale: 0.6 },
            { t: Math.min(1.2, sc3Dur * 0.4), opacity: 1, scale: 1.05 },
            { t: Math.min(1.6, sc3Dur * 0.6), opacity: 1, scale: 1 }
          ]
        }
      ],
      dialogue: { speakerId: 'c1', speakerName: 'Budi', text: 'Petualangan baru saja dimulai!', start: 0.2, end: Math.max(1.2, sc3Dur - 0.3), bubble: true },
      narration: { text: 'Dan petualangan pun berlanjut...', start: 0, end: Math.min(2.2, sc3Dur) }
    }
  ];

  app.sceneIdx = 0;
  app.playTime = 0;
  syncSceneSelection();
  renderUIAll();
  alert('Contoh film 3 adegan berhasil dibuat! Tekan ▶ Play untuk menonton.');
}

function applyAIJsonText(jsonText) {
  if (!window.RikoEngine) return;
  var raw = window.RikoEngine.extractJson(jsonText);
  if (!raw) {
    alert('JSON tidak valid. Pastikan menempelkan JSON lengkap dari AI.');
    return;
  }
  var normalized = window.RikoEngine.normalizeAIProject(raw, app.project);
  if (!normalized) {
    alert('Struktur JSON tidak cocok (harus punya minimal 1 scene).');
    return;
  }
  app.project = normalized;
  app.sceneIdx = 0;
  app.playTime = 0;
  syncSceneSelection();
  renderUIAll();
  alert('Naskah AI berhasil diterapkan ke studio film!');
}

function callAIProvider(provider, apiKey, model, prompt) {
  if (!apiKey) return Promise.reject(new Error('Isi API Key terlebih dahulu.'));
  if (provider === 'deepseek') {
    var m = model || 'deepseek-chat';
    return fetch('https://api.deepseek.com/chat/completions', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Authorization': 'Bearer ' + apiKey },
      body: JSON.stringify({ model: m, messages: [{ role: 'user', content: prompt }], temperature: 0.7 })
    }).then(function (r) { return r.json(); }). 
