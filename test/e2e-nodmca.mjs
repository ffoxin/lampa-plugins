// End-to-end check of nodmca.js against a real Lampa build in headless Chrome.
//
//   node test/e2e-nodmca.mjs [path to a Lampa build, default ../lampa]
//
// Uses the live DMCA list (tmdb.cub.best/blocked) and TMDB through Lampa's own requests, with
// the series «Метод» (tv/64446) as the blocked card. The search screen itself is not driven (in
// headless Chrome it closes as soon as its input loses focus); instead the test evaluates the
// exact condition the screen filters by (search/results.js) next to the TMDB source's results.

import fs from 'node:fs'
import { launch, report } from './harness.mjs'

const ID = 64446
const { run, waitFor, check, consoleLog, open, plugin, close, failed } = await launch({ '/nodmca.js': new URL('../nodmca.js', import.meta.url).pathname })

// what search/results.js does to every source's results: drop ids on the DMCA list
const hiddenBySearch = `(Array.isArray(window.lampa_settings.dcma) && !!window.lampa_settings.dcma.find((b) => b.id == ${ID} && b.cat == 'tv'))`
const tmdbFinds = () => run(`new Promise((ok) => {
    Lampa.Api.sources.tmdb.search({ query: encodeURIComponent('метод') }, (rows) => {
        let tv = rows.find((r) => r.type == 'tv')
        ok(!!(tv && tv.results.find((r) => r.id == ${ID})))
    })
    setTimeout(() => ok('timeout'), 15000)
})`)
const opens = () => run(`new Promise((ok) => {
    Lampa.Api.full({ id: ${ID}, method: 'tv', source: 'tmdb' }, (data) => ok(data && data.movie ? data.movie.name : 'no movie'), () => ok('error'))
    setTimeout(() => ok('timeout'), 20000)
})`)

try {
    await open()
    await waitFor('Array.isArray(window.lampa_settings.dcma)', 20000)

    // without the plugin: TMDB returns the series, Lampa hides it and refuses the card
    check('DMCA list lists tv/64446', await run(`!!Lampa.Utils.dcma('tv', ${ID})`), true)
    check('TMDB search returns it', await tmdbFinds(), true)
    check('search screen drops it', await run(hiddenBySearch), true)
    check('card does not open', await opens(), 'error')

    // the extensions screen's own check (interaction/extensions/extension.js): the source must contain "Lampa."
    check('extensions screen accepts the file', /Lampa\./.test(fs.readFileSync(new URL('../nodmca.js', import.meta.url), 'utf8')), true)

    await plugin('/nodmca.js')

    check('self-check logged', consoleLog.some((l) => /NoDMCA\]? DMCA list disabled, tv\/64446 allowed: true/.test(l)), true)

    check('list reads as off', await run('window.lampa_settings.dcma'), false)
    check('Utils.dcma says not blocked', await run(`!!Lampa.Utils.dcma('tv', ${ID})`), false)
    check('search screen keeps it', await run(hiddenBySearch), false)
    // the list answer can arrive after the plugin has run
    await run(`window.lampa_settings.dcma = [{ id: ${ID}, cat: 'tv' }]; true`)
    check('a late list is ignored', await run(hiddenBySearch), false)
    check('card opens', await opens(), 'Метод')
} finally {
    close()
}

report(failed())
