window.addEventListener('error', function (e) {
  var box = document.getElementById('errBox');
  if (box) {
    box.style.display = 'block';
    box.textContent = 'Error: ' + e.message;
  }
});

var state = {
  aspect: '9:16',
  watermark: true,
  scenes: [
    {
      id: 'sc1',
      duration: 3,
      bg: 'linear-gradient(135deg,#667eea,#764ba2)',
      elements: [
        {
          id: 'el1', type: 'text', text: 'Halo RIKO MOTION',
          x: 50, y: 45, size: 70, color: '#ffffff',
          anim: 'pop', delay: 0.2, imageSrc: null, shape: 'rect'
        }
      ]
    }
  ],
  sceneIdx: 0,
  selectedElId: 'el1',
  playing: false,
  playTime: 0,
  lastTs: 0
};

var DIMS = {
  '9:16': [720, 1280],
  '16:9': [1280, 720],
  '1:1':  [720, 720]
};

var canvas = document.getElementById('preview');
var ctx = canvas.getContext('2d');
var loadedImages = new Map();

function currentScene() {
  return state.scenes[state.sceneIdx];
}

function currentEl() {
  var sc = currentScene();
  if (!sc) return null;
  for (var i = 0; i < sc.elements.length; i++) {
    if (sc.elements[i].id === state.selectedElId) return sc.elements[i];
  }
  return null;
}

function easeOutCubic(t) { return 1 - Math.pow(1 - t, 3); }
function easeInOut(t) { return t < 0.5 ? 2*t*t : 1 - Math.pow(-2*t+2, 2)/2; }

function drawBackground(c, bg, W, H) {
  if (bg.indexOf('linear-gradient') === 0) {
    var m = bg.match(/linear-gradient\(([\d.]+)deg,\s*([^,]+),\s*([^)]+)\)/);
    if (m) {
      var angle = (parseFloat(m[1]) * Math.PI) / 180;
      var x1 = W/2 - Math.cos(angle)*W/2;
      var y1 = H/2 - Math.sin(angle)*H/2;
      var x2 = W/2 + Math.cos(angle)*W/2;
      var y2 = H/2 + Math.sin(angle)*H/2;
      var g = c.createLinearGradient(x1, y1, x2, y2);
      g.addColorStop(0, m[2].trim());
      g.addColorStop(1, m[3].trim());
      c.fillStyle = g;
    } else {
      c.fillStyle = '#0a0a0f';
    }
  } else {
    c.fillStyle = bg;
  }
  c.fillRect(0, 0, W, H);
}

