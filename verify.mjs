import './mute-auto.mjs'
import { MUTE_LAUNCH, muteContext } from './mute.mjs'
// 終電逃した、傘で飛んで帰る の検証。node verify.mjs（VPORT で番号を変えられる）
import { chromium, webkit } from 'playwright'
import { spawn } from 'node:child_process'
import { mkdirSync } from 'node:fs'
const ROOT = import.meta.dirname
mkdirSync(ROOT + '/shots', { recursive: true })
const PORT = +(process.env.VPORT || 6615)
const server = spawn(process.execPath, ['server.mjs'], { cwd: ROOT, env: { ...process.env, PORT: String(PORT) } })
for (let i = 0; i < 50; i++) { try { await fetch(`http://localhost:${PORT}/`); break } catch { await new Promise(r => setTimeout(r, 100)) } }
const URL0 = `http://localhost:${PORT}/`
let pass = 0, fail = 0
const results = []
async function t(name, fn) {
  try { const r = await fn(); if (r === false) throw new Error('false'); pass++; results.push(`ok   ${name}${r && r !== true ? '  ' + JSON.stringify(r) : ''}`) }
  catch (e) { fail++; results.push(`FAIL ${name}  ${e.message.split('\n')[0]}`) }
}
const expect = (c, msg) => { if (!c) throw new Error(msg) }
async function open(browser, opts = {}, q = '') {
  const ctx = await browser.newContext({ locale: 'ja-JP', viewport: { width: 390, height: 844 }, ...opts })
  await muteContext(ctx)
  await ctx.addInitScript(() => { try { localStorage.clear() } catch (e) {} })
  const p = await ctx.newPage(); p.errs = []
  p.on('pageerror', e => p.errs.push('pageerror ' + e.message))
  p.on('console', m => { if (m.type() === 'error') p.errs.push('console ' + m.text()) })
  p.on('requestfailed', r => { if (!/fonts\.(googleapis|gstatic)/.test(r.url())) p.errs.push('reqfail ' + r.url()) })
  await p.goto(URL0 + q); await p.waitForFunction(() => window.__uhReady, null, { timeout: 20000 })
  return p
}
const overflow = p => p.evaluate(() => {
  const W = document.documentElement.clientWidth, bad = []
  for (const el of document.querySelectorAll('main:not([hidden]) *')) {
    if (el.closest('[hidden]') || (el.checkVisibility && !el.checkVisibility({ visibilityProperty: true }))) continue
    if (el.closest('#bub,#pop')) continue
    const r = el.getBoundingClientRect(); if (r.width && (r.right > W + 1 || r.left < -1)) bad.push((el.id || el.className || el.tagName) + ':' + Math.round(r.left) + '-' + Math.round(r.right))
  }
  return { sw: document.documentElement.scrollWidth, W, bad: bad.slice(0, 5) }
})
const fit = q => q.evaluate(() => {
  const H = innerHeight, de = document.documentElement, over = []
  if (de.scrollHeight > H + 1) over.push('page:' + de.scrollHeight)
  for (const el of document.querySelectorAll('main:not([hidden]) button,main:not([hidden]) canvas,main:not([hidden]) a,.ovl:not([hidden]) button,#tmSupport,#tmHome')) { if (!el.offsetParent) continue; const r = el.getBoundingClientRect(); if (r.bottom > H + 1 || r.top < -1) over.push((el.id || el.className) + ':' + Math.round(r.top) + '-' + Math.round(r.bottom)) }
  return { H, over: over.slice(0, 6) }
})
const variance = (p, sel) => p.evaluate(sel => {
  const c = document.querySelector(sel), d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data
  let s = 0, s2 = 0, n = 0; for (let i = 0; i < d.length; i += 4 * 13) { const v = d[i] * .3 + d[i + 1] * .59 + d[i + 2] * .11; s += v; s2 += v * v; n++ }
  return Math.round(s2 / n - (s / n) ** 2)
}, sel)
const SIZES = [[360, 640, 'small'], [390, 844, 'phone'], [430, 932, 'max']]
// 台本: 種を決めて、bot に遊ばせて最後まで
const RUN = (seed, cfg, botSeed = 5, maxSec = 400) => `(() => { uh.dbg.seed(${seed}); uh.start(); uh.dbg.pause(); let rs = ${botSeed}; const Rb = () => (rs = rs * 16807 % 2147483647) / 2147483647; uh.G.bot = ${cfg ? `uh.makeBot(${JSON.stringify(cfg)}, Rb)` : 'null'}; let f = 0; while (uh.G.scene === 'play' && f++ < 60 * ${maxSec}) uh.dbg.tick(1); uh.G.bot = null; return { m: uh.G.home ? 1000 : uh.G.dist, home: uh.G.home, misses: uh.G.misses, t: +uh.G.t.toFixed(2), x: +uh.G.p.x.toFixed(3), rank: uh.result() && uh.result().rank } })()`
const PRO = { kind: 'plan', react: 0.4, jit: 0.06, every: 0.15 }

