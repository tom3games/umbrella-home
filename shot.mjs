import './mute-auto.mjs'
// 台本どおりに進めて撮る。node shot.mjs [幅 高さ]
import { chromium } from 'playwright'
import { spawn } from 'node:child_process'
import { mkdirSync } from 'node:fs'
const ROOT = import.meta.dirname, PORT = 6611
mkdirSync(ROOT + '/shots', { recursive: true })
const server = spawn(process.execPath, ['server.mjs'], { cwd: ROOT, env: { ...process.env, PORT: String(PORT) } })
await new Promise(r => setTimeout(r, 500))
const w = +(process.argv[2] || 390), h = +(process.argv[3] || 844)
const b = await chromium.launch()
const ctx = await b.newContext({ locale: 'ja-JP', viewport: { width: w, height: h }, deviceScaleFactor: 2 })
const p = await ctx.newPage(); const errs = []
p.on('pageerror', e => errs.push(e.message)); p.on('console', m => { if (m.type() === 'error') errs.push(m.text()) })
await p.goto(`http://localhost:${PORT}/`); await p.waitForFunction(() => window.__uhReady)
await p.waitForTimeout(700)
await p.screenshot({ path: `shots/title_${w}.png` })
await p.click('#bStart'); await p.evaluate(() => { uh.dbg.pause(); uh.dbg.seed(11) })
await p.evaluate(() => { uh.start(); uh.dbg.pause(); uh.dbg.step(100) })
await p.screenshot({ path: `shots/play0_${w}.png` })
// 1つめの谷をひらいて飛ぶ
await p.evaluate(() => { uh.dbg.skipIntro(); let f = 0; while (uh.G.p.st === 'run' && f++ < 900) uh.dbg.tick(1); uh.G.hold = true; uh.dbg.step(40) })
await p.screenshot({ path: `shots/play1_${w}.png` })
// 先へ進めて、突風で裏返る所
await p.evaluate(() => { let rs = 3; const Rb = () => (rs = rs * 16807 % 2147483647) / 2147483647; uh.G.bot = uh.makeBot({ kind: 'plan', react: 0.25, jit: 0.03, every: 0.1 }, Rb); let f = 0; while (uh.G.p.x < 4200 && f++ < 60 * 90) uh.dbg.tick(1); uh.G.bot = null; let g = 0; while (uh.G.p.st !== 'air' && g++ < 600) uh.dbg.tick(1); uh.G.hold = true; uh.dbg.tick(10); uh.dbg.gust(-1); uh.dbg.step(30) })
await p.screenshot({ path: `shots/play2_${w}.png` })
// 湯気の谷
await p.evaluate(() => { const B = uh.B(); const i = B.findIndex(b => b.vent && b.x1 > uh.G.p.x); const b = B[i]; Object.assign(uh.G.p, { x: b.x1 - 30, y: b.top, st: 'run', bi: i, flip: false }); uh.G.hold = false; uh.G.gusts = []; uh.dbg.tick(30); uh.G.hold = true; uh.dbg.step(40) })
await p.screenshot({ path: `shots/play3_${w}.png` })
await p.evaluate(() => { uh.dbg.goHome(); uh.G.hold = false; let f = 0; while (uh.G.p.st === 'run' && f++ < 900) uh.dbg.tick(1); uh.G.hold = true; while (uh.G.phase !== 'home' && f++ < 2000) uh.dbg.tick(1); uh.dbg.step(30) })
await p.screenshot({ path: `shots/home_${w}.png` })
await p.evaluate(() => { uh.dbg.tick(400) })
await p.waitForTimeout(700)
await p.screenshot({ path: `shots/endhome_${w}.png` })
await p.evaluate(() => { uh.start(); uh.dbg.pause(); uh.dbg.skipIntro(); uh.dbg.finish(); uh.dbg.step(30) })
await p.screenshot({ path: `shots/down_${w}.png` })
await p.evaluate(() => { uh.dbg.tick(300) })
await p.waitForTimeout(700)
await p.screenshot({ path: `shots/end_${w}.png` })
console.log(JSON.stringify(await p.evaluate(() => uh.state())), errs)
await b.close(); server.kill()