function drawFrame(c, scene, tSec, W, H, watermarkOverride) {
  drawBackground(c, scene.bg, W, H);
  for (var i = 0; i < scene.elements.length; i++) {
    var el = scene.elements[i];
    var localT = tSec - (el.delay || 0);
    var dur = Math.max(0.2, scene.duration - (el.delay || 0));
    var alpha = 1, tx = 0, ty = 0, scale = 1, rot = 0;
    var p = Math.max(0, Math.min(1, localT / dur));

    if (el.anim === 'fade_in') alpha = easeOutCubic(Math.min(1, localT / 0.7));
    else if (el.anim === 'fade_out') alpha = localT > dur - 0.7 ? 1 - easeInOut((localT - (dur - 0.7)) / 0.7) : 1;
    else if (el.anim === 'slide_left') tx = (1 - easeOutCubic(Math.min(1, localT / 0.7))) * -W;
    else if (el.anim === 'slide_right') tx = (1 - easeOutCubic(Math.min(1, localT / 0.7))) * W;
    else if (el.anim === 'slide_bottom') ty = (1 - easeOutCubic(Math.min(1, localT / 0.7))) * H;
    else if (el.anim === 'pop') {
      var k = Math.min(1, localT / 0.6);
      scale = k < 0.8 ? easeOutCubic(k / 0.8) * 1.08 : 1.08 - easeInOut((k - 0.8) / 0.2) * 0.08;
      alpha = Math.min(1, localT / 0.25);
    } else if (el.anim === 'rotate') rot = p * Math.PI * 2;
    else if (el.anim === 'pulse') scale = 1 + Math.sin(localT * 6) * 0.08;
    else if (el.anim === 'bounce') ty = -Math.abs(Math.sin(localT * 5)) * H * 0.06;

    if (localT < 0) continue;

    c.save();
    c.globalAlpha = Math.max(0, Math.min(1, alpha));
    c.translate((el.x / 100) * W + tx, (el.y / 100) * H + ty);
    c.rotate(rot);
    c.scale(scale, scale);

    var maxW = (el.size / 100) * W;

    if (el.type === 'text') {
      var txt = el.text || '';
      if (el.anim === 'typewriter') {
        var chars = Math.floor(Math.max(0, localT) / 0.045);
        txt = txt.slice(0, chars);
      }
      var fontSize = Math.max(22, Math.round(W * 0.075 * (el.size / 70)));
      c.font = '800 ' + fontSize + 'px Inter, system-ui, sans-serif';
      c.textAlign = 'center';
      c.textBaseline = 'middle';
      c.fillStyle = el.color || '#fff';
      var words = txt.split(' ');
      var lines = [];
      var line = '';
      for (var w = 0; w < words.length; w++) {
        var test = line ? line + ' ' + words[w] : words[w];
        if (c.measureText(test).width > maxW && line) {
          lines.push(line); line = words[w];
        } else {
          line = test;
        }
      }
      if (line) lines.push(line);
      var lh = fontSize * 1.15;
      var startY = -((lines.length - 1) * lh) / 2;
      for (var li = 0; li < lines.length; li++) {
        c.fillText(lines[li], 0, startY + li * lh);
      }
    } else if (el.type === 'shape') {
      var s = maxW * 0.65;
      c.fillStyle = el.color || '#6366f1';
      if (el.shape === 'circle') {
        c.beginPath(); c.arc(0, 0, s/2, 0, Math.PI*2); c.fill();
      } else {
        c.fillRect(-s/2, -s/2, s, s * 0.7);
      }
    } else if (el.type === 'image' && el.imageSrc) {
      var img = loadedImages.get(el.imageSrc);
      if (!img) {
        img = new Image();
        img.src = el.imageSrc;
        loadedImages.set(el.imageSrc, img);
      }
      if (img.complete && img.naturalWidth > 0) {
        var ratio = img.naturalHeight / img.naturalWidth;
        var iw = maxW;
        var ih = iw * ratio;
        c.drawImage(img, -iw/2, -ih/2, iw, ih);
      }
    }
    c.restore();
  }

  var showWm = watermarkOverride !== undefined ? watermarkOverride : state.watermark;
  if (showWm) {
    c.save();
    c.globalAlpha = 0.55;
    c.font = '700 ' + Math.round(W * 0.028) + 'px Inter, system-ui, sans-serif';
    c.fillStyle = '#ffffff';
    c.textAlign = 'right';
    c.textBaseline = 'bottom';
    c.fillText('RIKO MOTION', W - 18, H - 16);
    c.restore();
  }
}

function resizeCanvas() {
  var d = DIMS[state.aspect];
  var w = d[0], h = d[1];
  canvas.width = w;
  canvas.height = h;
  canvas.style.aspectRatio = w + ' / ' + h;
  drawFrame(ctx, currentScene(), state.playTime, w, h);
}

function renderSceneTabs() {
  var box = document.getElementById('sceneTabs');
  box.innerHTML = '';
  state.scenes.forEach(function (s, i) {
    var b = document.createElement('div');
    b.className = 'scene-pill' + (i === state.sceneIdx ? ' active' : '');
    b.textContent = 'Scene ' + (i + 1);
    b.onclick = function () {
      state.sceneIdx = i;
      state.playTime = 0;
      state.selectedElId = s.elements[0] ? s.elements[0].id : null;
      renderAll();
    };
    box.appendChild(b);
  });
  document.getElementById('sceneDur').value = currentScene().duration;
  var bgSel = document.getElementById('bgPreset');
  for (var i = 0; i < bgSel.options.length; i++) {
    if (bgSel.options[i].value === currentScene().bg) bgSel.value = currentScene().bg;
  }
}

function renderElementList() {
  var sc = currentScene();
  var box = document.getElementById('elList');
  box.innerHTML = '';
  if (sc.elements.length === 0) {
    box.innerHTML = '<div style="font-size:12px;color:#6b7280;">Belum ada elemen.</div>';
  }
  sc.elements.forEach(function (el) {
    var d = document.createElement('div');
    d.className = 'el-item' + (el.id === state.selectedElId ? ' active' : '');
    var label = el.type === 'text' ? 'Teks: ' + (el.text || '').slice(0, 18) :
                el.type === 'shape' ? 'Bentuk (' + el.shape + ')' : 'Gambar';
    d.textContent = label;
    d.onclick = function () { state.selectedElId = el.id; renderAll(); };
    box.appendChild(d);
  });
}

