// 終電逃した、傘で飛んで帰る（umbrella-home）。押している間だけビニール傘がひらく。屋上から屋上へ家まで
// 仕様の正本: ~/Desktop/claudecode/ideas/umbrella-home.md
;(() => {
'use strict'
window.__jsUp = true
const D = UH_DATA, U = D.M
const $ = s => document.querySelector(s)
const on = (s, f) => $(s).addEventListener('click', f)
const isJa = () => (navigator.language || 'ja').toLowerCase().startsWith('ja')
// 言語: ?lang=ko などで固定して開ける。無ければ保存値、無ければ端末の言語（2026-12-02 韓国語版）
const LANGS = ['ja', 'en', 'ko'], LANG_LABEL = { ja: 'JA', en: 'EN', ko: '한국' }
const devLang = () => (n => n.startsWith('ja') ? 'ja' : n.startsWith('ko') ? 'ko' : 'en')((navigator.language || 'ja').toLowerCase())
let lang = 'ja'
try { const q = (new URLSearchParams(location.search).get('lang') || '').slice(0, 2), s = localStorage.getItem('uh_lang'); lang = LANGS.includes(q) ? q : LANGS.includes(s) ? s : devLang() } catch (e) { lang = devLang() }
const S3 = (ja, en, ko) => lang === 'ja' ? ja : lang === 'ko' ? ko : en
// 言語: ボタンで3つの一覧を開いて選ぶ。外を押すと閉じ、その1回は下に通さない（2026-12-02）
const LANG_ICON = '<svg viewBox="0 0 24 24" aria-hidden="true" style="width:16px;height:16px;margin-right:4px;fill:none;stroke:currentColor;stroke-width:2;flex:none;vertical-align:middle"><circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c3 3.2 3 14.8 0 18M12 3c-3 3.2-3 14.8 0 18"/></svg>'
function langMenu(open) { const m = document.getElementById('langMenu'), b = document.getElementById('bLang'); m.hidden = !open; b.setAttribute('aria-expanded', String(open)); if (!open) return; const r = b.getBoundingClientRect(), mh = m.offsetHeight, mw = m.offsetWidth; let top = r.bottom + 6; if (top + mh > innerHeight - 4) top = Math.max(4, r.top - mh - 6); m.style.top = Math.round(top) + 'px'; if (r.right - mw < 4) { m.style.left = Math.round(Math.max(4, r.left)) + 'px'; m.style.right = 'auto' } else { m.style.right = Math.max(4, Math.round(innerWidth - r.right)) + 'px'; m.style.left = 'auto' } }
function langButton() { document.getElementById('bLang').innerHTML = LANG_ICON + LANG_LABEL[lang]; document.querySelectorAll('#langMenu [data-l]').forEach(b => b.setAttribute('aria-checked', String(b.dataset.l === lang))) }
function bindLangMenu(pick) {
  document.getElementById('bLang').addEventListener('click', e => { e.stopPropagation(); langMenu(document.getElementById('langMenu').hidden) })
  document.querySelectorAll('#langMenu [data-l]').forEach(b => b.addEventListener('click', e => { e.stopPropagation(); langMenu(false); pick(b.dataset.l) }))
  const shut = e => { const m = document.getElementById('langMenu'); if (m.hidden || e.target.closest('#langMenu,#bLang')) return; if (e.type === 'click') langMenu(false); e.preventDefault(); e.stopPropagation() }
  for (const ev of ['pointerdown', 'mousedown', 'touchstart', 'click']) document.addEventListener(ev, shut, { capture: true, passive: false })
}

const T = () => D.TXT[lang]

// ---- 乱数（種を固定できる。遊びの乱数と街の乱数を分ける） ----
const mkR = s => { let v = (s % 2147483646) + 1; return () => (v = v * 16807 % 2147483647) / 2147483647 }
let seedBase = (Date.now() % 2147483646) + 1
let R = mkR(seedBase), RL = mkR(seedBase * 7 + 3)
const rr = (a, b, r = R) => a + (b - a) * r()
const pick = (a, r = R) => a[Math.floor(r() * a.length)]
const clamp = (v, a, b) => v < a ? a : v > b ? b : v
const lerp = (a, b, k) => a + (b - a) * k
const sm = k => k * k * (3 - 2 * k)
const hash = n => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x) }

// ---- 音（録音素材） ----
const N = (n, f) => Array.from({ length: n }, (_, i) => f(i + 1))
Snd.def({
  swish: N(3, i => `snd/swish${i}.mp3`), cloth: N(3, i => `snd/cloth${i}.mp3`), crinkle: N(2, i => `snd/crinkle${i}.mp3`), step: N(3, i => `snd/step${i}.mp3`),
  land: N(2, i => `snd/land${i}.mp3`), hard: N(2, i => `snd/hard${i}.mp3`), bin: N(2, i => `snd/bin${i}.mp3`), grunt: N(3, i => `snd/grunt${i}.mp3`),
  thunder: 'snd/thunder.mp3', cat: 'snd/cat.mp3', crow: 'snd/crow.mp3', sms: 'snd/sms.mp3', click: 'snd/click.mp3',
  jgood: 'snd/jgood.mp3', jmeh: 'snd/jmeh.mp3', jrare: 'snd/jrare.mp3',
})
const LOOPS = { bgm: 'snd/bgm.mp3', rain: 'snd/amb_rain.mp3', wind: 'snd/amb_wind.mp3' }
let muted = false
try { muted = localStorage.getItem('uh_mute') === '1' } catch (e) {}
Snd.setMute(muted)
const sfx = (n, o) => Snd.play(n, o)
function loopVol(slot, v, tc = 0.25) { const l = Snd.loops[slot]; if (l && l.g && Snd.ctx) { l.g.gain.cancelScheduledValues(Snd.ctx.currentTime); l.g.gain.setTargetAtTime(Math.max(0.0001, v), Snd.ctx.currentTime, tc) } }
const loopsOn = {}
function loop(slot, vol) { if (vol == null) { if (loopsOn[slot]) { Snd.loop(slot, null); loopsOn[slot] = 0 } return } if (!loopsOn[slot]) { Snd.loop(slot, LOOPS[slot], vol); loopsOn[slot] = 1 } else loopVol(slot, vol) }
function allLoopsOff() { for (const k in loopsOn) loop(k, null) }

// ---- 物理（固定60Hz。sim で決めた値） ----
const PH = { g: 900, gOpen: 240, kv: 3.2, kh: 0.45, khC: 0.06, kvF: 0.5, khF: 0.18, gF: 760, run: 165, hop: 300, hard: -480, soft: -300, flip: 360, shirt: 0.42 }
const HOME_X = D.HOME_M * U

// ---- 街（屋上の並び）。先の方を少しずつ作る ----
let B = []
function startCity() {
  B = [{ i: 0, x0: -320, x1: 420, top: 480, kind: 'station', w: 40, vent: null, down: null, props: [] }]
  B[0].props = [{ t: 'sign', x: -120 }, { t: 'flag', x: 300 }]
  while (B[B.length - 1].x1 < 3200) addBuilding()
}
// 1つの谷間を飛んだ時の結果（風・湯気・次の屋上を仮に置いて試す）。strat: [ひらく時刻, とじる時刻, またひらく時刻]
function trial(from, gapW, vent, down, nb, strat) {
  const env = { solo: [from, nb], gapW, vent, down }
  const p = { x: from.x1, y: from.top, vx: runV(gapW), vy: PH.hop, st: 'air', bi: 0, held: false, flip: false, shirt: false, t: 0, fast: 0 }
  for (let k = 0; k < 60 * 4.5; k++) {
    const tt = k / 60, h = (tt >= strat[0] && tt < strat[1]) || tt >= strat[2]
    const ev = physStep(p, h, 1 / 60, tt, null, env)
    if (ev === 'land' || ev === 'soft') return p.bi === 1 ? Math.min(p.x - nb.x0, nb.x1 - p.x) : -1
    if (ev === 'hard' || ev === 'wall' || ev === 'down') return -1
  }
  return -1
}
const STRATS = (() => { const s = []; for (let a = 0; a <= 1.6; a += 0.1) { s.push([a, 99, 99]); for (const c of [0.3, 0.6, 0.9]) s.push([a, a + c, a + c + 0.35]) } s.push([99, 99, 99]); return s })()
function feasible(from, gapW, vent, down, nb) { let best = -1; for (const s of STRATS) { const m = trial(from, gapW, vent, down, nb, s); if (m > best) best = m; if (best > 60) break } return best }
function addBuilding() {
  const b = B[B.length - 1], i = B.length
  const x = b.x1, d = clamp((x - 2400) / 22000, 0, 1)
  const isHome = x > HOME_X - 700
  // 谷間の風と種類
  let type = 'normal'
  if (!isHome && x > 2600 && (b.top < 300 || RL() < 0.2)) type = 'vent'
  else if (!isHome && x > 7000 && b.top > 420 && RL() < 0.16) type = 'down'
  let w
  const rw = RL()
  if (x < 2600) w = rr(10, 80, RL)
  else if (rw < 0.42) w = rr(60, 200 + d * 40, RL)
  else if (rw < 0.7) w = rr(-40, 50, RL)
  else w = rr(-120 - d * 50, -50, RL)
  if (type === 'down') w = rr(120, 220, RL)
  b.w = w
  // 次の屋上
  let top
  if (type === 'vent') top = clamp(b.top + rr(60, 200, RL), 300, 720)
  else if (type === 'down') top = clamp(b.top - rr(200, 300, RL), 200, 600)
  else top = clamp(b.top - rr(0, 70 + d * 60, RL), 220, 700)
  if (isHome) top = clamp(b.top - 60, 230, 340)
  const kinds = Object.keys(D.KINDS)
  const kind = isHome ? 'home' : pick(kinds, RL)
  const len = isHome ? 520 : type === 'down' ? rr(170, 220, RL) : rr(240 - d * 40, 480 - d * 120, RL)
  let vent = null, down = null
  // 谷間の幅は、上手く飛べば届く一番遠い所の手前から選ぶ（理不尽な谷を作らない）
  const minGap = x < 1200 ? 210 : 140
  let gap = 0, ok = false
  const tries = type === 'vent' ? [300, 260, 220, 190, 160] : [520, 440, 380, 320, 270, 230, 200, 170, 140]
  const want = x < 1200 ? 0.62 : lerp(0.45, 0.78, d) * rr(0.8, 1, RL)
  let feas = []
  for (const g of tries) {
    if (g < minGap) continue
    if (type === 'vent') vent = { x: x + g * 0.5, w: Math.min(170, g * 0.8), str: 560 }
    if (type === 'down') down = { x: x + g + 40, w: 150, str: 260 }
    const nb = { x0: x + g, x1: x + g + len, top }
    const m = feasible(b, w, vent, down, nb)
    if (m > 20) feas.push(g)
  }
  if (feas.length) { const mx = Math.max(...feas), mn = Math.min(...feas); gap = Math.round(lerp(mn, mx, want)); ok = true; if (!feas.includes(gap)) gap = feas.reduce((a, g) => Math.abs(g - gap) < Math.abs(a - gap) ? g : a, feas[0]) }
  if (!ok) { gap = 150; w = Math.max(w, 60); b.w = w; top = Math.max(200, Math.min(top, b.top - 40)); type = 'normal' }
  if (type === 'vent') vent = { x: x + gap * 0.5, w: Math.min(170, gap * 0.8), str: 560 }; else vent = null
  if (type === 'down') down = { x: x + gap + 40, w: 150, str: 260 }; else down = null
  b.vent = vent; b.down = down
  const nb = { i, x0: x + gap, x1: x + gap + len, top, kind, w: 40, vent: null, down: null, props: [], type }
  // 屋上の物（風が読める物を必ず1つ）
  const P = nb.props, L = nb.x1 - nb.x0
  P.push({ t: RL() < 0.55 ? 'laundry' : 'flag', x: nb.x0 + L * rr(0.55, 0.85, RL) })
  if (RL() < 0.6) P.push({ t: 'tank', x: nb.x0 + L * rr(0.15, 0.35, RL) })
  if (RL() < 0.5) P.push({ t: 'ac', x: nb.x0 + L * rr(0.3, 0.5, RL) })
  if (RL() < 0.35) P.push({ t: 'antenna', x: nb.x0 + L * rr(0.4, 0.9, RL) })
  if (RL() < 0.18 && i > 3) P.push({ t: pick(['cat', 'granny', 'crow'], RL), x: nb.x0 + L * rr(0.3, 0.7, RL) })
  if (isHome) { nb.props = [{ t: 'wife', x: nb.x0 + L * 0.62 }, { t: 'laundry', x: nb.x0 + L * 0.3 }] }
  nb.win = Array.from({ length: 64 }, (_, k) => hash(i * 91 + k) < 0.42)
  B.push(nb)
  if (isHome) { const end = { i: i + 1, x0: nb.x1 + 120, x1: nb.x1 + 2000, top: 900, kind: 'tower', w: 0, props: [], win: [] }; B.push(end) }
}
const runV = w => PH.run + w * 0.15
function ensureCity(x) { while (B[B.length - 1].kind !== 'tower' && B[B.length - 1].x1 < x + 2600) addBuilding() }

