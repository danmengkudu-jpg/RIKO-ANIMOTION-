// RIKO AI STUDIO ULTIMATE — world.js
// World Builder + Time of Day + Weather + Season Engine

window.RIKO_LOCATIONS = [
  { id: 'ruang_tamu', label: 'Ruang Tamu' },
  { id: 'kamar', label: 'Kamar' },
  { id: 'dapur', label: 'Dapur' },
  { id: 'sekolah', label: 'Sekolah' },
  { id: 'kota', label: 'Kota' },
  { id: 'desa', label: 'Desa' },
  { id: 'taman', label: 'Taman' },
  { id: 'hutan', label: 'Hutan' },
  { id: 'pantai', label: 'Pantai' },
  { id: 'gunung', label: 'Gunung' },
  { id: 'luar_angkasa', label: 'Luar Angkasa' },
  { id: 'studio', label: 'Studio' }
];

window.RIKO_TIMES = [
  { id: 'dawn', label: 'Fajar' },
  { id: 'morning', label: 'Pagi' },
  { id: 'noon', label: 'Siang' },
  { id: 'afternoon', label: 'Sore' },
  { id: 'sunset', label: 'Senja' },
  { id: 'night', label: 'Malam' },
  { id: 'midnight', label: 'Tengah Malam' }
];

window.RIKO_WEATHERS = [
  { id: 'sunny', label: 'Cerah' },
  { id: 'cloudy', label: 'Berawan' },
  { id: 'rain', label: 'Hujan' },
  { id: 'storm', label: 'Badai Petir' },
  { id: 'fog', label: 'Kabut' },
  { id: 'snow', label: 'Salju' },
  { id: 'windy', label: 'Berangin' }
];

window.RIKO_SEASONS = [
  { id: 'tropis', label: 'Tropis' },
  { id: 'spring', label: 'Semi' },
  { id: 'summer', label: 'Panas' },
  { id: 'autumn', label: 'Gugur' },
  { id: 'winter', label: 'Dingin' }
];