function renderInspector() {
  var el = currentEl();
  var insp = document.getElementById('inspector');
  if (!el) { insp.style.display = 'none'; return; }
  insp.style.display = 'flex';
  document.getElementById('textGroup').style.display = el.type === 'text' ? 'block' : 'none';
  document.getElementById('shapeGroup').style.display = el.type === 'shape' ? 'block' : 'none';

  if (el.type === 'text') document.getElementById('elText').value = el.text || '';
  if (el.type === 'shape') document.getElementById('elShape').value = el.shape || 'rect';
  document.getElementById('elColor').value = el.color || '#ffffff';
  document.getElementById('elX').value = el.x;
  document.getElementById('elY').value = el.y;
  document.getElementById('elSize').value = el.size;
  document.getElementById('xVal').textContent = el.x;
  document.getElementById('yVal').textContent = el.y;
  document.getElementById('sVal').textContent = el.size;
  document.getElementById('elAnim').value = el.anim || 'none';
  document.getElementById('elDelay').value = el.delay || 0;
  document.getElementById('watermarkChk').checked = state.watermark;
}

function renderAll() {
  renderSceneTabs();
  renderElementList();
  renderInspector();
  resizeCanvas();
}

document.getElementById('aspectSel').onchange = function (e) {
  state.aspect = e.target.value; resizeCanvas();
};
document.getElementById('btnAddScene').onclick = function () {
  state.scenes.push({
    id: 'sc' + Date.now(), duration: 3,
    bg: 'linear-gradient(135deg,#11998e,#38ef7d)', elements: []
  });
  state.sceneIdx = state.scenes.length - 1;
  state.selectedElId = null;
  state.playTime = 0;
  renderAll();
};
document.getElementById('btnDelScene').onclick = function () {
  if (state.scenes.length <= 1) return alert('Minimal 1 scene.');
  state.scenes.splice(state.sceneIdx, 1);
  state.sceneIdx = Math.max(0, state.sceneIdx - 1);
  state.selectedElId = null;
  renderAll();
};
document.getElementById('sceneDur').oninput = function (e) {
  currentScene().duration = Math.max(1, parseFloat(e.target.value) || 3);
  resizeCanvas();
};
document.getElementById('bgPreset').onchange = function (e) {
  currentScene().bg = e.target.value;
  resizeCanvas();
};
document.getElementById('btnAddText').onclick = function () {
  var el = {
    id: 'el' + Date.now(), type: 'text', text: 'Teks Baru',
    x: 50, y: 50, size: 70, color: '#ffffff',
    anim: 'fade_in', delay: 0
  };
  currentScene().elements.push(el);
  state.selectedElId = el.id;
  renderAll();
};
document.getElementById('btnAddShape').onclick = function () {
  var el = {
    id: 'el' + Date.now(), type: 'shape', shape: 'rect',
    x: 50, y: 50, size: 50, color: '#ec4899',
    anim: 'pop', delay: 0
  };
  currentScene().elements.push(el);
  state.selectedElId = el.id;
  renderAll();
};
document.getElementById('btnAddImg').onclick = function () {
  document.getElementById('imgFile').click();
};
document.getElementById('imgFile').onchange = function (e) {
  var file = e.target.files[0];
  if (!file) return;
  var r = new FileReader();
  r.onload = function () {
    var el = {
      id: 'el' + Date.now(), type: 'image', imageSrc: r.result,
      x: 50, y: 50, size: 70, color: '#fff',
      anim: 'fade_in', delay: 0
    };
    currentScene().elements.push(el);
    state.selectedElId = el.id;
    renderAll();
  };
  r.readAsDataURL(file);
  e.target.value = '';
};
document.getElementById('btnDelEl').onclick = function () {
  var sc = currentScene();
  sc.elements = sc.elements.filter(function (e) { return e.id !== state.selectedElId; });
  state.selectedElId = sc.elements[0] ? sc.elements[0].id : null;
  renderAll();
};
document.getElementById('elText').oninput = function (e) {
  var el = currentEl(); if (el) { el.text = e.target.value; renderElementList(); resizeCanvas(); }
};
document.getElementById('elShape').onchange = function (e) {
  var el = currentEl(); if (el) { el.shape = e.target.value; resizeCanvas(); }
};
document.getElementById('elColor').oninput = function (e) {
  var el = currentEl(); if (el) { el.color = e.target.value; resizeCanvas(); }
};
document.getElementById('elX').oninput = function (e) {
  var el = currentEl(); if (el) { el.x = +e.target.value; document.getElementById('xVal').textContent = el.x; resizeCanvas(); }
};
document.getElementById('elY').oninput = function (e) {
  var el = currentEl(); if (el) { el.y = +e.target.value; document.getElementById('yVal').textContent = el.y; resizeCanvas(); }
};
document.getElementById('elSize').oninput = function (e) {
  var el = currentEl(); if (el) { el.size = +e.target.value; document.getElementById('sVal').textContent = el.size; resizeCanvas(); }
};
document.getElementById('elAnim').onchange = function (e) {
  var el = currentEl(); if (el) { el.anim = e.target.value; resizeCanvas(); }
};
document.getElementById('elDelay').oninput = function (e) {
  var el = currentEl(); if (el) { el.delay = Math.max(0, parseFloat(e.target.value) || 0); resizeCanvas(); }
};
document.getElementById('watermarkChk').onchange = function (e) {
  state.watermark = e.target.checked; resizeCanvas();
};