// ---- 風（谷間ごとの風＋湯気・吹き下ろし＋突風） ----
function windAt(x, y, t, gusts, env) {
  let wx, wy = 0
  if (env) {
    wx = env.gapW
    const v = env.vent; if (v && Math.abs(x - v.x) < v.w / 2 && y < env.solo[1].top + 280) wy += v.str * sm(1 - Math.abs(x - v.x) / (v.w / 2))
    const dn = env.down; if (dn && Math.abs(x - dn.x) < dn.w / 2) wy -= dn.str
  } else {
    let i = bAt(x)
    const b = B[i]
    if (x <= b.x1) { const pb = B[i - 1]; const k = clamp((x - b.x0) / Math.max(1, b.x1 - b.x0), 0, 1); wx = lerp(pb ? pb.w : b.w, b.w, k) } else wx = b.w
    for (let j = Math.max(0, i - 1); j <= Math.min(B.length - 1, i + 1); j++) {
      const v = B[j].vent; if (v && Math.abs(x - v.x) < v.w / 2 && y < B[j + 1].top + 280) wy += v.str * sm(1 - Math.abs(x - v.x) / (v.w / 2))
      const dn = B[j].down; if (dn && Math.abs(x - dn.x) < dn.w / 2) wy -= dn.str
    }
  }
  if (gusts) for (const g of gusts) wx += gustAt(g, x, t)
  return [wx, wy]
}
function gustFront(g, t) { return g.x0 + g.dir * g.v * (t - g.t0) }
function gustAt(g, x, t) {
  const f = gustFront(g, t), u = g.dir > 0 ? (f - x) / g.len : (x - f) / g.len
  if (u < 0 || u > 1) return 0
  return g.dir * g.str * sm(clamp(u / 0.25, 0, 1)) * sm(clamp((1 - u) / 0.35, 0, 1))
}
function bAt(x, hint = 0) {
  let i = clamp(hint, 0, B.length - 1)
  while (i > 0 && B[i].x0 > x) i--
  while (i < B.length - 1 && B[i + 1].x0 <= x) i++
  return i
}

// ---- 1コマの体の動き（純粋な関数。bot の先読みと街づくりの試しでも使う） ----
// p.st: run（屋上を走る）/ air（空中）/ fall（路地へ落ちている）/ stun（ぐきっ）/ home
function physStep(p, hold, dt, t, gusts, env) {
  const press = hold && !p.held
  if (!hold) p.flip = false
  p.held = hold
  const open = hold && !p.flip
  let ev = null
  if (press) { ev = 'open'; if (p.shirt && p.shirtT > 0.25) { p.shirt = false; ev = 'shake' } }
  if (p.shirt) p.shirtT = (p.shirtT || 0) + dt
  const bl = env ? env.solo : B
  if (p.st === 'run') {
    const b = bl[p.bi]
    const [wx] = windAt(p.x, p.y + 40, t, gusts, env)
    if (open && wx - p.vx < -PH.flip) { p.flip = true; ev = 'flip' }
    const tv = runV(wx) * (open ? 1.08 : 1)
    p.vx = lerp(p.vx, Math.max(60, tv), 1 - Math.exp(-4 * dt))
    p.x += p.vx * dt; p.y = b.top; p.vy = 0
    if (p.x > b.x1) { p.st = 'air'; p.vy = PH.hop; p.fast = 0; p.tAir = 0; ev = ev || 'jump' }
    return ev
  }
  if (p.st === 'stun') { p.stunT -= dt; p.vx = 0; if (p.stunT <= 0) { p.st = 'run'; p.vx = 40 } return ev }
  if (p.st === 'home') { p.vx *= 0.9; return ev }
  const [wx, wy] = windAt(p.x, p.y + 50, t, gusts, env)
  let ax, ay
  if (p.st === 'fall') { ax = 0; ay = -PH.g }
  else if (open) {
    if (wx - p.vx < -PH.flip) { p.flip = true; ev = 'flip' }
    const k = p.shirt ? PH.shirt : 1
    ax = PH.kh * (wx - p.vx) * k; ay = -PH.gOpen + PH.kv * k * (wy - p.vy)
  } else if (p.flip) { ax = PH.khF * (wx - p.vx); ay = -PH.gF + PH.kvF * (wy - p.vy) }
  else { ax = PH.khC * (wx - p.vx); ay = -PH.g + PH.khC * (wy - p.vy) }
  const px = p.x, py = p.y
  p.vx += ax * dt; p.vy += ay * dt
  if (p.vy < -1500) p.vy = -1500
  p.x += p.vx * dt; p.y += p.vy * dt
  p.tAir = (p.tAir || 0) + dt
  if (p.vy < -420) p.fast = 1
  if (p.st === 'fall') { if (p.y <= 0) { p.y = 0; return 'down' } return ev }
  // 屋上に降りる（前のコマとの線分で判定）
  const hint = p.bi
  const i = env ? (p.x >= bl[1].x0 ? 1 : 0) : bAt(p.x, hint)
  const b = bl[i]
  if (b && p.x >= b.x0 && p.x <= b.x1 && py >= b.top && p.y <= b.top) {
    const v = p.vy
    p.y = b.top; p.bi = i; p.lastLandV = v
    if (b.kind === 'home') { p.st = 'home'; p.vy = 0; return 'home' }
    if (v < PH.hard) { p.st = 'stun'; p.stunT = 1.1; p.vx = 0; p.vy = 0; return 'hard' }
    p.st = 'run'; p.vx = Math.max(60, Math.min(p.vx, 260)); p.vy = 0
    return p.fast && v > PH.soft ? 'soft' : 'land'
  }
  // 壁にぶつかる（前の建物へ押し戻された時も）
  const i0 = env ? (px >= bl[1].x0 ? 1 : 0) : bAt(px, hint)
  const nb = bl[i0 + 1], b0 = bl[i0]
  if (nb && px < nb.x0 && p.x >= nb.x0 && p.y < nb.top) { p.x = nb.x0 - 2; p.vx = -50; p.st = 'fall'; return 'wall' }
  if (b0 && px > b0.x1 && p.x <= b0.x1 && p.y < b0.top) { p.x = b0.x1 + 2; p.vx = 50; p.st = 'fall'; return 'wall' }
  if (!env && i !== p.bi && p.x >= B[i].x0) p.bi = i
  if (env && p.x >= bl[1].x0) p.bi = 1
  if (p.y < 40) { p.st = 'fall'; return 'fall' }
  return ev
}

// ---- 画面 ----
const cv = $('#cv'), cx = cv.getContext('2d')
let W = 390, H = 844, DPR = 1, S = 0.72
function resize() {
  const r = cv.getBoundingClientRect()
  W = Math.max(240, r.width || innerWidth); H = Math.max(320, r.height || innerHeight)
  DPR = Math.min(2, window.devicePixelRatio || 1)
  cv.width = Math.round(W * DPR); cv.height = Math.round(H * DPR)
  sizeTitleArt()
}
addEventListener('resize', () => { resize(); if (G.scene === 'end') drawRes() })
const s0 = () => Math.min(W / 390, H / 700) * 0.74
const sx = x => W * 0.5 + (x - G.camX) * S
const sy = y => H * 0.56 - (y - G.camY) * S

// ---- 状態 ----
const G = window.__uhG = { scene: 'title', t: 0, paused: false, camX: 0, camY: 400, p: null, gusts: [], items: [], fx: [], drops: [] }
function reset() {
  R = mkR(seedBase); RL = mkR(seedBase * 7 + 3)
  startCity()
  Object.assign(G, {
    t: 0, hold: false, p: { x: 40, y: B[0].top, vx: 0, vy: 0, st: 'run', bi: 0, held: false, flip: false, shirt: false, t: 0, fast: 0 },
    gusts: [], items: [], fx: [], misses: 0, phase: 'intro', introT: 0, dist: 0, maxX: 0, wet: 0, wig: false, softs: 0, hards: 0, falls: 0, flips: 0, shirts: 0, landed: 0,
    nextGust: 9, thunderAt: rr(6, 12), flash: 0, popUntil: 0, bub: null, endT: 0, home: false, fellAt: null, respawnAt: 0, tips: {}, rivalDone: false, rival: null, opens: 0, airOpenT: 0, airT: 0,
    camX: 160, camY: B[0].top + 60, shake: 0,
  })
}

// ---- 入力（押している間だけひらく） ----
let ptrs = 0, keyHold = false
const setHold = () => { G.hold = ptrs > 0 || keyHold }
cv.addEventListener('pointerdown', e => { Snd.init(); ptrs++; try { cv.setPointerCapture(e.pointerId) } catch (er) {} setHold(); hideTut() })
const up = () => { ptrs = Math.max(0, ptrs - 1); setHold() }
cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up)
cv.addEventListener('lostpointercapture', () => { if (ptrs) { ptrs = 0; setHold() } })
addEventListener('keydown', e => { if (e.code === 'Space' || e.key === ' ') { if (G.scene === 'play') { e.preventDefault(); Snd.init(); keyHold = true; setHold(); hideTut() } } })
addEventListener('keyup', e => { if (e.code === 'Space' || e.key === ' ') { keyHold = false; setHold() } })
addEventListener('blur', () => { ptrs = 0; keyHold = false; setHold() })

// ---- ことば（同時に1つ） ----
function say(text, sec = 1.4) { if (G.t < G.popUntil) return; G.bub = { text, until: G.t + Math.max(sec, 0.9 + text.length * 0.09) } }
function pop(text, bad, sec = 1.2) { const el = $('#pop'); el.textContent = text; el.className = ''; void el.offsetWidth; el.className = 'on' + (bad ? ' bad' : ''); G.popUntil = G.t + sec; G.bub = null }
function tip(k, text) { if (G.tips[k]) return; G.tips[k] = 1; pop(text, false, 1.8) }

