// RIKO AI STUDIO ULTIMATE — engine.js
// Cinematic Camera + Keyframe + Continuity + Scene Renderer + Export

window.RIKO_SHOTS = [
  { id: 'extreme_wide', label: 'Extreme Wide' },
  { id: 'wide', label: 'Wide Shot' },
  { id: 'full', label: 'Full Shot' },
  { id: 'medium', label: 'Medium Shot' },
  { id: 'close_up', label: 'Close-Up' },
  { id: 'extreme_close_up', label: 'Extreme Close-Up' }
];

window.RIKO_ANGLES = [
  { id: 'eye_level', label: 'Eye Level' },
  { id: 'low_angle', label: 'Low Angle' },
  { id: 'high_angle', label: 'High Angle' },
  { id: 'dutch', label: 'Dutch Angle' }
];

window.RIKO_CAM_MOVES = [
  { id: 'static', label: 'Diam' },
  { id: 'zoom_in', label: 'Zoom In' },
  { id: 'zoom_out', label: 'Zoom Out' },
  { id: 'pan_left', label: 'Pan Kiri' },
  { id: 'pan_right', label: 'Pan Kanan' },
  { id: 'dolly_in', label: 'Dolly In' },
  { id: 'dolly_out', label: 'Dolly Out' },
  { id: 'crane_up', label: 'Crane Up' },
  { id: 'shake', label: 'Shake' },
  { id: 'track_char', label: 'Ikuti Karakter' }
];

window.RIKO_TRANSITIONS = [
  { id: 'cut', label: 'Cut' },
  { id: 'fade', label: 'Fade (Crossfade)' },
  { id: 'slide', label: 'Slide' }
];