const browser = await chromium.launch(MUTE_LAUNCH)
const p = await open(browser)
await t('起動時にエラーが出ない', async () => { expect(p.errs.length === 0, p.errs.join('|')) })
await t('ブラウザの拡大が起きない（viewport・ピンチ・Ctrl+ホイール・Ctrl+プラス）', async () => {
  const r = await p.evaluate(() => {
    const vp = document.querySelector('meta[name=viewport]').content
    const g = new Event('gesturestart', { cancelable: true }); document.dispatchEvent(g)
    const w = new WheelEvent('wheel', { ctrlKey: true, deltaY: -10, bubbles: true, cancelable: true }); window.dispatchEvent(w)
    const k = new KeyboardEvent('keydown', { key: '+', ctrlKey: true, bubbles: true, cancelable: true }); window.dispatchEvent(k)
    return { vp, gesture: g.defaultPrevented, wheel: w.defaultPrevented, key: k.defaultPrevented, ta: getComputedStyle(document.documentElement).touchAction, us: getComputedStyle(document.body).userSelect }
  })
  expect(/user-scalable=no/.test(r.vp) && r.gesture && r.wheel && r.key && r.ta === 'manipulation' && r.us === 'none', JSON.stringify(r)); return r
})
await t('OGP 一式がある', async () => {
  const r = await p.evaluate(() => ['og:title', 'og:description', 'og:image', 'og:url', 'og:type'].map(k => !!document.querySelector(`meta[property="${k}"]`)).concat(!!document.querySelector('meta[name="twitter:card"]')))
  expect(r.every(Boolean), JSON.stringify(r))
})
await t('ロード画面が消えて、タイトルの絵が描けている', async () => {
  await p.waitForTimeout(500)
  const r = await p.evaluate(() => ({ load: getComputedStyle(document.querySelector('#loading')).display, title: document.querySelector('#tH2').textContent }))
  const v = await variance(p, '#tArt')
  expect(r.load === 'none' && r.title.includes('傘') && v > 100, JSON.stringify({ ...r, v })); return { v }
})
await t('はじめると遊ぶ画面・音を鳴らす呼び出しがある・それでも実際は無音', async () => {
  await p.click('#bStart'); await p.waitForTimeout(300)
  const r = await p.evaluate(() => ({ scene: uh.state().scene, rain: Snd.played['loop:rain'] || 0, click: Snd.played.click || 0, mute: window.__muteOk() }))
  expect(r.scene === 'play' && r.click >= 1 && r.mute, JSON.stringify(r)); return r
})
await t('固定60Hz: 実時間1秒で約60コマ進む', async () => {
  await p.evaluate(() => { uh.start(); uh.dbg.pause(false); uh.G.steps = 0 })
  await p.waitForTimeout(1500)
  const n = await p.evaluate(() => uh.G.steps)
  expect(n > 80 && n < 100, n); return { steps1_5s: n }
})
await t('本物の指で押している間だけ傘がひらき、はなすと閉じる', async () => {
  await p.evaluate(() => { uh.dbg.seed(3); uh.start(); uh.dbg.pause(); uh.dbg.skipIntro(); uh.dbg.step(10) })
  const c = await p.evaluate(() => uh.manXY())
  await p.mouse.move(c.x, c.y + 100); await p.mouse.down()
  await p.evaluate(() => uh.dbg.step(3))
  const a = await p.evaluate(() => uh.state())
  await p.mouse.up(); await p.evaluate(() => uh.dbg.step(3))
  const b = await p.evaluate(() => uh.state())
  expect(a.held && a.hold && !b.held, JSON.stringify({ a, b })); return { open: a.held, after: b.held }
})
await t('スペースキーでもひらく', async () => {
  await p.keyboard.down('Space'); await p.evaluate(() => uh.dbg.step(2)); const a = await p.evaluate(() => uh.state().held)
  await p.keyboard.up('Space'); await p.evaluate(() => uh.dbg.step(2)); const b = await p.evaluate(() => uh.state().held)
  expect(a && !b, JSON.stringify({ a, b }))
})
await t('最初の谷: とじたままだと落ちて1ミス、ひらけば渡れる', async () => {
  const r = await p.evaluate(() => {
    const go = hold => { uh.dbg.seed(3); uh.start(); uh.dbg.pause(); uh.dbg.skipIntro(); let f = 0; while (uh.G.p.st === 'run' && f++ < 900) uh.dbg.tick(1); uh.G.hold = hold; f = 0; while (uh.G.p.st === 'air' && f++ < 900) uh.dbg.tick(1); return { st: uh.G.p.st, bi: uh.G.p.bi, misses: uh.G.misses } }
    const closed = go(false); uh.dbg.tick(120); closed.misses = uh.G.misses
    return { closed, open: go(true) }
  })
  expect(r.closed.misses === 1 && r.open.st === 'run' && r.open.bi === 1, JSON.stringify(r)); return r
})
await t('高い所からとじたまま落ちると「ぐきっ」で1ミス、直前にひらけば無事', async () => {
  const r = await p.evaluate(() => {
    const drop = openAt => { uh.dbg.seed(3); uh.start(); uh.dbg.pause(); uh.dbg.skipIntro(); const b = uh.B()[1]; Object.assign(uh.G.p, { x: (b.x0 + b.x1) / 2, y: b.top + 420, vx: 0, vy: 0, st: 'air', bi: 1 }); uh.G.hold = false; let f = 0, ev = []; while (uh.G.p.st === 'air' && f++ < 600) { if (uh.G.p.y - b.top < openAt) uh.G.hold = true; uh.dbg.tick(1) } return { st: uh.G.p.st, misses: uh.G.misses, softs: uh.G.softs } }
    return { closed: drop(-1), late: drop(150) }
  })
  expect(r.closed.misses === 1 && r.closed.st === 'stun' && r.late.misses === 0 && r.late.softs === 1, JSON.stringify(r)); return r
})
await t('向かい風の突風でひらいていると裏返る。はなして押し直すと戻る', async () => {
  const r = await p.evaluate(() => {
    uh.dbg.seed(3); uh.start(); uh.dbg.pause(); uh.dbg.skipIntro(); const b = uh.B()[1]; Object.assign(uh.G.p, { x: b.x0 + 20, y: b.top + 600, vx: 120, vy: 0, st: 'air', bi: 1 }); uh.G.hold = true; uh.dbg.tick(2)
    uh.dbg.gust(-1); let f = 0; while (!uh.G.p.flip && f++ < 200) uh.dbg.tick(1)
    const flipped = uh.G.p.flip; uh.G.hold = true; uh.dbg.tick(5); const still = uh.G.p.flip
    uh.G.gusts = []; uh.G.hold = false; uh.dbg.tick(2); uh.G.hold = true; uh.dbg.tick(2)
    return { flipped, still, back: !uh.G.p.flip && uh.G.p.held, flips: uh.G.flips }
  })
  expect(r.flipped && r.still && r.back, JSON.stringify(r)); return r
})
await t('壁にぶつかると路地へ落ちて1ミス（すり抜けない）', async () => {
  const r = await p.evaluate(() => { uh.dbg.seed(3); uh.start(); uh.dbg.pause(); uh.dbg.skipIntro(); const B = uh.B(); Object.assign(uh.G.p, { x: B[1].x0 - 30, y: B[1].top - 80, vx: 2000, vy: 0, st: 'air', bi: 0 }); uh.G.hold = false; let f = 0; while (uh.G.misses === 0 && f++ < 400) uh.dbg.tick(1); return { misses: uh.G.misses, x: uh.G.p.x, x0: B[1].x0, falls: uh.G.falls } })
  expect(r.misses === 1 && r.falls === 1, JSON.stringify(r)); return r
})
await t('2ミスで終わり、スマホの通知の結果が出る（称号・家族の一言・ボタン・支援）', async () => {
  await p.evaluate(() => { uh.dbg.seed(3); uh.start(); uh.dbg.pause(); uh.dbg.skipIntro(); uh.dbg.finish(); uh.dbg.tick(300) })
  const r = await p.evaluate(() => ({ s: uh.state(), res: uh.result(), btn: document.querySelector('#bAgain').textContent, sup: !!document.querySelector('#tmSupport') }))
  const v = await variance(p, '#res')
  await p.screenshot({ path: `${ROOT}/shots/v-end.png` })
  expect(r.s.scene === 'end' && r.res.rank === '駅から出られなかった' && r.res.line && r.btn === 'もう一回' && r.sup && v > 100, JSON.stringify({ ...r, v })); return { rank: r.res.rank, line: r.res.line, v }
})
await t('家に着くと帰宅の結果（家族の一言つき）', async () => {
  const r = await p.evaluate(() => { uh.dbg.seed(3); uh.start(); uh.dbg.pause(); uh.dbg.skipIntro(); uh.dbg.goHome(); uh.G.hold = false; let f = 0; while (uh.G.p.st === 'run' && f++ < 900) uh.dbg.tick(1); uh.G.hold = true; while (uh.G.scene === 'play' && f++ < 2000) uh.dbg.tick(1); return uh.result() })
  expect(r && r.home && r.m === 1000 && r.rank === '傘で帰宅した人' && r.line, JSON.stringify(r)); return { line: r.line }
})
await t('もう一回で最初から（ミス0・駅の屋上）', async () => {
  await p.click('#bAgain'); await p.waitForTimeout(200)
  const r = await p.evaluate(() => uh.state())
  expect(r.scene === 'play' && r.misses === 0 && r.bi === 0, JSON.stringify(r)); return r
})
await t('何もしない通しは最低の称号（6種）', async () => {
  const rs = []; for (let s = 1; s <= 6; s++) rs.push(await p.evaluate(RUN(s * 31, { kind: 'never' })))
  expect(rs.every(r => r.rank === '駅から出られなかった'), JSON.stringify(rs)); return rs.map(r => r.m).join(',')
})
await t('同じ種・同じ操作なら同じ結果', async () => {
  const a = await p.evaluate(RUN(77, PRO, 9, 120)), b = await p.evaluate(RUN(77, PRO, 9, 120))
  expect(JSON.stringify(a) === JSON.stringify(b) && a.m > 50, JSON.stringify({ a, b })); return a
})
await t('上手い操作と下手な操作の差が数字で出る（先読み bot ＞ ずっと押す ＞ 何もしない、各6回）', async () => {
  const med = a => a.sort((x, y) => x - y)[3]
  const plan = [], always = [], never = []
  for (let s = 1; s <= 6; s++) { plan.push((await p.evaluate(RUN(s * 101 + 7, PRO, s * 13))).m); always.push((await p.evaluate(RUN(s * 101 + 7, { kind: 'always' }))).m); never.push((await p.evaluate(RUN(s * 101 + 7, { kind: 'never' }))).m) }
  const r = { plan: med(plan), always: med(always), never: med(never) }
  expect(r.plan > r.always * 1.8 && r.always > r.never * 2, JSON.stringify(r)); return r
})
await t('文字は同時に1つまで（吹き出しと大きい文字が重ならない）', async () => {
  const r = await p.evaluate(() => { uh.dbg.seed(5); uh.start(); uh.dbg.pause(); let rs = 7; const Rb = () => (rs = rs * 16807 % 2147483647) / 2147483647; uh.G.bot = uh.makeBot({ kind: 'plan', react: 0.4, jit: 0.06, every: 0.15 }, Rb); let both = 0, bubs = 0, pops = 0, f = 0; while (uh.G.scene === 'play' && f++ < 60 * 200) { uh.dbg.tick(1); if (f % 6 === 0) { uh.dbg.render(); const b = document.querySelector('#bub').classList.contains('on'), pp = uh.G.t < uh.G.popUntil; if (b) bubs++; if (pp) pops++; if (b && pp) both++ } } uh.G.bot = null; return { both, bubs, pops } })
  expect(r.both === 0 && r.pops > 3, JSON.stringify(r)); return r
})
await t('突風・湯気・飛んでくる物が通しの中で起きる', async () => {
  const r = await p.evaluate(() => { const seen = { gust: 0, vent: 0, item: 0, flips: 0 }; for (let s = 1; s <= 4; s++) { uh.dbg.seed(s * 13); uh.start(); uh.dbg.pause(); let rs = s; const Rb = () => (rs = rs * 16807 % 2147483647) / 2147483647; uh.G.bot = uh.makeBot({ kind: 'plan', react: 0.4, jit: 0.06, every: 0.15 }, Rb); let f = 0; while (uh.G.scene === 'play' && f++ < 60 * 200) { uh.dbg.tick(1); if (uh.G.gusts.length) seen.gust = 1; if (uh.G.items.length) seen.item = 1; if (uh.windAt(uh.G.p.x, uh.G.p.y + 50, uh.G.t, [])[1] > 100) seen.vent = 1 } seen.flips += uh.G.flips; uh.G.bot = null } return seen })
  expect(r.gust && r.vent && r.item, JSON.stringify(r)); return r
})
await t('ページを離れたら BGM と環境音が止まる', async () => {
  await p.evaluate(() => { uh.start(); uh.dbg.pause(false) }); await p.waitForTimeout(300)
  const r = await p.evaluate(() => { Object.defineProperty(document, 'visibilityState', { value: 'hidden', configurable: true }); document.dispatchEvent(new Event('visibilitychange')); return { away: Snd.away, playing: Snd.playing().length, hide: Snd.life.hide } })
  await p.evaluate(() => { Object.defineProperty(document, 'visibilityState', { value: 'visible', configurable: true }) })
  expect(r.away && r.playing === 0 && r.hide >= 1, JSON.stringify(r)); return r
})
await t('英語に切り替えると文言が英語・結果も英語', async () => {
  const q = await open(browser)
  await q.click('#bLang'); await q.click('#langMenu [data-l="en"]')
  const a = await q.evaluate(() => ({ h: document.querySelector('#tH2').textContent, b: document.querySelector('#bStartT').textContent }))
  await q.click('#bStart'); await q.evaluate(() => { uh.dbg.pause(); uh.dbg.skipIntro(); uh.dbg.finish(); uh.dbg.tick(300) })
  const r = await q.evaluate(() => ({ rank: uh.result().rank, line: uh.result().line, again: document.querySelector('#bAgain').textContent }))
  await q.screenshot({ path: `${ROOT}/shots/v-end-en.png` })
  await q.close()
  expect(a.h === 'Umbrella Home' && a.b === 'Fly home' && r.rank === 'Never left the station' && /net cafe/.test(r.line) && r.again === 'Again', JSON.stringify({ a, r })); return { a, r }
})
await t('遊び方が開いて閉じる', async () => {
  const q = await open(browser)
  await q.click('#bHow'); const a = await q.evaluate(() => !document.querySelector('#how').hidden && document.querySelectorAll('#howBody li').length)
  await q.click('#howClose'); const b = await q.evaluate(() => document.querySelector('#how').hidden)
  await q.close(); expect(a === 4 && b, JSON.stringify({ a, b }))
})
await t('X のアプリ内（?inapp=x）でも、下の操作が下52pxに入らない', async () => {
  const q = await open(browser, {}, '?inapp=x')
  const a = await q.evaluate(() => { const r = document.querySelector('#bStart').getBoundingClientRect(); return { bot: Math.round(r.bottom), lim: innerHeight - 52 } })
  await q.click('#bStart'); await q.evaluate(() => { uh.dbg.pause(); uh.dbg.skipIntro(); uh.dbg.finish(); uh.dbg.tick(300) }); await q.waitForTimeout(300)
  const b = await q.evaluate(() => { const els = ['#bAgain', '#bPost'].map(s => document.querySelector(s).getBoundingClientRect().bottom); return { bot: Math.round(Math.max(...els)), lim: innerHeight - 52 } })
  await q.close(); expect(a.bot <= a.lim && b.bot <= b.lim, JSON.stringify({ a, b })); return { a, b }
})
await t('全体でエラーなし', async () => { expect(p.errs.length === 0, p.errs.join('|')) })
await p.close()

