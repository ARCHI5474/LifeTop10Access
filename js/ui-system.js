import {fontStyles} from './config.js?v=9.0';
import {onLocalSave} from './storage.js?v=9.0';
const storageKey='lifetop_v1_0_data';
let initialized=false;
const hex=rgb=>'#'+rgb.map(v=>Math.round(v).toString(16).padStart(2,'0')).join('');
const rgb=hex=>hex.replace('#','').match(/../g).map(v=>parseInt(v,16));
function luminance(values){const c=values.map(v=>{v/=255;return v<=.04045?v/12.92:((v+.055)/1.055)**2.4;});return c[0]*.2126+c[1]*.7152+c[2]*.0722;}
function contrast(a,b){a=luminance(a);b=luminance(b);return(Math.max(a,b)+.05)/(Math.min(a,b)+.05);}
function setScopeTheme(scope,mode){scope.dataset.theme=mode;}
export function applyUISystemPreferences(config={}) {
 const root=document.documentElement,body=document.body;if(!body)return;const mode='dark';
 root.dataset.theme=mode;root.dataset.colorMode=mode;root.style.colorScheme=mode;
 document.querySelectorAll('.ui-scope').forEach(scope=>setScopeTheme(scope,mode));
 const names=['--ui-accent-override','--ui-accent-hover-override','--ui-accent-pressed-override','--ui-accent-soft-override','--ui-accent-foreground-override','--ui-accent-container-foreground-override'];
 names.forEach(name=>root.style.removeProperty(name));
 const palette=getComputedStyle(body),background=palette.getPropertyValue('--ui-bg').trim(),surface=palette.getPropertyValue('--ui-surface').trim();
 if(typeof config.theme==='string'&&/^#[a-f0-9]{6}$/i.test(config.theme)&&config.theme.toLowerCase()!=='#2f75a8'){
  let primary=rgb(config.theme);
  const textBackgrounds=[background,surface,palette.getPropertyValue('--ui-surface-muted').trim()].map(rgb);
  for(let i=0;i<50&&textBackgrounds.some(bg=>contrast(primary,bg)<4.5);i++) {
   primary=primary.map(v=>Math.round(v+(255-v)*.07));
  }
  const color=hex(primary);
  root.style.setProperty('--ui-accent-override',color);
  root.style.setProperty('--ui-accent-hover-override',hex(primary.map(v=>v+(255-v)*.2)));
  root.style.setProperty('--ui-accent-pressed-override',hex(primary.map(v=>v+(255-v)*.4)));
  root.style.setProperty('--ui-accent-soft-override',`color-mix(in srgb, ${color} 18%, ${surface})`);
  root.style.setProperty('--ui-accent-foreground-override',background);
  root.style.setProperty('--ui-accent-container-foreground-override',palette.getPropertyValue('--ui-text').trim());
 }
 const hasCustomBackground=Boolean(config.bgImage)||(Boolean(config.bgType)&&config.bgType!=='gradient-blue');
 body.classList.toggle('has-custom-background',hasCustomBackground);
 root.classList.toggle('reduce-motion',Boolean(config.reduceMotion));
 const font=fontStyles.find(item=>item.family===config.fontFamily);body.style.setProperty('--ui-clock-font',font&&font!==fontStyles[0]?font.family:'var(--ui-font)');
 const primary=getComputedStyle(body).getPropertyValue('--ui-primary').trim();
 if(/^#[a-f0-9]{6}$/i.test(primary))root.style.setProperty('--ui-primary-rgb',rgb(primary).join(', '));
 root.style.backgroundColor=hasCustomBackground?'transparent':background;
}
function restorePreferences(){try{applyUISystemPreferences(JSON.parse(localStorage.getItem(storageKey)||'{}'));}catch{applyUISystemPreferences({});}}
export function initUISystem(){
 restorePreferences();
 if(!initialized){
  initialized=true;onLocalSave(restorePreferences);
  window.addEventListener('storage',event=>{if(event.key===storageKey)restorePreferences();});
  new MutationObserver(records=>{const mode=document.body.dataset.theme;for(const record of records)for(const node of record.addedNodes){if(node.nodeType!==1)continue;if(node.matches('.ui-scope'))setScopeTheme(node,mode);node.querySelectorAll('.ui-scope').forEach(scope=>setScopeTheme(scope,mode));}}).observe(document.body,{childList:true,subtree:true});
 }
 document.querySelectorAll('label.mini-file-label, label.background-upload-btn').forEach(label=>{
  const input=label.querySelector('input[type=file]');if(!input||label.dataset.keyboardReady)return;label.dataset.keyboardReady='true';label.tabIndex=0;label.setAttribute('role','button');
  label.addEventListener('keydown',event=>{if(event.key==='Enter'||event.key===' '){event.preventDefault();input.click();}});
 });
}