// ---- 1コマ（固定60Hz） ----
function update(dt) {
  if (G.scene !== 'play') return
  G.t += dt
  const t = G.t, p = G.p
  if (G.bot) G.bot(dt)
  if (G.phase === 'intro') {
    G.introT += dt
    if (G.introT > 0.6 && !G.saidStart) { G.saidStart = 1; pop(T().pLeft, false, 1.6) }
    if (G.introT > 2.2) G.phase = 'play'
  }
  const hold = G.phase === 'play' || G.phase === 'intro' ? G.hold : false
  if (G.phase === 'play' || (G.phase === 'intro' && G.introT > 1.2)) {
    const ev = physStep(p, hold, dt, t, G.gusts, null)
    if (ev) onEvent(ev)
  }
  if (G.phase === 'respawn' && t >= G.respawnAt) respawn()
  if (G.phase === 'down' && t - G.endT > 2.2) showEnd()
  if (G.phase === 'home' && t - G.endT > 2.6) showEnd()
  ensureCity(p.x)
  // 距離（最高到達）
  G.maxX = Math.max(G.maxX, p.x)
  G.dist = Math.max(0, Math.floor(G.maxX / U))
  // 濡れる（とじている間・裏返っている間）
  const openNow = p.held && !p.flip
  if (G.phase === 'play') G.wet = clamp(G.wet + dt * (openNow ? 0.15 : p.flip ? 4 : 2.2), 0, 100)
  if (p.st === 'air') { G.airT += dt; if (openNow) G.airOpenT += dt }
  // 突風（100m から）
  // 湯気・吹き下ろしの谷の手前では突風を起こさない（谷ひとつに仕掛けは1つ）
  const calmAhead = () => { for (let j = p.bi; j < Math.min(B.length, p.bi + 3); j++) if ((B[j].vent || B[j].down) && B[j].x1 > p.x - 200 && B[j].x1 < p.x + 1000) return false; return true }
  if (G.phase === 'play' && p.x > 2600 && t >= G.nextGust && calmAhead()) {
    const d = clamp((p.x - 2400) / 22000, 0, 1)
    const head = R() < 0.62
    const g = head ? { dir: -1, x0: p.x + 700, v: 240, len: 170, str: 430 + d * 100, t0: t, id: t } : { dir: 1, x0: p.x - 420, v: 480, len: 340, str: 280 + d * 60, t0: t, id: t }
    G.gusts.push(g)
    G.nextGust = t + rr(5.5, 9) - d * 2
    // 突風に乗って飛んでくる物
    const n = head ? 1 + (R() < 0.5 ? 1 : 0) : 1
    for (let k = 0; k < n; k++) spawnItem(g, k)
  }
  G.gusts = G.gusts.filter(g => Math.abs(gustFront(g, t) - p.x) < 1800 && t - g.t0 < 12)
  // 飛んでくる物
  for (const it of G.items) {
    const [wx] = windAt(it.x, it.y, t, G.gusts, null)
    it.vx = lerp(it.vx, wx * 1.05, 1 - Math.exp(-2.2 * dt)); it.vy = lerp(it.vy, Math.sin(t * 3 + it.ph) * 60 - 20, 1 - Math.exp(-2 * dt))
    it.x += it.vx * dt; it.y += it.vy * dt; it.rot += it.vx * dt * 0.01
    if (!it.hit && G.phase === 'play' && Math.hypot(it.x - p.x, it.y - (p.y + 60)) < 46) hitItem(it)
  }
  G.items = G.items.filter(it => !it.hit && Math.abs(it.x - p.x) < 1400 && it.y > -50)
  // 雷
  if (t >= G.thunderAt) { G.thunderAt = t + rr(14, 26); G.flash = 1; sfx('thunder', { vol: 0.55, delay: 0.25 }) }
  G.flash = Math.max(0, G.flash - dt * 2.2)
  G.shake = Math.max(0, G.shake - dt * 3)
  // 先を飛ぶ同じ境遇の人（たまに）
  if (!G.rivalDone && p.x > 14000 && R() < dt * 0.05) { G.rivalDone = 1; G.rival = { x: p.x - 500, y: p.y + 260, t0: t }; }
  if (G.rival) { const rv = G.rival; rv.x += (windAt(rv.x, rv.y, t, G.gusts, null)[0] + 230) * dt; rv.y += Math.sin(t * 2) * 20 * dt - 10 * dt; if (!rv.said && rv.x > p.x - 60) { rv.said = 1; say(pick(T().say.rival)) } if (rv.x > p.x + 1400) G.rival = null }
  // 屋上の猫・おばあちゃん・カラス
  if (p.st === 'run' && G.phase === 'play') {
    const b = B[p.bi]
    for (const pr of b.props) if (!pr.said && Math.abs(pr.x - p.x) < 60 && (pr.t === 'cat' || pr.t === 'granny' || pr.t === 'crow')) {
      pr.said = 1
      if (pr.t === 'cat') { sfx('cat', { vol: 0.5 }); say(T().say.cat[0], 1) }
      else if (pr.t === 'crow') { sfx('crow', { vol: 0.5 }); pr.fly = t }
      else say(pick(T().say.granny))
    }
  }
  for (const f of G.fx) { f.t += dt; f.x += f.vx * dt; f.y += f.vy * dt; f.vy -= (f.g || 0) * dt }
  G.fx = G.fx.filter(f => f.t < f.life)
  // カメラ
  const lookX = p.x + 120 + clamp(p.vx, -100, 300) * 0.25, lookY = p.st === 'fall' && G.phase !== 'down' ? p.y + 120 : Math.max(p.y + 40, 160)
  G.camX = lerp(G.camX, lookX, 1 - Math.exp(-3.2 * dt)); G.camY = lerp(G.camY, lookY, 1 - Math.exp(-2.4 * dt))
  S = s0() * (1 - 0.12 * clamp((p.y - 520) / 400, 0, 1))
  if (G.bub && t > G.bub.until) G.bub = null
  // 音
  if (G.phase !== 'down' && G.phase !== 'home') {
    const [wx] = windAt(p.x, p.y + 50, t, G.gusts, null)
    let near = 0; for (const g of G.gusts) { const f = gustFront(g, t); near = Math.max(near, clamp(1 - Math.abs(f - p.x) / 700, 0, 1)) }
    loopVol('wind', 0.08 + clamp(Math.abs(wx) / 500, 0, 0.5) * 0.6 + near * 0.3)
  }
}
function onEvent(ev) {
  const p = G.p, t = G.t
  if (ev === 'open') { sfx('swish', { vol: 0.5 }); sfx('crinkle', { vol: 0.9, rate: 1.1 }); G.opens++ }
  else if (ev === 'shake') { sfx('swish', { vol: 0.6 }); sfx('cloth', { vol: 0.7 }); burst(p.x, p.y + 110, 'drop', 8); G.opens++ }
  else if (ev === 'flip') { G.flips++; sfx('crinkle', { vol: 1, rate: 0.8 }); sfx('land', { vol: 0.35, rate: 1.4 }); pop(T().pFlip, true, 1.1); if (!G.tips.gust) setTimeout(() => {}, 0); G.tips.gustSeen = 1; burst(p.x, p.y + 110, 'drop', 10) }
  else if (ev === 'jump') { sfx('step', { vol: 0.5 }) }
  else if (ev === 'land' || ev === 'soft') {
    G.landed++; sfx('step', { vol: 0.7 }); sfx('land', { vol: ev === 'soft' ? 0.25 : 0.5 }); burst(p.x, p.y, 'splash', 7)
    if (ev === 'soft') { G.softs++; pop(T().pSoft, false, 0.9) } else if (R() < 0.18) say(pick(T().say.land), 1)
    if (G.flips && !G.tips.gust) tip('gust', T().pGust)
    const nb = B[p.bi], nxt = B[p.bi]
    if (nxt && nxt.vent && !G.tips.vent) tip('vent', T().pVent)
  }
  else if (ev === 'hard') { G.hards++; G.shake = 1; sfx('hard', { vol: 0.9 }); sfx('grunt', { vol: 0.8 }); burst(p.x, p.y, 'splash', 12); miss('hard') }
  else if (ev === 'wall') { G.falls++; G.shake = 0.8; sfx('hard', { vol: 0.8 }); sfx('grunt', { vol: 0.7, delay: 0.1 }); pop(T().pWall, true); burst(p.x, p.y + 60, 'drop', 12) }
  else if (ev === 'fall') { G.falls++; say(pick(T().say.fall), 0.9) }
  else if (ev === 'down') { sfx('bin', { vol: 0.85 }); G.shake = 0.6; burst(p.x, 10, 'splash', 14); miss('fall') }
  else if (ev === 'home') {
    G.home = true; G.phase = 'home'; G.endT = t; pop(T().pHome, false, 2.2); sfx('jgood', { vol: 0.6 }); Snd.duck(0.4, 2.5); burst(p.x, p.y + 80, 'conf', 30)
    G.maxX = Math.max(G.maxX, HOME_X)
  }
}
function miss(why) {
  if (G.phase === 'down' || G.phase === 'home') return
  G.misses++
  drawMisses()
  const p = G.p
  G.fellAt = B[clamp(p.bi, 0, B.length - 1)].kind
  if (why === 'hard') pop(T().pHard, true)
  else if (G.t >= G.popUntil) pop(T().pFall, true)
  if (G.misses >= D.MISSES) { G.phase = 'down'; G.endT = G.t; Snd.duck(0.35, 2.4); sfx('jmeh', { vol: 0.55, delay: 0.6 }); if (why === 'fall') say(pick(T().say.bin), 1.4); return }
  if (why === 'fall') { G.phase = 'respawn'; G.respawnAt = G.t + 1.1 }
}
function respawn() {
  const p = G.p
  // 落ちた谷の先の屋上から（壁にぶつかったら、その建物から）
  let i = p.bi
  if (p.x > B[i].x1) i = Math.min(i + 1, B.length - 1)
  const b = B[i]
  Object.assign(p, { x: b.x0 + 36, y: b.top, vx: 60, vy: 0, st: 'run', bi: i, flip: false, shirt: false, fast: 0 })
  G.phase = 'play'; G.camX = p.x + 120; G.camY = p.y + 40
  G.maxX = Math.max(G.maxX, p.x)
}
function spawnItem(g, k) {
  const r = R()
  const kind = r < 0.1 ? 'wig' : r < 0.55 ? 'shirt' : r < 0.78 ? 'towel' : 'bag'
  const p = G.p
  const x = g.dir < 0 ? p.x + 700 + k * 140 : p.x - 520 - k * 120
  G.items.push({ kind, x, y: p.y + rr(20, 140), vx: g.dir * 200, vy: 0, rot: 0, ph: R() * 6, hit: false })
}
function hitItem(it) {
  const p = G.p
  it.hit = true
  if (it.kind === 'wig') { G.wig = true; pop(T().pWig, false, 1.2); sfx('cloth', { vol: 0.7 }) }
  else if (it.kind === 'bag') { sfx('crinkle', { vol: 0.8 }) }
  else {
    if (p.held && !p.flip) { p.shirt = true; p.shirtT = 0; p.shirtKind = it.kind; G.shirts++; pop(T().pShirt, true, 1.2); sfx('cloth', { vol: 0.8 }) }
    else { G.face = { kind: it.kind, until: G.t + 1.0 }; sfx('cloth', { vol: 0.7 }) }
  }
}
function burst(x, y, type, n) {
  for (let i = 0; i < n; i++) {
    const a = rr(0, Math.PI), sp = type === 'conf' ? rr(120, 320) : rr(50, 160)
    G.fx.push({ type, x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, g: type === 'conf' ? 300 : 600, t: 0, life: type === 'conf' ? rr(1, 1.8) : rr(0.3, 0.6), col: pick(['#ffd34d', '#ff8a8a', '#9fe0ff', '#c0f08a']) })
  }
}

