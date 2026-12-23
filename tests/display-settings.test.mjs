import assert from 'node:assert/strict';
import {
    mergeUserConfig,
    userConfig,
    PDS4_COMBO_IDS,
    LEGACY_COMBO_IDS,
    WALLPAPER_VARIATIONS,
    LOOM_SEED_IDS,
    resolveLoomSeed
} from '../js/config.js?v=9.0';

assert.equal(PDS4_COMBO_IDS.length, 8, '8 renewed Chroma Weave color combos are registered');
assert.equal(WALLPAPER_VARIATIONS.length, 12, '12 built-in offline wallpaper variations are registered');

mergeUserConfig({
    textSize: 'larger',
    highContrast: true,
    compactLayout: true,
    showNews: false,
    showYoutube: false,
    colorMode: 'light',
    colorCombo: 'forest-calm',
    searchShape: 'square',
    comfort: 'calm',
    motionMode: 'reduced'
});
assert.equal(userConfig.textSize, 'larger');
assert.equal(userConfig.highContrast, true);
assert.equal(userConfig.density, 'compact');
assert.equal(userConfig.compactLayout, true);
assert.equal(userConfig.showNews, false);
assert.equal(userConfig.showYoutube, false);
assert.equal(userConfig.colorMode, 'light');
assert.equal(userConfig.colorCombo, 'emerald-dew', 'legacy forest-calm migrates cleanly to emerald-dew');
assert.equal(resolveLoomSeed(userConfig.colorCombo), 'emerald');
assert.equal(userConfig.searchShape, 'pill', 'search bar shape is permanently locked to capsule pill');
assert.equal(userConfig.comfort, 'quiet', 'legacy calm comfort upgrades cleanly to Loom quiet mode');
assert.equal(userConfig.motionMode, 'reduced');
assert.equal(userConfig.reduceMotion, true);

for (const combo of PDS4_COMBO_IDS) {
    mergeUserConfig({ colorCombo: combo });
    assert.equal(userConfig.colorCombo, combo);
}
for (const legacy of LEGACY_COMBO_IDS) {
    mergeUserConfig({ colorCombo: legacy });
    assert.ok(PDS4_COMBO_IDS.includes(userConfig.colorCombo), `legacy combo ${legacy} maps to a valid new combo`);
}
for (const seed of LOOM_SEED_IDS) {
    mergeUserConfig({ seed });
    assert.equal(resolveLoomSeed(userConfig.colorCombo), seed);
}
for (const comfort of ['flow', 'focus', 'quiet']) {
    mergeUserConfig({ comfort });
    assert.equal(userConfig.comfort, comfort);
}

mergeUserConfig({
    textSize: 'invalid',
    highContrast: 'true',
    compactLayout: 1,
    colorMode: 'invalid',
    colorCombo: 'unknown-combo',
    density: 'invalid',
    comfort: 'invalid',
    motionMode: 'invalid',
    reduceMotion: false
});
assert.equal(userConfig.textSize, 'standard');
assert.equal(userConfig.highContrast, false);
assert.equal(userConfig.compactLayout, false);
assert.equal(userConfig.density, 'comfortable');
assert.equal(userConfig.colorMode, 'system');
assert.equal(userConfig.colorCombo, 'cobalt-silk');
assert.equal(userConfig.searchShape, 'pill');
assert.equal(userConfig.comfort, 'flow');
assert.equal(userConfig.motionMode, 'standard');
assert.equal(userConfig.reduceMotion, false);
assert.equal(userConfig.showNews, true, 'older saved configurations preserve visible widgets');
assert.equal(userConfig.showYoutube, true);

mergeUserConfig({ colorMode: 'dark', density: 'spacious', comfort: 'standard', bgType: 'loom-aurora' });
assert.equal(userConfig.colorMode, 'dark');
assert.equal(userConfig.density, 'spacious');
assert.equal(userConfig.comfort, 'flow');
assert.equal(userConfig.bgType, 'loom-aurora');

console.log('PASS: Pasidea Loom 1.0 display settings (8 combos, 12 wallpapers, capsule search lock, density, comfort, motion) restore safely');
