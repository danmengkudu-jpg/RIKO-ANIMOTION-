// RIKO AI STUDIO ULTIMATE — character.js
// Character Studio + 2D Rigging + 10 Pose + Ekspresi + Lip-Sync

window.RIKO_POSES = ['idle','walk','run','wave','talk','jump','sit','point','cheer','scared'];

window.RIKO_POSE_LABELS = {
  idle: 'Diam',
  walk: 'Jalan',
  run: 'Lari',
  wave: 'Lambaian',
  talk: 'Bicara',
  jump: 'Lompat',
  sit: 'Duduk',
  point: 'Menunjuk',
  cheer: 'Sorak',
  scared: 'Takut'
};

window.RIKO_EXPRESSIONS = ['neutral','happy','sad','angry','surprised','scared'];

window.computePoseParams = function (pose, localT) {
  var t = localT || 0;
  var breath = Math.sin(t * 2.2) * 1.5;

  switch (pose) {
    case 'walk':
      return {
        bodyAngle: 2, bodyY: Math.abs(Math.sin(t * 8)) * -4,
        headAngle: Math.sin(t * 8) * 2,
        leftArmAngle: -Math.sin(t * 8) * 28, rightArmAngle: Math.sin(t * 8) * 28,
        leftLegAngle: Math.sin(t * 8) * 26, rightLegAngle: -Math.sin(t * 8) * 26,
        mouthOpen: 0.05, browY: 0
      };
    case 'run':
      return {
        bodyAngle: 6, bodyY: Math.abs(Math.sin(t * 13)) * -10,
        headAngle: Math.sin(t * 13) * 3,
        leftArmAngle: -Math.sin(t * 13) * 45, rightArmAngle: Math.sin(t * 13) * 45,
        leftLegAngle: Math.sin(t * 13) * 42, rightLegAngle: -Math.sin(t * 13) * 42,
        mouthOpen: 0.45, browY: -1
      };
    case 'wave':
      return {
        bodyAngle: 0, bodyY: breath * 0.5,
        headAngle: Math.sin(t * 3) * 4,
        leftArmAngle: 20, rightArmAngle: -145 + Math.sin(t * 10) * 22,
        leftLegAngle: 0, rightLegAngle: 0,
        mouthOpen: 0.45, browY: -2
      };
    case 'talk':
      return {
        bodyAngle: 0, bodyY: breath * 0.5,
        headAngle: Math.sin(t * 3.5) * 4,
        leftArmAngle: 22 + Math.sin(t * 4) * 8, rightArmAngle: -22 - Math.sin(t * 4) * 8,
        leftLegAngle: 0, rightLegAngle: 0,
        mouthOpen: Math.abs(Math.sin(t * 9)), browY: Math.sin(t * 2) * 1
      };
    case 'jump':
      return {
        bodyAngle: 0, bodyY: -Math.abs(Math.sin(t * 6)) * 22,
        headAngle: 0,
        leftArmAngle: -155, rightArmAngle: -155,
        leftLegAngle: -28, rightLegAngle: 28,
        mouthOpen: 0.7, browY: -3
      };
    case 'sit':
      return {
        bodyAngle: 0, bodyY: 16,
        headAngle: Math.sin(t * 2) * 2,
        leftArmAngle: 35, rightArmAngle: -35,
        leftLegAngle: 88, rightLegAngle: 88,
        mouthOpen: 0.05, browY: 0
      };
    case 'point':
      return {
        bodyAngle: 2, bodyY: breath * 0.4,
        headAngle: 0,
        leftArmAngle: 20, rightArmAngle: -102,
        leftLegAngle: 0, rightLegAngle: 0,
        mouthOpen: 0.25, browY: -2
      };
    case 'cheer':
      return {
        bodyAngle: 0, bodyY: Math.abs(Math.sin(t * 8)) * -6,
        headAngle: 0,
        leftArmAngle: -145 + Math.sin(t * 8) * 12,
        rightArmAngle: -145 - Math.sin(t * 8) * 12,
        leftLegAngle: 0, rightLegAngle: 0,
        mouthOpen: 0.8, browY: -3
      };
    case 'scared':
      return {
        bodyAngle: 0, bodyY: Math.sin(t * 25) * 1.5,
        headAngle: Math.sin(t * 25) * 1.5,
        leftArmAngle: -105, rightArmAngle: -105,
        leftLegAngle: -8, rightLegAngle: 8,
        mouthOpen: 1, browY: -4
      };
    default: // idle
      return {
        bodyAngle: 0, bodyY: breath * 0.6,
        headAngle: Math.sin(t * 2) * 1.5,
        leftArmAngle: 20 + Math.sin(t * 2) * 2,
        rightArmAngle: -20 - Math.sin(t * 2) * 2,
        leftLegAngle: 0, rightLegAngle: 0,
        mouthOpen: 0.05, browY: 0
      };
  }
};