// ---- 描く ----
const INK = '#12141a'
// 遠くの街（2層）。種から決まる
const FAR = Array.from({ length: 40 }, (_, i) => ({ x: i * 120 + hash(i) * 40, w: 70 + hash(i + 5) * 70, h: 260 + hash(i + 9) * 420, red: hash(i + 13) < 0.25 }))
const MID = Array.from({ length: 40 }, (_, i) => ({ x: i * 150 + hash(i + 50) * 60, w: 90 + hash(i + 55) * 80, h: 200 + hash(i + 59) * 320 }))
function drawSky(c) {
  const g = c.createLinearGradient(0, 0, 0, H)
  g.addColorStop(0, '#0b1020'); g.addColorStop(0.55, '#1a2236'); g.addColorStop(1, '#3a3140')
  c.fillStyle = g; c.fillRect(0, 0, W, H)
  // 低い雲（街の明かりで下がオレンジ）
  for (let i = 0; i < 6; i++) {
    const x = ((i * 233 - G.camX * 0.05 + G.t * 6) % (W + 300)) - 150, y = H * (0.08 + (i % 3) * 0.07)
    const cg = c.createRadialGradient(x, y + 10, 10, x, y, 190); cg.addColorStop(0, 'rgba(90,92,116,.42)'); cg.addColorStop(0.6, 'rgba(70,74,98,.2)'); cg.addColorStop(1, 'rgba(60,64,90,0)')
    c.fillStyle = cg; c.beginPath(); c.ellipse(x, y, 200, 46, 0, 0, 7); c.fill()
  }
  if (G.flash > 0) { c.fillStyle = `rgba(220,230,255,${G.flash * 0.55})`; c.fillRect(0, 0, W, H) }
}
function drawSkyline(c) {
  const hor = H * 0.86
  // 遠く
  for (const L of [{ a: FAR, k: 0.12, col: '#1c2335', lit: 'rgba(255,214,140,.5)', s: 0.55 }, { a: MID, k: 0.3, col: '#232b3e', lit: 'rgba(255,214,140,.7)', s: 0.75 }]) {
    const span = 40 * (L.a === FAR ? 120 : 150)
    for (const b of L.a) {
      let x = ((b.x - G.camX * L.k) % span + span) % span - 200
      if (x > W + 50) continue
      const w = b.w * L.s, h = b.h * L.s * (H / 844)
      const y = hor - h + (G.camY - 400) * L.k * 0.4 * S
      c.fillStyle = L.col; c.fillRect(x, y, w, H - y)
      c.fillStyle = L.lit
      for (let r = 0; r < h / 16; r++) for (let q = 0; q < w / 12; q++) if (hash(b.x + r * 7 + q * 13) < 0.16) c.fillRect(x + 3 + q * 12, y + 6 + r * 16, 5, 7)
      if (b.red && Math.sin(G.t * 2 + b.x) > 0) { c.fillStyle = '#ff3b30'; c.beginPath(); c.arc(x + w / 2, y - 3, 2.5, 0, 7); c.fill() }
    }
  }
}
// 奥行き（消失点に向かって少し縮む）
const VPk = 0.07
function back(x, y) { const X = sx(x), Y = sy(y), vx = W * 0.5, vy = H * 0.42; return [X + (vx - X) * VPk, Y + (vy - Y) * VPk] }
function drawBuilding(c, b) {
  const X0 = sx(b.x0), X1 = sx(b.x1), Y = sy(b.top), Yg = sy(0)
  if (X1 < -60 || X0 > W + 60) return
  const k = D.KINDS[b.kind] || { col: '#3b4250', win: '#ffe7a8' }
  const col = b.kind === 'station' ? '#4a5060' : b.kind === 'home' ? '#5a4a3e' : b.kind === 'tower' ? '#2a3140' : k.col
  // 側面
  const [bx0, by0] = back(b.x0, b.top), [bx1, by1] = back(b.x1, b.top)
  c.fillStyle = shade(col, -0.35)
  if (bx1 > X1) { const [, bg1] = back(b.x1, 0); c.beginPath(); c.moveTo(X1, Y); c.lineTo(bx1, by1); c.lineTo(bx1, bg1); c.lineTo(X1, Yg); c.fill() }
  if (bx0 < X0) { const [, bg0] = back(b.x0, 0); c.beginPath(); c.moveTo(X0, Y); c.lineTo(bx0, by0); c.lineTo(bx0, bg0); c.lineTo(X0, Yg); c.fill() }
  // 正面
  c.fillStyle = col; c.fillRect(X0, Y, X1 - X0, Yg - Y)
  // 窓
  if (b.kind !== 'tower') {
    const cw = 34 * S, rh = 42 * S
    const cols = Math.floor((X1 - X0 - 14 * S) / cw), rows = Math.min(16, Math.floor((Yg - Y - 20 * S) / rh))
    for (let r = 0; r < rows; r++) for (let q = 0; q < cols; q++) {
      const lit = b.win ? b.win[(r * 7 + q) % 64] : hash(r * 3 + q) < 0.4
      const wx = X0 + 12 * S + q * cw, wy = Y + 22 * S + r * rh
      c.fillStyle = lit ? (k.win || '#ffe7a8') : 'rgba(10,14,24,.55)'
      c.fillRect(wx, wy, 20 * S, 24 * S)
      if (lit && hash(b.i * 17 + r * 5 + q) < 0.12) { c.fillStyle = 'rgba(20,20,30,.55)'; c.beginPath(); c.arc(wx + 10 * S, wy + 12 * S, 5 * S, 0, 7); c.fill(); c.fillRect(wx + 5 * S, wy + 16 * S, 10 * S, 8 * S) }
    }
  } else { c.fillStyle = 'rgba(255,220,150,.35)'; for (let r = 0; r < 30; r++) for (let q = 0; q < 6; q++) if (hash(r * 11 + q) < 0.3) c.fillRect(X0 + 14 * S + q * 30 * S, Y + 20 * S + r * 36 * S, 16 * S, 20 * S) }
  // 看板（縦の袖看板）
  const sg = b.kind === 'station' ? { ja: '駅', en: 'STATION', ko: '역' } : b.kind === 'home' ? { ja: '我が家', en: 'HOME', ko: '우리집' } : k.sign
  if (sg) {
    const txt = sg[lang], vert = lang !== 'en'
    const sw = (vert ? 30 : 22 + txt.length * 9) * S, shh = (vert ? 24 + [...txt].length * 22 : 30) * S
    const gx = X0 + 18 * S, gy = Y + 40 * S
    c.fillStyle = b.kind === 'station' || b.kind === 'home' ? '#f4f6f8' : (k.signCol || '#c8322a')
    c.shadowColor = b.kind === 'station' || b.kind === 'home' ? 'rgba(255,255,255,.5)' : (k.signCol || '#c8322a'); c.shadowBlur = 16 * S
    c.fillRect(gx, gy, sw, shh); c.shadowBlur = 0
    c.strokeStyle = INK; c.lineWidth = 2; c.strokeRect(gx, gy, sw, shh)
    c.fillStyle = b.kind === 'station' || b.kind === 'home' ? '#1a2a4a' : '#fff'; c.textAlign = 'center'; c.textBaseline = 'middle'
    c.font = `900 ${Math.round(18 * S)}px "Zen Kaku Gothic New","Gothic A1",sans-serif`
    if (vert) [...txt].forEach((ch, j) => c.fillText(ch, gx + sw / 2, gy + 22 * S + j * 22 * S))
    else { c.font = `900 ${Math.round(14 * S)}px "Zen Kaku Gothic New","Gothic A1",sans-serif`; c.fillText(txt, gx + sw / 2, gy + shh / 2) }
  }
  if (b.kind === 'home') {
    // 家の屋根の三角と窓の明かり
    c.fillStyle = '#ffd88a'; c.fillRect(X0 + (X1 - X0) * 0.55, Y + 40 * S, 60 * S, 46 * S)
    c.strokeStyle = INK; c.lineWidth = 2; c.strokeRect(X0 + (X1 - X0) * 0.55, Y + 40 * S, 60 * S, 46 * S)
  }
  // 屋上の面
  c.fillStyle = shade(col, 0.28)
  c.beginPath(); c.moveTo(X0, Y); c.lineTo(X1, Y); c.lineTo(bx1, by1); c.lineTo(bx0, by0); c.closePath(); c.fill()
  c.strokeStyle = INK; c.lineWidth = Math.max(1.5, 2.2 * S)
  c.beginPath(); c.moveTo(X0, Y); c.lineTo(X1, Y); c.stroke()
  // 水たまり（雨で光る）
  c.fillStyle = 'rgba(180,200,240,.25)'; c.beginPath(); c.ellipse((X0 + X1) / 2 + (hash(b.i) - 0.5) * (X1 - X0) * 0.5, (Y + by0) / 2, 30 * S, 3 * S, 0, 0, 7); c.fill()
  // 手すり
  c.strokeStyle = 'rgba(200,210,230,.55)'; c.lineWidth = 1.4
  c.beginPath(); c.moveTo(bx0, by0 - 14 * S); c.lineTo(bx1, by1 - 14 * S); c.stroke()
  for (let x = b.x0; x <= b.x1; x += 40) { const [qx, qy] = back(x, b.top); c.beginPath(); c.moveTo(qx, qy); c.lineTo(qx, qy - 14 * S); c.stroke() }
}
function shade(hex, k) {
  const n = parseInt(hex.slice(1), 16), r = n >> 16, g = (n >> 8) & 255, b = n & 255
  const f = v => Math.round(k > 0 ? v + (255 - v) * k : v * (1 + k))
  return `rgb(${f(r)},${f(g)},${f(b)})`
}
function drawAlley(c) {
  const Yg = sy(0)
  if (Yg > H + 10) return
  c.fillStyle = '#15171f'; c.fillRect(0, Yg, W, H - Yg + 10)
  // 谷間のゴミ箱と室外機
  for (let i = 0; i < B.length - 1; i++) {
    const a = B[i], b = B[i + 1], X = sx((a.x1 + b.x0) / 2)
    if (X < -80 || X > W + 80) continue
    c.fillStyle = '#2d5a3a'; c.fillRect(X - 18 * S, Yg - 30 * S, 36 * S, 30 * S); c.strokeStyle = INK; c.lineWidth = 2; c.strokeRect(X - 18 * S, Yg - 30 * S, 36 * S, 30 * S)
    c.fillStyle = '#244a30'; c.fillRect(X - 21 * S, Yg - 36 * S, 42 * S, 7 * S)
  }
}
function drawVents(c) {
  for (let i = 0; i < B.length - 1; i++) {
    const v = B[i].vent
    if (v) {
      const X = sx(v.x), top = B[i + 1].top + 280
      if (X < -100 || X > W + 100) continue
      // 室外機の列と、上がる湯気
      const Yg = sy(0)
      for (let k = -1; k <= 1; k++) { c.fillStyle = '#c9ccd2'; c.fillRect(X + k * 30 * S - 13 * S, Yg - 26 * S, 26 * S, 26 * S); c.strokeStyle = INK; c.lineWidth = 1.5; c.strokeRect(X + k * 30 * S - 13 * S, Yg - 26 * S, 26 * S, 26 * S); c.beginPath(); c.arc(X + k * 30 * S, Yg - 13 * S, 8 * S, 0, 7); c.stroke() }
      for (let k = 0; k < 18; k++) {
        const ph = (G.t * 0.55 + k / 18) % 1, y = ph * top, ox = Math.sin(k * 2.3 + G.t * 2) * v.w * 0.32
        const a = 0.22 * Math.sin(ph * Math.PI)
        const r = (18 + ph * 34) * S, cxp = X + ox * S, cyp = sy(y)
        const sg = c.createRadialGradient(cxp, cyp, 0, cxp, cyp, r); sg.addColorStop(0, `rgba(240,244,252,${a * 1.6})`); sg.addColorStop(1, 'rgba(240,244,252,0)')
        c.fillStyle = sg; c.beginPath(); c.arc(cxp, cyp, r, 0, 7); c.fill()
      }
      // 上向きの印
      c.strokeStyle = 'rgba(255,255,255,.35)'; c.lineWidth = 2.5; c.lineCap = 'round'
      for (let k = 0; k < 3; k++) { const y = ((G.t * 220 + k * 160) % (top - 40)) + 40; const Y = sy(y), ox = (k - 1) * v.w * 0.25 * S; c.beginPath(); c.moveTo(X + ox - 7 * S, Y + 7 * S); c.lineTo(X + ox, Y); c.lineTo(X + ox + 7 * S, Y + 7 * S); c.stroke() }
    }
    const dn = B[i].down
    if (dn) {
      const X = sx(dn.x); if (X < -100 || X > W + 100) continue
      c.strokeStyle = 'rgba(160,180,220,.32)'; c.lineWidth = 2
      for (let k = 0; k < 16; k++) { const y = 900 - ((G.t * 700 + k * 61) % 900), ox = (hash(k) - 0.5) * dn.w; c.beginPath(); c.moveTo(sx(dn.x + ox), sy(y)); c.lineTo(sx(dn.x + ox), sy(y - 60)); c.stroke() }
    }
  }
}
// 屋上の物
function drawProp(c, b, pr) {
  const X = sx(pr.x), Y = sy(b.top)
  if (X < -80 || X > W + 80) return
  const [wx] = windAt(pr.x, b.top + 60, G.t, G.gusts, null)
  const bend = clamp(wx / 400, -1.3, 1.3)
  c.lineWidth = Math.max(1.4, 2 * S); c.strokeStyle = INK; c.lineCap = 'round'; c.lineJoin = 'round'
  const [, by] = back(pr.x, b.top); const yb = (Y + by) / 2
  if (pr.t === 'laundry') {
    // 物干し（風でなびく洗濯物が風の向きと強さ）
    const L = 80 * S, h = 66 * S
    c.beginPath(); c.moveTo(X - L / 2, yb); c.lineTo(X - L / 2, yb - h); c.moveTo(X + L / 2, yb); c.lineTo(X + L / 2, yb - h); c.moveTo(X - L / 2, yb - h); c.lineTo(X + L / 2, yb - h); c.stroke()
    const cols = ['#e8e2d0', '#7aa0d8', '#e88a8a']
    for (let k = 0; k < 3; k++) {
      const x0 = X - L / 2 + (10 + k * 24) * S, flap = Math.sin(G.t * (6 + Math.abs(bend) * 10) + k * 2) * 0.12
      c.save(); c.translate(x0 + 9 * S, yb - h); c.rotate(-bend * 1.15 + flap * Math.abs(bend + 0.2))
      c.fillStyle = cols[k]; c.fillRect(-8 * S, 0, 16 * S, 22 * S); c.strokeRect(-8 * S, 0, 16 * S, 22 * S)
      c.restore()
    }
  } else if (pr.t === 'flag') {
    // のぼり旗
    const h = 90 * S
    c.beginPath(); c.moveTo(X, yb); c.lineTo(X, yb - h); c.stroke()
    const dir = bend >= 0 ? 1 : -1, len = (18 + Math.min(1, Math.abs(bend)) * 30) * S, drop = (1 - Math.min(1, Math.abs(bend))) * 30 * S
    c.fillStyle = '#e8463a'; c.beginPath(); c.moveTo(X, yb - h)
    const wv = Math.sin(G.t * (8 + Math.abs(bend) * 12)) * 5 * S
    c.quadraticCurveTo(X + dir * len * 0.5, yb - h + 4 * S + wv, X + dir * len, yb - h + drop + wv)
    c.lineTo(X + dir * len, yb - h + 22 * S + drop + wv); c.quadraticCurveTo(X + dir * len * 0.5, yb - h + 26 * S - wv, X, yb - h + 26 * S); c.closePath(); c.fill(); c.stroke()
  } else if (pr.t === 'tank') {
    c.fillStyle = '#b8bcc4'; c.fillRect(X - 26 * S, yb - 60 * S, 52 * S, 44 * S); c.strokeRect(X - 26 * S, yb - 60 * S, 52 * S, 44 * S)
    c.beginPath(); c.moveTo(X - 20 * S, yb - 16 * S); c.lineTo(X - 20 * S, yb); c.moveTo(X + 20 * S, yb - 16 * S); c.lineTo(X + 20 * S, yb); c.stroke()
  } else if (pr.t === 'ac') {
    c.fillStyle = '#d6d8dc'; c.fillRect(X - 20 * S, yb - 26 * S, 40 * S, 26 * S); c.strokeRect(X - 20 * S, yb - 26 * S, 40 * S, 26 * S)
    c.beginPath(); c.arc(X - 4 * S, yb - 13 * S, 8 * S, 0, 7); c.stroke()
  } else if (pr.t === 'antenna') {
    c.beginPath(); c.moveTo(X, yb); c.lineTo(X, yb - 80 * S); for (let k = 0; k < 4; k++) { c.moveTo(X - (16 - k * 3) * S, yb - (50 + k * 8) * S); c.lineTo(X + (16 - k * 3) * S, yb - (50 + k * 8) * S) } c.stroke()
  } else if (pr.t === 'cat') {
    c.fillStyle = '#2a2a2a'; c.beginPath(); c.ellipse(X, yb - 10 * S, 14 * S, 9 * S, 0, 0, 7); c.fill(); c.beginPath(); c.arc(X + 12 * S, yb - 20 * S, 7 * S, 0, 7); c.fill()
    c.beginPath(); c.moveTo(X + 8 * S, yb - 25 * S); c.lineTo(X + 10 * S, yb - 32 * S); c.lineTo(X + 13 * S, yb - 26 * S); c.moveTo(X + 13 * S, yb - 26 * S); c.lineTo(X + 17 * S, yb - 31 * S); c.lineTo(X + 18 * S, yb - 23 * S); c.fill()
    c.fillStyle = '#ffd34d'; c.fillRect(X + 13 * S, yb - 22 * S, 2 * S, 2 * S)
    c.strokeStyle = '#2a2a2a'; c.lineWidth = 3 * S; c.beginPath(); c.moveTo(X - 13 * S, yb - 10 * S); c.quadraticCurveTo(X - 26 * S, yb - 16 * S + Math.sin(G.t * 3) * 4 * S, X - 22 * S, yb - 28 * S); c.stroke()
  } else if (pr.t === 'crow') {
    const fy = pr.fly ? (G.t - pr.fly) * 160 * S : 0, fx = pr.fly ? (G.t - pr.fly) * 120 * S : 0
    c.fillStyle = '#111'; c.beginPath(); c.ellipse(X + fx, yb - 50 * S - fy, 11 * S, 7 * S, -0.2, 0, 7); c.fill(); c.beginPath(); c.arc(X + 9 * S + fx, yb - 56 * S - fy, 5 * S, 0, 7); c.fill()
    c.beginPath(); c.moveTo(X + 13 * S + fx, yb - 57 * S - fy); c.lineTo(X + 20 * S + fx, yb - 55 * S - fy); c.lineTo(X + 13 * S + fx, yb - 54 * S - fy); c.fill()
    if (!pr.fly) { c.beginPath(); c.moveTo(X, yb); c.lineTo(X, yb - 44 * S); c.stroke() }
  } else if (pr.t === 'granny') {
    // 夜中の2時に植木に水をやるおばあちゃん
    c.fillStyle = '#8a6a9a'; c.beginPath(); c.moveTo(X - 12 * S, yb); c.lineTo(X - 8 * S, yb - 34 * S); c.lineTo(X + 8 * S, yb - 34 * S); c.lineTo(X + 12 * S, yb); c.closePath(); c.fill(); c.stroke()
    c.fillStyle = '#f0d0b0'; c.beginPath(); c.arc(X, yb - 42 * S, 8 * S, 0, 7); c.fill(); c.stroke()
    c.fillStyle = '#ddd'; c.beginPath(); c.arc(X - 2 * S, yb - 50 * S, 6 * S, 0, 7); c.fill()
    c.fillStyle = '#3a8a4a'; c.fillRect(X + 18 * S, yb - 14 * S, 16 * S, 14 * S); c.fillStyle = '#5ab06a'; c.beginPath(); c.arc(X + 26 * S, yb - 20 * S, 9 * S, 0, 7); c.fill()
    c.strokeStyle = '#7ab0d8'; c.beginPath(); c.moveTo(X + 8 * S, yb - 28 * S); c.lineTo(X + 18 * S, yb - 26 * S); c.stroke()
  } else if (pr.t === 'wife') {
    c.fillStyle = '#d88aa0'; c.beginPath(); c.moveTo(X - 12 * S, yb); c.lineTo(X - 9 * S, yb - 38 * S); c.lineTo(X + 9 * S, yb - 38 * S); c.lineTo(X + 12 * S, yb); c.closePath(); c.fill(); c.stroke()
    c.fillStyle = '#f0d0b0'; c.beginPath(); c.arc(X, yb - 47 * S, 9 * S, 0, 7); c.fill(); c.stroke()
    c.fillStyle = '#2a2020'; c.beginPath(); c.arc(X, yb - 51 * S, 9 * S, Math.PI, 0); c.fill()
  } else if (pr.t === 'sign') {
    // 駅の屋上の発車標
    c.fillStyle = '#111'; c.fillRect(X - 50 * S, yb - 70 * S, 100 * S, 30 * S); c.strokeRect(X - 50 * S, yb - 70 * S, 100 * S, 30 * S)
    c.fillStyle = '#ff9a2a'; c.font = `${Math.round(13 * S)}px "DotGothic16","Nanum Gothic Coding",monospace`; c.textAlign = 'center'; c.textBaseline = 'middle'
    c.fillText(T().board[0] + ' ' + T().board[1], X, yb - 55 * S)
    c.beginPath(); c.moveTo(X - 40 * S, yb - 40 * S); c.lineTo(X - 40 * S, yb); c.moveTo(X + 40 * S, yb - 40 * S); c.lineTo(X + 40 * S, yb); c.stroke()
  }
}
// ビニール傘のサラリーマン。x,y は足元（画面）、s は大きさ。o.pose: run / open / closed / flip / stun / fall / home
function drawMan(c, x, y, s, o) {
  const pose = o.pose, t = o.t || 0, lean = o.lean || 0
  c.save(); c.translate(x, y); c.lineJoin = 'round'; c.lineCap = 'round'
  const L = Math.max(1.4, 2.2 * s)
  c.lineWidth = L; c.strokeStyle = INK
  if (pose === 'stun') {
    // ぐきっ（しゃがんで腰をおさえる）
    c.fillStyle = '#2b3550'; c.beginPath(); c.ellipse(0, -18 * s, 16 * s, 14 * s, 0.3, 0, 7); c.fill(); c.stroke()
    c.fillStyle = '#f2d2b0'; c.beginPath(); c.arc(12 * s, -34 * s, 9 * s, 0, 7); c.fill(); c.stroke()
    c.fillStyle = INK; c.beginPath(); c.arc(12 * s, -39 * s, 9 * s, Math.PI * 1.05, Math.PI * 1.95); c.fill()
    c.beginPath(); c.moveTo(9 * s, -33 * s); c.lineTo(12 * s, -32 * s); c.moveTo(15 * s, -33 * s); c.lineTo(18 * s, -32 * s); c.stroke()
    for (let k = 0; k < 3; k++) { c.beginPath(); c.moveTo((-6 + k * 8) * s, -40 * s); c.lineTo((-8 + k * 8) * s, -48 * s); c.stroke() }
    drawUmb(c, -26 * s, -10 * s, s, 'closed', -1.2, t)
    c.restore(); return
  }
  c.rotate(lean)
  const run = pose === 'run'
  const ph = run ? Math.sin(t * 13) : 0
  const air = pose === 'open' || pose === 'closed' || pose === 'flip' || pose === 'fall'
  // 脚
  c.strokeStyle = '#3a4560'; c.lineWidth = 6 * s
  const kick = air ? Math.sin(t * (pose === 'open' ? 3 : 14)) : 0
  const lg = (sgn, a) => { c.beginPath(); c.moveTo(sgn * 3 * s, -30 * s); c.lineTo(sgn * 3 * s + Math.sin(a) * 14 * s, -15 * s); c.lineTo(sgn * 3 * s + Math.sin(a) * 18 * s + (air ? 2 : 0) * s, 0); c.stroke() }
  lg(1, run ? ph * 0.8 : kick * 0.4 + 0.15); lg(-1, run ? -ph * 0.8 : -kick * 0.4 - 0.1)
  // 靴
  c.fillStyle = INK
  // 胴（スーツ）
  c.lineWidth = L; c.strokeStyle = INK
  c.fillStyle = '#2b3550'; c.beginPath(); c.moveTo(-11 * s, -32 * s); c.lineTo(-12 * s, -58 * s); c.quadraticCurveTo(0, -64 * s, 12 * s, -58 * s); c.lineTo(11 * s, -32 * s); c.closePath(); c.fill(); c.stroke()
  // シャツとネクタイ（風でなびく）
  c.fillStyle = '#f4f4f4'; c.beginPath(); c.moveTo(-5 * s, -60 * s); c.lineTo(0, -48 * s); c.lineTo(5 * s, -60 * s); c.closePath(); c.fill()
  const tw = clamp(o.tie || 0, -1, 1)
  c.fillStyle = '#c8322a'; c.beginPath(); c.moveTo(-2 * s, -58 * s); c.lineTo(2 * s, -58 * s); c.lineTo(2 * s - tw * 10 * s, -42 * s - Math.abs(tw) * 6 * s); c.lineTo(-2 * s - tw * 12 * s, -44 * s - Math.abs(tw) * 6 * s); c.closePath(); c.fill()
  // かばん（反対の手）
  const bag = air ? Math.sin(t * 5) * 6 * s : ph * 3 * s
  c.strokeStyle = INK; c.beginPath(); c.moveTo(-10 * s, -54 * s); c.lineTo(-18 * s, -38 * s + bag * 0.3); c.stroke()
  c.fillStyle = '#3a2a1e'; c.fillRect(-28 * s, -38 * s + bag * 0.3, 18 * s, 13 * s); c.strokeRect(-28 * s, -38 * s + bag * 0.3, 18 * s, 13 * s)
  // 頭
  const panic = pose === 'flip' || pose === 'fall' || pose === 'closed'
  c.fillStyle = '#f2d2b0'; c.beginPath(); c.arc(1 * s, -72 * s, 10 * s, 0, 7); c.fill(); c.stroke()
  if (o.wig) { c.fillStyle = '#c9a050'; c.beginPath(); c.ellipse(1 * s, -80 * s, 13 * s, 8 * s, 0.1, Math.PI, 0); c.fill(); c.stroke(); c.beginPath(); c.moveTo(-11 * s, -78 * s); c.quadraticCurveTo(-16 * s, -70 * s, -13 * s, -64 * s); c.stroke() }
  else { c.fillStyle = INK; c.beginPath(); c.arc(1 * s, -76 * s, 10 * s, Math.PI * 1.05, Math.PI * 1.98); c.fill() }
  // 顔
  c.fillStyle = INK
  if (panic) { c.beginPath(); c.arc(5 * s, -72 * s, 1.8 * s, 0, 7); c.arc(-1 * s, -72 * s, 1.8 * s, 0, 7); c.fill(); c.beginPath(); c.ellipse(3 * s, -66 * s, 2.4 * s, 3 * s, 0, 0, 7); c.fill() }
  else { c.beginPath(); c.moveTo(3 * s, -72 * s); c.lineTo(7 * s, -72 * s); c.moveTo(-3 * s, -72 * s); c.lineTo(0, -72 * s); c.stroke(); c.beginPath(); c.moveTo(1 * s, -66 * s); c.quadraticCurveTo(4 * s, pose === 'home' ? -63 * s : -66 * s, 7 * s, -66 * s); c.stroke() }
  if (o.face) { c.fillStyle = o.face === 'towel' ? '#e8e2d0' : '#7aa0d8'; c.beginPath(); c.ellipse(4 * s, -71 * s, 13 * s, 10 * s, 0.2, 0, 7); c.fill(); c.stroke() }
  // 傘を持つ腕
  const hx = 8 * s, hy = pose === 'closed' || pose === 'fall' ? -96 * s : -100 * s
  c.strokeStyle = INK; c.lineWidth = L; c.beginPath(); c.moveTo(9 * s, -56 * s); c.lineTo(hx, hy + 6 * s); c.stroke()
  c.fillStyle = '#f2d2b0'; c.beginPath(); c.arc(hx, hy + 6 * s, 3.5 * s, 0, 7); c.fill(); c.stroke()
  if (pose === 'fall') drawUmb(c, hx, hy, s, o.flip ? 'flip' : 'closed', 0, t, o)
  else drawUmb(c, hx, hy, s, pose === 'run' ? (o.open ? (o.flip ? 'flip' : 'open') : 'closed') : pose === 'home' ? 'closed' : pose, (o.tilt || 0), t, o)
  c.restore()
}
// ビニール傘
function drawUmb(c, x, y, s, st, tilt, t, o = {}) {
  c.save(); c.translate(x, y); c.rotate(tilt)
  const L = Math.max(1.2, 2 * s)
  c.lineWidth = L; c.strokeStyle = INK
  // 柄（白い J 字）
  c.strokeStyle = '#f0f0f0'; c.lineWidth = 3.2 * s; c.beginPath(); c.moveTo(0, 10 * s); c.lineTo(0, -6 * s); c.stroke()
  c.beginPath(); c.arc(-4 * s, 10 * s, 4 * s, 0, Math.PI); c.stroke()
  c.strokeStyle = INK; c.lineWidth = L * 0.6
  if (st === 'open') {
    const R = 48 * s, top = -44 * s
    c.strokeStyle = '#cfd8e0'; c.lineWidth = 1.6 * s; c.beginPath(); c.moveTo(0, 6 * s); c.lineTo(0, top - 6 * s); c.stroke()
    c.fillStyle = 'rgba(225,238,250,.42)'
    c.beginPath(); c.moveTo(-R, -4 * s)
    for (let k = 0; k < 8; k++) { const a0 = -R + k * R / 4, a1 = a0 + R / 4; c.quadraticCurveTo((a0 + a1) / 2, 2 * s, a1, -4 * s) }
    c.quadraticCurveTo(R * 0.9, top * 1.05, 0, top); c.quadraticCurveTo(-R * 0.9, top * 1.05, -R, -4 * s); c.closePath(); c.fill()
    c.strokeStyle = 'rgba(255,255,255,.9)'; c.lineWidth = 1.8 * s; c.stroke()
    // 骨
    c.strokeStyle = 'rgba(80,90,100,.55)'; c.lineWidth = 1.1 * s
    for (let k = -3; k <= 3; k++) { c.beginPath(); c.moveTo(0, top); c.quadraticCurveTo(k * R * 0.22, top * 0.75, k * R / 3.4, -4 * s); c.stroke() }
    // 雨粒
    c.fillStyle = 'rgba(255,255,255,.7)'; for (let k = 0; k < 5; k++) { const u = hash(k * 3 + Math.floor(t * 2)) - 0.5; c.beginPath(); c.arc(u * R * 1.3, top * 0.5 + hash(k) * 10 * s, 1.6 * s, 0, 7); c.fill() }
    if (o.shirt) { c.fillStyle = o.shirtKind === 'towel' ? '#e8e2d0' : '#7aa0d8'; c.save(); c.translate(R * 0.2, top * 0.7); c.rotate(0.4 + Math.sin(t * 9) * 0.1); c.fillRect(-14 * s, -10 * s, 28 * s, 20 * s); c.strokeStyle = INK; c.lineWidth = L * 0.7; c.strokeRect(-14 * s, -10 * s, 28 * s, 20 * s); c.restore() }
  } else if (st === 'flip') {
    // 裏返った（おわん形・骨が折れて外へ）
    const R = 44 * s, top = -18 * s
    c.fillStyle = 'rgba(225,238,250,.4)'
    c.beginPath(); c.moveTo(-R, -40 * s); c.quadraticCurveTo(-R * 0.6, top + 10 * s, 0, top); c.quadraticCurveTo(R * 0.6, top + 10 * s, R, -46 * s)
    c.lineTo(R * 0.7, -34 * s); c.lineTo(R * 0.4, -44 * s); c.lineTo(0, -30 * s); c.lineTo(-R * 0.4, -46 * s); c.lineTo(-R * 0.7, -32 * s); c.closePath(); c.fill()
    c.strokeStyle = 'rgba(255,255,255,.9)'; c.lineWidth = 1.8 * s; c.stroke()
    c.strokeStyle = 'rgba(80,90,100,.7)'; c.lineWidth = 1.3 * s
    for (const [ex, ey] of [[-R, -40], [-R * 0.4, -46], [R * 0.4, -44], [R, -46]]) { c.beginPath(); c.moveTo(0, top); c.lineTo(ex, ey * s); c.stroke() }
    c.strokeStyle = '#cfd8e0'; c.lineWidth = 1.6 * s; c.beginPath(); c.moveTo(0, 6 * s); c.lineTo(0, top); c.stroke()
  } else {
    // とじている（細い巻き）
    c.fillStyle = 'rgba(225,238,250,.6)'; c.beginPath(); c.moveTo(-4 * s, -6 * s); c.lineTo(4 * s, -6 * s); c.lineTo(1 * s, -50 * s); c.lineTo(-1 * s, -50 * s); c.closePath(); c.fill()
    c.strokeStyle = 'rgba(255,255,255,.85)'; c.lineWidth = 1.4 * s; c.stroke()
    c.strokeStyle = '#cfd8e0'; c.beginPath(); c.moveTo(0, -50 * s); c.lineTo(0, -56 * s); c.stroke()
  }
  c.restore()
}
function poseOf(p) {
  if (G.phase === 'home' || p.st === 'home') return 'home'
  if (p.st === 'stun') return 'stun'
  if (p.st === 'fall') return 'fall'
  if (p.st === 'run') return 'run'
  if (p.held && !p.flip) return 'open'
  if (p.flip) return 'flip'
  return 'closed'
}
function drawPlayer(c) {
  const p = G.p
  const X = sx(p.x), Y = sy(p.y)
  if (G.phase === 'down') {
    // 路地のゴミ箱に頭から（足だけ出る）
    const k = clamp((G.t - G.endT) / 0.3, 0, 1)
    c.save(); c.translate(X, Y); c.strokeStyle = INK; c.lineWidth = 6 * S; c.lineCap = 'round'
    c.fillStyle = '#2d5a3a'; c.fillRect(-20 * S, -32 * S, 40 * S, 32 * S); c.strokeStyle = INK; c.lineWidth = 2; c.strokeRect(-20 * S, -32 * S, 40 * S, 32 * S)
    c.strokeStyle = '#1e2638'; c.lineWidth = 6 * S
    const wig = Math.sin(G.t * 10) * 4 * S * k
    c.beginPath(); c.moveTo(-5 * S, -32 * S); c.lineTo(-10 * S + wig, -60 * S * k); c.moveTo(5 * S, -32 * S); c.lineTo(10 * S - wig, -58 * S * k); c.stroke()
    drawUmb(c, 32 * S, -6 * S, S, p.flip ? 'flip' : 'closed', 1.3, G.t)
    c.restore(); return
  }
  const pose = poseOf(p)
  const [wx] = windAt(p.x, p.y + 50, G.t, G.gusts, null)
  const lean = pose === 'run' ? 0.12 : pose === 'open' ? clamp((wx - p.vx) / 1500, -0.25, 0.25) : pose === 'fall' ? Math.sin(G.t * 8) * 0.6 : pose === 'closed' ? -0.05 : 0
  const tilt = pose === 'open' || pose === 'run' ? clamp((wx - p.vx) / 900, -0.4, 0.4) : 0
  drawMan(c, X, Y, S * 1.45, { pose, t: G.t, lean, tilt, open: p.held && !p.flip, flip: p.flip, wig: G.wig, tie: (wx - p.vx) / 300, shirt: p.shirt, shirtKind: p.shirtKind, face: G.face && G.t < G.face.until ? G.face.kind : null })
}
function drawItems(c) {
  for (const it of G.items) {
    const X = sx(it.x), Y = sy(it.y)
    if (X < -60 || X > W + 60) continue
    c.save(); c.translate(X, Y); c.rotate(it.rot); c.lineWidth = 2; c.strokeStyle = INK
    if (it.kind === 'shirt') { c.fillStyle = '#7aa0d8'; c.beginPath(); c.moveTo(-14 * S, -10 * S); c.lineTo(-6 * S, -14 * S); c.lineTo(6 * S, -14 * S); c.lineTo(14 * S, -10 * S); c.lineTo(10 * S, -2 * S); c.lineTo(8 * S, -4 * S); c.lineTo(8 * S, 14 * S); c.lineTo(-8 * S, 14 * S); c.lineTo(-8 * S, -4 * S); c.lineTo(-10 * S, -2 * S); c.closePath(); c.fill(); c.stroke() }
    else if (it.kind === 'towel') { c.fillStyle = '#e8e2d0'; c.beginPath(); c.moveTo(-16 * S, -8 * S); c.quadraticCurveTo(0, -14 * S + Math.sin(G.t * 9) * 4 * S, 16 * S, -8 * S); c.lineTo(14 * S, 10 * S); c.quadraticCurveTo(0, 4 * S, -14 * S, 10 * S); c.closePath(); c.fill(); c.stroke() }
    else if (it.kind === 'wig') { c.fillStyle = '#c9a050'; c.beginPath(); c.ellipse(0, 0, 15 * S, 9 * S, 0, Math.PI, 0); c.fill(); c.stroke(); c.beginPath(); c.moveTo(-14 * S, 0); c.quadraticCurveTo(-18 * S, 8 * S, -12 * S, 12 * S); c.moveTo(14 * S, 0); c.quadraticCurveTo(18 * S, 8 * S, 12 * S, 12 * S); c.stroke() }
    else { c.fillStyle = 'rgba(240,240,240,.7)'; c.beginPath(); c.moveTo(-10 * S, -12 * S); c.lineTo(10 * S, -12 * S); c.lineTo(13 * S, 12 * S); c.lineTo(-13 * S, 12 * S); c.closePath(); c.fill(); c.stroke(); c.beginPath(); c.arc(-5 * S, -12 * S, 4 * S, Math.PI, 0); c.arc(5 * S, -12 * S, 4 * S, Math.PI, 0); c.stroke() }
    c.restore()
  }
  if (G.rival) {
    const rv = G.rival
    drawMan(c, sx(rv.x), sy(rv.y), S * 1.05, { pose: 'open', t: G.t + 1, tilt: 0.2 })
  }
}
// 雨（画面の粒。風で傾く。突風の中は横なぐり）
const DROPS = Array.from({ length: 170 }, (_, i) => ({ u: hash(i * 3.1), v: hash(i * 7.7), l: 0.6 + hash(i * 1.3) * 0.8, z: hash(i * 5.5) < 0.35 ? 1 : 0 }))
function drawRain(c) {
  c.lineCap = 'round'
  for (const d of DROPS) {
    const wxw = G.camX + (d.u * W - W * 0.5) / S
    const [wx] = windAt(wxw, G.camY, G.t, G.gusts, null)
    const spd = 1150, vx = wx * 1.1
    const per = (H + 120) / (spd * S)
    const ph = ((G.t / per + d.v) % 1)
    const y = ph * (H + 120) - 60, x = ((d.u * W + vx * S * ph * per) % (W + 80) + W + 80) % (W + 80) - 40
    const len = (14 + d.z * 10) * d.l * S * 1.4
    const n = Math.hypot(vx, spd)
    c.strokeStyle = d.z ? 'rgba(200,215,240,.42)' : 'rgba(170,185,215,.25)'; c.lineWidth = d.z ? 1.6 : 1
    c.beginPath(); c.moveTo(x, y); c.lineTo(x - vx / n * len, y - spd / n * len); c.stroke()
  }
  // 突風の前ぶれ（白い横なぐりの線が近づいてくる）
  for (const g of G.gusts) {
    const f = gustFront(g, G.t)
    for (let k = 0; k < 14; k++) {
      const u = hash(k + g.id * 3), x = g.dir < 0 ? f + u * g.len : f - u * g.len
      const X = sx(x); if (X < -60 || X > W + 60) continue
      const Y = H * (0.12 + hash(k * 7 + g.id) * 0.7)
      c.strokeStyle = 'rgba(235,240,255,.5)'; c.lineWidth = 2
      c.beginPath(); c.moveTo(X, Y); c.lineTo(X - g.dir * 46, Y + 3); c.stroke()
    }
  }
}
function drawFx(c) {
  for (const f of G.fx) {
    const X = sx(f.x), Y = sy(f.y), a = 1 - f.t / f.life
    c.globalAlpha = clamp(a * 1.5, 0, 1)
    if (f.type === 'conf') { c.fillStyle = f.col; c.fillRect(X - 3, Y - 2, 7, 4) }
    else { c.strokeStyle = 'rgba(210,225,250,.9)'; c.lineWidth = 1.6; c.beginPath(); c.moveTo(X, Y); c.lineTo(X - f.vx * 0.04, Y + f.vy * 0.04); c.stroke() }
  }
  c.globalAlpha = 1
}
function render() {
  if (G.scene !== 'play') return
  const c = cx
  c.setTransform(DPR, 0, 0, DPR, 0, 0)
  const sh = G.shake > 0 ? (hash(G.t * 60) - 0.5) * 10 * G.shake : 0
  c.translate(sh, 0)
  drawSky(c); drawSkyline(c)
  for (const b of B) drawBuilding(c, b)
  drawAlley(c); drawVents(c)
  for (const b of B) { if (sx(b.x1) < -80 || sx(b.x0) > W + 80) continue; for (const pr of b.props) drawProp(c, b, pr) }
  drawPlayer(c); drawItems(c); drawFx(c); drawRain(c)
  hud()
}
let lastHud = ''
function hud() {
  const rest = Math.max(0, D.HOME_M - G.dist)
  const s = `${rest}|${G.misses}|${G.p.bi}`
  if (s !== lastHud) {
    lastHud = s
    $('#hL0').style.visibility = G.home ? 'hidden' : ''
    $('#hN').textContent = G.home ? T().resHome : rest.toLocaleString()
    $('#hU').textContent = G.home ? '' : T().m
    $('#hK').textContent = T().ken(Math.max(1, G.p.bi + 1))
  }
  const b = $('#bub')
  if (G.bub) { if (b.textContent !== G.bub.text) b.textContent = G.bub.text; b.style.left = clamp(sx(G.p.x), 70, W - 70) + 'px'; b.style.top = clamp(sy(G.p.y) - 160 * S, 120, H - 40) + 'px'; b.classList.add('on') } else b.classList.remove('on')
}
function drawMisses() { $('#hX').innerHTML = Array.from({ length: D.MISSES }, (_, i) => `<i class="${i < G.misses ? 'on' : ''}"><svg viewBox="0 0 20 20"><path d="M2 10Q10 0 18 10Q14 8 10 10Q6 8 2 10Z"/><path d="M10 10v6a2 2 0 0 1-4 0"/></svg></i>`).join('') }

