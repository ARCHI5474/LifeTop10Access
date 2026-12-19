import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { weatherNumber, forecastIndex, fetchWeather, getWeatherData } from '../js/weather.js?v=9.0';
import { initNews, loadNews, loadTrends, loadYoutube } from '../js/news.js?v=9.0';
import { UPDATE_CONFIG, bgPresets } from '../js/config.js?v=9.0';
import { cloudSyncConfig } from '../js/firebase-config.js?v=9.0';

for (const value of [null, undefined, NaN, Infinity, '20']) assert.equal(weatherNumber(value, '°C'), '--');
assert.equal(weatherNumber(0, '%'), '0%');
assert.equal(weatherNumber(-2.6, '°C'), '-3°C');
const times = ['2026-10-31T22:00', '2026-10-31T23:00', '2026-11-01T00:00'];
assert.equal(forecastIndex(times, '2026-10-31T22:15'), 1);
assert.equal(forecastIndex(times, '2026-11-01T00:00'), 2);
assert.equal(forecastIndex(times, '2026-11-02T00:00'), 2);
assert.equal(forecastIndex(times, '2026-10-30T00:00'), 0);

globalThis.fetch = () => { throw new Error('External API fetch must not be called'); };
globalThis.document = { getElementById: () => null, querySelector: () => null };
await fetchWeather();
await getWeatherData(35, 139);
initNews();
await loadNews('top', true);
await loadTrends(true);
await loadYoutube('trending', true);

assert.equal(UPDATE_CONFIG.tag, 'LifeTop10 LTS Access');
assert.equal(bgPresets.length, 0, 'external Unsplash wallpaper presets are disabled');
assert.equal(cloudSyncConfig.enabled, false, 'Firebase cloud sync is disabled');

const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
assert.match(html, /<title>LifeTop10 LTS Access<\/title>/);
assert.match(html, /LifeTop10 LTS Access · Pasidea DesignSystem 4\.0/);
assert.doesNotMatch(html, /fonts\.googleapis\.com|fonts\.gstatic\.com/);
assert.doesNotMatch(html, /id="weather-widget"|class="[^"]*news-card|class="[^"]*trends-card|id="backup-download"|id="cloud-sync-title"/);

console.log('PASS: external APIs, cloud sync, external fonts/wallpapers, and backup UI are disabled in LifeTop10 LTS Access');