window.RikoEngine = (function () {
  var transCanvas = null;

  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
  function lerp(a, b, t) { return a + (b - a) * t; }
  function smooth(t) { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); }

  function getProjectDuration(project) {
    var scenes = (project && project.scenes) || [];
    var total = 0;
    for (var i = 0; i < scenes.length; i++) total += Math.max(0.5, scenes[i].duration || 3);
    return total;
  }

  function findSceneAtTime(project, globalT) {
    var scenes = (project && project.scenes) || [];
    if (scenes.length === 0) return { index: 0, scene: null, localT: 0, progress: 0 };
    var acc = 0;
    var t = Math.max(0, globalT);
    for (var i = 0; i < scenes.length; i++) {
      var dur = Math.max(0.5, scenes[i].duration || 3);
      if (t < acc + dur || i === scenes.length - 1) {
        var localT = clamp(t - acc, 0, dur);
        return { index: i, scene: scenes[i], localT: localT, progress: dur > 0 ? localT / dur : 0 };
      }
      acc += dur;
    }
    var last = scenes[scenes.length - 1];
    return { index: scenes.length - 1, scene: last, localT: last.duration || 3, progress: 1 };
  }

  function resolveCharacterDef(project, charId) {
    var lib = (project && project.characters) || [];
    for (var i = 0; i < lib.length; i++) {
      if (lib[i].id === charId) return lib[i];
    }
    return {
      id: charId || 'c_default', name: 'Karakter',
      skin: '#fbbf24', hair: '#111827', clothes: '#3b82f6', pants: '#1e40af'
    };
  }

  function sortKeyframes(kfs) {
    if (!Array.isArray(kfs)) return [];
    return kfs.slice().sort(function (a, b) { return (a.t || 0) - (b.t || 0); });
  }

  function evaluateKeyframes(base, kfs, localT) {
    var out = {
      x: base.x !== undefined ? base.x : 50,
      y: base.y !== undefined ? base.y : 88,
      size: base.size !== undefined ? base.size : 62,
      scale: base.scale !== undefined ? base.scale : 1,
      opacity: base.opacity !== undefined ? base.opacity : 1,
      rotation: base.rotation !== undefined ? base.rotation : 0,
      pose: base.pose || 'idle',
      expression: base.expression || 'neutral',
      facing: base.facing || 'right'
    };
    if (!kfs || kfs.length === 0) return out;
    var sorted = sortKeyframes(kfs);
    if (localT <= (sorted[0].t || 0)) {
      return mergeKf(out, sorted[0]);
    }
    for (var i = 0; i < sorted.length - 1; i++) {
      var a = sorted[i], b = sorted[i + 1];
      var ta = a.t || 0, tb = b.t || 0;
      if (localT >= ta && localT <= tb) {
        var p = tb > ta ? smooth((localT - ta) / (tb - ta)) : 1;
        var res = {};
        res.x = lerp(num(a.x, out.x), num(b.x, num(a.x, out.x)), p);
        res.y = lerp(num(a.y, out.y), num(b.y, num(a.y, out.y)), p);
        res.size = lerp(num(a.size, out.size), num(b.size, num(a.size, out.size)), p);
        res.scale = lerp(num(a.scale, out.scale), num(b.scale, num(a.scale, out.scale)), p);
        res.opacity = lerp(num(a.opacity, out.opacity), num(b.opacity, num(a.opacity, out.opacity)), p);
        res.rotation = lerp(num(a.rotation, out.rotation), num(b.rotation, num(a.rotation, out.rotation)), p);
        res.pose = (p > 0.5 && b.pose) ? b.pose : (a.pose || out.pose);
        res.expression = (p > 0.5 && b.expression) ? b.expression : (a.expression || out.expression);
        res.facing = (p > 0.5 && b.facing) ? b.facing : (a.facing || out.facing);
        return res;
      }
    }
    var last = sorted[sorted.length - 1];
    return mergeKf(out, last);
  }

  function num(v, fb) { return typeof v === 'number' && !isNaN(v) ? v : fb; }
  function mergeKf(out, kf) {
    if (!kf) return out;
    if (typeof kf.x === 'number') out.x = kf.x;
    if (typeof kf.y === 'number') out.y = kf.y;
    if (typeof kf.size === 'number') out.size = kf.size;
    if (typeof kf.scale === 'number') out.scale = kf.scale;
    if (typeof kf.opacity === 'number') out.opacity = kf.opacity;
    if (typeof kf.rotation === 'number') out.rotation = kf.rotation;
    if (kf.pose) out.pose = kf.pose;
    if (kf.expression) out.expression = kf.expression;
    if (kf.facing) out.facing = kf.facing;
    return out;
  }

  function computeCamera(scene, localT, W, H) {
    var cam = scene.camera || {};
    var progress = scene.duration > 0 ? clamp(localT / scene.duration, 0, 1) : 0;
    var p = smooth(progress);

    var shotScale = {
      extreme_wide: 1.0, wide: 1.12, full: 1.22,
      medium: 1.42, close_up: 1.78, extreme_close_up: 2.1
    }[cam.shot || 'full'] || 1.22;

    var zoom = shotScale;
    var panX = 0, panY = 0, rot = 0;
    var intensity = typeof cam.intensity === 'number' ? cam.intensity : 0.5;

    var move = cam.movement || 'static';
    if (move === 'zoom_in' || move === 'dolly_in') zoom = shotScale * (1 + p * 0.28 * intensity);
    else if (move === 'zoom_out' || move === 'dolly_out') zoom = shotScale * (1 + (1 - p) * 0.28 * intensity);
    else if (move === 'pan_left') panX = (p - 0.5) * W * 0.22 * intensity;
    else if (move === 'pan_right') panX = (0.5 - p) * W * 0.22 * intensity;
    else if (move === 'crane_up') panY = (p - 0.5) * H * 0.22 * intensity;
    else if (move === 'shake') {
      panX = Math.sin(localT * 28) * W * 0.012 * intensity;
      panY = Math.cos(localT * 24) * H * 0.012 * intensity;
    }

    if (cam.angle === 'low_angle') { panY += H * 0.07; zoom *= 1.03; }
    else if (cam.angle === 'high_angle') { panY -= H * 0.07; zoom *= 0.96; }
    else if (cam.angle === 'dutch') { rot = 0.07 * (intensity || 0.5); }

    // Fokus karakter
    var focusX = W / 2, focusY = H * 0.56;
    var chars = scene.characters || [];
    if (move === 'track_char' && chars.length > 0) {
      var target = chars[cam.targetIndex || 0] || chars[0];
      var pos = evaluateKeyframes(target, target.keyframes, localT);
      focusX = (pos.x / 100) * W;
      focusY = (pos.y / 100) * H - H * 0.18;
      panX = (W / 2 - focusX) * 0.45 * (0.6 + intensity * 0.4);
    }

    return { zoom: zoom, panX: panX, panY: panY, rot: rot, focusX: focusX, focusY: focusY };
  }

  function drawSubtitleBox(ctx, W, H, text, speaker) {
    if (!text) return;
    var fs = Math.max(18, Math.round(W * 0.036));
    ctx.save();
    ctx.font = '700 ' + fs + 'px Inter, system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'bottom';

    var words = String(text).split(' ');
    var lines = [];
    var line = '';
    var maxW = W * 0.84;
    for (var i = 0; i < words.length; i++) {
      var test = line ? line + ' ' + words[i] : words[i];
      if (ctx.measureText(test).width > maxW && line) {
        lines.push(line); line = words[i];
      } else line = test;
    }
    if (line) lines.push(line);

    var lh = fs * 1.32;
    var baseY = H - Math.round(H * 0.055);
    var boxH = lines.length * lh + fs * 1.1;
    var boxY = baseY - boxH + fs * 0.4;

    ctx.fillStyle = 'rgba(0,0,0,0.62)';
    var pad = fs * 0.6;
    var maxLineW = 0;
    for (var li = 0; li < lines.length; li++) {
      maxLineW = Math.max(maxLineW, ctx.measureText(lines[li]).width);
    }
    var bw = Math.min(W * 0.9, maxLineW + pad * 2);
    ctx.beginPath();
    if (ctx.roundRect) ctx.roundRect(W/2 - bw/2, boxY, bw, boxH, 12);
    else ctx.rect(W/2 - bw/2, boxY, bw, boxH);
    ctx.fill();

    ctx.fillStyle = '#ffffff';
    if (speaker) {
      ctx.font = '700 ' + Math.round(fs * 0.72) + 'px Inter, sans-serif';
      ctx.fillStyle = '#67e8f9';
      ctx.fillText(speaker.toUpperCase(), W / 2, boxY - 4);
      ctx.fillStyle = '#ffffff';
      ctx.font = '700 ' + fs + 'px Inter, system-ui, sans-serif';
    }
    for (var j = 0; j < lines.length; j++) {
      ctx.fillText(lines[j], W / 2, boxY + fs * 0.9 + j * lh);
    }
    ctx.restore();
  }

  function drawSpeechBubble(ctx, W, H, charX, charTopY, text) {
    if (!text) return;
    var fs = Math.max(14, Math.round(W * 0.026));
    ctx.save();
    ctx.font = '600 ' + fs + 'px Inter, system-ui, sans-serif';
    var words = String(text).split(' ');
    var lines = [];
    var line = '';
    var maxW = W * 0.42;
    for (var i = 0; i < words.length; i++) {
      var test = line ? line + ' ' + words[i] : words[i];
      if (ctx.measureText(test).width > maxW && line) { lines.push(line); line = words[i]; }
      else line = test;
    }
    if (line) lines.push(line);
    var lh = fs * 1.25;
    var bw = 0;
    for (var k = 0; k < lines.length; k++) bw = Math.max(bw, ctx.measureText(lines[k]).width);
    var pad = 10;
    var boxW = Math.min(W * 0.58, bw + pad * 2);
    var boxH = lines.length * lh + pad * 1.6;
    var bx = clamp(charX - boxW / 2, 8, W - boxW - 8);
    var by = Math.max(8, charTopY - boxH - 14);

    ctx.fillStyle = 'rgba(255,255,255,0.95)';
    ctx.beginPath();
    if (ctx.roundRect) ctx.roundRect(bx, by, boxW, boxH, 12);
    else ctx.rect(bx, by, boxW, boxH);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(charX - 8, by + boxH);
    ctx.lineTo(charX, by + boxH + 10);
    ctx.lineTo(charX + 8, by + boxH);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = '#0f172a';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    for (var j = 0; j < lines.length; j++) {
      ctx.fillText(lines[j], bx + boxW / 2, by + pad * 0.8 + j * lh);
    }
    ctx.restore();
  }

  function drawScene(ctx, scene, localT, project, opts) {
    opts = opts || {};
    var W = ctx.canvas.width;
    var H = ctx.canvas.height;
    var cam = computeCamera(scene, localT, W, H);

    ctx.save();
    ctx.fillStyle = '#000000';
    ctx.fillRect(0, 0, W, H);

    // Transform kamera sinematik
    ctx.translate(W / 2 + cam.panX, H / 2 + cam.panY);
    ctx.rotate(cam.rot);
    ctx.scale(cam.zoom, cam.zoom);
    ctx.translate(-cam.focusX, -cam.focusY);

    // Overscan lingkungan agar tidak ada tepi hitam saat kamera bergerak
    ctx.save();
    ctx.translate(W / 2, H / 2);
    ctx.scale(1.24, 1.24);
    ctx.translate(-W / 2, -H / 2);

    if (window.RikoWorld && window.RikoWorld.drawEnvironment) {
      window.RikoWorld.drawEnvironment(ctx, W, H, localT, {
        location: scene.location || 'kota',
        time: scene.time || 'morning',
        weather: scene.weather || 'sunny',
        season: scene.season || 'tropis'
      });
    } else {
      ctx.fillStyle = '#111827';
      ctx.fillRect(0, 0, W, H);
    }
    ctx.restore();

    // Props (bentuk/objek tambahan)
    var props = scene.props || [];
    for (var pi = 0; pi < props.length; pi++) {
      var pr = props[pi];
      var pPos = evaluateKeyframes(pr, pr.keyframes, localT);
      if (pPos.opacity <= 0.01) continue;
      ctx.save();
      ctx.globalAlpha = pPos.opacity;
      var px = pPos.x / 100 * W;
      var py = pPos.y / 100 * H;
      var psize = pPos.size / 100 * H * 0.35;
      ctx.translate(px, py);
      ctx.rotate((pPos.rotation || 0) * Math.PI / 180);
      ctx.fillStyle = pr.color || '#f59e0b';
      if (pr.shape === 'circle') {
        ctx.beginPath(); ctx.arc(0, 0, psize / 2, 0, Math.PI * 2); ctx.fill();
      } else if (pr.shape === 'tree') {
        ctx.fillStyle = '#78350f'; ctx.fillRect(-psize*0.08, 0, psize*0.16, psize*0.6);
        ctx.fillStyle = '#15803d'; ctx.beginPath();
        ctx.arc(0, -psize*0.1, psize*0.45, 0, Math.PI*2); ctx.fill();
      } else if (pr.shape === 'house') {
        ctx.fillStyle = '#fef3c7'; ctx.fillRect(-psize*0.5, -psize*0.3, psize, psize*0.65);
        ctx.fillStyle = '#b91c1c'; ctx.beginPath();
        ctx.moveTo(-psize*0.6, -psize*0.3); ctx.lineTo(0, -psize*0.75);
        ctx.lineTo(psize*0.6, -psize*0.3); ctx.closePath(); ctx.fill();
      } else {
        ctx.fillRect(-psize / 2, -psize / 2, psize, psize * 0.7);
      }
      ctx.restore();
    }

    // Teks scene (motion graphic)
    var texts = scene.texts || [];
    for (var ti = 0; ti < texts.length; ti++) {
      var tx = texts[ti];
      var pos = evaluateKeyframes(tx, tx.keyframes, localT);
      if (pos.opacity <= 0.01) continue;
      ctx.save();
      ctx.globalAlpha = pos.opacity;
      ctx.translate(pos.x / 100 * W, pos.y / 100 * H);
      ctx.rotate((pos.rotation || 0) * Math.PI / 180);
      ctx.scale(pos.scale || 1, pos.scale || 1);
      var fs = Math.max(20, Math.round(W * 0.065 * (pos.size / 60)));
      ctx.font = '800 ' + fs + 'px Inter, system-ui, sans-serif';
      ctx.textAlign = tx.align || 'center';
      ctx.textBaseline = 'middle';
      ctx.lineWidth = Math.max(3, fs * 0.14);
      ctx.strokeStyle = 'rgba(0,0,0,0.65)';
      ctx.strokeText(tx.text || '', 0, 0);
      ctx.fillStyle = tx.color || '#ffffff';
      ctx.fillText(tx.text || '', 0, 0);
      ctx.restore();
    }

    // Karakter (urut y agar kedalaman natural)
    var chars = (scene.characters || []).slice();
    chars.sort(function (a, b) {
      var pa = evaluateKeyframes(a, a.keyframes, localT).y;
      var pb = evaluateKeyframes(b, b.keyframes, localT).y;
      return pa - pb;
    });

    var activeDialogue = null;
    var dlg = scene.dialogue;
    if (dlg && dlg.text && typeof dlg.start === 'number' && typeof dlg.end === 'number') {
      if (localT >= dlg.start && localT <= dlg.end) activeDialogue = dlg;
    }

    for (var ci = 0; ci < chars.length; ci++) {
      var inst = chars[ci];
      var def = resolveCharacterDef(project, inst.charId);
      var cpos = evaluateKeyframes(inst, inst.keyframes, localT);
      if (cpos.opacity <= 0.01) continue;

      var mouth = undefined;
      var poseName = cpos.pose || 'idle';
      var exprName = cpos.expression || 'neutral';

      var isSpeaker = activeDialogue && (activeDialogue.charInstanceId === inst.id || activeDialogue.speakerId === inst.charId || activeDialogue.speakerId === def.id);
      if (isSpeaker) {
        mouth = Math.abs(Math.sin(localT * 13));
        if (poseName === 'idle') poseName = 'talk';
      }

      var poseParams = window.computePoseParams ? window.computePoseParams(poseName, localT + ci * 0.37) : null;

      if (window.drawCharacter) {
        window.drawCharacter(ctx, {
          x: cpos.x,
          y: cpos.y,
          size: cpos.size,
          scale: cpos.scale,
          opacity: cpos.opacity,
          rotation: cpos.rotation,
          facing: cpos.facing,
          pose: poseName,
          poseParams: poseParams,
          expression: exprName,
          skin: def.skin,
          hair: def.hair,
          clothes: def.clothes,
          pants: def.pants,
          localT: localT + ci * 0.27,
          mouthOpen: mouth
        });
      }

      if (isSpeaker && activeDialogue.bubble !== false) {
        var topY = (cpos.y - cpos.size) / 100 * H;
        drawSpeechBubble(ctx, W, H, cpos.x / 100 * W, topY, activeDialogue.text);
      }
    }

    ctx.restore(); // restore camera

    // Subtitle & Narasi di layer layar (tidak ikut kamera)
    if (activeDialogue) {
      var spkDef = resolveCharacterDef(project, activeDialogue.speakerId);
      drawSubtitleBox(ctx, W, H, activeDialogue.text, activeDialogue.speakerName || spkDef.name);
    } else if (scene.narration && scene.narration.text) {
      if (localT >= (scene.narration.start || 0) && localT <= (scene.narration.end || scene.duration)) {
        drawSubtitleBox(ctx, W, H, scene.narration.text, 'Narasi');
      }
    }

    // Transisi fade in/out halus di tepi scene
    var trans = scene.transition || 'fade';
    if (trans === 'fade' && !opts.skipEdgeFade) {
      var fadeSpan = 0.28;
      if (localT < fadeSpan) {
        ctx.fillStyle = 'rgba(0,0,0,' + (1 - localT / fadeSpan).toFixed(3) + ')';
        ctx.fillRect(0, 0, W, H);
      } else if (localT > scene.duration - fadeSpan) {
        var a = (localT - (scene.duration - fadeSpan)) / fadeSpan;
        ctx.fillStyle = 'rgba(0,0,0,' + clamp(a, 0, 1).toFixed(3) + ')';
        ctx.fillRect(0, 0, W, H);
      }
    }

    // Watermark
    var showWm = opts.watermark !== undefined ? opts.watermark : true;
    if (showWm) {
      ctx.save();
      ctx.globalAlpha = 0.55;
      ctx.font = '700 ' + Math.round(W * 0.025) + 'px Inter, system-ui, sans-serif';
      ctx.fillStyle = '#ffffff';
      ctx.textAlign = 'right';
      ctx.textBaseline = 'bottom';
      ctx.fillText('RIKO AI STUDIO', W - 16, H - 14);
      ctx.restore();
    }
  }

  function renderProjectFrame(ctx, project, globalT, opts) {
    opts = opts || {};
    var W = ctx.canvas.width;
    var H = ctx.canvas.height;
    var found = findSceneAtTime(project, globalT);
    if (!found.scene) {
      ctx.fillStyle = '#000'; ctx.fillRect(0, 0, W, H);
      return;
    }

    // Transisi crossfade/slide dengan scene sebelumnya
    var scenes = project.scenes || [];
    var transition = found.scene.transition || 'fade';
    var transDur = 0.35;
    if (found.index > 0 && found.localT < transDur && (transition === 'fade' || transition === 'slide')) {
      if (!transCanvas) {
        transCanvas = document.createElement('canvas');
      }
      if (transCanvas.width !== W || transCanvas.height !== H) {
        transCanvas.width = W; transCanvas.height = H;
      }
      var tctx = transCanvas.getContext('2d');
      var prevScene = scenes[found.index - 1];
      drawScene(tctx, prevScene, prevScene.duration || 3, project, { watermark: false, skipEdgeFade: true });
      drawScene(ctx, found.scene, found.localT, project, opts);
      var p = clamp(found.localT / transDur, 0, 1);
      if (transition === 'fade') {
        ctx.save();
        ctx.globalAlpha = 1 - p;
        ctx.drawImage(transCanvas, 0, 0);
        ctx.restore();
      } else {
        var shift = Math.round(W * (1 - p));
        ctx.drawImage(transCanvas, -shift, 0);
      }
      return;
    }

    drawScene(ctx, found.scene, found.localT, project, opts);
  }

  // ====== Pembantu Audio / TTS Browser ======
  function speakText(text, lang) {
    try {
      if (!window.speechSynthesis) return;
      window.speechSynthesis.cancel();
      var u = new SpeechSynthesisUtterance(String(text || ''));
      u.lang = lang || 'id-ID';
      u.rate = 1;
      u.pitch = 1;
      window.speechSynthesis.speak(u);
    } catch (e) {}
  }

  function stopSpeak() {
    try { if (window.speechSynthesis) window.speechSynthesis.cancel(); } catch (e) {}
  }

  // ====== Parser JSON Naskah AI → Project Film ======
  function buildFilmPrompt(brief, style, durationTarget) {
    return 'Kamu adalah sutradara & penulis film animasi. Buat naskah film animasi pendek berdasarkan ide berikut.\n' +
      'Ide: ' + brief + '\n' +
      'Gaya visual: ' + (style || '2D Cartoon') + '\n' +
      'Durasi total kira-kira: ' + (durationTarget || 15) + ' detik.\n\n' +
      'Balas HANYA JSON valid tanpa markdown dengan struktur:\n' +
      '{\n' +
      '  "title": "Judul film",\n' +
      '  "characters": [\n' +
      '    { "id": "c1", "name": "Nama", "skin": "#fbbf24", "hair": "#111827", "clothes": "#3b82f6", "p