function loop(ts) {
  if (!state.playing) return;
  if (!state.lastTs) state.lastTs = ts;
  var dt = (ts - state.lastTs) / 1000;
  state.lastTs = ts;
  state.playTime += dt;
  var sc = currentScene();
  if (state.playTime >= sc.duration) state.playTime = 0;
  drawFrame(ctx, sc, state.playTime, canvas.width, canvas.height);
  requestAnimationFrame(loop);
}

document.getElementById('btnPlay').onclick = function () {
  state.playing = !state.playing;
  document.getElementById('btnPlay').textContent = state.playing ? '⏸ Jeda' : '▶ Play';
  if (state.playing) { state.lastTs = 0; requestAnimationFrame(loop); }
};

document.getElementById('btnSave').onclick = function () {
  localStorage.setItem('riko_motion_project', JSON.stringify(state.scenes));
  alert('Project disimpan di browser HP ini.');
};
document.getElementById('btnLoad').onclick = function () {
  var raw = localStorage.getItem('riko_motion_project');
  if (!raw) return alert('Belum ada project tersimpan.');
  try {
    state.scenes = JSON.parse(raw);
    state.sceneIdx = 0;
    state.selectedElId = state.scenes[0] && state.scenes[0].elements[0] ? state.scenes[0].elements[0].id : null;
    renderAll();
  } catch (err) { alert('Gagal memuat.'); }
};
document.getElementById('btnJson').onclick = function () {
  var blob = new Blob([JSON.stringify({ aspect: state.aspect, scenes: state.scenes }, null, 2)], { type: 'application/json' });
  var a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = 'riko-motion-project.json';
  a.click();
};

document.getElementById('btnExport').onclick = function () {
  if (typeof MediaRecorder === 'undefined') {
    return alert('Browser HP ini belum mendukung perekaman video. Coba Chrome Android / Safari terbaru.');
  }
  var modal = document.getElementById('exportModal');
  var bar = document.getElementById('exportBar');
  var status = document.getElementById('exportStatus');
  modal.classList.add('open');

  var d = DIMS[state.aspect];
  var W = d[0], H = d[1];
  var expCanvas = document.createElement('canvas');
  expCanvas.width = W; expCanvas.height = H;
  var ectx = expCanvas.getContext('2d');

  var mime = MediaRecorder.isTypeSupported('video/mp4')
    ? 'video/mp4'
    : (MediaRecorder.isTypeSupported('video/webm;codecs=vp9') ? 'video/webm;codecs=vp9' : 'video/webm');

  var stream = expCanvas.captureStream(30);
  var recorder = new MediaRecorder(stream, { mimeType: mime, videoBitsPerSecond: 4000000 });
  var chunks = [];
  recorder.ondataavailable = function (e) { if (e.data.size > 0) chunks.push(e.data); };
  recorder.onstop = function () {
    var blob = new Blob(chunks, { type: mime });
    var ext = mime.indexOf('mp4') >= 0 ? 'mp4' : 'webm';
    var a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'riko-motion.' + ext;
    a.click();
    modal.classList.remove('open');
  };

  var totalDur = state.scenes.reduce(function (a, s) { return a + s.duration; }, 0);
  var fps = 30;
  recorder.start();

  var elapsed = 0;
  function tick() {
    if (elapsed >= totalDur) { recorder.stop(); return; }
    var acc = 0, targetScene = state.scenes[0], localT = 0;
    for (var i = 0; i < state.scenes.length; i++) {
      var sc = state.scenes[i];
      if (elapsed < acc + sc.duration) { targetScene = sc; localT = elapsed - acc; break; }
      acc += sc.duration;
    }
    drawFrame(ectx, targetScene, localT, W, H);
    var pct = Math.round((elapsed / totalDur) * 100);
    bar.style.width = pct + '%';
    status.textContent = 'Merender ' + pct + '% (' + elapsed.toFixed(1) + 's / ' + totalDur.toFixed(1) + 's)';
    elapsed += 1 / fps;
    setTimeout(tick, 1000 / fps);
  }
  tick();
};

renderAll();