// ---- 時計（固定60Hz・performance.now で数える） ----
let lastT = performance.now(), acc = 0
function frame() {
  requestAnimationFrame(frame)
  const now = performance.now()
  let d = (now - lastT) / 1000; lastT = now
  if (G.paused) return
  if (d > 0.25) d = 0.25
  acc += d
  while (acc >= 1 / 60) { update(1 / 60); acc -= 1 / 60; G.steps = (G.steps || 0) + 1 }
  if (G.scene === 'play') render()
  else if (G.scene === 'title') drawTitleArt()
}

// ---- タイトル ----
const ta = $('#tArt'), tc = ta.getContext('2d')
function sizeTitleArt() { const r = ta.getBoundingClientRect(); if (!r.width) return; ta.width = Math.round(r.width * DPR); ta.height = Math.round(r.height * DPR); ta._w = r.width; ta._h = r.height }
let tt = 0
function drawTitleArt() {
  tt += 1 / 60
  if (!ta._w) sizeTitleArt()
  const w = ta._w, h = ta._h; if (!w || !h) return
  const c = tc; c.setTransform(DPR, 0, 0, DPR, 0, 0); c.clearRect(0, 0, w, h)
  const s = Math.min(w / 330, h / 330)
  // 手前の屋上の角
  const ry = h * 0.86
  c.fillStyle = '#3b4250'; c.fillRect(0, ry, w * 0.52, h - ry); c.fillStyle = '#5a6272'; c.fillRect(0, ry - 8 * s, w * 0.52, 8 * s)
  c.strokeStyle = INK; c.lineWidth = 2; c.beginPath(); c.moveTo(0, ry); c.lineTo(w * 0.52, ry); c.stroke()
  c.fillStyle = '#ffe7a8'; for (let q = 0; q < 4; q++) c.fillRect(14 * s + q * 34 * s, ry + 16 * s, 18 * s, 22 * s)
  c.fillStyle = '#4b3a33'; c.fillRect(w * 0.7, h * 0.95, w * 0.3, h)
  // 空を飛ぶサラリーマン
  const fx = w * 0.62 + Math.sin(tt * 0.9) * 10 * s, fy = h * 0.62 + Math.sin(tt * 1.3) * 8 * s
  drawMan(c, fx, fy, s * 1.5, { pose: 'open', t: tt, tilt: 0.25 + Math.sin(tt * 1.7) * 0.06, lean: 0.06, tie: 0.8 })
  // 横なぐりの雨
  c.strokeStyle = 'rgba(200,215,240,.45)'; c.lineWidth = 1.3
  for (let i = 0; i < 40; i++) { const u = hash(i), v = (hash(i * 3) + tt * 0.9) % 1, x = ((u * w + v * 80) % w), y = v * h; c.beginPath(); c.moveTo(x, y); c.lineTo(x - 7, y - 16); c.stroke() }
  // 屋上の旗
  const fxx = w * 0.12, fyy = ry - 8 * s
  c.strokeStyle = INK; c.lineWidth = 2; c.beginPath(); c.moveTo(fxx, fyy); c.lineTo(fxx, fyy - 70 * s); c.stroke()
  const wv = Math.sin(tt * 9) * 3 * s
  c.fillStyle = '#e8463a'; c.beginPath(); c.moveTo(fxx, fyy - 70 * s); c.quadraticCurveTo(fxx + 22 * s, fyy - 66 * s + wv, fxx + 44 * s, fyy - 64 * s + wv); c.lineTo(fxx + 44 * s, fyy - 46 * s + wv); c.quadraticCurveTo(fxx + 22 * s, fyy - 46 * s - wv, fxx, fyy - 48 * s); c.closePath(); c.fill(); c.stroke()
}

