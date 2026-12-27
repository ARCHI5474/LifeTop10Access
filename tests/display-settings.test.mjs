import assert from 'node:assert/strict';
import {
    mergeUserConfig,
    userConfig,
    PDS5_COMBO_IDS,
    LEGACY_COMBO_IDS,
    WALLPAPER_VARIATIONS,
    LOOM_SEED_IDS,
    resolveLoomSeed
} from '../js/config.js?v=9.0';

assert.equal(PDS5_COMBO_IDS.length, 5, '5 renewed PDS5 color combos are registered');
assert.deepEqual(PDS5_COMBO_IDS, [
    'aether-blue',
    'verbena-sage',
    'terracotta-warm',
    'iris-prism',
    'obsidian-slate'
]);
assert.equal(WALLPAPER_VARIATIONS.length, 12, '12 built-in offline wallpaper variations are registered');

mergeUserConfig({
    textSize: 'larger',
    highContrast: true,
    compactLayout: true,
    showNews: false,
    showYoutube: false,
    colorMode: 'light',
    colorCombo: 'forest-calm',
    surfaceMode: 'solid',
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
assert.equal(userConfig.surfaceMode, 'solid');
assert.equal(userConfig.colorCombo, 'verbena-sage', 'legacy forest-calm migrates cleanly to verbena-sage');
assert.equal(resolveLoomSeed(userConfig.colorCombo), 'verbena');
assert.equal(userConfig.searchShape, 'pill', 'search bar shape is permanently locked to capsule pill');
assert.equal(userConfig.comfort, 'calm', 'calm comfort mode is preserved in PDS5');
assert.equal(userConfig.motionMode, 'reduced');
assert.equal(userConfig.reduceMotion, true);

for (const combo of PDS5_COMBO_IDS) {
    mergeUserConfig({ colorCombo: combo });
    assert.equal(userConfig.colorCombo, combo);
}
for (const legacy of LEGACY_COMBO_IDS) {
    mergeUserConfig({ colorCombo: legacy });
    assert.ok(PDS5_COMBO_IDS.includes(userConfig.colorCombo), `legacy combo ${legacy} maps to a valid PDS5 combo`);
}
for (const seed of LOOM_SEED_IDS) {
    mergeUserConfig({ seed });
    assert.equal(resolveLoomSeed(userConfig.colorCombo), seed);
}
for (const comfort of ['standard', 'calm']) {
    mergeUserConfig({ comfort });
    assert.equal(userConfig.comfort, comfort);
}

mergeUserConfig({
    textSize: 'invalid',
    highContrast: 'true',
    compactLayout: 1,
    colorMode: 'invalid',
    surfaceMode: 'invalid',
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
assert.equal(userConfig.surfaceMode, 'liquid');
assert.equal(userConfig.colorCombo, 'aether-blue');
assert.equal(userConfig.searchShape, 'pill');
assert.equal(userConfig.comfort, 'standard');
assert.equal(userConfig.motionMode, 'standard');
assert.equal(userConfig.reduceMotion, false);
assert.equal(userConfig.showNews, true);
assert.equal(userConfig.showYoutube, true);

mergeUserConfig({ colorMode: 'dark', density: 'spacious', comfort: 'quiet', bgType: 'loom-aurora' });
assert.equal(userConfig.colorMode, 'dark');
assert.equal(userConfig.density, 'spacious');
assert.equal(userConfig.comfort, 'calm');
assert.equal(userConfig.bgType, 'loom-aurora');

console.log('PASS: Pasidea DesignSystem 5.0 display settings (5 combos, Liquid/Solid surface, 12 wallpapers, capsule search lock, density, comfort, motion) restore safely');
