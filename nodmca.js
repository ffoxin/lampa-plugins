/*
 * nodmca.js — Lampa plugin: switch off CUB's DMCA list.
 *
 * At start Lampa downloads tmdb.<cub_domain>/blocked (≈250 TMDB ids taken down at rights holders'
 * request) into window.lampa_settings.dcma. The search screen then drops those ids from the
 * results of every source (TMDB included, although TMDB itself returns them), and opening such a
 * card fails at once with "Заблокировано правообладателем" (Utils.dcma() is checked before the
 * TMDB request; CUB's TMDB mirror would just redirect to api.themoviedb.org). Example: the series
 * «Метод» (2015, tv/64446).
 *
 * The list request starts before plugins load and its answer may come before or after this
 * file runs, so the property becomes an accessor that always reads "no list" and ignores writes.
 * Search with the TMDB source: the CUB source filters the same ids on its server.
 */
(function () {
    'use strict'

    if (window.nodmca_plugin) return
    window.nodmca_plugin = true

    var settings = window.lampa_settings || (window.lampa_settings = {})

    try {
        Object.defineProperty(settings, 'dcma', {
            configurable: true,
            enumerable: true,
            get: function () {
                return false
            },
            set: function () {}
        })
    } catch (e) {
        settings.dcma = false
    }

    // Self-check in Lampa's console. It also makes the extensions screen accept the plugin: that
    // screen downloads the file and shows "500 / Плагин не подтверждён" unless it contains "Lampa.".
    var check = window.Lampa && Lampa.Utils && typeof Lampa.Utils.dcma == 'function' ? !Lampa.Utils.dcma('tv', 64446) : 'n/a'

    console.log('NoDMCA', 'DMCA list disabled, tv/64446 allowed:', check)
})()
