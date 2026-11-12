import './mute-auto.mjs'
// 遊び方ごとの分布。node sim.mjs [回数=12] [bot名,...]。最長 400 秒で打ち切り
// plan: 人の速さで先を読む（突風に気づくまで0.4秒・ひらく時刻のずれ±0.06秒） / slow: 気づくのが遅く、ずれも大きい / always: ずっと押す / never: 何もしない / mash: でたらめに押す
import { chromium } from 'playwright'
import { spawn } from 'node:child_process'
const ROOT = import.meta.dirname, PORT = 6612, N = +(process.argv[2] || 12)
const ONLY = process.argv[3]
const server = spawn(process.execPath, ['server.mjs'], { cwd: ROOT, env: { ...process.env, PORT: String(PORT) } })
await new Promise(r => setTimeout(r, 500))
const b = await chromium.launch(), ctx = await b.newContext({ locale: 'ja-JP', viewport: { width: 390, height: 844 } }), p = await ctx.newPage()
const errs = []; p.on('pageerror', e => errs.push(e.message))
await p.goto(`http://localhost:${PORT}/`); await p.waitForFunction(() => window.__uhReady)
const BOTS = {
  pro: { kind: 'plan', react: 0.25, jit: 0.03, every: 0.1 },
  plan: { kind: 'plan', react: 0.4, jit: 0.06, every: 0.15 },
  slow: { kind: 'plan', react: 0.8, jit: 0.16, every: 0.3 },
  always: { kind: 'always' },
  mash: { kind: 'mash' },
  never: { kind: 'never' },
}
for (const [name, cfg] of Object.entries(BOTS)) {
  if (ONLY && !ONLY.split(',').includes(name)) continue
  const rows = []
  for (let s = 1; s <= N; s++) {
    rows.push(await p.evaluate(({ cfg, s }) => {
      uh.dbg.seed(s * 101 + 7); uh.start(); uh.dbg.pause(); const G = uh.G
      let rs = s * 7919 + 13; const Rb = () => (rs = rs * 16807 % 2147483647) / 2147483647
      G.bot = uh.makeBot(cfg, Rb)
      let f = 0, cause = []
      while (G.scene === 'play' && f++ < 60 * 400) { const m0 = G.misses, st0 = G.p.st; uh.dbg.tick(1); if (G.p.st === 'fall' && st0 !== 'fall') cause.push((G.gusts.some(g => Math.abs(uh.windAt(G.p.x, G.p.y, G.t, [g])[0]) > 50) ? 'G' : '-') + (G.p.flip ? 'F' : '') + Math.round(G.p.x)) }
      G.bot = null
      const r = G.result || {}
      return { m: G.home ? 1000 : G.dist, home: G.home, misses: G.misses, hards: G.hards, falls: G.falls, flips: G.flips, softs: G.softs, t: +G.t.toFixed(0), wet: Math.round(G.wet), cause: cause.join('/') }
    }, { cfg, s }))
  }
  const ms = rows.map(r => r.m).sort((a, b) => a - b)
  const sum = k => rows.reduce((a, r) => a + r[k], 0)
  console.log(name.padEnd(7), JSON.stringify({ med: ms[Math.floor(N / 2)], min: ms[0], max: ms[N - 1], home: rows.filter(r => r.home).length, hards: sum('hards'), falls: sum('falls'), flips: sum('flips'), softs: sum('softs'), medSec: rows.map(r => r.t).sort((a, b) => a - b)[Math.floor(N / 2)], all: rows.map(r => r.m).join(','), cause: rows.map(r => r.cause).join(' ') }))
}
if (errs.length) console.log('ERR', errs.slice(0, 5))
await b.close(); server.kill()
