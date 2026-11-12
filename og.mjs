import './mute-auto.mjs'
// SNS 用の画像 og.png（1200x630）。突風で傘が裏返る瞬間＋題名（駅名標）。node og.mjs
import { chromium } from 'playwright'
import { spawn } from 'node:child_process'
import { writeFileSync } from 'node:fs'
const ROOT = import.meta.dirname, PORT = 6616
const server = spawn(process.execPath, ['server.mjs'], { cwd: ROOT, env: { ...process.env, PORT: String(PORT) } })
await new Promise(r => setTimeout(r, 500))
const b = await chromium.launch(), p = await (await b.newContext({ locale: 'ja-JP', viewport: { width: 1200, height: 630 }, deviceScaleFactor: 1 })).newPage()
await p.goto(`http://localhost:${PORT}/`); await p.waitForFunction(() => window.__uhReady)
await p.addStyleTag({ content: '.wrap{max-width:none!important}' })
await p.click('#bStart')
await p.evaluate(() => window.dispatchEvent(new Event('resize')))
const data = await p.evaluate(async () => {
  uh.dbg.pause(); uh.dbg.seed(11); uh.start(); uh.dbg.pause(); uh.dbg.skipIntro()
  document.querySelector('#tut').hidden = true; document.querySelector('#pop').className = ''
  const B = uh.B(); const i = 4, b = B[i], nb = B[i + 1]
  Object.assign(uh.G.p, { x: b.x1 + (nb.x0 - b.x1) * 0.45, y: Math.max(b.top, nb.top) + 120, vx: 120, vy: -60, st: 'air', bi: i, flip: true, held: true })
  uh.G.hold = true; uh.G.camX = uh.G.p.x + 40; uh.G.camY = uh.G.p.y - 40
  uh.G.gusts = [{ dir: -1, x0: uh.G.p.x - 80, v: 0, len: 260, str: 500, t0: uh.G.t, id: 3 }]
  uh.G.items = [{ kind: 'shirt', x: uh.G.p.x - 120, y: uh.G.p.y + 170, vx: -200, vy: 0, rot: 0.6, ph: 0, hit: true }, { kind: 'wig', x: uh.G.p.x + 150, y: uh.G.p.y + 210, vx: -200, vy: 0, rot: -0.3, ph: 0, hit: true }]
  uh.G.flash = 0.35
  uh.dbg.setS(1.25); uh.G.camX = uh.G.p.x - 250; uh.G.camY = uh.G.p.y + 10
  uh.dbg.render()
  // render() は描いた後に hit 済みを消さないので、そのまま撮れる
  const src = document.querySelector('#cv')
  const W = 1200, H = 630, c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d')
  x.drawImage(src, 0, 0, src.width, src.height, 0, 0, 1200, 630)
  // 左: 夜の帯と駅名標
  const g = x.createLinearGradient(0, 0, 820, 0); g.addColorStop(0, '#0b1020'); g.addColorStop(0.6, 'rgba(11,16,32,.95)'); g.addColorStop(1, 'rgba(11,16,32,0)')
  x.fillStyle = g; x.fillRect(0, 0, 820, H)
  const F = (wt, px) => `${wt} ${px}px "Zen Kaku Gothic New",sans-serif`
  await document.fonts.load(F(900, 80), '終電逃した。傘で飛んで帰る'); await document.fonts.load(F(700, 30), 'ビニール傘ひとつで、嵐の屋上を家まで。')
  x.save(); x.translate(60, 110); x.rotate(-0.012)
  x.shadowColor = 'rgba(220,230,255,.25)'; x.shadowBlur = 30; x.fillStyle = '#f4f6f8'; x.fillRect(0, 0, 560, 230); x.shadowBlur = 0
  x.fillStyle = '#1d5aa8'; x.fillRect(0, 206, 560, 24)
  x.fillStyle = '#1a2a4a'; x.font = F(700, 40); x.fillText('終電逃した。', 32, 70)
  x.font = F(900, 82); x.fillText('傘で飛んで帰る', 26, 172)
  x.restore()
  x.fillStyle = '#c8d0e0'; x.font = F(700, 30); x.fillText('ビニール傘ひとつで、嵐の屋上を家まで。', 64, 420)
  x.fillStyle = '#ff9a2a'; x.font = '30px "DotGothic16",monospace'; x.fillText('押している間だけ、傘がひらく', 64, 480)
  return c.toDataURL('image/png')
})
writeFileSync(ROOT + '/og.png', Buffer.from(data.split(',')[1], 'base64'))
console.log('og.png')
await b.close(); server.kill()
