/* Ordet i örat — viskleken för barn 4–7 år.
 *
 * Kotten viskar en liten ramsa till första vännen. Vännen viskar vidare, och
 * för varje led byts en sak ut i ramsan. Till slut får barnet höra den sista
 * versionen och ska peka på vilken sak som är ny — den som inte fanns med när
 * Kotten viskade. Sedan får barnet höra vad Kotten egentligen sa.
 *
 * Ingen förlust: fel tryck vickar bara kortet och rundan fortsätter; efter två
 * försök lyser den nya saken. Fyra rundor, sedan fest.
 */
(function () {
  'use strict';

  var c = document.getElementById('c');
  var ctx = c.getContext('2d');
  var W = 1024, H = 768, DPR = 1;
  window.__errs = [];
  window.onerror = function (m) { window.__errs.push(String(m)); };

  var F = {
    himmel: '#f6e7c8', himmel2: '#fbf3df', sol: '#ffe08a',
    gras: '#a7cf74', grasD: '#7fb256', grasL: '#c4e49a',
    trad: '#8a6236', tradL: '#a87b47',
    kort: '#fffaf0', kortKant: '#d8bd93', kortSkugga: 'rgba(110,80,40,0.16)',
    ink: '#43382a', inkL: '#7a6a52',
    guld: '#ffce4a', guldK: '#d9a22a', vit: '#fffdf6'
  };

  /* ---------------- ljud ---------------- */
  var aktx = null;
  function ac() {
    if (!aktx) {
      var T = window.AudioContext || window.webkitAudioContext;
      if (!T) return null;
      try { aktx = new T(); } catch (e) { return null; }
    }
    if (aktx.state === 'suspended') aktx.resume().catch(function () {});
    return aktx;
  }
  function ton(f, dur, vol, typ, till) {
    if (window.__tyst) return;
    var a = ac(); if (!a) return;
    var o = a.createOscillator(), g = a.createGain();
    o.type = typ || 'sine';
    o.frequency.setValueAtTime(f, a.currentTime);
    if (till) o.frequency.exponentialRampToValueAtTime(Math.max(30, till), a.currentTime + dur);
    g.gain.setValueAtTime(0.0001, a.currentTime);
    g.gain.exponentialRampToValueAtTime(vol || 0.2, a.currentTime + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, a.currentTime + dur);
    o.connect(g); g.connect(a.destination);
    o.start(); o.stop(a.currentTime + dur + 0.02);
  }
  function brus(dur, vol, frekvens) {
    if (window.__tyst) return;
    var a = ac(); if (!a) return;
    var n = Math.max(1, Math.floor(a.sampleRate * dur));
    var buf = a.createBuffer(1, n, a.sampleRate);
    var d = buf.getChannelData(0);
    for (var i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n);
    var src = a.createBufferSource(); src.buffer = buf;
    var f = a.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = frekvens || 1400; f.Q.value = 0.9;
    var g = a.createGain(); g.gain.value = vol || 0.12;
    src.connect(f); f.connect(g); g.connect(a.destination);
    src.start();
  }
  function ljudVisk() { brus(0.34, 0.10, 2400); ton(520, 0.20, 0.05, 'sine', 760); }
  function ljudVand() { ton(480, 0.10, 0.14, 'triangle', 640); brus(0.06, 0.04, 2000); }
  function ljudRatt() { ton(660, 0.13, 0.20, 'triangle'); setTimeout(function () { ton(990, 0.20, 0.18, 'triangle'); }, 110); }
  function ljudFel() { ton(300, 0.16, 0.13, 'sine', 220); }
  function ljudStjarna(n) {
    var skala = [523, 587, 659, 784, 880];
    ton(skala[Math.min(4, n)] || 660, 0.24, 0.16, 'triangle');
    setTimeout(function () { ton((skala[Math.min(4, n)] || 660) * 1.5, 0.20, 0.10, 'sine'); }, 90);
  }
  function ljudFest() {
    var skala = [523, 659, 784, 1047, 1319];
    skala.forEach(function (f, i) { setTimeout(function () { ton(f, 0.30, 0.16, 'triangle'); }, i * 130); });
  }

  /* ---------------- röst ---------------- */
  var texten = '', textTid = 9;
  /* Bara det barnet just gjorde får avbryta en replik (iTryck); allt annat – nästa
     led i viskningen, frågan, vad Kotten sa – väntar i kö tills repliken är klar. */
  var iTryck = false;
  function say(t) {
    texten = t; textTid = 0;
    if (window.__tyst) return false;   /* ljudet av: texten syns ändå */
    if (iTryck && window.__rost) return window.__rost(t);   // röst från Shipholm
    if (window.__rostEfter) return window.__rostEfter(t);
    return false;
  }
  function somTryck(fn) {
    return function (e) { iTryck = true; try { fn(e); } finally { iTryck = false; } };
  }

  /* ---------------- Skolappars kodsnutt (klassläget) ---------------- */
  function sk(namn, varde) {
    try { if (window.skolappar && window.skolappar.event) window.skolappar.event(namn, varde); } catch (e) {}
  }

  /* ---------------- ljud av och på ---------------- */
  var ljudknapp = document.getElementById('ljudknapp');
  window.__tyst = false;
  function visaLjud() {
    if (!ljudknapp) return;
    ljudknapp.classList.toggle('av', !!window.__tyst);
    ljudknapp.setAttribute('aria-pressed', window.__tyst ? 'true' : 'false');
    ljudknapp.setAttribute('aria-label', window.__tyst ? 'Sätt på ljudet' : 'Stäng av ljudet');
  }
  if (ljudknapp) {
    ljudknapp.addEventListener('click', function () {
      window.__tyst = !window.__tyst;
      if (window.__tyst) {
        if (window.__rostStopp) window.__rostStopp();
        sk('sound_off');
      }
      visaLjud();
    });
    visaLjud();
  }

  var T = {
    intro: 'Ordet i örat',
    borja: 'Kotten viskar till sina vänner.',
    fraga: 'Vilken sak är ny?',
    ratt: 'Ja! Den var ny!',
    fel: 'Nej, den var med från början.',
    hint: 'Titta, den här är ny.',
    kottenSa: 'Så sa Kotten:',
    fest: 'Fest! Alla hittade!'
  };

  /* ---------------- sakerna ---------------- */
  var SAKER = {
    katt:   { namn: 'katten',  mening: 'katten' },
    hatt:   { namn: 'hatten',  mening: 'hatten' },
    boll:   { namn: 'bollen',  mening: 'bollen' },
    stol:   { namn: 'stolen',  mening: 'stolen' },
    mus:    { namn: 'musen',   mening: 'musen' },
    hus:    { namn: 'huset',   mening: 'huset' },
    klocka: { namn: 'klockan', mening: 'klockan' },
    docka:  { namn: 'dockan',  mening: 'dockan' }
  };

  var RUNDOR = [
    { orig: ['katt', 'hatt', 'boll'], byte: 2, byteSteg: 1, ny: 'stol', visk: 2,
      sa: 'Katten, hatten och bollen.', saNy: 'Katten, hatten och stolen.' },
    { orig: ['mus', 'hus', 'klocka'], byte: 2, byteSteg: 2, ny: 'docka', visk: 3,
      sa: 'Musen, huset och klockan.', saNy: 'Musen, huset och dockan.' },
    { orig: ['katt', 'boll', 'mus', 'hus'], byte: 1, byteSteg: 2, ny: 'stol', visk: 4,
      sa: 'Katten, bollen, musen och huset.', saNy: 'Katten, stolen, musen och huset.' },
    { orig: ['hatt', 'klocka', 'mus', 'boll'], byte: 1, byteSteg: 2, ny: 'docka', visk: 4,
      sa: 'Hatten, klockan, musen och bollen.', saNy: 'Hatten, dockan, musen och bollen.' }
  ];

  var KEDJA = ['kotten', 'hare', 'rav', 'uggla', 'igelkott'];

  var G = {
    fas: 'intro', tid: 0, fasT: 0, lvl: 0, stj: 0, forsok: 0,
    kort: [], nyIdx: 0, viskSteg: 0, viskKlar: false, hint: false,
    skak: [0, 0, 0, 0], glad: 0, festT: 0, partiklar: [], saKlar: false,
    tryck: null
  };
  var L = {};

  function layout() {
    var land = W > H * 1.02;
    L.land = land;
    var n = Math.max(1, G.kort.length || 3);
    L.topBar = Math.max(66, H * (land ? 0.13 : 0.11));
    L.hs = Math.min(W / (5 * (land ? 1.78 : 1.3)), H * (land ? 0.155 : 0.135));
    L.kedjeBas = H * (land ? 0.415 : 0.355);
    L.kedjeN = Math.min(5, G.kort.length ? RUNDOR[G.lvl].visk + 1 : 3);
    L.cs = Math.min((W * 0.88) / n - 14, H * (land ? 0.30 : 0.28), W * 0.26);
    L.cs = Math.max(70, L.cs);
    L.kortY = H * (land ? 0.655 : 0.615);
    L.gap = Math.min(28, W * 0.03);
    L.ground = H * 0.885;
    L.fs = Math.max(15, Math.min(W * 0.042, H * 0.042, 27));
    L.stjR = Math.max(9, Math.min(W, H) * 0.019);
    L.stjY = Math.max(26, H * 0.048);
    L.stjX = W - 18 - L.stjR;
    /* ljudknappen (index.html) står under stjärnorna, i högra hörnet */
    if (ljudknapp) ljudknapp.style.top = Math.round(L.stjY + L.stjR + 10) + 'px';
    L.pillY = L.topBar * 0.52;
  }

  function kortX(i) {
    var n = G.kort.length;
    var tot = n * L.cs + (n - 1) * L.gap;
    return W / 2 - tot / 2 + L.cs / 2 + i * (L.cs + L.gap);
  }

  function kedjeX(i, n) {
    var m = 20 + L.hs * 0.55;
    if (n <= 1) return W / 2;
    return m + (W - 2 * m) * i / (n - 1);
  }

  /* ---------------- rita saker ---------------- */
  function rr(x, y, w, h, r, col) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
    ctx.fillStyle = col; ctx.fill();
  }
  function ell(x, y, rx, ry, col) { ctx.beginPath(); ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2); ctx.fillStyle = col; ctx.fill(); }
  function tri(a, b, d, col) { ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); ctx.lineTo(d[0], d[1]); ctx.closePath(); ctx.fillStyle = col; ctx.fill(); }

  function drawSak(id, x, y, s) {
    var u = s / 100;
    ctx.save();
    ctx.lineJoin = 'round'; ctx.lineCap = 'round';
    if (id === 'katt') {
      tri([x - 30 * u, y - 8 * u], [x - 26 * u, y - 44 * u], [x - 4 * u, y - 24 * u], '#d99a55');
      tri([x + 30 * u, y - 8 * u], [x + 26 * u, y - 44 * u], [x + 4 * u, y - 24 * u], '#d99a55');
      tri([x - 24 * u, y - 15 * u], [x - 22 * u, y - 36 * u], [x - 10 * u, y - 24 * u], '#f0b9b0');
      tri([x + 24 * u, y - 15 * u], [x + 22 * u, y - 36 * u], [x + 10 * u, y - 24 * u], '#f0b9b0');
      ell(x, y + 6 * u, 33 * u, 29 * u, '#e2a45f');
      ell(x, y + 18 * u, 20 * u, 13 * u, '#f7d9b4');
      ell(x - 12 * u, y - 2 * u, 5.2 * u, 6 * u, '#3d3529');
      ell(x + 12 * u, y - 2 * u, 5.2 * u, 6 * u, '#3d3529');
      ell(x - 13 * u, y - 4 * u, 1.8 * u, 2 * u, '#fff');
      ell(x + 11 * u, y - 4 * u, 1.8 * u, 2 * u, '#fff');
      tri([x - 4 * u, y + 10 * u], [x + 4 * u, y + 10 * u], [x, y + 15 * u], '#c9646f');
      ctx.strokeStyle = '#7a5a3a'; ctx.lineWidth = 1.6 * u;
      [-1, 1].forEach(function (k) {
        ctx.beginPath(); ctx.moveTo(x + k * 9 * u, y + 14 * u); ctx.lineTo(x + k * 36 * u, y + 10 * u); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(x + k * 9 * u, y + 18 * u); ctx.lineTo(x + k * 35 * u, y + 22 * u); ctx.stroke();
      });
    } else if (id === 'hatt') {
      ell(x, y + 30 * u, 38 * u, 9 * u, '#4a4f63');
      rr(x - 24 * u, y - 30 * u, 48 * u, 58 * u, 6 * u, '#575d73');
      rr(x - 24 * u, y + 10 * u, 48 * u, 11 * u, 3 * u, '#c4553f');
      rr(x - 14 * u, y - 24 * u, 8 * u, 30 * u, 3 * u, '#6d748c');
    } else if (id === 'boll') {
      ell(x, y + 2 * u, 34 * u, 34 * u, '#df5b46');
      ctx.save();
      ctx.beginPath(); ctx.arc(x, y + 2 * u, 34 * u, 0, Math.PI * 2); ctx.clip();
      ctx.strokeStyle = '#fff5e2'; ctx.lineWidth = 7 * u;
      ctx.beginPath(); ctx.arc(x - 26 * u, y + 2 * u, 34 * u, -1.1, 1.1); ctx.stroke();
      ctx.beginPath(); ctx.arc(x + 26 * u, y + 2 * u, 34 * u, Math.PI - 1.1, Math.PI + 1.1); ctx.stroke();
      ctx.restore();
      ell(x - 12 * u, y - 14 * u, 7 * u, 4.5 * u, 'rgba(255,255,255,0.55)');
    } else if (id === 'stol') {
      rr(x - 27 * u, y - 40 * u, 54 * u, 42 * u, 6 * u, '#b9793f');
      rr(x - 20 * u, y - 34 * u, 40 * u, 30 * u, 4 * u, '#c98a4c');
      rr(x - 36 * u, y + 0 * u, 72 * u, 13 * u, 4 * u, '#a8683a');
      rr(x - 32 * u, y + 11 * u, 8 * u, 30 * u, 3 * u, '#8a5228');
      rr(x + 24 * u, y + 11 * u, 8 * u, 30 * u, 3 * u, '#8a5228');
    } else if (id === 'mus') {
      ell(x + 28 * u, y + 24 * u, 16 * u, 6 * u, '#c9a3a0');
      ctx.strokeStyle = '#c9a3a0'; ctx.lineWidth = 4 * u;
      ctx.beginPath(); ctx.moveTo(x + 20 * u, y + 24 * u); ctx.bezierCurveTo(x + 46 * u, y + 30 * u, x + 40 * u, y - 4 * u, x + 30 * u, y - 2 * u); ctx.stroke();
      ell(x, y + 8 * u, 31 * u, 25 * u, '#b9b3ad');
      ell(x - 18 * u, y - 14 * u, 15 * u, 15 * u, '#b9b3ad');
      ell(x + 18 * u, y - 14 * u, 15 * u, 15 * u, '#b9b3ad');
      ell(x - 18 * u, y - 14 * u, 9 * u, 9 * u, '#e3b3ad');
      ell(x + 18 * u, y - 14 * u, 9 * u, 9 * u, '#e3b3ad');
      ell(x - 8 * u, y + 2 * u, 3.6 * u, 4.4 * u, '#2f2a26');
      ell(x + 8 * u, y + 2 * u, 3.6 * u, 4.4 * u, '#2f2a26');
      ell(x, y + 12 * u, 4 * u, 3.4 * u, '#d98f96');
      ctx.strokeStyle = '#8d8680'; ctx.lineWidth = 1.5 * u;
      [-1, 1].forEach(function (k) {
        ctx.beginPath(); ctx.moveTo(x + k * 5 * u, y + 13 * u); ctx.lineTo(x + k * 26 * u, y + 9 * u); ctx.stroke();
      });
    } else if (id === 'hus') {
      rr(x - 31 * u, y - 6 * u, 62 * u, 40 * u, 3 * u, '#e8c79a');
      tri([x - 38 * u, y - 6 * u], [x + 38 * u, y - 6 * u], [x, y - 44 * u], '#c4553f');
      rr(x - 8 * u, y + 10 * u, 17 * u, 24 * u, 2 * u, '#8a5a2e');
      rr(x + 11 * u, y + 6 * u, 13 * u, 13 * u, 2 * u, '#9fd0e0');
      ctx.strokeStyle = '#fffdf6'; ctx.lineWidth = 2 * u;
      ctx.beginPath(); ctx.moveTo(x + 17.5 * u, y + 6 * u); ctx.lineTo(x + 17.5 * u, y + 19 * u); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(x + 11 * u, y + 12.5 * u); ctx.lineTo(x + 24 * u, y + 12.5 * u); ctx.stroke();
      rr(x + 18 * u, y - 40 * u, 9 * u, 18 * u, 2 * u, '#a8683a');
    } else if (id === 'klocka') {
      ell(x - 19 * u, y - 33 * u, 9 * u, 8 * u, '#e0b23c');
      ell(x + 19 * u, y - 33 * u, 9 * u, 8 * u, '#e0b23c');
      ell(x, y + 2 * u, 33 * u, 33 * u, '#e0b23c');
      ell(x, y + 2 * u, 27 * u, 27 * u, '#fff8e6');
      ctx.strokeStyle = '#5a4a32'; ctx.lineWidth = 3.4 * u;
      ctx.beginPath(); ctx.moveTo(x, y + 2 * u); ctx.lineTo(x, y - 15 * u); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(x, y + 2 * u); ctx.lineTo(x + 13 * u, y + 9 * u); ctx.stroke();
      ell(x, y + 2 * u, 2.8 * u, 2.8 * u, '#5a4a32');
      ctx.lineWidth = 2 * u;
      [0, 1, 2, 3].forEach(function (k) {
        var a = k * Math.PI / 2;
        ctx.beginPath(); ctx.moveTo(x + Math.cos(a) * 22 * u, y + 2 * u + Math.sin(a) * 22 * u);
        ctx.lineTo(x + Math.cos(a) * 26 * u, y + 2 * u + Math.sin(a) * 26 * u); ctx.stroke();
      });
    } else if (id === 'docka') {
      /* en trasdocka som sitter: knappögon, garnhår med tofsar, sydda leder och randiga strumpor –
         så att den läses som en leksak och inte som ett barn */
      var ben = function (k) {   /* benen rakt ut åt sidorna, som en docka som sitter */
        ctx.save(); ctx.translate(x + k * 10 * u, y + 20 * u); ctx.rotate(-k * 0.75);
        rr(-5.5 * u, 0, 11 * u, 20 * u, 5 * u, '#fffaf0');
        for (var r = 0; r < 3; r++) rr(-5.5 * u, 3 * u + r * 6 * u, 11 * u, 3 * u, 1.5 * u, '#d9534f');
        ell(0, 21 * u, 7 * u, 5 * u, '#5b3a24');
        ctx.restore();
      };
      ben(-1); ben(1);
      var arm = function (k) {
        ctx.save(); ctx.translate(x + k * 11 * u, y - 3 * u); ctx.rotate(-k * 0.9);
        ell(0, 10 * u, 5 * u, 12 * u, '#f6d3ae'); ctx.restore();
      };
      arm(-1); arm(1);
      ctx.beginPath(); ctx.moveTo(x - 12 * u, y - 6 * u); ctx.lineTo(x + 12 * u, y - 6 * u);
      ctx.lineTo(x + 24 * u, y + 24 * u); ctx.lineTo(x - 24 * u, y + 24 * u); ctx.closePath();
      ctx.fillStyle = '#e88aa8'; ctx.fill();
      [[-10, 6], [8, 2], [-2, 16], [13, 17], [-15, 18]].forEach(function (p) { ell(x + p[0] * u, y + p[1] * u, 2.2 * u, 2.2 * u, '#fff4f8'); });
      ell(x - 25 * u, y - 30 * u, 7 * u, 7 * u, '#d9773a');
      ell(x + 25 * u, y - 30 * u, 7 * u, 7 * u, '#d9773a');
      tri([x - 22 * u, y - 36 * u], [x - 14 * u, y - 31 * u], [x - 22 * u, y - 26 * u], '#5aa0d8');
      tri([x + 22 * u, y - 36 * u], [x + 14 * u, y - 31 * u], [x + 22 * u, y - 26 * u], '#5aa0d8');
      ell(x, y - 24 * u, 18 * u, 18 * u, '#f6d3ae');
      for (var h = 0; h < 7; h++) {
        var a = Math.PI * (1.05 + h * 0.15);
        ell(x + Math.cos(a) * 16 * u, y - 26 * u + Math.sin(a) * 15 * u, 6 * u, 6 * u, '#e0843f');
      }
      [-7, 7].forEach(function (k) {
        ell(x + k * u, y - 23 * u, 3.6 * u, 3.6 * u, '#2f2a24');
        ell(x + k * u - 1.2 * u, y - 23.6 * u, 0.8 * u, 0.8 * u, '#8a8078');
        ell(x + k * u + 1.2 * u, y - 22.4 * u, 0.8 * u, 0.8 * u, '#8a8078');
      });
      ell(x - 12 * u, y - 16 * u, 3.4 * u, 2.4 * u, '#ef9a9a');
      ell(x + 12 * u, y - 16 * u, 3.4 * u, 2.4 * u, '#ef9a9a');
      ctx.strokeStyle = '#b5524f'; ctx.lineWidth = 1.6 * u; ctx.setLineDash([2.2 * u, 2 * u]);
      ctx.beginPath(); ctx.arc(x, y - 18 * u, 6 * u, 0.2 * Math.PI, 0.8 * Math.PI); ctx.stroke();
      ctx.strokeStyle = '#a07850'; ctx.lineWidth = 1.2 * u;
      ctx.beginPath(); ctx.moveTo(x - 10 * u, y - 5 * u); ctx.lineTo(x + 10 * u, y - 5 * u); ctx.stroke();
      ctx.setLineDash([]);
    }
    ctx.restore();
  }

  /* ---------------- djur ---------------- */
  function ogon(x, y, r, k) {
    ell(x - r * 1.7, y, r, r * 1.08, F.vit);
    ell(x + r * 1.7, y, r, r * 1.08, F.vit);
    ell(x - r * 1.7, y + r * 0.1, r * 0.58, r * 0.72, '#2f2a24');
    ell(x + r * 1.7, y + r * 0.1, r * 0.58, r * 0.72, '#2f2a24');
    ell(x - r * 2.0, y - r * 0.2, r * 0.22, r * 0.24, '#fff');
    ell(x + r * 1.4, y - r * 0.2, r * 0.22, r * 0.24, '#fff');
  }

  function drawHare(x, bas, s) {
    var u = s / 100;
    ell(x, bas - 4 * u, 20 * u, 5 * u, 'rgba(80,60,30,0.16)');
    ell(x, bas - 34 * u, 27 * u, 31 * u, '#f0e4cf');
    ell(x - 12 * u, bas - 74 * u, 8 * u, 26 * u, '#f0e4cf');
    ell(x + 12 * u, bas - 74 * u, 8 * u, 26 * u, '#f0e4cf');
    ell(x - 12 * u, bas - 72 * u, 3.6 * u, 18 * u, '#e8b3b0');
    ell(x + 12 * u, bas - 72 * u, 3.6 * u, 18 * u, '#e8b3b0');
    ogon(x, bas - 40 * u, 4.4 * u);
    ell(x, bas - 28 * u, 3.6 * u, 2.8 * u, '#d98f96');
    ctx.strokeStyle = '#b9a98c'; ctx.lineWidth = 1.4 * u;
    [-1, 1].forEach(function (k) {
      ctx.beginPath(); ctx.moveTo(x + k * 3 * u, bas - 27 * u); ctx.lineTo(x + k * 20 * u, bas - 31 * u); ctx.stroke();
    });
  }
  function drawRav(x, bas, s) {
    var u = s / 100;
    ell(x, bas - 4 * u, 20 * u, 5 * u, 'rgba(80,60,30,0.16)');
    tri([x - 27 * u, bas - 46 * u], [x - 22 * u, bas - 82 * u], [x - 4 * u, bas - 60 * u], '#c9703a');
    tri([x + 27 * u, bas - 46 * u], [x + 22 * u, bas - 82 * u], [x + 4 * u, bas - 60 * u], '#c9703a');
    ell(x, bas - 40 * u, 29 * u, 28 * u, '#d98246');
    tri([x - 26 * u, bas - 40 * u], [x + 26 * u, bas - 40 * u], [x, bas - 12 * u], '#f5e3c6');
    ell(x, bas - 30 * u, 14 * u, 10 * u, '#f7ead2');
    ogon(x, bas - 48 * u, 4.4 * u);
    ell(x, bas - 29 * u, 4.2 * u, 3.4 * u, '#33291f');
  }
  function drawUggla(x, bas, s) {
    var u = s / 100;
    ell(x, bas - 4 * u, 21 * u, 5 * u, 'rgba(80,60,30,0.16)');
    tri([x - 24 * u, bas - 62 * u], [x - 20 * u, bas - 86 * u], [x - 5 * u, bas - 66 * u], '#8d6a3f');
    tri([x + 24 * u, bas - 62 * u], [x + 20 * u, bas - 86 * u], [x + 5 * u, bas - 66 * u], '#8d6a3f');
    ell(x, bas - 38 * u, 30 * u, 34 * u, '#a37a49');
    ell(x, bas - 24 * u, 18 * u, 20 * u, '#d9bd90');
    ell(x - 11 * u, bas - 50 * u, 10 * u, 10 * u, '#fff8e6');
    ell(x + 11 * u, bas - 50 * u, 10 * u, 10 * u, '#fff8e6');
    ell(x - 11 * u, bas - 50 * u, 5.4 * u, 5.8 * u, '#2f2a24');
    ell(x + 11 * u, bas - 50 * u, 5.4 * u, 5.8 * u, '#2f2a24');
    ell(x - 13 * u, bas - 52 * u, 1.8 * u, 1.9 * u, '#fff');
    ell(x + 9 * u, bas - 52 * u, 1.8 * u, 1.9 * u, '#fff');
    tri([x - 4 * u, bas - 40 * u], [x + 4 * u, bas - 40 * u], [x, bas - 32 * u], '#e0a13c');
  }
  /* sista vännen är en igelkott – musen finns redan bland sakerna på korten */
  function drawIgelkott(x, bas, s) {
    var u = s / 100;
    ell(x, bas - 4 * u, 24 * u, 5 * u, 'rgba(80,60,30,0.16)');
    ctx.beginPath();
    for (var i = 0; i <= 14; i++) {
      var a = Math.PI * (1.0 + i / 14), rad = i % 2 ? 26 * u : 36 * u;
      var px = x + Math.cos(a) * rad * 1.05, py = bas - 26 * u + Math.sin(a) * rad;
      if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
    }
    ctx.lineTo(x + 30 * u, bas - 8 * u); ctx.lineTo(x - 30 * u, bas - 8 * u); ctx.closePath();
    ctx.fillStyle = '#7a5a3a'; ctx.fill();
    ell(x, bas - 22 * u, 28 * u, 18 * u, '#8d6a45');
    ell(x - 12 * u, bas - 6 * u, 7 * u, 4 * u, '#5b4028');
    ell(x + 12 * u, bas - 6 * u, 7 * u, 4 * u, '#5b4028');
    ell(x, bas - 24 * u, 17 * u, 16 * u, '#ecd3a8');
    ell(x - 14 * u, bas - 38 * u, 5 * u, 5 * u, '#ecd3a8');
    ell(x + 14 * u, bas - 38 * u, 5 * u, 5 * u, '#ecd3a8');
    ell(x, bas - 18 * u, 8 * u, 6 * u, '#f3e0bf');
    ogon(x, bas - 28 * u, 3.6 * u);
    ell(x, bas - 18 * u, 3.6 * u, 3 * u, '#2f2a24');
  }

  /* Kottens humör (kotten/<humör>.svg) efter vad som händer i spelet */
  function kottenHumor() {
    switch (G.fas) {
      case 'intro': return 'hej';
      case 'visa': return 'hej';          /* Kotten säger ramsan */
      case 'viska': return 'vantar';
      case 'gissa': return G.forsok > 0 ? 'forsok' : 'granskar';
      case 'ratt': return 'godkand';
      case 'fest': return 'jublar';
      default: return 'vantar';
    }
  }

  function drawDjur(id, x, bas, s) {
    if (id === 'kotten') {
      if (window.KOTTEN) KOTTEN.drawAtFeet(ctx, x, bas, s, { humor: kottenHumor() });
      else ell(x, bas - s * 0.4, s * 0.3, s * 0.4, '#9c6434');
    } else if (id === 'hare') drawHare(x, bas, s);
    else if (id === 'rav') drawRav(x, bas, s);
    else if (id === 'uggla') drawUggla(x, bas, s);
    else if (id === 'igelkott') drawIgelkott(x, bas, s);
  }

  /* ---------------- rundor ---------------- */
  /* forst: en replik som ska höras klart innan Kotten säger ramsan */
  function borjaRunda(forst) {
    var R = RUNDOR[G.lvl];
    G.kort = R.orig.map(function (id) { return { id: id, flipT: null, till: null, bytt: false }; });
    G.kort[R.byte] = { id: R.orig[R.byte], flipT: null, till: R.ny, bytt: false };
    G.nyIdx = R.byte;
    G.forsok = 0; G.hint = false; G.viskSteg = 0; G.viskKlar = false; G.saKlar = false;
    G.fas = 'visa'; G.fasT = 0;
    layout();
    if (G.lvl > 0) sk('level', G.lvl + 1);
    if (forst) {
      say(forst);
      G.vantaRepl = R.sa;   /* sägs när fasT når 0 */
      G.fasT = -2.2;
    } else {
      G.vantaRepl = null;
      say(R.sa);
    }
  }

  function starta() {
    G.fas = 'visa'; G.lvl = 0; G.stj = 0; G.tid = 0; G.direkt = 0;
    sk('round_start'); sk('level', 1);
    borjaRunda(T.borja);
  }

  function nastaRunda() {
    G.lvl++;
    if (G.lvl >= RUNDOR.length) {
      G.fas = 'fest'; G.fasT = 0; G.festT = 0;
      G.stj = G.direkt || 0;
      /* resultatet: andelen rundor där den nya saken hittades på första trycket */
      sk('round_done', Math.round(100 * (G.direkt || 0) / RUNDOR.length));
      ljudFest(); say(T.fest);
      visaSlut();
      for (var i = 0; i < 70; i++) G.partiklar.push(nyPartikel());
      return;
    }
    ljudStjarna(G.lvl);
    borjaRunda();
  }

  function nyPartikel() {
    return {
      x: Math.random() * W, y: -20 - Math.random() * H * 0.4,
      vx: (Math.random() - 0.5) * 40, vy: 60 + Math.random() * 90,
      r: 4 + Math.random() * 7, rot: Math.random() * 6.3, vr: (Math.random() - 0.5) * 4,
      col: ['#ffce4a', '#ef7d6a', '#7fc4e8', '#a7cf74', '#e7a6c9'][Math.floor(Math.random() * 5)]
    };
  }

  /* ---------------- tryck ---------------- */
  function kortHit(px, py) {
    for (var i = 0; i < G.kort.length; i++) {
      var x = kortX(i), y = L.kortY;
      if (Math.abs(px - x) < L.cs * 0.58 && Math.abs(py - y) < L.cs * 0.62) return i;
    }
    return -1;
  }

  function tryckKort(i) {
    if (G.fas !== 'gissa') return;
    if (i === G.nyIdx) {
      if (G.forsok === 0) G.direkt = (G.direkt || 0) + 1;
      G.fas = 'ratt'; G.fasT = 0;
      G.stj = G.direkt || 0;   /* en stjärna för varje runda där den nya saken hittades på första trycket */
      ljudRatt(); say(T.ratt);
      G.glad = 1;
      for (var k = 0; k < 14; k++) {
        G.partiklar.push({
          x: kortX(i) + (Math.random() - 0.5) * L.cs, y: L.kortY,
          vx: (Math.random() - 0.5) * 220, vy: -120 - Math.random() * 180,
          r: 3 + Math.random() * 5, rot: 0, vr: 2, col: ['#ffce4a', '#ef7d6a', '#7fc4e8'][k % 3]
        });
      }
    } else {
      G.forsok++;
      G.skak[i] = 1;
      sk('hint');
      ljudFel();
      if (G.forsok >= 2) { G.hint = true; say(T.hint); }
      else say(T.fel);
    }
  }

  function tryck(px, py) {
    if (G.fas === 'intro') return false;   /* startskärmen (HTML) har knappen Spela */
    if (G.fas === 'fest') return true;      /* resultatet (HTML) har Spela igen och Tillbaka */
    if (G.fas === 'gissa') {
      var i = kortHit(px, py);
      if (i >= 0) { tryckKort(i); return true; }
      if (Math.abs(py - L.pillY) < 34 && Math.abs(px - W / 2) < W * 0.34) {
        say(T.fraga); return true;
      }
    }
    return false;
  }

  function pointerPos(e) {
    var r = c.getBoundingClientRect();
    return { x: (e.clientX - r.left), y: (e.clientY - r.top) };
  }
  c.addEventListener('pointerdown', somTryck(function (e) {
    e.preventDefault();
    ac();
    var p = pointerPos(e);
    tryck(p.x, p.y);
  }), { passive: false });

  /* ---------------- startskärm och resultat (HTML över canvas) ---------------- */
  var startEl = document.getElementById('start'), slutEl = document.getElementById('slut');
  function visaStart() {
    if (window.__rostStopp) window.__rostStopp();
    G.fas = 'intro'; G.partiklar = []; G.stj = 0;
    if (slutEl) slutEl.hidden = true;
    if (startEl) startEl.hidden = false;
  }
  function visaSlut() {
    if (!slutEl) return;
    var n = RUNDOR.length, d = G.direkt || 0, t = '';
    for (var i = 0; i < n; i++) t += i < d ? '★' : '☆';
    document.getElementById('slutStjarnor').textContent = t;
    document.getElementById('slutRad').textContent = d + ' av ' + n + ' rätt på första trycket';
    setTimeout(function () { if (G.fas === 'fest') slutEl.hidden = false; }, 900);
  }
  function knapp(id, fn) { var b = document.getElementById(id); if (b) b.addEventListener('click', somTryck(fn)); }
  knapp('spela', function () { ac(); if (startEl) startEl.hidden = true; starta(); });
  knapp('igen', function () { ac(); if (slutEl) slutEl.hidden = true; G.partiklar = []; starta(); });
  knapp('tillbaka', visaStart);
  c.addEventListener('touchstart', function (e) { e.preventDefault(); }, { passive: false });

  /* ---------------- uppdatera ---------------- */
  function uppdatera(dt) {
    G.tid += dt;
    G.fasT += dt;
    textTid += dt;
    if (G.glad > 0) G.glad = Math.max(0, G.glad - dt * 0.55);
    for (var i = 0; i < G.skak.length; i++) if (G.skak[i] > 0) G.skak[i] = Math.max(0, G.skak[i] - dt * 2.4);

    for (var k = 0; k < G.kort.length; k++) {
      var ck = G.kort[k];
      if (ck.flipT !== null) {
        ck.flipT += dt;
        var f = ck.flipT / 0.62;
        if (f >= 0.5 && !ck.bytt) { ck.id = ck.till; ck.bytt = true; ljudVand(); }
        if (f >= 1) ck.flipT = null;
      }
    }

    for (var p = G.partiklar.length - 1; p >= 0; p--) {
      var pt = G.partiklar[p];
      pt.x += pt.vx * dt; pt.y += pt.vy * dt; pt.vy += 260 * dt; pt.rot += pt.vr * dt;
      if (pt.y > H + 40) G.partiklar.splice(p, 1);
    }

    if (G.fas === 'intro') {
      /* inget sägs före första trycket – webbläsaren nekar det; »Kotten viskar …« sägs vid trycket */
    } else if (G.fas === 'visa') {
      if (G.vantaRepl && G.fasT >= 0) { say(G.vantaRepl); G.vantaRepl = null; }
      if (G.fasT > 3.9) { G.fas = 'viska'; G.fasT = 0; G.viskSteg = -1; }
    } else if (G.fas === 'viska') {
      var R = RUNDOR[G.lvl];
      var stegTid = 2.35;
      var steg = Math.floor(G.fasT / stegTid);
      if (steg !== G.viskSteg) {
        if (steg >= R.visk) {
          G.fas = 'gissa'; G.fasT = 0; G.viskKlar = true;
          say(T.fraga);
        } else {
          G.viskSteg = steg;
          ljudVisk();
          say(steg >= R.byteSteg ? R.saNy : R.sa);
          if (steg === R.byteSteg) {
            var ck2 = G.kort[R.byte];
            ck2.flipT = 0;
          }
        }
      }
    } else if (G.fas === 'ratt') {
      if (!G.saKlar && G.fasT > 1.15) { G.saKlar = true; say(T.kottenSa); }
      if (!G.saKlar2 && G.fasT > 2.35) {
        G.saKlar2 = true;
        say(RUNDOR[G.lvl].sa);
        G.kort.forEach(function (ck3, idx) {
          if (ck3.id !== RUNDOR[G.lvl].orig[idx]) { ck3.till = RUNDOR[G.lvl].orig[idx]; ck3.bytt = false; ck3.flipT = 0; }
        });
      }
      if (G.fasT > 4.9) { G.saKlar2 = false; nastaRunda(); }
    } else if (G.fas === 'fest') {
      if (Math.random() < dt * 1.6 && G.partiklar.length < 110) G.partiklar.push(nyPartikel());
    }
  }

  /* ---------------- rita ---------------- */
  function bakgrund() {
    var g = ctx.createLinearGradient(0, 0, 0, H * 0.62);
    g.addColorStop(0, F.himmel); g.addColorStop(1, F.himmel2);
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    ell(W * 0.84, H * 0.13, Math.min(W, H) * 0.055, Math.min(W, H) * 0.055, F.sol);
    ctx.fillStyle = 'rgba(255,255,255,0.55)';
    [[0.18, 0.12, 0.055], [0.55, 0.07, 0.042], [0.72, 0.18, 0.036]].forEach(function (m) {
      var x = W * m[0], y = H * m[1], r = Math.min(W, H) * m[2];
      ell(x, y, r * 1.5, r * 0.72, 'rgba(255,255,255,0.62)');
      ell(x + r * 0.8, y + r * 0.16, r * 1.05, r * 0.62, 'rgba(255,255,255,0.62)');
    });
    /* en kulle längre bort som vännerna står på (de står högre upp än ängen framför) */
    if (G.fas !== 'intro' && G.fas !== 'fest' && L.kedjeBas) {
      var ky = L.kedjeBas - L.hs * 0.10;
      ctx.beginPath();
      ctx.moveTo(0, ky + L.hs * 0.12);
      ctx.quadraticCurveTo(W * 0.25, ky - L.hs * 0.12, W * 0.5, ky);
      ctx.quadraticCurveTo(W * 0.75, ky + L.hs * 0.10, W, ky - L.hs * 0.06);
      ctx.lineTo(W, H); ctx.lineTo(0, H); ctx.closePath();
      ctx.fillStyle = F.grasL; ctx.fill();
    }
    /* äng */
    ctx.fillStyle = F.gras; ctx.fillRect(0, H * 0.70, W, H * 0.30);
    ctx.beginPath();
    ctx.moveTo(0, H * 0.70);
    for (var x = 0; x <= W; x += W / 8) {
      ctx.quadraticCurveTo(x + W / 16, H * 0.665, x + W / 8, H * 0.70);
    }
    ctx.lineTo(W, H); ctx.lineTo(0, H); ctx.closePath();
    ctx.fillStyle = F.gras; ctx.fill();
    ell(W * 0.24, H * 0.80, W * 0.20, H * 0.05, F.grasL);
    ell(W * 0.78, H * 0.84, W * 0.22, H * 0.055, F.grasL);
    /* blommor */
    var bl = [[0.08, 0.80], [0.35, 0.86], [0.62, 0.79], [0.90, 0.88], [0.48, 0.93], [0.18, 0.94]];
    bl.forEach(function (b, i) {
      var bx = W * b[0], by = H * b[1];
      ctx.strokeStyle = F.grasD; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(bx, by); ctx.lineTo(bx, by - 14); ctx.stroke();
      ell(bx, by - 18, 6, 6, i % 2 ? '#fff4c9' : '#f2a7bd');
      ell(bx, by - 18, 2.4, 2.4, F.guld);
    });
  }

  function drawPill(txt, y, alpha, size) {
    if (!txt) return;
    var fs = size || L.fs;
    ctx.save();
    ctx.font = '700 ' + fs + 'px ui-rounded, "Trebuchet MS", system-ui, sans-serif';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    var w = Math.min(W * 0.86, ctx.measureText(txt).width + fs * 2.0);
    var h = fs * 2.0;
    ctx.globalAlpha = alpha;
    rr(W / 2 - w / 2, y - h / 2 + 3, w, h, h / 2, 'rgba(90,65,35,0.14)');
    rr(W / 2 - w / 2, y - h / 2, w, h, h / 2, 'rgba(255,250,240,0.95)');
    ctx.fillStyle = F.ink;
    ctx.fillText(txt, W / 2, y + 1);
    ctx.restore();
  }

  function drawStjarnor() {
    var n = RUNDOR.length;
    var r = L.stjR;
    for (var i = 0; i < n; i++) {
      var x = L.stjX - (n - 1 - i) * (r * 2.5);   /* den första stjärnan till vänster */
      stjarna(x, L.stjY, r, i < G.stj);
    }
  }
  function stjarna(x, y, r, fylld) {
    ctx.save();
    ctx.beginPath();
    for (var i = 0; i < 10; i++) {
      var a = -Math.PI / 2 + i * Math.PI / 5;
      var rad = i % 2 ? r * 0.46 : r;
      var px = x + Math.cos(a) * rad, py = y + Math.sin(a) * rad;
      if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fillStyle = fylld ? F.guld : 'rgba(255,250,235,0.45)';
    ctx.fill();
    ctx.lineWidth = Math.max(1.4, r * 0.16);
    ctx.strokeStyle = fylld ? F.guldK : 'rgba(160,135,95,0.55)';
    ctx.stroke();
    ctx.restore();
  }

  function drawKort(i) {
    var x = kortX(i), y = L.kortY, s = L.cs;
    var ck = G.kort[i];
    var skak = G.skak[i] ? Math.sin(G.skak[i] * 38) * G.skak[i] * 9 : 0;
    var skala = 1;
    if (ck.flipT !== null) skala = Math.abs(Math.cos(Math.PI * Math.min(1, ck.flipT / 0.62)));
    var lyft = (G.fas === 'gissa' && G.hint && i === G.nyIdx) ? Math.sin(G.tid * 3.4) * 3 : 0;

    ctx.save();
    ctx.translate(x + skak, y - lyft);
    ctx.scale(Math.max(0.04, skala), 1);

    rr(-s * 0.5 + 2, -s * 0.54 + 7, s, s * 1.08, s * 0.09, F.kortSkugga);
    rr(-s * 0.5, -s * 0.54, s, s * 1.08, s * 0.09, F.kort);
    ctx.lineWidth = Math.max(2, s * 0.016);
    ctx.strokeStyle = (G.fas === 'gissa' && G.hint && i === G.nyIdx) ? F.guldK : F.kortKant;
    ctx.beginPath();
    ctx.moveTo(-s * 0.5 + s * 0.09, -s * 0.54);
    ctx.arcTo(s * 0.5, -s * 0.54, s * 0.5, s * 0.54, s * 0.09);
    ctx.arcTo(s * 0.5, s * 0.54, -s * 0.5, s * 0.54, s * 0.09);
    ctx.arcTo(-s * 0.5, s * 0.54, -s * 0.5, -s * 0.54, s * 0.09);
    ctx.arcTo(-s * 0.5, -s * 0.54, s * 0.5, -s * 0.54, s * 0.09);
    ctx.closePath(); ctx.stroke();

    drawSak(ck.id, 0, s * 0.04, s * 0.78);

    if (G.fas === 'gissa' && G.hint && i === G.nyIdx) {
      ctx.globalAlpha = 0.35 + 0.25 * Math.sin(G.tid * 5);
      ctx.strokeStyle = F.guld; ctx.lineWidth = Math.max(4, s * 0.035);
      ctx.beginPath(); ctx.ellipse(0, s * 0.04, s * 0.36, s * 0.36, 0, 0, Math.PI * 2); ctx.stroke();
      ctx.globalAlpha = 1;
    }
    ctx.restore();
  }

  function drawKedja() {
    var n = L.kedjeN;
    var base = L.kedjeBas, hs = L.hs;
    var steg = (G.fas === 'viska') ? G.viskSteg : -1;
    for (var i = 0; i < n; i++) {
      var x = kedjeX(i, n);
      var aktiv = (steg >= 0 && (i === steg || i === steg + 1));
      if (aktiv) {
        ctx.save();
        ctx.globalAlpha = 0.35 + 0.2 * Math.sin(G.tid * 8);
        ell(x, base - hs * 0.35, hs * 0.42, hs * 0.46, 'rgba(255,225,140,0.55)');
        ctx.restore();
      }
      drawDjur(KEDJA[i], x, base, hs * (i === 0 ? 1.05 : 0.95));
    }
    /* viskar-bågar */
    for (var k = 0; k < n - 1; k++) {
      var x1 = kedjeX(k, n), x2 = kedjeX(k + 1, n);
      var y = base - hs * 0.72;
      var live = (G.fas === 'viska' && k === G.viskSteg);
      var genom = (G.fas === 'viska' && k < G.viskSteg) || G.fas === 'gissa' || G.fas === 'ratt';
      ctx.save();
      ctx.globalAlpha = live ? 0.95 : (genom ? 0.32 : 0.14);
      ctx.strokeStyle = live ? '#8a6236' : '#a89a80';
      ctx.lineWidth = live ? 3.2 : 2;
      ctx.setLineDash(live ? [] : [5, 6]);
      ctx.beginPath();
      ctx.moveTo(x1 + hs * 0.30, y);
      ctx.quadraticCurveTo((x1 + x2) / 2, y - hs * 0.40, x2 - hs * 0.30, y);
      ctx.stroke();
      ctx.setLineDash([]);
      if (live) {
        for (var d = 0; d < 3; d++) {
          var t = ((G.tid * 1.7 + d * 0.33) % 1);
          var bx = x1 + (x2 - x1) * t;
          var by = y - Math.sin(t * Math.PI) * hs * 0.40;
          ell(bx, by, 3.4, 3.4, '#6d5230');
        }
      }
      ctx.restore();
    }
  }

  function drawIntro() {
    /* titel och Spela finns i HTML (#start); här står bara Kotten och haren */
    var ds = Math.min(W, H) * (H < 460 ? 0.30 : 0.26);
    drawDjur('kotten', W * 0.13, H * 0.94, ds);
    drawDjur('hare', W * 0.87, H * 0.94, ds * 0.85);
  }

  function drawFest() {
    /* rubrik, stjärnor och knappar finns i HTML (#slut) */
    if (window.KOTTEN) KOTTEN.drawAtFeet(ctx, W / 2, H * 0.92, Math.min(W, H) * 0.22, { humor: 'jublar' });
  }

  function drawPartiklar() {
    for (var i = 0; i < G.partiklar.length; i++) {
      var p = G.partiklar[i];
      ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.rot);
      ctx.fillStyle = p.col;
      ctx.fillRect(-p.r / 2, -p.r / 2, p.r, p.r * 0.7);
      ctx.restore();
    }
  }

  function draw() {
    ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
    bakgrund();

    if (G.fas === 'intro') {
      drawIntro();
    } else if (G.fas === 'fest') {
      drawFest();
    } else {
      drawKedja();
      drawStjarnor();
      for (var i = 0; i < G.kort.length; i++) drawKort(i);
      var txt = '';
      if (G.fas === 'visa') txt = 'Lyssna!';
      else if (G.fas === 'viska') txt = 'Viskar…';
      else if (G.fas === 'gissa') txt = T.fraga;
      else if (G.fas === 'ratt') txt = G.saKlar ? T.kottenSa : 'Rätt!';
      drawPill(txt, L.pillY, 1, L.fs);
    }
    drawPartiklar();
  }

  /* ---------------- loop ---------------- */
  var senast = 0;
  function frame(t) {
    try {
      var dt = Math.min(0.05, senast ? (t - senast) / 1000 : 0.016);
      senast = t;
      uppdatera(dt);
      draw();
    } catch (e) {
      window.__errs.push(String(e && e.stack || e));
    }
    requestAnimationFrame(frame);
  }

  function resize() {
    DPR = Math.min(2, window.devicePixelRatio || 1);
    W = Math.max(300, window.innerWidth);
    H = Math.max(300, window.innerHeight);
    c.width = Math.round(W * DPR);
    c.height = Math.round(H * DPR);
    c.style.width = W + 'px';
    c.style.height = H + 'px';
    layout();
  }
  window.addEventListener('resize', resize);
  window.addEventListener('orientationchange', function () { setTimeout(resize, 120); });

  /* ---------------- testkrok ---------------- */
  window.__oi = {
    state: function () {
      return {
        fas: G.fas, lvl: G.lvl, stj: G.stj, forsok: G.forsok, hint: G.hint,
        kort: G.kort.map(function (k) { return k.id; }),
        nyIdx: G.nyIdx, ny: RUNDOR[Math.min(G.lvl, RUNDOR.length - 1)].ny,
        viskSteg: G.viskSteg, errs: window.__errs.slice(),
        storlek: { W: W, H: H, cs: Math.round(L.cs), hs: Math.round(L.hs) }
      };
    },
    kortPos: function (i) { return { x: kortX(i), y: L.kortY, r: L.cs * 0.55 }; },
    tap: function (x, y) { return tryck(x, y); },
    tapKort: function (i) { tryckKort(i); return G.fas; },
    start: function () { if (startEl) startEl.hidden = true; starta(); },
    hoppa: function (t) { G.fasT += t; uppdatera(0.001); return G.fas; },
    ratt: function () { return G.nyIdx; }
  };

  resize();
  requestAnimationFrame(frame);
})();
