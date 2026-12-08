// Regression test for the offline parser (src/lib/parser.ts).
// Run: npm run test:parser
// Each case lists, per helper, words that must appear in their English card,
// and helpers that must NOT get a card. The clock is fixed to the finale day
// (Sunday 13 Dec 2026) so results are the same whenever the test runs; a case
// can set its own day with `on`. The demo line is also checked on all 7 weekdays.
import { build } from 'esbuild'
import { fileURLToPath } from 'node:url'
import { dirname, resolve } from 'node:path'
import { mkdtempSync, writeFileSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')

const CASES = [
  {
    say: 'Friday to Sunday naanga ooru la irukka maatom, so paal vendam, paper vendam. Sunita akka ku two days paid leave. Raju, school uniform mattum iron pannunga.',
    expect: { ramesh: ['no milk', 'Friday to Sunday'], manoj: ['no newspaper', 'Friday to Sunday'], sunita: ['paid leave'], raju: ['iron only', 'uniform'] },
  },
  {
    // Same sentence as speech recognition returns it: no punctuation.
    say: 'Friday to Sunday naanga ooru la irukka maatom so paal vendam paper vendam Sunita akka ku two days paid leave Raju school uniform mattum iron pannunga',
    expect: { ramesh: ['no milk'], manoj: ['no newspaper'], sunita: ['paid leave'], raju: ['iron only'] },
    notLike: { raju: ['leave'] },
  },
  {
    say: 'Kal guests aa rahe hain, Sunita didi 6 roti extra banana. Ramesh bhaiya kal 1 packet extra doodh dena.',
    expect: { sunita: ['6 extra rotis'], ramesh: ['1 extra milk'] },
  },
  {
    say: 'Kal guests aa rahe hain Sunita didi 6 roti extra banana Ramesh bhaiya kal 1 packet extra doodh dena',
    expect: { sunita: ['6 extra rotis'], ramesh: ['1 extra milk'] },
  },
  { say: 'Ramesh bhaiya kal do packet extra doodh dena aur Sunita didi ko 500 advance de do', expect: { ramesh: ['2 extra milk'], sunita: ['₹500 advance'] } },
  { say: 'Give Sunita 500 advance and tell the milkman no milk tomorrow', expect: { sunita: ['₹500 advance'], ramesh: ['no milk'] } },
  { say: 'Naalaiku Ramesh paal vendam Sunita akka ku today leave', expect: { ramesh: ['no milk'], sunita: ['paid leave'] } },
  { say: 'Tomorrow guests are coming Sunita please make 6 extra rotis and Manoj no paper on Sunday', expect: { sunita: ['6 extra rotis'], manoj: ['no newspaper'] } },
  { say: 'Two days paid leave for Sunita.', expect: { sunita: ['paid leave'] } },
  { say: 'Sunita, make 6 extra rotis tomorrow', expect: { sunita: ['6 extra rotis'] } },
  { say: 'Ramessh tomorrow no milk.', expect: { ramesh: ['no milk'] }, clarify: ['Did you mean Ramesh?'] },
  { say: 'Lakshmi ku advance kudukanum.', expect: {}, clarify: ['How much advance for Lakshmi?'] },
  // Kannada-English mix (Bengaluru): naale = tomorrow, haalu = milk, beda = not needed, raje = leave.
  { say: 'Naale haalu beda, paper beda. Sunita ge eradu dina raje.', expect: { ramesh: ['no milk', 'tomorrow'], manoj: ['no newspaper', 'tomorrow'], sunita: ['paid leave'] } },
  { say: 'Naale haalu beda paper beda Sunitage eradu dina raje', expect: { ramesh: ['no milk'], manoj: ['no newspaper'], sunita: ['paid leave'] } },
  { say: 'Raju, school uniform mathra iron maadi', expect: { raju: ['iron only', 'school uniform'] } },
  { say: 'Ramesh ge naale ondu packet jaasti haalu kodi', expect: { ramesh: ['1 extra milk', 'tomorrow'] } },
  // Dates: day after tomorrow, next week, weekend.
  { say: 'Day after tomorrow no milk and Sunita didi ko dhai sau advance de do', expect: { ramesh: ['no milk'], sunita: ['₹250 advance'] }, notLike: { ramesh: ['tomorrow'] } },
  { on: '2026-12-09', say: 'Next week naanga ooru la irukka maatom, paal vendam', expect: { ramesh: ['no milk', 'from Monday to Sunday'] } },
  { on: '2026-12-09', say: 'This weekend no paper', expect: { manoj: ['no newspaper', 'Saturday and Sunday'] } },
  // Spoken amounts.
  { say: 'Sunita ko paanch hazaar advance de do', expect: { sunita: ['₹5000 advance'] } },
  { say: 'Give Lakshmi fifteen hundred advance', expect: { lakshmi: ['₹1500 advance'] } },
  { say: 'Lakshmi ku ainooru advance kudunga', expect: { lakshmi: ['₹500 advance'] } },
]

// The demo line must give the same four cards on every day of finale week.
const DEMO = CASES[1].say
for (let d = 7; d <= 13; d++) {
  CASES.push({ on: `2026-12-${String(d).padStart(2, '0')}`, say: DEMO, expect: { ramesh: ['no milk', 'Sunday'], manoj: ['no newspaper', 'Sunday'], sunita: ['paid leave'], raju: ['iron only', 'school uniform'] }, notLike: { raju: ['leave'] } })
}

// A fixed clock: "today" is the finale day unless a case says otherwise.
const RealDate = Date
let NOW = new RealDate(2026, 11, 13, 10, 0, 0).getTime()
globalThis.Date = class extends RealDate {
  constructor(...a) { a.length ? super(...a) : super(NOW) }
  static now() { return NOW }
}
const setDay = (isoDay) => {
  const [y, m, d] = (isoDay ?? '2026-12-13').split('-').map(Number)
  NOW = new RealDate(y, m - 1, d, 10, 0, 0).getTime()
}

const dir = mkdtempSync(resolve(tmpdir(), 'unisay-parser-'))
const entry = resolve(dir, 'entry.ts')
const out = resolve(dir, 'bundle.mjs')
writeFileSync(entry, `
const m = new Map()
globalThis.localStorage = { getItem: (k) => m.get(k) ?? null, setItem: (k, v) => m.set(k, String(v)), removeItem: (k) => m.delete(k) }
globalThis.window ??= globalThis
globalThis.addEventListener ??= () => {}
export { parseOffline } from ${JSON.stringify(resolve(root, 'src/lib/parser.ts'))}
export { demoState } from ${JSON.stringify(resolve(root, 'src/lib/seed.ts'))}
`)

try {
  await build({ entryPoints: [entry], bundle: true, platform: 'node', format: 'esm', outfile: out, logLevel: 'error' })
  const { parseOffline, demoState } = await import(out)
  const helpers = demoState().helpers
  let failed = 0
  for (const c of CASES) {
    setDay(c.on)
    const r = parseOffline(c.say, helpers)
    const cards = Object.fromEntries(r.drafts.map((d) => [d.helperId, d.en]))
    const problems = []
    for (const [id, words] of Object.entries(c.expect)) {
      if (!cards[id]) { problems.push(`${id}: no card`); continue }
      for (const w of words) if (!cards[id].includes(w)) problems.push(`${id}: missing "${w}" in "${cards[id]}"`)
    }
    for (const id of Object.keys(cards)) if (!(id in c.expect)) problems.push(`${id}: unexpected card "${cards[id]}"`)
    for (const [id, words] of Object.entries(c.notLike ?? {})) for (const w of words) if (cards[id]?.includes(w)) problems.push(`${id}: should not say "${w}"`)
    for (const q of c.clarify ?? []) if (!r.clarifications.some((x) => x.text.includes(q))) problems.push(`missing question "${q}"`)
    if (problems.length) {
      failed++
      console.log(`FAIL  ${c.on ? `[${c.on}] ` : ''}${c.say}\n      ${problems.join('\n      ')}`)
    } else console.log(`ok    ${c.on ? `[${c.on}] ` : ''}${c.say}`)
  }
  console.log(`\n${CASES.length - failed}/${CASES.length} passed`)
  process.exitCode = failed ? 1 : 0
} finally {
  rmSync(dir, { recursive: true, force: true })
}
setTimeout(() => process.exit(process.exitCode ?? 0), 50)
