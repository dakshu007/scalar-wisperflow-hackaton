// Tests nativeListenLive (src/lib/speech.ts), the Android live-words listening, against a fake speech plugin
// with a fake clock: pauses, silence, 'Finish speaking', cancel, and phones that restart their text after a pause.
// Run from the repo root: node scripts/qa/live-words.mjs   (expect 7 lines starting with 'ok')
import { createRequire } from 'node:module'
import { writeFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
const ROOT = fileURLToPath(new URL('../../', import.meta.url))
const { build } = createRequire(ROOT)('esbuild')
import { mock } from 'node:test'
const here = new URL('.', import.meta.url).pathname
const tmp = `${here}.live-words-tmp`
writeFileSync(`${tmp}-entry.js`, `const m = new Map()\nglobalThis.localStorage = { getItem: (k) => m.get(k) ?? null, setItem: (k, v) => m.set(k, String(v)), removeItem: (k) => m.delete(k) }\nexport { nativeListenLive } from ${JSON.stringify(ROOT + 'src/lib/speech.ts')}\nexport { emit, log, setOnStop, count } from ${JSON.stringify(here + 'fake-sr.js')}\n`)
await build({
  entryPoints: [`${tmp}-entry.js`], bundle: true, platform: 'node', format: 'esm', outfile: `${tmp}-bundle.mjs`, logLevel: 'error',
  alias: { '@capacitor-community/speech-recognition': here + 'fake-sr.js', '@capacitor/core': here + 'fake-core.js', '@capacitor-community/text-to-speech': here + 'fake-tts.js' },
})
globalThis.window = globalThis; globalThis.addEventListener ??= () => {}
mock.timers.enable({ apis: ['setTimeout', 'Date'] })
const { nativeListenLive, emit, log, setOnStop, count } = await import(`${tmp}-bundle.mjs`)
const tick = async (ms) => { for (let i = 0; i < ms; i += 100) { mock.timers.tick(100); await Promise.resolve(); await Promise.resolve() } }
const run = async (name, script, expect) => {
  log.length = 0; setOnStop(() => {})
  const partials = []; const ctl = {}
  const ac = new AbortController()
  let result; const t0 = Date.now()
  const p = nativeListenLive('en-IN', ac.signal, undefined, (t) => partials.push(t), ctl).then((r) => { result = { ...r, at: Date.now() - t0 } })
  await tick(100)
  await script({ ctl, ac })
  await tick(12000)
  await p
  const ok = expect(result, partials)
  console.log(`${ok ? 'ok  ' : 'FAIL'} ${name} -> "${result.transcript}" after ${result.at} ms, stops=${log.filter((x) => x === 'stop').length}, listeners left=${count()}`)
  if (!ok) process.exitCode = 1
}
await run('recogniser ends by itself', async () => {
  emit('listeningState', { status: 'started' }); await tick(300)
  emit('partialResults', { matches: ['friday to sunday'] }); await tick(900)
  emit('partialResults', { matches: ['friday to sunday no milk'] }); await tick(700)
  emit('listeningState', { status: 'stopped' }); await tick(300)
  emit('partialResults', { matches: ['Friday to Sunday no milk'] })
}, (r) => r.transcript === 'Friday to Sunday no milk' && r.at < 3200)
await run('pause between sentences, then silence', async () => {
  setOnStop(() => setTimeout(() => emit('partialResults', { matches: ['no milk. Sunita two days leave'] }), 300))
  emit('partialResults', { matches: ['no milk'] }); await tick(2000)   // a 2 s pause must not end it
  emit('partialResults', { matches: ['no milk. Sunita two days leave'] })
}, (r) => r.transcript === 'no milk. Sunita two days leave' && r.at > 4500 && r.at < 6000)
await run('nothing heard', async () => {}, (r) => r.transcript === '' && r.at >= 8000 && r.at < 10200)
await run('Finish speaking pressed', async ({ ctl }) => {
  setOnStop(() => setTimeout(() => emit('partialResults', { matches: ['give Sunita 500 advance'] }), 200))
  emit('partialResults', { matches: ['give Sunita 500'] }); await tick(400)
  ctl.finish()
}, (r) => r.transcript === 'give Sunita 500 advance' && r.at < 1600)
await run('cancelled', async ({ ac }) => {
  emit('partialResults', { matches: ['hello'] }); await tick(300)
  ac.abort()
}, (r) => r.at < 700)
await run('last event is only the final phrase', async () => {
  emit('partialResults', { matches: ['no milk tomorrow and Sunita two days paid leave'] }); await tick(500)
  emit('listeningState', { status: 'stopped' }); await tick(200)
  emit('partialResults', { matches: ['paid leave'] })
}, (r) => r.transcript === 'no milk tomorrow and Sunita two days paid leave')
await run('phone restarts its text after a pause', async () => {
  emit('partialResults', { matches: ['friday to sunday no milk no paper'] }); await tick(1500)
  emit('partialResults', { matches: ['sunita'] }); await tick(400)
  emit('partialResults', { matches: ['sunita two days paid leave'] }); await tick(300)
  emit('listeningState', { status: 'stopped' }); await tick(200)
  emit('partialResults', { matches: ['sunita two days paid leave'] })
}, (r) => r.transcript === 'friday to sunday no milk no paper sunita two days paid leave')
process.exit(process.exitCode ?? 0)