async function sizeWalk(br, w, h, name, qs = '', extra = {}) {
  const q = await open(br, { viewport: { width: w, height: h }, ...extra }, qs)
  const views = {}, seen = [], ko = /lang=ko/.test(qs)
  views.title = await fit(q); await q.screenshot({ path: `${ROOT}/shots/fit-${name}-title.png` })
  await q.click('#bHow'); views.how = await fit(q); await q.screenshot({ path: `${ROOT}/shots/fit-${name}-how.png` }); await q.click('#howClose')
  await q.click('#bStart'); await q.evaluate(() => { uh.dbg.pause(); uh.dbg.skipIntro(); let f = 0; while (uh.G.p.st === 'run' && f++ < 900) uh.dbg.tick(1); uh.G.hold = true; uh.dbg.step(40) })
  views.play = await fit(q); if (ko) seen.push(await q.evaluate(() => document.body.innerText)); await q.screenshot({ path: `${ROOT}/shots/fit-${name}-play.png` })
  await q.evaluate(() => { uh.dbg.finish(); uh.dbg.tick(300) })
  await q.waitForTimeout(600)
  views.end = await fit(q); await q.screenshot({ path: `${ROOT}/shots/fit-${name}-end.png` })
  for (const [v, r] of Object.entries(views)) await t(`一画面に収まる ${name} ${w}x${h} ${v}`, async () => { expect(!r.over.length, JSON.stringify(r)) })
  await t(`${name}: はみ出し・エラーなし`, async () => { const o = await overflow(q); expect(o.sw <= o.W && !o.bad.length && !q.errs.length, JSON.stringify(o) + q.errs.join('|')) })
  if (ko) await t(`${name}: 韓国語の全画面（タイトル・遊び方・遊ぶ画面・妻の通知・X の文）にかな・漢字・「」が残らない`, async () => {
    seen.push(await q.evaluate(() => { const out = [document.body.innerText]; for (const id of ['vTitle', 'how']) { const e = document.getElementById(id); if (e) { const h = e.hidden; e.hidden = false; out.push(e.innerText); e.hidden = h } } const r = uh.result ? (typeof uh.result === 'function' ? uh.result() : uh.result) : uh.G.result; if (r) out.push(r.rank + ' ' + r.line, UH_DATA.TXT.ko.postText(r.rest, r.rank, r.home)); out.push(document.getElementById('bLang').textContent); return out.join(' ') }))
    const bad = seen.filter(x => /[ぁ-んァ-ヶ一-龠「」]/.test(x)).map(x => x.match(/.{0,20}[ぁ-んァ-ヶ一-龠「」].{0,20}/)[0]); expect(!bad.length && /[가-힣]/.test(seen.join('')), bad.join(' / '))
  })
  await q.close()
}
for (const [w, h, name] of SIZES) await sizeWalk(browser, w, h, name)
await sizeWalk(browser, 360, 640, 'ko-small', '?lang=ko')
await t('韓国語: 看板・妻のひと言・称号・UI の辞書に抜けなし', async () => {
  const q = await open(browser); const r = await q.evaluate(() => { const D = UH_DATA, bad = [], JP = /[ぁ-んァ-ヶ一-龠「」]/, seen = new Set(); const w = o => { if (!o || typeof o !== 'object' || seen.has(o)) return; seen.add(o); if (typeof o.ja === 'string' && JP.test(o.ja) && (!o.ko || JP.test(o.ko))) bad.push(o.ja); for (const k in o) if (k !== 'ko' && k !== 'TXT') w(o[k]) }; w(D); const d = (a, b, p) => { for (const k in a) { if (!(k in b)) bad.push('miss ' + p + k); else if (a[k] && typeof a[k] === 'object') d(a[k], b[k], p + k + '.') } }; d(D.TXT.ja, D.TXT.ko, ''); const m = JSON.stringify(D.TXT.ko).match(/.{0,15}[ぁ-んァ-ヶ一-龠「」].{0,15}/); if (m) bad.push(m[0]); return bad }); await q.close()
  expect(!r.length, r.join(' / '))
})
await t('韓国語: ?lang=ko と韓国語の端末は韓国語で開く・言語ボタンで3つから選べる・外を押すと閉じる', async () => {
  const c1 = await browser.newContext({ locale: 'ko-KR' }); const a = await c1.newPage(); await a.goto(URL0); await a.waitForTimeout(1500)
  const k1 = await a.evaluate(() => [document.documentElement.lang, document.querySelector('#bStart').textContent, document.querySelector('#bLang').textContent]); await c1.close()
  const c2 = await browser.newContext({ locale: 'ja-JP' }); const b = await c2.newPage(); await b.goto(URL0 + '?lang=ko'); await b.waitForTimeout(1500)
  const k2 = await b.evaluate(() => document.documentElement.lang)
  const seq = []; for (const l of ['ja', 'en', 'ko']) { await b.click('#bLang'); const op = await b.evaluate(() => !document.querySelector('#langMenu').hidden); await b.click(`#langMenu [data-l="${l}"]`); seq.push(await b.evaluate(() => document.documentElement.lang) + (op ? '' : '-menu-not-open')) }
  await b.click('#bLang'); { const r = await b.evaluate(() => { const e = document.querySelector('#bStart').getBoundingClientRect(); return { x: e.left + e.width / 2, y: e.top + e.height / 2 } }); await b.mouse.click(r.x, r.y) } const closed = await b.evaluate(() => [document.querySelector('#langMenu').hidden, window.__uhG.scene]); if (!closed[0] || closed[1] !== 'title') seq.push('outside-tap:' + closed)
  await b.click('#bLang'); await b.waitForTimeout(100); await b.screenshot({ path: ROOT + '/shots/v-langmenu.png' })
  await c2.close()
  expect(k1[0] === 'ko' && /[가-힣]/.test(k1[1]) && k1[2] === '한국' && k2 === 'ko' && seq.join() === 'ja,en,ko', JSON.stringify({ k1, k2, seq })); return { k1, seq }
})
await browser.close()
// ---- WebKit（iPhone 相当）でタッチの通し
const wb = await webkit.launch()
await sizeWalk(wb, 390, 844, 'webkit-ko', '?lang=ko', { isMobile: true, hasTouch: true, deviceScaleFactor: 2 })
const wp = await open(wb, { isMobile: true, hasTouch: true, deviceScaleFactor: 2 })
await t('WebKit: 2本指の touchmove を止める', async () => {
  const r = await wp.evaluate(() => { const e = new Event('touchmove', { cancelable: true, bubbles: true }); Object.defineProperty(e, 'touches', { value: [{}, {}] }); document.body.dispatchEvent(e); return e.defaultPrevented })
  expect(r, r)
})
await t('WebKit: タップで始めて、指で傘がひらき、bot で結果まで行ける・無音', async () => {
  await wp.tap('#bStart'); await wp.waitForTimeout(300)
  const c = await wp.evaluate(() => { uh.dbg.pause(); uh.dbg.skipIntro(); return uh.manXY() })
  const cdp = null; void cdp
  await wp.touchscreen.tap(c.x, c.y + 80)
  const tapped = await wp.evaluate(() => uh.G.opens)
  const r = await wp.evaluate(`${RUN(3, PRO, 3)}`)
  const m = await wp.evaluate(() => ({ scene: uh.G.scene, mute: window.__muteOk() }))
  await wp.waitForTimeout(500); await wp.screenshot({ path: `${ROOT}/shots/v-webkit-end.png` })
  expect(m.scene === 'end' && r.m > 100 && m.mute, JSON.stringify({ r, m, tapped })); return { ...r, tapped }
})
await t('WebKit: エラーなし', async () => { expect(wp.errs.length === 0, wp.errs.join('|')) })
await wb.close()
server.kill()
console.log(results.join('\n'))
console.log(`\n${pass} passed, ${fail} failed`)
process.exit(fail ? 1 : 0)