// ---- 画面の出し分け ----
function show(id) { for (const v of ['#vTitle', '#vPlay', '#vEnd']) $(v).hidden = v !== id }
function applyLang() {
  const t = T()
  document.documentElement.lang = lang
  $('#tH1').textContent = t.title[0]; $('#tH2').textContent = t.title[1]
  $('#tSub').textContent = t.sub; $('#bStartT').textContent = t.start; $('#bHow').setAttribute('aria-label', t.how); langButton()
  if (lang === 'ko' && document.fonts && document.fonts.load) ['900 20px "Gothic A1"', '700 20px "Nanum Gothic Coding"'].forEach(f => document.fonts.load(f, '가').catch(() => {}))
  $('#bd1').textContent = t.board[0]; $('#bd2').textContent = t.board[1]; $('#bd3').textContent = t.board[2]
  $('#loadTxt').textContent = t.loading; $('#bAgain').textContent = t.again; $('#bPost').setAttribute('aria-label', t.post)
  $('#howH').textContent = t.howH; $('#howBody').innerHTML = t.howList.map(s => `<li>${s}</li>`).join(''); $('#howClose').textContent = t.close
  $('#howCred').textContent = lang === 'ko' ? '소리: Kenney / rubberduck / artisticdude / pickentcode / Caesar / IgnasD / Kerzoven 외 (CC0·퍼블릭 도메인)' : lang === 'ja' ? '音: Kenney / rubberduck / artisticdude / pickentcode / Caesar / IgnasD / Kerzoven ほか（CC0・パブリックドメイン）' : 'Sound: Kenney / rubberduck / artisticdude / pickentcode / Caesar / IgnasD / Kerzoven and others (CC0 / public domain)'
  $('#hL0').textContent = t.toHome
  const fine = matchMedia('(hover:hover) and (pointer:fine)').matches
  $('#tutT').textContent = fine ? t.tutM : t.tutT
  let b = 0; try { b = +localStorage.getItem('uh_best') || 0 } catch (e) {}
  $('#tBest').textContent = b ? t.best(b) : ''
  lastHud = ''
  if (G.scene === 'end') drawRes()
}
function setMuteIcons() { for (const s of ['#bMute', '#bMute2']) { const el = $(s); el.querySelector('.wave').style.display = muted ? 'none' : ''; el.querySelector('.x').style.display = muted ? '' : 'none' } }
function toggleMute() { muted = !muted; Snd.setMute(muted); try { localStorage.setItem('uh_mute', muted ? '1' : '0') } catch (e) {} setMuteIcons() }
on('#bMute', () => { Snd.init(); toggleMute() }); on('#bMute2', () => { Snd.init(); toggleMute() })
bindLangMenu(l => { lang = l; try { localStorage.setItem('uh_lang', lang) } catch (e) {} applyLang() })
on('#bHow', () => { sfx('click', { vol: 0.5 }); $('#how').hidden = false })
on('#howClose', () => { $('#how').hidden = true })
$('#how').addEventListener('click', e => { if (e.target.id === 'how') $('#how').hidden = true })
on('#bStart', () => { Snd.init(); sfx('click', { vol: 0.6 }); startGame() })
on('#bAgain', () => { Snd.init(); sfx('click', { vol: 0.6 }); startGame() })
document.addEventListener('pointerdown', () => { if (G.scene === 'title' && !loopsOn.rain && $('#loading').style.display === 'none') { Snd.init(); loop('rain', 0.25) } }, true)

