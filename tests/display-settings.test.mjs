import assert from 'node:assert/strict';
import { mergeUserConfig, userConfig, PDS4_COMBO_IDS } from '../js/config.js?v=9.0';

mergeUserConfig({
    textSize: 'larger',
    highContrast: true,
    compactLayout: true,
    showNews: false,
    showYoutube: false,
    colorMode: 'light',
    colorCombo: 'forest-calm',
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
assert.equal(userConfig.colorCombo, 'forest-calm');
assert.equal(userConfig.comfort, 'calm');
assert.equal(userConfig.motionMode, 'reduced');
assert.equal(userConfig.reduceMotion, true);

for (const combo of PDS4_COMBO_IDS) {
    mergeUserConfig({ colorCombo: combo });
    assert.equal(userConfig.colorCombo, combo);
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
assert.equal(userConfig.colorCombo, 'blue-breeze');
assert.equal(userConfig.comfort, 'standard');
assert.equal(userConfig.motionMode, 'standard');
assert.equal(userConfig.reduceMotion, false);
assert.equal(userConfig.showNews, true, 'older saved configurations preserve visible widgets');
assert.equal(userConfig.showYoutube, true);

mergeUserConfig({ colorMode: 'dark', density: 'spacious' });
assert.equal(userConfig.colorMode, 'dark');
assert.equal(userConfig.density, 'spacious');

console.log('PASS: PDS4 display settings (theme, 5 color combos, density, comfort, motion) restore safely and older saved data retains defaults');
