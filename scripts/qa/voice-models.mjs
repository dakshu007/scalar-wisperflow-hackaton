// The voice requests against a fake ElevenLabs (no key, no network): which model is asked first, the body each
// API gets, money said as rupees, a refused model skipped for the rest of the session, a slow best model passed over.
// Run: node scripts/qa/voice-models.mjs   (prints "voice-models: all N ok")
import { build } from 'esbuild'
import { mkdtempSync, writeFileSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, resolve, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = resolve(dirname(fileURLToPath(import.meta.url)), '../..')
const dir = mkdtempSync(join(tmpdir(), 'voice-models-'))
const entry = join(dir, 'entry.ts')
const out = join(dir, 'out.mjs')
writeFileSync(entry, `export { elevenAudio, voiceModels, BEST_VOICE_MODEL } from ${JSON.stringify(resolve(root, 'src/lib/brain.ts'))}\n`)
const store = new Map([['unisay:ai', JSON.stringify({ v: 999, voice: { key: 'sk_fake', voiceId: 'cgSgspJ2msm6clMCkdW9', voiceName: 'Jessica' } })]])
globalThis.localStorage = { getItem: (k) => (store.has(k) ? store.get(k) : null), setItem: (k, v) => store.set(k, String(v)), removeItem: (k) => store.delete(k) }
globalThis.window ??= globalThis
globalThis.addEventListener ??= () => {}
let n = 0
URL.createObjectURL = () => `blob:fake-${++n}`
const calls = []
let plan = () => 200
globalThis.fetch = async (url, init = {}) => {
  const body = JSON.parse(init.body || '{}')
  const c = { url: String(url), body, model: body.model_id }
  calls.push(c)
  const how = plan(c)
  if (how === 'slow') throw new DOMException('timed out', 'TimeoutError')
  if (how !== 200) return new Response('{}', { status: how })
  return new Response(new Uint8Array([0xff, 0xfb, 0x90, 0x44]), { status: 200, headers: { 'content-type': 'audio/mpeg' } })
}
const results = []
const check = (name, ok, extra = '') => results.push([name, ok, extra])
try {
  await build({ entryPoints: [entry], bundle: true, platform: 'node', format: 'esm', outfile: out, logLevel: 'error', define: { 'import.meta.env': '{}' } })
  const { elevenAudio, voiceModels, BEST_VOICE_MODEL } = await import(out)

  check('a note recorded at send time asks v4 first', voiceModels('bn', true)[0] === BEST_VOICE_MODEL && voiceModels('en', true)[0] === BEST_VOICE_MODEL)
  check('a live answer in English, Hindi or Tamil asks Flash first', ['en', 'hi', 'ta'].every((l) => voiceModels(l, false)[0] === 'eleven_flash_v2_5'))
  check('Bengali, Odia, Telugu and Kannada never start with a model that does not speak them', ['bn', 'or', 'te', 'kn'].every((l) => voiceModels(l, false)[0] === BEST_VOICE_MODEL && !voiceModels(l, true).includes('eleven_flash_v2_5')))

  await elevenAudio('Sunita, this month: ₹5,500.', 'bn', true)
  const v4 = calls[0]
  check('v4 goes to Text to Dialogue at 128 kbps', /\/v1\/text-to-dialogue\?output_format=mp3_44100_128$/.test(v4.url), v4.url)
  check('v4 body: one line, the voice, the language, normalisation on', v4.body.model_id === 'eleven_v4' && v4.body.inputs?.length === 1 && v4.body.inputs[0].voice_id === 'cgSgspJ2msm6clMCkdW9' && v4.body.language_code === 'bn' && v4.body.apply_text_normalization === 'on' && typeof v4.body.settings?.stability === 'number', JSON.stringify(v4.body))
  check('the words sent say rupees in Bengali, no sign, no comma', v4.body.inputs[0].text === '[calm] Sunita, this month: 5500 টাকা.', v4.body.inputs[0].text)

  calls.length = 0
  await elevenAudio('You owe Sunita ₹5,500 this month.', 'en', false)
  const flash = calls[0]
  check('a live English answer goes to text to speech with Flash, the language and a calm pace', /\/v1\/text-to-speech\/cgSgspJ2msm6clMCkdW9\?output_format=mp3_44100_128$/.test(flash.url) && flash.model === 'eleven_flash_v2_5' && flash.body.language_code === 'en' && flash.body.voice_settings.speed === 0.9, JSON.stringify(flash.body))
  check('...and says "5500 rupees"', flash.body.text === 'You owe Sunita 5500 rupees this month.', flash.body.text)

  calls.length = 0
  plan = (c) => (c.model === 'eleven_v4' ? 403 : 200)
  await elevenAudio('Raju, iron only the school uniform.', 'or', true)
  check('a key without v4 falls to v3 at once', calls.length === 2 && calls[1].model === 'eleven_v3' && !('language_code' in calls[1].body), calls.map((c) => c.model).join(','))
  calls.length = 0
  await elevenAudio('Raju, thank you.', 'or', true)
  check('a refused model is not asked again in the session', calls.length === 1 && calls[0].model === 'eleven_v3', calls.map((c) => c.model).join(','))

  // A fresh session (module state) is not possible here, so the slow case uses v3 as the slow best-left model.
  calls.length = 0
  plan = (c) => (c.model === 'eleven_v3' ? 'slow' : 200)
  const slowBg = await elevenAudio('Lakshmi, paid leave on Friday.', 'kn', true)
  check('in the background a slow model ends the try (the network is slow), the device voice takes over', slowBg === null && calls.length === 1, calls.map((c) => c.model).join(','))
  calls.length = 0
  plan = () => 200
  const later = await elevenAudio('Lakshmi, see you Monday.', 'kn', false)
  check('after a slow answer, a tap does not wait for the voice service for a minute', later === null && calls.length === 0)
} catch (e) {
  check('ran without an error', false, String(e && e.stack || e).slice(0, 300))
} finally {
  rmSync(dir, { recursive: true, force: true })
}
let bad = 0
for (const [name, ok, extra] of results) { if (!ok) bad++; console.log(`${ok ? 'ok  ' : 'FAIL'}  ${name}${ok ? '' : `  ${extra}`}`) }
console.log(bad ? `voice-models: ${bad} of ${results.length} failed` : `voice-models: all ${results.length} ok`)
process.exitCode = bad ? 1 : 0