function hideTut() { const el = $('#tut'); if (!el.hidden && G.scene === 'play') { el.style.opacity = '0'; setTimeout(() => { el.hidden = true }, 400) } }
function startGame() {
  G.scene = 'play'; show('#vPlay'); resize(); reset(); S = s0()
  ptrs = 0; keyHold = false; G.hold = false
  $('#tut').hidden = false; $('#tut').style.opacity = '1'
  drawMisses(); lastHud = ''; $('#pop').className = ''; G.bub = null
  allLoopsOff(); loop('bgm', 0.2); loop('rain', 0.42); loop('wind', 0.1)
  window.TM && TM.start()
}

// ---- 結果（スマホのロック画面に届いた家族の一言） ----
const rankOf = m => { let r = D.RANKS[0]; for (const k of D.RANKS) if (m >= k.min) r = k; return r }
function lineOf(res) {
  if (res.home) {
    for (const l of D.HOME_LINES) {
      if (l.if === 'wig' && res.wig) return l
      if (l.if === 'wet' && res.wet >= 60) return l
      if (l.if === 'clean' && res.misses === 0) return l
      if (l.if === 'soft' && res.softs >= 4) return l
      if (l.if === 'any') return l
    }
  }
  let r = D.FAIL_LINES[0]; for (const l of D.FAIL_LINES) if (res.m >= l.m) r = l
  return r
}
function drawCard(c, Wc, Hc) {
  const t = T(), res = G.result || { m: 0, rest: D.HOME_M, home: false, wet: 0, wig: false, misses: 2, softs: 0, where: 'station' }
  c.setTransform(1, 0, 0, 1, 0, 0)
  // ロック画面（雨の夜の窓）
  const g = c.createLinearGradient(0, 0, 0, Hc); g.addColorStop(0, '#141a2c'); g.addColorStop(1, '#3a2e3e'); c.fillStyle = g; c.fillRect(0, 0, Wc, Hc)
  for (let i = 0; i < 90; i++) { const x = hash(i) * Wc, y = hash(i * 3) * Hc, r = 3 + hash(i * 7) * 9; c.fillStyle = 'rgba(200,215,240,.13)'; c.beginPath(); c.ellipse(x, y, r * 0.8, r, 0, 0, 7); c.fill(); c.fillStyle = 'rgba(255,255,255,.2)'; c.beginPath(); c.arc(x - r * 0.25, y - r * 0.3, r * 0.25, 0, 7); c.fill() }
  const F = (wt, px) => `${wt} ${px}px "Zen Kaku Gothic New","Gothic A1","Hiragino Sans","Apple SD Gothic Neo",sans-serif`
  c.textAlign = 'center'; c.textBaseline = 'alphabetic'; c.fillStyle = '#f4f6fa'
  const mins = 42 + Math.floor((res.t || 0) / 60) + 6
  const hh = 0 + Math.floor(mins / 60), mm = mins % 60
  c.font = F(500, 34); c.fillText(S3('11月14日 土曜日', 'Saturday, November 14', '11월 14일 토요일'), Wc / 2, 120)
  c.font = F(700, 170); c.fillText(`${hh}:${String(mm).padStart(2, '0')}`, Wc / 2, 300)
  // 通知
  const nx = 70, ny = 360, nw = Wc - 140, nh = 210
  c.fillStyle = 'rgba(245,247,252,.9)'; rrect(c, nx, ny, nw, nh, 40); c.fill()
  c.fillStyle = '#3a8a5a'; rrect(c, nx + 34, ny + 34, 64, 64, 16); c.fill()
  c.fillStyle = '#fff'; c.beginPath(); c.ellipse(nx + 66, ny + 64, 20, 16, 0, 0, 7); c.fill(); c.beginPath(); c.moveTo(nx + 54, ny + 74); c.lineTo(nx + 50, ny + 86); c.lineTo(nx + 64, ny + 78); c.fill()
  c.textAlign = 'left'; c.fillStyle = '#1a1c22'; c.font = F(700, 38); c.fillText(t.resFrom, nx + 122, ny + 78)
  c.fillStyle = '#6a6e78'; c.font = F(500, 30); c.textAlign = 'right'; c.fillText(S3('今', 'now', '지금'), nx + nw - 36, ny + 76)
  c.textAlign = 'left'; c.fillStyle = '#1a1c22'; c.font = F(700, 44)
  const line = lineOf(res)[lang], ls = wrap(c, line, nw - 80)
  ls.slice(0, 2).forEach((l, i) => c.fillText(l, nx + 40, ny + 146 + i * 54))
  // 最後の場面の絵
  const px = 70, py = 620, pw = Wc - 140, ph = 470
  c.save(); rrect(c, px, py, pw, ph, 30); c.clip()
  const sg = c.createLinearGradient(0, py, 0, py + ph); sg.addColorStop(0, '#1a2236'); sg.addColorStop(1, '#2a2a3a'); c.fillStyle = sg; c.fillRect(px, py, pw, ph)
  for (let i = 0; i < 9; i++) { const bw = 60 + hash(i) * 70, bh = 120 + hash(i + 3) * 200, bx = px + i * 110 - 20; c.fillStyle = '#232b3e'; c.fillRect(bx, py + ph - bh, bw, bh); c.fillStyle = 'rgba(255,214,140,.6)'; for (let r = 0; r < bh / 22; r++) for (let q = 0; q < bw / 18; q++) if (hash(i * 50 + r * 7 + q) < 0.2) c.fillRect(bx + 4 + q * 18, py + ph - bh + 8 + r * 22, 8, 10) }
  c.strokeStyle = 'rgba(200,215,240,.35)'; c.lineWidth = 2; for (let i = 0; i < 50; i++) { const x = px + hash(i * 9) * pw, y = py + hash(i * 4) * ph; c.beginPath(); c.moveTo(x, y); c.lineTo(x - 10, y - 26); c.stroke() }
  if (res.home) {
    c.fillStyle = '#5a4a3e'; c.fillRect(px + 380, py + 290, 420, 200); c.fillStyle = '#ffd88a'; c.fillRect(px + 600, py + 330, 90, 70)
    c.fillStyle = '#7a3a2a'; c.beginPath(); c.moveTo(px + 360, py + 292); c.lineTo(px + 590, py + 200); c.lineTo(px + 820, py + 292); c.closePath(); c.fill()
    drawMan(c, px + 480, py + 292, 2.4, { pose: 'home', t: 0, wig: res.wig })
  } else {
    c.fillStyle = '#15171f'; c.fillRect(px, py + ph - 70, pw, 70)
    c.fillStyle = '#2d5a3a'; c.fillRect(px + 380, py + ph - 150, 120, 90); c.strokeStyle = INK; c.lineWidth = 4; c.strokeRect(px + 380, py + ph - 150, 120, 90)
    c.strokeStyle = '#1e2638'; c.lineWidth = 16; c.lineCap = 'round'; c.beginPath(); c.moveTo(px + 420, py + ph - 150); c.lineTo(px + 400, py + ph - 240); c.moveTo(px + 460, py + ph - 150); c.lineTo(px + 486, py + ph - 232); c.stroke()
    c.fillStyle = INK; c.beginPath(); c.ellipse(px + 398, py + ph - 246, 14, 9, -0.3, 0, 7); c.ellipse(px + 490, py + ph - 238, 14, 9, 0.3, 0, 7); c.fill()
    drawUmb(c, px + 580, py + ph - 90, 2.4, 'flip', 1.1, 0)
  }
  c.restore()
  // 数字
  c.fillStyle = '#f4f6fa'; c.textAlign = 'left'
  c.font = F(900, 74); c.fillText(res.home ? `${t.resHome} ${D.HOME_M.toLocaleString()}m` : t.resTo(res.rest.toLocaleString()), 74, 1180)
  c.font = F(700, 40); c.fillStyle = '#ffd34d'; c.fillText(rankOf(res.m)[lang], 76, 1240)
  c.font = F(500, 30); c.fillStyle = '#b8bfd0'; c.fillText(`${t.resWet(Math.round(res.wet))}　${t.where[res.where] || ''}`, 76, 1290)
  c.textAlign = 'right'; c.font = F(700, 28); c.fillStyle = '#8a92a6'; c.fillText('tom3games.com', Wc - 70, 1290)
}
function wrap(c, s, maxW) {
  const out = []; let cur = ''
  for (const ch of (lang === 'ja' ? [...s] : s.replace(/ /g, ' \u0000').replace(/\u0000$/, '').split('\u0000'))) { if (c.measureText(cur + ch).width > maxW && cur) { out.push(cur.trim()); cur = ch } else cur += ch }
  if (cur) out.push(cur.trim()); return out
}
function rrect(c, x, y, w, h, r) { c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath() }
function fitRes() { const box = $('#resBox').getBoundingClientRect(), el = $('#res'); const w = Math.min(box.width, box.height * 0.8); el.style.width = w + 'px'; el.style.height = (w * 1.25) + 'px' }
function drawRes() { const el = $('#res'); drawCard(el.getContext('2d'), el.width, el.height); fitRes() }
function showEnd() {
  G.scene = 'end'; show('#vEnd')
  allLoopsOff(); loop('rain', 0.18)
  const m = G.home ? D.HOME_M : Math.min(D.HOME_M - 1, G.dist)
  let b = 0; try { b = +localStorage.getItem('uh_best') || 0 } catch (e) {}
  if (m > b) { try { localStorage.setItem('uh_best', String(m)) } catch (e) {} }
  G.result = { m, rest: D.HOME_M - m, home: G.home, rank: rankOf(m)[lang], newBest: m > b, misses: G.misses, wet: Math.round(G.wet), wig: G.wig, softs: G.softs, hards: G.hards, falls: G.falls, flips: G.flips, shirts: G.shirts, where: G.home ? 'home' : (G.fellAt || 'station'), t: +G.t.toFixed(1), opens: G.opens }
  G.result.line = lineOf(G.result)[lang]
  sfx('sms', { vol: 0.6, delay: 0.2 }); sfx(G.home ? 'jrare' : 'jmeh', { vol: 0.5, delay: 1.0 })
  drawRes(); const el = $('#res'); el.classList.remove('in'); void el.offsetWidth; el.classList.add('in')
  window.TM && TM.end(m, G.home)
  applyLang()
}
on('#bPost', () => {
  window.TM && TM.share('x')
  const r = G.result || { rest: D.HOME_M, rank: '', home: false }
  const u = 'https://x.com/intent/post?text=' + encodeURIComponent(T().postText(r.rest, r.rank, r.home)) + '&url=' + encodeURIComponent('https://tom3games.com/play/umbrella-home/')
  window.open(u, '_blank', 'noopener')
})