window.RikoWorld = (function () {

  function getSkyColors(time, weather) {
    var sky = {
      dawn:      ['#1e1b4b', '#f97316', '#fde68a'],
      morning:   ['#38bdf8', '#bae6fd', '#fef9c3'],
      noon:      ['#0284c7', '#7dd3fc', '#e0f2fe'],
      afternoon: ['#0369a1', '#60a5fa', '#fde68a'],
      sunset:    ['#4c1d95', '#f43f5e', '#fb923c'],
      night:     ['#020617', '#0f172a', '#1e293b'],
      midnight:  ['#000000', '#020617', '#0f172a']
    }[time] || ['#0f172a', '#1e293b', '#334155'];

    if (weather === 'storm') return ['#0f172a', '#1e293b', '#334155'];
    if (weather === 'rain' || weather === 'cloudy' || weather === 'fog') {
      if (time === 'night' || time === 'midnight') return ['#020617', '#111827', '#1f2937'];
      return ['#475569', '#64748b', '#94a3b8'];
    }
    return sky;
  }

  function drawSky(ctx, W, H, time, weather) {
    var c = getSkyColors(time, weather);
    var g = ctx.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, c[0]);
    g.addColorStop(0.55, c[1]);
    g.addColorStop(1, c[2]);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);
  }

  function drawStars(ctx, W, H, tSec) {
    ctx.save();
    for (var i = 0; i < 60; i++) {
      var x = ((i * 137.5) % W);
      var y = ((i * 91.7) % (H * 0.45));
      var a = 0.4 + 0.5 * Math.abs(Math.sin(tSec * 0.8 + i));
      ctx.globalAlpha = a;
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(x, y, 2, 2);
    }
    ctx.restore();
  }

  function drawSunMoon(ctx, W, H, time) {
    var r = Math.min(W, H) * 0.07;
    ctx.save();
    if (time === 'night' || time === 'midnight') {
      ctx.fillStyle = '#e2e8f0';
      ctx.beginPath(); ctx.arc(W * 0.78, H * 0.16, r, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#0f172a';
      ctx.beginPath(); ctx.arc(W * 0.78 - r * 0.35, H * 0.16 - r * 0.2, r, 0, Math.PI * 2); ctx.fill();
    } else if (time === 'sunrise' || time === 'dawn' || time === 'sunset') {
      ctx.fillStyle = time === 'sunset' ? '#fb923c' : '#fde68a';
      ctx.beginPath(); ctx.arc(W * 0.28, H * 0.32, r * 1.3, 0, Math.PI * 2); ctx.fill();
    } else {
      ctx.fillStyle = '#fef08a';
      ctx.beginPath(); ctx.arc(W * 0.75, H * 0.14, r, 0, Math.PI * 2); ctx.fill();
    }
    ctx.restore();
  }

  function drawOutdoorTerrain(ctx, W, H, loc, time) {
    var night = (time === 'night' || time === 'midnight');
    var g1 = night ? '#0f172a' : (loc === 'gunung' ? '#334155' : loc === 'pantai' ? '#0369a1' : '#15803d');

    if (loc === 'pantai') {
      ctx.fillStyle = night ? '#0f172a' : '#0284c7';
      ctx.fillRect(0, H * 0.58, W, H * 0.42);
      ctx.fillStyle = night ? '#334155' : '#fde68a';
      ctx.fillRect(0, H * 0.65, W, H * 0.35);
    } else if (loc === 'kota') {
      ctx.fillStyle = night ? '#0b1120' : '#475569';
      for (var i = 0; i < 7; i++) {
        var bw = W / 9;
        var bh = H * (0.18 + ((i * 37) % 25) / 100);
        var bx = i * (W / 7);
        ctx.fillRect(bx, H * 0.72 - bh, bw, bh);
        ctx.fillStyle = night ? '#fde047' : '#cbd5e1';
        for (var wy = 0; wy < 4; wy++) {
          for (var wx = 0; wx < 2; wx++) {
            ctx.fillRect(bx + bw * 0.2 + wx * bw * 0.35, H * 0.72 - bh + 10 + wy * 14, bw * 0.18, 8);
          }
        }
        ctx.fillStyle = night ? '#0b1120' : '#475569';
      }
      ctx.fillStyle = '#1f2937';
      ctx.fillRect(0, H * 0.72, W, H * 0.28);
    } else if (loc === 'gunung') {
      ctx.fillStyle = night ? '#1e293b' : '#475569';
      ctx.beginPath();
      ctx.moveTo(0, H * 0.72);
      ctx.lineTo(W * 0.28, H * 0.32);
      ctx.lineTo(W * 0.55, H * 0.62);
      ctx.lineTo(W * 0.78, H * 0.28);
      ctx.lineTo(W, H * 0.72);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = night ? '#0f172a' : '#166534';
      ctx.fillRect(0, H * 0.72, W, H * 0.28);
    } else if (loc === 'hutan') {
      ctx.fillStyle = night ? '#052e16' : '#166534';
      ctx.fillRect(0, H * 0.68, W, H * 0.32);
      for (var t = 0; t < 8; t++) {
        var tx = W * (0.08 + t * 0.12);
        ctx.fillStyle = '#422006';
        ctx.fillRect(tx, H * 0.48, W * 0.035, H * 0.24);
        ctx.fillStyle = night ? '#064e3b' : '#22c55e';
        ctx.beginPath();
        ctx.arc(tx + W * 0.017, H * 0.44, W * 0.065, 0, Math.PI * 2);
        ctx.fill();
      }
    } else {
      ctx.fillStyle = night ? '#052e16' : '#16a34a';
      ctx.fillRect(0, H * 0.68, W, H * 0.32);
      ctx.fillStyle = g1;
      ctx.fillRect(0, H * 0.68, W, H * 0.05);
      if (loc === 'desa') {
        for (var h = 0; h < 3; h++) {
          var hx = W * (0.15 + h * 0.28);
          ctx.fillStyle = night ? '#3f3f46' : '#fef3c7';
          ctx.fillRect(hx, H * 0.52, W * 0.18, H * 0.18);
          ctx.fillStyle = '#b91c1c';
          ctx.beginPath();
          ctx.moveTo(hx - 6, H * 0.52);
          ctx.lineTo(hx + W * 0.09, H * 0.42);
          ctx.lineTo(hx + W * 0.18 + 6, H * 0.52);
          ctx.closePath();
          ctx.fill();
        }
      }
    }
  }

  function drawIndoor(ctx, W, H, loc, time) {
    var night = (time === 'night' || time === 'midnight');
    var wall = night ? '#1e293b' : (loc === 'kamar' ? '#334155' : loc === 'dapur' ? '#44403c' : '#3f3f46');
    var floor = night ? '#0f172a' : '#78350f';

    ctx.fillStyle = wall;
    ctx.fillRect(0, 0, W, H * 0.72);
    ctx.fillStyle = floor;
    ctx.fillRect(0, H * 0.72, W, H * 0.28);

    var wx = W * 0.58, wy = H * 0.18, ww = W * 0.30, wh = H * 0.32;
    ctx.fillStyle = night ? '#020617' : '#bae6fd';
    ctx.fillRect(wx, wy, ww, wh);
    if (night) {
      ctx.fillStyle = '#fef08a';
      ctx.beginPath(); ctx.arc(wx + ww * 0.7, wy + wh * 0.3, 10, 0, Math.PI * 2); ctx.fill();
    }
    ctx.strokeStyle = '#78350f';
    ctx.lineWidth = 6;
    ctx.strokeRect(wx, wy, ww, wh);
    ctx.beginPath(); ctx.moveTo(wx + ww / 2, wy); ctx.lineTo(wx + ww / 2, wy + wh);
    ctx.moveTo(wx, wy + wh / 2); ctx.lineTo(wx + ww, wy + wh / 2); ctx.stroke();

    if (loc === 'dapur') {
      ctx.fillStyle = '#a16207';
      ctx.fillRect(W * 0.08, H * 0.55, W * 0.35, H * 0.17);
      ctx.fillStyle = '#e5e7eb';
      ctx.fillRect(W * 0.10, H * 0.50, W * 0.12, H * 0.05);
    } else if (loc === 'kamar') {
      ctx.fillStyle = '#1d4ed8';
      ctx.fillRect(W * 0.06, H * 0.60, W * 0.34, H * 0.20);
      ctx.fillStyle = '#f8fafc';
      ctx.fillRect(W * 0.06, H * 0.58, W * 0.14, H * 0.06);
    } else if (loc === 'sekolah') {
      ctx.fillStyle = '#065f46';
      ctx.fillRect(W * 0.08, H * 0.24, W * 0.28, H * 0.26);
    } else {
      ctx.fillStyle = '#7c2d12';
      ctx.fillRect(W * 0.08, H * 0.60, W * 0.36, H * 0.18);
      ctx.fillStyle = '#9a3412';
      ctx.fillRect(W * 0.10, H * 0.56, W * 0.32, H * 0.07);
    }
  }

  function drawWeather(ctx, W, H, weather, tSec) {
    if (weather === 'cloudy' || weather === 'rain' || weather === 'storm') {
      ctx.save();
      ctx.fillStyle = weather === 'storm' ? 'rgba(15,23,42,0.85)' : 'rgba(148,163,184,0.65)';
      for (var i = 0; i < 5; i++) {
        var cx = ((i * W / 4 + tSec * 12) % (W + 160)) - 80;
        var cy = H * 0.12 + (i % 2) * H * 0.06;
        ctx.beginPath();
        ctx.ellipse(cx, cy, W * 0.14, H * 0.045, 0, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    if (weather === 'rain' || weather === 'storm') {
      ctx.save();
      ctx.strokeStyle = 'rgba(191,219,254,0.7)';
      ctx.lineWidth = 2;
      for (var r = 0; r < 80; r++) {
        var rx = ((r * 73) % W);
        var speed = 700 + (r % 5) * 120;
        var ry = ((tSec * speed + r * 97) % (H + 80)) - 40;
        ctx.beginPath();
        ctx.moveTo(rx, ry);
        ctx.lineTo(rx - 8, ry + 22);
        ctx.stroke();
      }
      ctx.restore();

      if (weather === 'storm') {
        var flash = Math.sin(tSec * 7) > 0.96 ? 1 : 0;
        if (flash) {
          ctx.fillStyle = 'rgba(255,255,255,0.45)';
          ctx.fillRect(0, 0, W, H);
        }
      }
    }

    if (weather === 'snow') {
      ctx.save();
      ctx.fillStyle = 'rgba(255,255,255,0.9)';
      for (var s = 0; s < 70; s++) {
        var sx = ((s * 53 + Math.sin(tSec + s) * 20) % W + W) % W;
        var sy = ((tSec * 90 + s * 61) % (H + 20)) - 10;
        ctx.beginPath();
        ctx.arc(sx, sy, 2 + (s % 3), 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    if (weather === 'fog') {
      ctx.save();
      ctx.fillStyle = 'rgba(226,232,240,0.28)';
      ctx.fillRect(0, H * 0.45, W, H * 0.55);
      ctx.fillStyle = 'rgba(226,232,240,0.18)';
      ctx.fillRect(0, H * 0.30, W, H * 0.25);
      ctx.restore();
    }

    if (weather === 'windy') {
      ctx.save();
      ctx.strokeStyle = 'rgba(255,255,255,0.35)';
      ctx.lineWidth = 2;
      for (var w = 0; w < 6; w++) {
        var wy2 = H * (0.25 + w * 0.09) + Math.sin(tSec * 3 + w) * 8;
        ctx.beginPath();
        ctx.moveTo(W * 0.1, wy2);
        ctx.quadraticCurveTo(W * 0.5, wy2 - 12, W * 0.9, wy2);
        ctx.stroke();
      }
      ctx.restore();
    }
  }

  function drawEnvironment(ctx, W, H, tSec, cfg) {
    cfg = cfg || {};
    var loc = cfg.location || 'kota';
    var time = cfg.time || 'morning';
    var weather = cfg.weather || 'sunny';

    var isIndoor = (loc === 'ruang_tamu' || loc === 'kamar' || loc === 'dapur' || loc === 'sekolah' || loc === 'studio');
    var night = (time === 'night' || time === 'midnight');

    if (loc === 'luar_angkasa') {
      ctx.fillStyle = '#020617';
      ctx.fillRect(0, 0, W, H);
      drawStars(ctx, W, H, tSec);
      ctx.fillStyle = '#38bdf8';
      ctx.beginPath(); ctx.arc(W * 0.5, H * 0.72, W * 0.35, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#0ea5e9';
      ctx.beginPath(); ctx.arc(W * 0.5, H * 0.72, W * 0.32, 0, Math.PI * 2); ctx.fill();
    } else if (isIndoor) {
      drawIndoor(ctx, W, H, loc, time);
    } else {
      drawSky(ctx, W, H, time, weather);
      if (night) drawStars(ctx, W, H, tSec);
      if (weather !== 'storm' && weather !== 'rain') drawSunMoon(ctx, W, H, time);
      drawOutdoorTerrain(ctx, W, H, loc, time);
    }

    drawWeather(ctx, W, H, weather, tSec);

    ctx.save();
    var vg = ctx.createRadialGradient(W/2, H/2, Math.min(W,H)*0.35, W/2, H/2, Math.max(W,H)*0.75);
    vg.addColorStop(0, 'rgba(0,0,0,0)');
    vg.addColorStop(1, 'rgba(0,0,0,0.35)');
    ctx.fillStyle = vg;
    ctx.fillRect(0, 0, W, H);
    ctx.restore();
  }

  return { drawEnvironment: drawEnvironment };
})();
