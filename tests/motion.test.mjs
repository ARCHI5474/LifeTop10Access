import assert from 'node:assert/strict';
import { initMotion } from '../js/motion.js?v=9.0';
const events = new Map();
let reduce = false;
const dataset = {};
globalThis.Element = class {};
globalThis.window = { matchMedia: () => ({matches:false,addEventListener(){}}), addEventListener(){} };
globalThis.document = {
    documentElement: {dataset, classList:{contains:()=>reduce}}, body:{},
    querySelectorAll:()=>[], fonts:{ready:Promise.resolve()},
    addEventListener(name, fn){events.set(name,fn);}
};
globalThis.MutationObserver = class {observe(){}};
globalThis.ResizeObserver = class {observe(){} unobserve(){}};
globalThis.requestAnimationFrame = () => {};
globalThis.getComputedStyle = element => ({scale:element.currentScale});
const frames = [];
let cancellations = 0;
class Control extends Element {
    isConnected = true;
    currentScale = 'none';
    wide = false;
    closest(selector){
        if (selector.startsWith('.puzzle')) return null;
        if (selector === '.choice-option') return null;
        return this;
    }
    matches(selector){
        if (this.wide && selector.includes('a.news-item')) return true;
        return false;
    }
    querySelector(){return null;}
    animate(keyframes){
        frames.push(keyframes);
        return {cancel(){cancellations++;},finished:new Promise(()=>{})};
    }
}
initMotion();
const control = new Control();
const event = {isPrimary:true,button:0,pointerId:1,clientX:0,clientY:0,target:control};
events.get('pointerdown')(event);
assert.equal(frames[0][0].scale,'1');
assert.equal(frames[0][1].scale,'.96');
control.currentScale = '.985 .975';
events.get('pointerup')({...event,type:'pointerup'});
assert.equal(frames[1][0].scale,'.985 .975','release starts at the interrupted visual scale, without snapping');
assert.equal(frames[1][1].scale,'1.022','standard controls use moderate spring overshoot');
assert.equal(cancellations,1);

const wideCard = new Control();
wideCard.wide = true;
events.get('pointerdown')({...event, pointerId: 2, target: wideCard});
assert.equal(frames.at(-1)[1].scale,'.982','wide cards use subtler press compression');
events.get('pointerup')({...event, pointerId: 2, type: 'pointerup', target: wideCard});
assert.equal(frames.at(-1)[1].scale,'1.01','wide cards use subtler spring overshoot');

dataset.comfort = 'calm';
events.get('pointerdown')({...event, pointerId: 3, target: control});
assert.equal(frames.at(-1)[1].scale,'.985','calm mode softens press compression');
events.get('pointerup')({...event, pointerId: 3, type: 'pointerup', target: control});
assert.equal(frames.at(-1)[1].scale,'1.005','calm mode softens spring overshoot');
delete dataset.comfort;

control.currentScale = '1.01 1.005';
events.get('pointerdown')(event);
assert.equal(frames.at(-1)[0].scale,'1.01 1.005','a rapid second press continues from the ongoing bounce');
events.get('pointercancel')({...event,type:'pointercancel'});
assert.equal(frames.at(-1).at(-1).scale,'1','cancelling a pointer restores normal scale');
reduce = true;
const count = frames.length;
events.get('pointerdown')(event);
assert.equal(frames.length,count,'reduced motion skips press animation');
console.log('PASS: interrupted release, wide/calm bounce profiles, rapid press, pointer cancellation and reduced motion');