// ---- 読み込み ----
async function boot() {
  applyLang(); setMuteIcons(); resize(); drawMisses()
  const list = ['snd/swish1.mp3', 'snd/crinkle1.mp3', 'snd/step1.mp3', 'snd/land1.mp3', 'snd/hard1.mp3', 'snd/click.mp3', 'snd/amb_rain.mp3']
  let done = 0; const total = list.length + 1, bar = $('#loadBar i')
  const tick = () => { done++; bar.style.width = Math.round(done / total * 100) + '%' }
  const font = (document.fonts ? Promise.all([document.fonts.load('900 20px "Zen Kaku Gothic New"', '終電逃した傘で飛んで帰る駅'), document.fonts.load('400 20px "DotGothic16"', '終電0:42発車しました'), ...(lang === 'ko' ? [document.fonts.load('900 20px "Gothic A1"', '막차'), document.fonts.load('700 20px "Nanum Gothic Coding"', '막차')] : [])]) : Promise.resolve()).catch(() => {}).then(tick)
  const snds = list.map(u => fetch(u).then(r => r.arrayBuffer()).catch(() => {}).then(tick))
  await Promise.race([Promise.all([font, ...snds]), new Promise(r => setTimeout(r, 12000))])
  const l = $('#loading'); l.style.opacity = '0'; setTimeout(() => { l.style.display = 'none' }, 380)
  sizeTitleArt()
  window.__uhReady = true
}
requestAnimationFrame(frame)
boot()

// ---- 人の速さで遊ぶ bot（sim と ?demo=1 で使う） ----
// cfg.kind: plan（先を読んで、ひらく時刻を決める）/ always（ずっと押す）/ never / mash（でたらめに押す）
// react: 突風に気づくまでの秒 / jit: ひらく時刻のずれ（秒） / every: 考え直す間隔（秒）
function makeBot(cfg, rnd = Math.random) {
  let hold = false, nextThink = 0, plan = null, seen = {}, mashT = 0
  const gauss = () => (rnd() + rnd() + rnd() - 1.5) * 1.15
  const clone = p => Object.assign({}, p)
  function sim(p0, strat, t0, gusts) {
    const p = clone(p0)
    for (let k = 0; k < 60 * 4.5; k++) {
      const tt = k / 60, h = (tt >= strat[0] && tt < strat[1]) || tt >= strat[2]
      const ev = physStep(p, h, 1 / 60, t0 + tt, gusts, null)
      if (ev === 'land' || ev === 'soft') { const b = B[p.bi]; return 1000 + Math.min(80, Math.min(p.x - b.x0, b.x1 - p.x)) + p.bi * 5 - (strat[0] < 90 ? strat[0] : 3) * 4 }
      if (ev === 'home') return 5000
      if (ev === 'hard' || ev === 'wall' || ev === 'down' || ev === 'fall') return p.x * 0.01 - 100
      if (ev === 'flip') return p.x * 0.01 - 50
    }
    return 500
  }
  return function step(dt) {
    const p = G.p, t = G.t
    if (G.phase !== 'play' && G.phase !== 'intro') { G.hold = false; return }
    if (cfg.kind === 'never') { G.hold = false; return }
    if (cfg.kind === 'always') { G.hold = true; return }
    if (cfg.kind === 'mash') { if (t >= mashT) { hold = !hold; mashT = t + 0.25 + rnd() * 0.6 } G.hold = hold; return }
    // plan: 見えている突風だけを知っている
    for (const g of G.gusts) if (seen[g.id] == null && Math.abs(gustFront(g, t) - p.x) < 520) seen[g.id] = t + cfg.react * (0.8 + rnd() * 0.4)
    const known = G.gusts.filter(g => seen[g.id] != null && seen[g.id] <= t)
    if (p.st === 'run') {
      const b = B[p.bi]
      // 屋上では、向かい風の突風が来ていたらとじる。端の手前で次の谷間を考える
      let danger = false; for (const g of known) if (g.dir < 0 && Math.abs(gustFront(g, t) - p.x) < 260) danger = true
      if (b.x1 - p.x < 25 && t >= nextThink) { plan = null; nextThink = t }
      hold = danger ? false : (cfg.runOpen ? true : false)
      G.hold = hold
      if (b.x1 - p.x > 25) return
    }
    if (p.st === 'air' && t >= nextThink) {
      nextThink = t + cfg.every
      let best = -1e9, bs = null
      for (const s of ALLS) { const v = sim(p, s, t, known); if (v > best) { best = v; bs = s } }
      plan = { s: bs, t0: t, j: gauss() * cfg.jit }; if (window.__blogOn) (window.__blog = window.__blog || []).push([t.toFixed(2), Math.round(p.x), Math.round(p.y), Math.round(p.vx), Math.round(p.vy), p.held, JSON.stringify(bs), Math.round(best)].join(' '))
    }
    if (plan && p.st === 'air') {
      // 人のずれ: これから先の切り替えだけ遅れたり早まったりする（今すぐの操作はずらさない）
      const tt = t - plan.t0, q = v => v > 0.05 && v < 90 ? Math.max(0.05, v + plan.j) : v
      hold = (tt >= q(plan.s[0]) && tt < q(plan.s[1])) || tt >= q(plan.s[2])
      if (p.flip && hold) hold = false   // 裏返ったら一度はなす
    }
    G.hold = hold
  }
}
const BSTRATS = (() => { const s = [[0, 99, 99], [99, 99, 99]]; for (let a = 0.1; a <= 1.8; a += 0.1) s.push([a, 99, 99]); for (const c of [0.2, 0.4, 0.7]) for (const d of [0.15, 0.4, 0.8]) s.push([0, c, c + d]); return s })()
const ALLS = BSTRATS.concat(STRATS)

// 実機・シミュレーターでの通し確認用（?demo=1）。本物の pointer を送る。確認中は鳴らさない
if (/[?&]demo=1/.test(location.search)) {
  muted = true; Snd.setMute(true); setMuteIcons()
  const go = () => {
    if (!window.__uhReady) return setTimeout(go, 200)
    $('#bStart').click()
    const bot = makeBot({ kind: 'plan', react: 0.4, jit: 0.06, every: 0.15 })
    let down = false
    const tick = () => {
      if (G.scene !== 'play') return
      const before = G.hold; bot(1 / 30); const want = G.hold; G.hold = before
      const r0 = cv.getBoundingClientRect(), x = r0.left + r0.width * 0.5, y = r0.top + r0.height * 0.7
      if (want && !down) { cv.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, clientX: x, clientY: y, pointerId: 9, pointerType: 'touch' })); down = true }
      if (!want && down) { cv.dispatchEvent(new PointerEvent('pointerup', { bubbles: true, clientX: x, clientY: y, pointerId: 9, pointerType: 'touch' })); down = false }
      setTimeout(tick, 33)
    }
    tick()
  }
  go()
}

// ---- 検証用の窓口 ----
window.uh = {
  G, D, PH, B: () => B, start: startGame, result: () => G.result, rankOf, makeBot, physStep, windAt,
  state: () => { const p = G.p || {}; return { scene: G.scene, phase: G.phase, t: +G.t.toFixed(2), x: +(p.x || 0).toFixed(1), y: +(p.y || 0).toFixed(1), vx: +(p.vx || 0).toFixed(1), vy: +(p.vy || 0).toFixed(1), st: p.st, bi: p.bi, flip: !!p.flip, held: !!p.held, misses: G.misses, dist: G.dist, home: G.home, gusts: G.gusts.length, hold: G.hold } },
  manXY: () => { const r = cv.getBoundingClientRect(); return { x: r.left + sx(G.p.x), y: r.top + sy(G.p.y + 40) } },
  dbg: {
    pause(b = true) { G.paused = b; lastT = performance.now(); acc = 0 },
    step(n = 1) { for (let i = 0; i < n; i++) update(1 / 60); render() },
    tick(n = 1) { for (let i = 0; i < n; i++) update(1 / 60) },
    seed(s) { seedBase = (s % 2147483646) + 1 },
    skipIntro() { G.phase = 'play'; G.introT = 9; G.saidStart = 1 },
    gust(dir = -1) { const p = G.p; const g = dir < 0 ? { dir: -1, x0: p.x + 300, v: 260, len: 250, str: 480, t0: G.t, id: G.t + 0.5 } : { dir: 1, x0: p.x - 100, v: 480, len: 340, str: 360, t0: G.t, id: G.t + 0.5 }; G.gusts.push(g); return g },
    finish() { G.misses = D.MISSES - 1; G.p.st = 'fall'; G.p.y = 30; G.p.vy = -200; G.phase = 'play'; this.tick(200) },
    goHome() { const i = B.findIndex(b => b.kind === 'home'); while (i < 0 && B[B.length - 1].kind !== 'tower') addBuilding(); const j = B.findIndex(b => b.kind === 'home'); const b = B[j], pb = B[j - 1]; Object.assign(G.p, { x: pb.x1 - 10, y: pb.top, st: 'run', bi: j - 1, vx: 165 }); G.maxX = G.p.x; G.phase = 'play' },
    city: () => B.map(b => ({ x0: Math.round(b.x0), x1: Math.round(b.x1), top: Math.round(b.top), w: Math.round(b.w), vent: !!b.vent, down: !!b.down, kind: b.kind })),
    render, drawRes, ensure: x => ensureCity(x), setS(v) { S = v },
  },
}
})()