window.drawCharacter = function (ctx, opts) {
  var W = ctx.canvas.width;
  var H = ctx.canvas.height;
  var cx = (opts.x / 100) * W;
  var feetY = (opts.y / 100) * H;
  var height = (opts.size / 100) * H;
  var facing = opts.facing === 'left' ? -1 : 1;
  var pose = opts.poseParams || computePoseParams(opts.pose || 'idle', opts.localT || 0);
  var expr = opts.expression || 'neutral';

  // Override mouth untuk lip-sync jika ada
  if (typeof opts.mouthOpen === 'number') {
    pose = Object.assign({}, pose, { mouthOpen: opts.mouthOpen });
  }

  var headR = height * 0.14;
  var bodyW = height * 0.22;
  var bodyH = height * 0.30;
  var legLen = height * 0.34;
  var armLen = height * 0.29;
  var limbW = height * 0.065;

  ctx.save();
  ctx.globalAlpha *= (opts.opacity !== undefined ? opts.opacity : 1);
  ctx.translate(cx, feetY);
  ctx.scale(facing * (opts.scale || 1), opts.scale || 1);
  ctx.rotate((opts.rotation || 0) * Math.PI / 180);

  var skin = opts.skin || '#fbbf24';
  var clothes = opts.clothes || '#3b82f6';
  var pants = opts.pants || '#1e40af';
  var hair = opts.hair || '#111827';

  // Bayangan di lantai
  ctx.save();
  ctx.globalAlpha *= 0.25;
  ctx.fillStyle = '#000000';
  ctx.beginPath();
  ctx.ellipse(0, 4, bodyW * 0.9, height * 0.035, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  ctx.translate(0, pose.bodyY || 0);

  var hipY = -legLen;

  // Kaki kiri
  ctx.save();
  ctx.translate(-bodyW * 0.24, hipY);
  ctx.rotate(((pose.leftLegAngle || 0) + 90) * Math.PI / 180);
  ctx.fillStyle = pants;
  ctx.beginPath();
  if (ctx.roundRect) ctx.roundRect(-limbW/2, -legLen, limbW, legLen, limbW*0.4);
  else ctx.rect(-limbW/2, -legLen, limbW, legLen);
  ctx.fill();
  // Sepatu
  ctx.fillStyle = '#111827';
  ctx.fillRect(-limbW/2, -legLen - limbW*0.3, limbW*1.2, limbW*0.5);
  ctx.restore();

  // Kaki kanan
  ctx.save();
  ctx.translate(bodyW * 0.24, hipY);
  ctx.rotate(((pose.rightLegAngle || 0) + 90) * Math.PI / 180);
  ctx.fillStyle = pants;
  ctx.beginPath();
  if (ctx.roundRect) ctx.roundRect(-limbW/2, -legLen, limbW, legLen, limbW*0.4);
  else ctx.rect(-limbW/2, -legLen, limbW, legLen);
  ctx.fill();
  ctx.fillStyle = '#111827';
  ctx.fillRect(-limbW/2, -legLen - limbW*0.3, limbW*1.2, limbW*0.5);
  ctx.restore();

  // Badan
  var shoulderY = -legLen - bodyH;
  ctx.fillStyle = clothes;
  ctx.beginPath();
  if (ctx.roundRect) ctx.roundRect(-bodyW/2, shoulderY, bodyW, bodyH, bodyW*0.25);
  else ctx.rect(-bodyW/2, shoulderY, bodyW, bodyH);
  ctx.fill();

  // Lengan kiri
  ctx.save();
  ctx.translate(-bodyW/2 - limbW*0.2, shoulderY + bodyH*0.15);
  ctx.rotate(((pose.leftArmAngle || 0) + 90) * Math.PI / 180);
  ctx.fillStyle = clothes;
  ctx.beginPath();
  if (ctx.roundRect) ctx.roundRect(-limbW/2, -armLen*0.45, limbW, armLen*0.45, limbW*0.4);
  else ctx.rect(-limbW/2, -armLen*0.45, limbW, armLen*0.45);
  ctx.fill();
  ctx.fillStyle = skin;
  ctx.beginPath();
  ctx.arc(0, -armLen*0.55, limbW*0.55, 0, Math.PI*2);
  ctx.fill();
  ctx.restore();

  // Lengan kanan
  ctx.save();
  ctx.translate(bodyW/2 + limbW*0.2, shoulderY + bodyH*0.15);
  ctx.rotate(((pose.rightArmAngle || 0) + 90) * Math.PI / 180);
  ctx.fillStyle = clothes;
  ctx.beginPath();
  if (ctx.roundRect) ctx.roundRect(-limbW/2, -armLen*0.45, limbW, armLen*0.45, limbW*0.4);
  else ctx.rect(-limbW/2, -armLen*0.45, limbW, armLen*0.45);
  ctx.fill();
  ctx.fillStyle = skin;
  ctx.beginPath();
  ctx.arc(0, -armLen*0.55, limbW*0.55, 0, Math.PI*2);
  ctx.fill();
  ctx.restore();

  // Kepala
  var headCenterY = shoulderY - headR * 0.85;
  ctx.save();
  ctx.translate(0, headCenterY);
  ctx.rotate(((pose.headAngle || 0) + (pose.bodyAngle || 0)) * Math.PI / 180);

  // Leher
  ctx.fillStyle = skin;
  ctx.fillRect(-limbW*0.5, headR*0.7, limbW, headR*0.5);

  // Wajah
  ctx.fillStyle = skin;
  ctx.beginPath();
  ctx.arc(0, 0, headR, 0, Math.PI * 2);
  ctx.fill();

  // Rambut
  ctx.fillStyle = hair;
  ctx.beginPath();
  ctx.arc(0, -headR*0.15, headR*1.02, Math.PI*1.05, Math.PI*1.95);
  ctx.fill();

  // Alis berdasarkan ekspresi
  var browTilt = 0;
  if (expr === 'angry') browTilt = 0.35;
  else if (expr === 'sad' || expr === 'scared') browTilt = -0.3;
  else if (expr === 'surprised') browTilt = -0.4;

  var browY = -headR * 0.32 + (pose.browY || 0) * 1.5;
  ctx.strokeStyle = hair;
  ctx.lineWidth = Math.max(2, headR * 0.08);
  ctx.beginPath();
  ctx.moveTo(-headR*0.55, browY - browTilt*headR*0.2);
  ctx.lineTo(-headR*0.15, browY + browTilt*headR*0.2);
  ctx.moveTo(headR*0.55, browY - browTilt*headR*0.2);
  ctx.lineTo(headR*0.15, browY + browTilt*headR*0.2);
  ctx.stroke();

  // Mata
  var eyeX = headR * 0.32;
  var eyeY = -headR * 0.05;
  var eyeR = headR * (expr === 'surprised' || expr === 'scared' ? 0.20 : 0.15);

  // Kedip otomatis tiap ~4 detik
  var blink = (Math.sin((opts.localT || 0) * 1.5) > 0.985) ? 0.15 : 1;
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.ellipse(-eyeX, eyeY, eyeR, eyeR * blink, 0, 0, Math.PI * 2);
  ctx.ellipse(eyeX, eyeY, eyeR, eyeR * blink, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#000000';
  ctx.beginPath();
  ctx.arc(-eyeX, eyeY, eyeR * 0.5, 0, Math.PI * 2);
  ctx.arc(eyeX, eyeY, eyeR * 0.5, 0, Math.PI * 2);
  ctx.fill();

  // Mulut
  var mouthOpen = pose.mouthOpen || 0;
  var mouthY = headR * 0.42;
  if (mouthOpen > 0.1) {
    ctx.fillStyle = '#7f1d1d';
    ctx.beginPath();
    ctx.ellipse(0, mouthY, headR*0.26, headR*0.24*mouthOpen, 0, 0, Math.PI*2);
    ctx.fill();
  } else if (expr === 'happy') {
    ctx.strokeStyle = '#7f1d1d';
    ctx.lineWidth = headR * 0.1;
    ctx.beginPath();
    ctx.arc(0, mouthY - headR*0.1, headR*0.3, 0.15*Math.PI, 0.85*Math.PI);
    ctx.stroke();
  } else if (expr === 'sad' || expr === 'angry') {
    ctx.strokeStyle = '#7f1d1d';
    ctx.lineWidth = headR * 0.1;
    ctx.beginPath();
    ctx.arc(0, mouthY + headR*0.15, headR*0.3, 1.15*Math.PI, 1.85*Math.PI);
    ctx.stroke();
  } else {
    ctx.strokeStyle = '#7f1d1d';
    ctx.lineWidth = headR * 0.1;
    ctx.beginPath();
    ctx.moveTo(-headR*0.25, mouthY);
    ctx.quadraticCurveTo(0, mouthY + headR*0.1, headR*0.25, mouthY);
    ctx.stroke();
  }

  ctx.restore();
  ctx.restore();
};
