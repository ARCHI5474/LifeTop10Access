import {initHomeSummary} from './home-summary.js?v=10-access2';
import {userConfig,STORAGE_KEY,FIXED_BOOKMARKS} from './config.js?v=9.0';
import {save,onLocalSave} from './storage.js?v=9.0';
import {renderTodoList} from './todo.js?v=9.1';
import {syncMemoFromConfig, openKeepNoteModal, openKeepComposer} from './memo.js?v=9.0';
import {getScheduleEvents, selectScheduleDate, openScheduleEventDialog, toDayKey} from './schedule.js';
import {readCanvas,commitCanvas,backupLegacy,previousCanvas,legacyBackup,normalizeTask,folderTargetValid,eventOccurrences,validateFlow,validateCanvas} from './canvas-model.js';
import {escapeHTML as esc} from './mini-model.js?v=1';
import {download} from './mini-common.js?v=1';
import {prepareCanvasSync,selectedCanvas,syncGroups} from './canvas-sync.js';
import {uiButton,icon} from './canvas-ui.js?v=10.0-ui8';
import {openUIDialog, confirmDialog} from './ui-dialog.js';
import {showToast, setAgencyState} from './ui-system.js?v=10-access-plus';
import {renderCalendar} from './canvas-calendar-ui.js?v=10.0-ui3';
import {getActiveGameBoxTitles} from './gamebox-plus.js?v=1';
import {SEARCH_KIND_META, buildSearchCatalog, queryIntegratedSearch, highlightSearchText, buildWebSearchAction} from './integrated-search.js?v=1.0';
const titles={workspace:'ファイル',tasks:'タスク',calendar:'カレンダー',search:'統合検索',actions:'クイック操作',flow:'自動化',storage:'保存・復元'};
let state,panel='search',project='',folder='',trash=false,calendarView='month',anchor=new Date(),calendarOpenRequested=false,searchTimer,workspaceScope='files',statusTimer;
const $=id=>document.getElementById(id),uid=()=>crypto.randomUUID();
const renderLegacyTasks=()=>{if($('todo-list'))renderTodoList();};
function localDate(d){return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;}
const today=()=>localDate(new Date());
let calendarSelected=today(),actionsEditing=false,appLifecycle=null,searchQuery='',searchKind='',searchActiveIdx=0,flowDraft=null,lastSettledFlowId='';
function button(label,action,id=''){
 const primary=!id&&['project','event','task','flow-new'].includes(action);return uiButton(label,action,id,primary?'primary':action.startsWith('result-')?'result':'quiet');
}
function options(items,selected,blank='なし'){return `<option value="">${blank}</option>`+items.filter(x=>!x.deletedAt).map(x=>`<option value="${esc(x.id)}" ${x.id===selected?'selected':''}>${esc(x.name||x.title)}</option>`).join('');}
function status(text,error=false){clearTimeout(statusTimer);$('cc-status').textContent=text;$('cc-status').dataset.error=error;const p=$('cc-dialog-status');if(p){p.textContent=text;p.setAttribute('role',error?'alert':'status');}if(!error&&text)statusTimer=setTimeout(()=>{$('cc-status').textContent='';if(p)p.textContent='';},3000);}

async function mutate(fn){const focused=document.activeElement;const focusKey=['actionPin'].find(key=>focused?.dataset&&Object.hasOwn(focused.dataset,key));const focusValue=focusKey?focused.dataset[focusKey]:null;status('保存中…');const next=structuredClone(state);await fn(next);state=await commitCanvas(next,state.revision);render();renderCanvasSettingsStorage();if(focusKey){const name=focusKey.replace(/[A-Z]/g,c=>'-'+c.toLowerCase());document.querySelector('[data-'+name+'="'+CSS.escape(focusValue)+'"]')?.focus({preventScroll:true});}status('保存済み');}
function getMergedEvents(){
 const map=new Map();
 for(const ev of (state?.events||[])){if(ev?.id)map.set(String(ev.id),ev);}
 for(const ev of (getScheduleEvents()||[])){if(ev?.id)map.set(String(ev.id),ev);}
 return [...map.values()];
}
function saveTasks(){if(!save())throw Error('タスクを保存できません。保存容量を確認してください。');renderLegacyTasks();if($('cc-dialog')?.open&&panel==='search'&&$('cc-results')){searchResults(searchQuery);}else{render();}}
function newTask(text,fields={}){return normalizeTask({id:(userConfig.todoList||[]).reduce((n,t)=>Math.max(n,Number(t.id)+1),Date.now()),text,completed:false,...fields});}
function modalForm(title,fields,submit){
 const d=document.createElement('dialog');d.className='cc-dialog cc-form-dialog ui-scope'+(title.includes('フロー')?' cc-form-wide':'');d.dataset.theme=document.body.dataset.theme||'dark';
 d.innerHTML=`<form><header class="cc-form-header"><div><p class="cc-eyebrow">LIFETOP</p><h2>${esc(title)}</h2></div><button type="button" class="cc-control cc-icon pasidea-icon-button" data-cancel aria-label="閉じる"><span class="pasidea-button-face">${icon('close')}</span></button></header><div class="cc-form-fields">${fields}<p class="cc-form-error" role="alert" tabindex="-1"></p></div><footer class="cc-form-footer"><button type="button" class="cc-control cc-secondary-button pasidea-button pasidea-button-outline" data-cancel><span class="pasidea-button-face">キャンセル</span></button><button class="cc-control cc-primary pasidea-button pasidea-button-primary" type="submit"><span class="pasidea-button-face">保存する</span></button></footer></form>`;
 document.body.append(d);let dirty=false;d.addEventListener('input',()=>dirty=true);d.addEventListener('change',()=>dirty=true);
 const lifecycle=openUIDialog(d,{onRequestClose:()=>!dirty||confirmDialog({title:'未保存の変更があります',message:'入力中の変更を破棄して閉じますか？',confirmLabel:'破棄する',danger:true})});
 d.querySelector('form').onsubmit=async e=>{e.preventDefault();const b=d.querySelector('[type=submit]'),bf=b.querySelector?.('.pasidea-button-face')||b;b.disabled=true;b.setAttribute('aria-busy','true');bf.textContent='保存中…';try{await submit(new FormData(e.target));dirty=false;await lifecycle.close();}catch(error){const message=d.querySelector('[role=alert]');message.textContent=error.message;message.focus();}finally{b.disabled=false;b.removeAttribute('aria-busy');bf.textContent='保存する';}};return d;
}

const field=(label,name,value='',type='text')=>{
 if(name==='description'||/^text[0-9]+$/.test(name))return `<label>${esc(label)}${name==='description'?'<span class="cc-required">任意</span>':''}<textarea name="${name}" rows="3" maxlength="2000">${esc(value)}</textarea></label>`;
 const required=['name','title','start','end'].includes(name);
 return `<label>${esc(label)}${required?'<span class="cc-required">必須</span>':''}<input name="${name}" type="${type}" value="${esc(value)}" ${required?'required aria-required="true"':''} ${name==='progress'?'min="0" max="100" step="1"':''} maxlength="2000"></label>`;
};

const select=(label,name,content)=>`<label>${esc(label)}<select name="${name}">${content}</select></label>`;
function editTask(id){const t=userConfig.todoList.find(t=>String(t.id)===id)||{};modalForm(t.id?'タスクを編集':'タスクを追加',field('タイトル','title',t.text)+field('説明','description',t.description)+select('状態','status',[['todo','未着手'],['doing','進行中'],['done','完了']].map(([v,l])=>`<option value="${v}" ${v===(t.completed?'done':(t.status||'todo'))?'selected':''}>${l}</option>`).join(''))+select('優先度','priority',['通常','高'].map((v,i)=>`<option value="${i}" ${Boolean(t.priority)===Boolean(i)?'selected':''}>${v}</option>`).join(''))+field('期限','due',t.due,'date')+select('プロジェクト','projectId',options(state.projects,t.projectId||project))+select('関連ファイル','fileId',options(state.files,t.fileId)),async f=>{
 const before=structuredClone(userConfig.todoList),values={text:f.get('title').trim(),description:f.get('description'),status:f.get('status'),priority:f.get('priority')==='1',due:f.get('due'),projectId:f.get('projectId'),fileId:f.get('fileId'),updatedAt:Date.now(),completed:f.get('status')==='done'};if(!values.text)throw Error('タイトルを入力してください。');values.completedAt=values.completed?(t.completedAt||Date.now()):null;if(t.id)Object.assign(t,values);else userConfig.todoList.push(newTask(values.text,values));try{saveTasks();}catch(e){userConfig.todoList=before;throw e;}
 });}
function editProject(id){const p=state.projects.find(p=>p.id===id)||{};modalForm('プロジェクト',field('名前','name',p.name)+field('説明','description',p.description)+field('進捗 (%)','progress',p.progress||0,'number'),f=>mutate(s=>{const n={id:p.id||uid(),name:f.get('name').trim(),description:f.get('description'),progress:Math.max(0,Math.min(100,Number(f.get('progress')))),updatedAt:Date.now()};if(!n.name)throw Error('名前を入力してください。');if(p.id)Object.assign(s.projects.find(x=>x.id===p.id),n);else s.projects.push(n);}));}
function editEvent(id){const e=state.events.find(e=>e.id===id)||{},start=e.start?new Date(e.start):new Date(calendarSelected+'T09:00');const inputDate=d=>`${localDate(d)}T${String(d.getHours()).padStart(2,'0')}:${String(d.getMinutes()).padStart(2,'0')}`;
 modalForm('予定',field('タイトル','title',e.title)+field('開始','start',inputDate(start),'datetime-local')+field('終了','end',inputDate(e.end?new Date(e.end):new Date(+start+3600000)),'datetime-local')+`<label><input type="checkbox" name="allDay" ${e.allDay?'checked':''}>終日</label>`+select('繰り返し','repeat',[['none','なし'],['daily','毎日'],['weekly','毎週'],['monthly','毎月']].map(([v,l])=>`<option value="${v}" ${(e.repeat||'none')===v?'selected':''}>${l}</option>`).join(''))+field('繰り返し終了日（任意）','repeatUntil',e.repeatUntil,'date')+field('カテゴリ','category',e.category)+field('場所','location',e.location)+field('説明','description',e.description)+select('プロジェクト','projectId',options(state.projects,e.projectId)),f=>mutate(s=>{const n={id:e.id||uid(),title:f.get('title').trim(),start:new Date(f.get('start')).toISOString(),end:new Date(f.get('end')).toISOString(),allDay:f.has('allDay'),repeat:f.get('repeat'),repeatUntil:f.get('repeatUntil'),category:f.get('category'),location:f.get('location'),description:f.get('description'),projectId:f.get('projectId'),updatedAt:Date.now()};if(!n.title||n.end<n.start)throw Error('タイトルと日時を確認してください。');if(n.repeatUntil&&n.repeatUntil<localDate(new Date(n.start)))throw Error('繰り返し終了日を確認してください。');if(e.id)Object.assign(s.events.find(x=>x.id===e.id),n);else s.events.push(n);}));
}
function taskRows(tasks){return tasks.map(t=>`<div class="cc-row">${button(t.completed?'✓':'○','toggle',String(t.id))}<div><strong>${esc(t.text)}</strong><small>${esc(t.due||'期限なし')} · ${esc(t.completed?'done':t.status||'todo')} ${t.priority?'★':''}</small></div>${button('編集','task',String(t.id))}</div>`).join('')||'<p>タスクはありません。</p>';}


function storageContent(){return '';}

function renderCanvasSettingsStorage(){const root=$('cc-settings-storage');if(root)root.innerHTML='';}


function calendar(){return renderCalendar({state,tasks:userConfig.todoList,anchor,view:calendarView,selected:calendarSelected});}

function flowUI(){
 const draftCard=flowDraft?`<article class="cc-flow-card loom-weave" data-agency="drafting"><header><div class="loom-agency-draft-copy"><span class="loom-agency-badge">AI提案</span><h3>${esc(flowDraft.name)}</h3><p>${flowDraft.blocks.length}個の操作（未承認の仮提案）</p></div></header><ol class="cc-flow-steps">${flowDraft.blocks.map((b,i)=>`<li><span class="cc-step-number">${i+1}</span><div><small>${b.type==='task'?'タスクを追加':'メモに追記'}</small><p>${esc(b.text)}</p></div></li>`).join('')}</ol><details class="loom-disclosure pasidea-disclosure"><summary><span>提案の根拠を表示</span><svg class="pasidea-chevron" viewBox="0 0 24 24" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg></summary><div class="loom-disclosure-content pasidea-disclosure-content"><p class="pasidea-caption">現在のタスクとメモの構成を壊さず、朝の作業確認と記録を1クリックで開始できるよう構成した仮提案です。「提案を採用」を押すまで確定データには保存されません。</p></div></details><footer class="pasidea-actions">${uiButton('提案を採用','flow-adopt','','primary','check')}${uiButton('下書きを破棄','flow-discard','','quiet','close')}</footer></article>`:'';
 return `<header class="cc-page-heading"><div><p class="cc-eyebrow">SMART FLOW</p><h2>いつもの作業を、ひとまとめに。</h2><p class="cc-secondary">操作を組み合わせて保存。実行直後に「元に戻す」でいつでも取り消せます。</p></div>${uiButton('フローを作成','flow-new','','primary','add')}</header>${draftCard}${state.flows.length?`<div class="cc-flow-list">${state.flows.map(f=>`<article class="cc-flow-card" ${f.id===lastSettledFlowId?'data-agency="settled"':''}><header><div><h3>${esc(f.name)}</h3><p>${f.blocks.length}個の操作</p></div><details class="cc-row-menu"><summary aria-label="${esc(f.name)}の操作">${icon('more_horiz')}</summary><div class="cc-menu-content">${uiButton('編集する','flow-edit',f.id,'quiet','edit')}${uiButton('削除する','flow-delete',f.id,'danger','delete')}</div></details></header><ol class="cc-flow-steps">${f.blocks.map((b,i)=>`<li><span class="cc-step-number">${i+1}</span><div><small>${b.type==='task'?'タスクを追加':'メモに追記'}</small><p>${esc(b.text)}</p></div></li>`).join('')}</ol><footer>${uiButton('フローを実行','flow-run',f.id,'secondary-button','play_arrow')}</footer></article>`).join('')}</div>`:(!flowDraft?`<div class="cc-empty cc-empty-panel">${icon('account_tree')}<h4>最初のフローを作ってみましょう</h4><p>タスクを追加する、メモに記録する。LifeTop内の操作だけを安全に組み合わせられます。</p>${uiButton('サンプル提案を表示','flow-sample','','secondary-button')}</div>`:'')}<details class="cc-run-history"><summary>実行履歴 <span>${state.runs.length}件</span></summary>${state.runs.length?state.runs.slice(-30).reverse().map(r=>`<div><strong>${esc(r.name)}</strong><time>${new Date(r.at).toLocaleString('ja-JP')}</time><span class="${r.result==='完了'?'cc-success':'cc-error'}">${esc(r.result)}</span></div>`).join(''):'<p>実行したフローの結果がここに表示されます。</p>'}</details>${state.flows.length&&!flowDraft?uiButton('サンプル提案を表示','flow-sample','','quiet','add'):''}`;
}
function confirmFlow(flow){return new Promise(resolve=>{const d=document.createElement('dialog');d.className='cc-dialog cc-form-wide ui-scope';d.dataset.theme=document.body.dataset.theme||'dark';d.innerHTML=`<header class="cc-form-header"><div><p class="cc-eyebrow">実行前の確認</p><h2>${esc(flow.name)}</h2></div><button type="button" class="cc-control cc-icon pasidea-icon-button" data-cancel aria-label="閉じる"><span class="pasidea-button-face">${icon('close')}</span></button></header><div class="cc-form-fields"><p>次の操作を順番に実行します。</p><ol class="cc-flow-steps">${flow.blocks.map((b,i)=>`<li><span class="cc-step-number">${i+1}</span><div><small>${b.type==='task'?'タスクを追加':'メモに追記'}</small><p>${esc(b.text)}</p></div></li>`).join('')}</ol></div><footer class="cc-form-footer"><button type="button" class="cc-control cc-secondary-button pasidea-button pasidea-button-outline" data-cancel><span class="pasidea-button-face">キャンセル</span></button><button type="button" class="cc-control cc-primary pasidea-button pasidea-button-primary" id="cc-flow-confirm"><span class="pasidea-button-face">実行する</span></button></footer>`;document.body.append(d);let accepted=false;const lifecycle=openUIDialog(d);d.addEventListener('close',()=>{if(!accepted)resolve(false);},{once:true});d.querySelector('#cc-flow-confirm').onclick=async e=>{e.currentTarget.disabled=true;accepted=true;await lifecycle.close();resolve(true);};});}

function render(){if(!state||!$('cc-dialog')?.open)return;$('cc-title').textContent=titles[panel]||panel;const root=$('cc-body'),calendarOnly=panel==='calendar';$('cc-dialog').dataset.panel=panel;$('cc-dialog').classList.toggle('cc-calendar-only',calendarOnly);$('cc-dialog').classList.toggle('cc-search-palette',panel==='search');document.querySelector('.cc-app-brand > .cc-icon-svg').outerHTML=icon(calendarOnly?'calendar_month':'search');
 if(panel==='tasks'){root.innerHTML=`<div class="cc-toolbar">${button('タスク追加','task')}</div>${taskRows(userConfig.todoList)}`;}
 if(panel==='calendar')root.innerHTML=calendar();
 if(panel==='search'){
 const kindKeys=['','bookmark','event','task','memo','game','tool'];
 if(state.projects.some(p=>!p.deletedAt)||state.files.some(f=>!f.deletedAt))kindKeys.push('workspace');
 root.innerHTML=`<div class="cc-fs-search-hero">
   <div class="cc-search-box-wrap">
     <div class="cc-search-input cc-search-capsule">
       ${icon('search')}
       <input id="cc-query" type="search" autocomplete="off" spellcheck="false" placeholder="サイト・予定・タスク・メモ・ゲームを横断検索…" aria-label="検索キーワード" value="${esc(searchQuery)}">
       <button type="button" id="cc-query-clear" class="cc-query-clear" aria-label="検索キーワードをクリア" title="クリア" ${searchQuery?'':'hidden'}>${icon('close')}</button>
     </div>
     <select id="cc-search-kind" class="cc-sr-only" aria-label="検索対象">${kindKeys.map(k=>`<option value="${k}" ${searchKind===k?'selected':''}>${SEARCH_KIND_META[k].label}</option>`).join('')}</select>
   </div>
   <div class="cc-fs-quick-actions" aria-label="クイック作成">
     <button type="button" class="cc-quick-pill" data-cc="result-tool" data-id="add-event">${icon('calendar_month')}<span>予定を追加</span></button>
     <button type="button" class="cc-quick-pill" data-cc="result-tool" data-id="add-task">${icon('check_circle')}<span>タスクを追加</span></button>
     <button type="button" class="cc-quick-pill" data-cc="result-tool" data-id="add-memo">${icon('lightbulb')}<span>メモを作成</span></button>
     <button type="button" class="cc-quick-pill" data-cc="result-tool" data-id="add-bookmark">${icon('add_link')}<span>サイトを追加</span></button>
   </div>
 </div>
 <div class="cc-fs-search-workspace">
   <aside class="cc-fs-sidebar" aria-label="検索カテゴリ">
     <div id="cc-kind-chips" class="cc-kind-chips" role="tablist" aria-label="カテゴリ絞り込み"></div>
   </aside>
   <div class="cc-fs-results-col">
     <div class="cc-search-meta-bar">
       <p id="cc-result-count" class="cc-search-count" role="status"></p>
       <div class="cc-shortcut-badges" aria-hidden="true">
         <span><kbd>↑</kbd><kbd>↓</kbd> 選択</span>
         <span><kbd>Enter</kbd> 開く</span>
         <span><kbd>Esc</kbd> 閉じる</span>
       </div>
     </div>
     <div id="cc-results" class="cc-search-results" role="listbox" aria-label="検索結果"></div>
   </div>
 </div>`;
 searchResults(searchQuery);
 const qEl=$('cc-query'),clearEl=$('cc-query-clear');
 qEl.oninput=()=>{
   searchQuery=qEl.value;
   searchActiveIdx=0;
   if(clearEl)clearEl.hidden=!searchQuery;
   clearTimeout(searchTimer);
   searchTimer=setTimeout(()=>searchResults(searchQuery),40);
 };
 clearEl.onclick=()=>{
   searchQuery='';searchActiveIdx=0;qEl.value='';clearEl.hidden=true;searchResults('');qEl.focus();
 };
 qEl.onkeydown=e=>{
   if(e.isComposing||e.keyCode===229)return;
   const cards=[...$('cc-results').querySelectorAll('.cc-search-primary')];
   if(e.key==='ArrowDown'){
     if(!cards.length)return;
     e.preventDefault();
     searchActiveIdx=(searchActiveIdx+1)%cards.length;
     syncActiveSearchCard(cards);
   }else if(e.key==='ArrowUp'){
     if(!cards.length)return;
     e.preventDefault();
     searchActiveIdx=(searchActiveIdx-1+cards.length)%cards.length;
     syncActiveSearchCard(cards);
   }else if(e.key==='Enter'){
     if(!cards.length)return;
     e.preventDefault();
     (cards[searchActiveIdx]||cards[0])?.click();
   }else if(e.key==='Escape'&&searchQuery){
     e.preventDefault();
     e.stopPropagation();
     clearEl.click();
   }
 };
 $('cc-search-kind').onchange=()=>{searchKind=$('cc-search-kind').value;searchActiveIdx=0;searchResults(searchQuery);};
 $('cc-kind-chips').onclick=e=>{
   const chip=e.target.closest('[data-search-kind]');
   if(!chip)return;
   searchKind=chip.dataset.searchKind||'';
   if($('cc-search-kind'))$('cc-search-kind').value=searchKind;
   searchActiveIdx=0;
   searchResults(searchQuery);
   qEl.focus({preventScroll:true});
 };
 $('cc-kind-chips').onkeydown=e=>{
   const tabs=[...$('cc-kind-chips').querySelectorAll('[data-search-kind]')];
   const cur=tabs.indexOf(e.target.closest('[data-search-kind]'));
   if(cur<0||!tabs.length)return;
   let next=-1;
   if(e.key==='ArrowRight'||e.key==='ArrowDown')next=(cur+1)%tabs.length;
   else if(e.key==='ArrowLeft'||e.key==='ArrowUp')next=(cur-1+tabs.length)%tabs.length;
   else if(e.key==='Home')next=0;
   else if(e.key==='End')next=tabs.length-1;
   if(next>=0){
     e.preventDefault();
     const target=tabs[next];
     searchKind=target.dataset.searchKind||'';
     if($('cc-search-kind'))$('cc-search-kind').value=searchKind;
     searchActiveIdx=0;
     searchResults(searchQuery);
     $('cc-kind-chips').querySelector(`[data-search-kind="${CSS.escape(searchKind)}"]`)?.focus({preventScroll:true});
   }
 };
 }

 if(panel==='actions'){
 const actions=[['task','タスクを追加','やることを忘れる前に記録','check'],['event','予定を作成','日程とリマインダーを登録','calendar_month'],['workspace','ファイルを探す','保存した作業を再開','folder_open'],['recent','最近のファイル','最後に使ったファイルへ戻る','restore'],['flow','自動化を実行','保存した操作の組み合わせを使う','bolt']];
 root.innerHTML=`<header class="cc-page-heading"><div><p class="cc-eyebrow">QUICK ACTIONS</p><h2>すぐに、取りかかる。</h2><p class="cc-secondary">よく使う操作を一か所に。ピン留めした操作はホームにも表示できます。</p></div>${uiButton(actionsEditing?'カスタマイズを完了':'カスタマイズ','actions-edit','','secondary-button',actionsEditing?'check':'tune')}</header>${actionsEditing?'<p class="cc-customize-hint">ホームに表示したい操作を選択してください。変更は自動保存します。</p>':''}<div class="cc-action-grid">${actions.map(([id,label,description,glyph])=>`<article class="cc-action-tile">${actionsEditing?`<label class="cc-action-pin"><input type="checkbox" data-action-pin="${id}" ${state.pins.includes(id)?'checked':''}><span>ホームにピン留め</span></label>`:''}<button class="cc-action-trigger" data-cc="action" data-id="${id}"><span class="cc-action-icon">${icon(glyph)}</span><span><strong>${label}</strong><small>${description}</small></span>${icon('arrow_downward')}</button></article>`).join('')}</div>`;
 }

 if(panel==='flow')root.innerHTML=flowUI();
}
function syncActiveSearchCard(cards){
 cards.forEach((btn,idx)=>{
  const row=btn.closest('.cc-search-card');
  const active=idx===searchActiveIdx;
  row?.classList.toggle('is-selected',active);
  btn.setAttribute('aria-selected',String(active));
  if(active)row?.scrollIntoView({block:'nearest'});
 });
}
function searchResults(query){
 if(!$('cc-results'))return;
 $('cc-dialog')?.classList.toggle('has-search-query',Boolean(String(query||'').trim()));
 const catalog=buildSearchCatalog({
  todoList:userConfig.todoList,
  keepNotes:userConfig.keepNotes,
  memo:userConfig.memo,
  bookmarks:userConfig.bookmarks,
  fixedBookmarks:FIXED_BOOKMARKS,
  events:getMergedEvents(),
  projects:state.projects,
  folders:state.folders,
  files:state.files,
  games:getActiveGameBoxTitles()
 });
 const kind=$('cc-search-kind')?.value??searchKind;
 const res=queryIntegratedSearch(catalog,{query,kind,limit:80});
 const webAction=res.hasQuery?buildWebSearchAction(query,userConfig.searchEngine):null;
 const totalSelectable=res.items.length+(webAction?1:0);
 if(searchActiveIdx>=totalSelectable)searchActiveIdx=0;

 const chipsEl=$('cc-kind-chips');
 if(chipsEl){
  const kindOrder=['','bookmark','event','task','memo','game','tool'];
  if(res.counts.workspace>0||kind==='workspace')kindOrder.push('workspace');
  chipsEl.innerHTML=kindOrder.map(k=>{
   const meta=SEARCH_KIND_META[k];
   const active=k===kind;
   const cnt=res.counts[k]??0;
   return `<button type="button" class="cc-kind-chip ${active?'is-active':''}" role="tab" aria-selected="${active}" tabindex="${active?'0':'-1'}" data-search-kind="${k}">${icon(meta.glyph)}<span class="cc-kind-chip-label">${esc(meta.label)}</span><strong class="cc-chip-count loom-tabular">${cnt}</strong></button>`;
  }).join('');
 }

 const activeMeta=SEARCH_KIND_META[kind]||SEARCH_KIND_META[''];
 $('cc-result-count').textContent=res.hasQuery
  ?`${kind?`${activeMeta.label} · `:''}${res.total}件`
  :`${kind?`${activeMeta.label} · `:''}おすすめ ${res.total}件`;

 const renderWebCard=(idx)=>{
  if(!webAction)return '';
  const selected=idx===searchActiveIdx;
  return `<div class="cc-search-card cc-web-search-card ${selected?'is-selected':''}">
    <button type="button" class="cc-search-primary" role="option" aria-selected="${selected}" data-cc="result-web-search" data-id="${esc(webAction.query)}">
      <span class="cc-result-icon" data-kind="web">${icon('open_in_new')}</span>
      <span class="cc-result-copy">
        <strong class="cc-result-title">${esc(webAction.title)}</strong>
        <small class="cc-result-sub">${esc(webAction.subtitle)}</small>
      </span>
      <span class="cc-result-tail">
        <span class="cc-result-badge">Web検索</span>
        <span class="cc-result-cta">検索${icon('open_in_new')}</span>
      </span>
    </button>
  </div>`;
 };

 if(!res.items.length){
  $('cc-results').innerHTML=`<div class="cc-empty cc-search-empty">${icon('search')}<h4>アプリ内に一致する項目が見つかりません</h4><p>${kind?'カテゴリ絞り込みを「すべて」に切り替えるか、下のWeb検索をご利用ください。':'別のキーワードを試すか、下のWeb検索をご利用ください。'}</p>${kind?`<button type="button" class="pasidea-button pasidea-button-secondary" data-cc="reset-search-kind" data-id=""><span class="pasidea-button-face">「すべて」で再検索</span></button>`:''}</div>${renderWebCard(0)}`;
  return;
 }

 const cardsHtml=res.items.map((item,idx)=>{
  const meta=SEARCH_KIND_META[item.kind]||SEARCH_KIND_META[''];
  const selected=idx===searchActiveIdx;
  const quickToggle=item.secondaryAction
   ?`<button type="button" class="cc-search-secondary" data-cc="${item.secondaryAction}" data-id="${esc(item.id)}" title="${esc(item.secondaryLabel)}">${icon(item.completed?'undo':'check')}<span>${esc(item.completed?'戻す':'完了')}</span></button>`
   :'';
  return `<div class="cc-search-card ${selected?'is-selected':''} ${item.completed?'is-completed-item':''}">
    <button type="button" class="cc-search-primary" role="option" aria-selected="${selected}" data-cc="${item.action}" data-id="${esc(item.id)}">
      <span class="cc-result-icon" data-kind="${esc(item.kind)}">${icon(item.glyph||meta.glyph)}</span>
      <span class="cc-result-copy">
        <strong class="cc-result-title">${highlightSearchText(item.title,query)}</strong>
        <small class="cc-result-sub">${highlightSearchText(item.subtitle,query)}</small>
      </span>
      <span class="cc-result-tail">
        <span class="cc-result-badge">${esc(meta.label)}</span>
        <span class="cc-result-cta">${esc(item.cta||'開く')}${icon(item.external?'open_in_new':'arrow_forward')}</span>
      </span>
    </button>
    ${quickToggle}
  </div>`;
 }).join('');

 $('cc-results').innerHTML=cardsHtml+renderWebCard(res.items.length);
}

function openPanel(name){
 if(name==='storage'){
  void appLifecycle?.close();
  const settings=$('settings-panel');
  if(settings&&!settings.classList.contains('active'))window.toggleSettings?.();
  $('settings-tab-advanced')?.click();
  const storage=$('cc-settings-storage-section');
  if(storage){storage.open=true;storage.scrollIntoView({block:'start'});}
  return;
 }
 if(!['search','calendar'].includes(name))name='search';
 if($('cc-dialog')?.dataset.state==='closing'){$('cc-dialog').addEventListener('close',()=>openPanel(name),{once:true});return;}
 if(!$('cc-dialog')){const app=mountCanvasApp();appLifecycle=openUIDialog(app);app.addEventListener('close',()=>appLifecycle=null,{once:true});}
 panel=name;render();if(name==='search')$('cc-query').focus();
}

function editFolder(id){const f=state.folders.find(f=>f.id===id)||{};modalForm('フォルダ',field('名前','name',f.name)+select('親フォルダ','parentId',options(state.folders.filter(x=>x.projectId===project&&x.id!==id),f.parentId||folder)),data=>mutate(s=>{const n={id:f.id||uid(),projectId:project,name:data.get('name').trim(),parentId:data.get('parentId')};if(!n.name||!folderTargetValid(s.folders,n.id,n.parentId,project))throw Error('フォルダ名または移動先が不正です。');if(f.id)Object.assign(s.folders.find(x=>x.id===f.id),n);else s.folders.push(n);}));}
async function action(id){if(id==='recent')return handle('recent','');if(id==='task')editTask('');else if(id==='event')editEvent('');else openPanel(id);}
function editFlow(id){const f=state.flows.find(f=>f.id===id)||{blocks:[{type:'task',text:''}]};modalForm('フローを編集',field('名前','name',f.name)+`<div id="cc-blocks">${f.blocks.map((b,i)=>blockHTML(b,i)).join('')}</div><button type="button" class="cc-control cc-secondary-button" id="cc-add-block">操作ブロックを追加</button>`,data=>mutate(s=>{const blocks=[];for(const [key,type] of data)if(/^type[0-9]+$/.test(key))blocks.push({type,text:data.get('text'+key.slice(4))});validateFlow(blocks);const n={id:f.id||uid(),name:data.get('name'),blocks};if(f.id)Object.assign(s.flows.find(x=>x.id===f.id),n);else s.flows.push(n);}));$('cc-add-block').onclick=()=>{const root=$('cc-blocks'),i=Math.max(-1,...[...root.children].map(x=>Number(x.dataset.block)))+1;if(root.children.length<20)root.insertAdjacentHTML('beforeend',blockHTML({type:'task',text:''},i));};$('cc-blocks').onclick=e=>{const b=e.target.closest('[data-block-action]');if(!b)return;const row=b.closest('fieldset');if(b.dataset.blockAction==='remove')row.remove();if(b.dataset.blockAction==='up'&&row.previousElementSibling)row.previousElementSibling.before(row);if(b.dataset.blockAction==='down'&&row.nextElementSibling)row.nextElementSibling.after(row);};}
function blockHTML(b,i){return `<fieldset data-block="${i}"><legend>操作ブロック</legend><div class="cc-toolbar"><button type="button" class="cc-control cc-quiet" data-block-action="up">上へ</button><button type="button" class="cc-control cc-quiet" data-block-action="down">下へ</button><button type="button" class="cc-control cc-quiet" data-block-action="remove">削除</button></div>${select('操作','type'+i,`<option value="task" ${b.type==='task'?'selected':''}>タスク追加</option><option value="memo" ${b.type==='memo'?'selected':''}>メモ追記</option>`)}${field('内容','text'+i,b.text)}</fieldset>`;}
async function runFlow(id){const f=state.flows.find(x=>x.id===id);validateFlow(f.blocks);
 const before={todoList:structuredClone(userConfig.todoList),memo:userConfig.memo,memoHtml:userConfig.memoHtml};let result='完了';try{await backupLegacy(localStorage.getItem(STORAGE_KEY));for(const b of f.blocks){if(b.type==='task')userConfig.todoList.push(newTask(b.text));else {userConfig.memo=(userConfig.memo||'')+'\n'+b.text;userConfig.memoHtml=(userConfig.memoHtml||esc(before.memo||'').replace(/\n/g,'<br>'))+'<div>'+esc(b.text).replace(/\n/g,'<br>')+'</div>';}}if(!save())throw Error('設定を保存できませんでした。');renderLegacyTasks();if($('memo-area'))syncMemoFromConfig();}catch(e){Object.assign(userConfig,before);result='エラー: '+e.message;}await mutate(s=>{s.runs.push({id:uid(),name:f.name,at:Date.now(),result});s.runs=s.runs.slice(-100);});status(result,result!=='完了');
 if(result==='完了'){
  showToast(`フロー「${f.name}」を実行しました`,{
   durationMs:6000,
   actionLabel:'元に戻す',
   onAction:()=>{
    Object.assign(userConfig,before);
    save();
    renderLegacyTasks();
    if($('memo-area'))syncMemoFromConfig();
    showToast('フローの実行を元に戻しました');
   }
  });
 }
 const history=document.querySelector('.cc-run-history');if(history)history.open=true;document.querySelector('[data-cc=flow-run][data-id="'+CSS.escape(id)+'"]')?.focus({preventScroll:true});}
async function handle(a,id){

 if(a==='file-rename'){const f=state.files.find(x=>x.id===id);return modalForm('ファイル名を変更',field('名前','name',f.name),data=>mutate(s=>{const name=data.get('name').trim();if(!name)throw Error('名前を入力してください。');Object.assign(s.files.find(x=>x.id===id),{name,updatedAt:Date.now()});}));}
 if(a==='weather-detail'){window.showWeatherDetail?.();return;}
 if(['sync-upload','sync-download','export','export-legacy','import-pick','recover'].includes(a))return;
 if(a==='actions-edit'){actionsEditing=!actionsEditing;return render();}if(a==='panel')return openPanel(id);if(a==='close'){await appLifecycle?.close();return;}
 if(a==='reset-search-kind'){searchKind='';if($('cc-search-kind'))$('cc-search-kind').value='';searchActiveIdx=0;searchResults(searchQuery);$('cc-query')?.focus({preventScroll:true});return;}
 if(a==='result-web-search'){
  const webAct=buildWebSearchAction(id||searchQuery,userConfig.searchEngine);
  if(webAct?.url){
   window.open(webAct.url,'_blank','noopener,noreferrer');
   await appLifecycle?.close();
  }
  return;
 }
 if(a==='task'||a==='result-task')return editTask(id);
 if(a==='event')return editEvent(id);
 if(a==='result-event'){
  const targetEv=getMergedEvents().find(x=>String(x?.id)===String(id));
  if(document.getElementById('schedule-event-dialog')){
   await appLifecycle?.close();
   window.switchAppView?.('schedule');
   if(targetEv?.start){
    const dKey=toDayKey(new Date(targetEv.start));
    if(dKey)selectScheduleDate(dKey);
   }
   openScheduleEventDialog(id);
   return;
  }
  return editEvent(id);
 }
 if(a==='project')return editProject(id);
 if(a==='open-project'||a==='result-project'){project=id;folder='';trash=false;workspaceScope='files';return openPanel('workspace');}
 if(a==='toggle'){const t=userConfig.todoList.find(t=>String(t.id)===id),before={...t};t.completed=!t.completed;t.status=t.completed?'done':'todo';t.updatedAt=Date.now();t.completedAt=t.completed?Date.now():null;try{return saveTasks();}catch(e){Object.assign(t,before);throw e;}}
 if(a==='calendar-select'){const selected=new Date(id+'T00:00');if(!Number.isFinite(+selected))return;calendarSelected=id;anchor=selected;return render();}if(a==='calendar-view'){calendarView=id;anchor=new Date(calendarSelected+'T00:00');return render();}
 if(a.startsWith('calendar-')){if(a==='calendar-today'){anchor=new Date();calendarSelected=today();}else{const step=a==='calendar-prev'?-1:1;if(['month','list'].includes(calendarView))anchor=new Date(anchor.getFullYear(),anchor.getMonth()+step,1);else anchor.setDate(anchor.getDate()+step*(calendarView==='week'?7:1));calendarSelected=localDate(anchor);}return render();}
 if(a==='all-files'){project='';folder='';workspaceScope='files';return openPanel('workspace');}if(a==='workspace-scope'){workspaceScope=id;trash=id==='trash';return render();}if(a==='trash'){trash=!trash;workspaceScope=trash?'trash':'files';folder='';return render();}if(a==='project-task')return editTask('');
 if(a==='restore-folder')return mutate(s=>{const f=s.folders.find(x=>x.id===id);delete f.deletedAt;if(s.folders.find(x=>x.id===f.parentId)?.deletedAt)f.parentId='';});
 if(a==='folder-root'){folder='';return render();}if(a==='folder-open'){const f=state.folders.find(x=>x.id===id);if(f)project=f.projectId;folder=id;workspaceScope='files';return render();}if(a==='folder-new'||a==='folder-edit')return editFolder(id);
 if(a==='folder-delete'){if(!await confirmDialog({title:'フォルダをゴミ箱へ移動しますか？',message:'フォルダと配下のファイルをゴミ箱へ移動します。あとから復元できます。',confirmLabel:'移動する',danger:true}))return;return mutate(s=>{const ids=new Set([id]);let changed=true;while(changed){changed=false;for(const f of s.folders)if(ids.has(f.parentId)&&!ids.has(f.id)){ids.add(f.id);changed=true;}}for(const f of s.folders)if(ids.has(f.id))f.deletedAt=Date.now();for(const f of s.files)if(ids.has(f.folderId))f.deletedAt=Date.now();if(ids.has(folder))folder='';});}
 if(a==='recent'||a==='favorites'){workspaceScope=a;return openPanel('workspace');}
 if(a==='file-edit'){
 const f=state.files.find(x=>x.id===id),dialog=modalForm('ファイル名・移動',field('名前','name',f.name)+select('プロジェクト','projectId',options(state.projects,f.projectId))+select('フォルダ','folderId',options(state.folders.filter(x=>x.projectId===f.projectId),f.folderId)),data=>mutate(s=>{const dest=data.get('folderId'),p=data.get('projectId');if(dest&&!s.folders.some(x=>x.id===dest&&x.projectId===p&&!x.deletedAt))throw Error('移動先プロジェクトのフォルダを選択してください。');Object.assign(s.files.find(x=>x.id===id),{name:data.get('name'),projectId:p,folderId:dest,updatedAt:Date.now()});}));dialog.querySelector('[name=projectId]').onchange=e=>dialog.querySelector('[name=folderId]').innerHTML=options(state.folders.filter(x=>x.projectId===e.target.value),'');return;
 }

 if(a==='file-copy')return mutate(s=>{const f=s.files.find(x=>x.id===id);s.files.push({...structuredClone(f),id:uid(),name:f.name+' コピー',updatedAt:Date.now()});});
 if(a==='favorite')return mutate(s=>{const f=s.files.find(x=>x.id===id);f.favorite=!f.favorite;});
 if(['delete-project','restore-project','file-delete','restore-file'].includes(a)){const removing=['delete-project','file-delete'].includes(a);if(removing&&!await confirmDialog({title:'ゴミ箱に移動しますか？',message:'選択した項目をゴミ箱に移動します。',confirmLabel:'移動する',danger:true}))return;return mutate(s=>{const collection=a.includes('project')?s.projects:s.files,item=collection.find(x=>x.id===id);if(removing)item.deletedAt=Date.now();else{delete item.deletedAt;if(collection===s.files){item.folderId='';if(s.projects.find(p=>p.id===item.projectId)?.deletedAt)item.projectId='';}}});}
 if(a==='event-delete'){if(await confirmDialog({title:'予定を削除しますか？',message:'この予定と繰り返し設定を削除します。この操作は取り消せません。',confirmLabel:'削除する',danger:true}))return mutate(s=>s.events=s.events.filter(x=>x.id!==id));return;}
 if(a==='notifications'){if(!('Notification'in window))throw Error('このブラウザは通知に対応していません。');status('通知権限: '+await Notification.requestPermission());return;}
 if(a==='action')return action(id);if(a==='pin')return mutate(s=>{s.pins=s.pins.includes(id)?s.pins.filter(x=>x!==id):[...s.pins,id];});
 if(a==='flow-new'||a==='flow-edit')return editFlow(id);
 if(a==='flow-sample'){flowDraft={id:uid(),name:'作業を始める',blocks:[{type:'task',text:'今日の作業を確認する'},{type:'memo',text:'今日の作業ログ'}]};return render();}
 if(a==='flow-adopt'){if(!flowDraft)return;const adopted=flowDraft;flowDraft=null;lastSettledFlowId=adopted.id;await mutate(s=>s.flows.push(adopted));setTimeout(()=>{if(lastSettledFlowId===adopted.id)lastSettledFlowId='';},600);return;}
 if(a==='flow-discard'){flowDraft=null;return render();}
 if(a==='flow-run')return runFlow(id);if(a==='flow-delete'){if(await confirmDialog({title:'フローを削除しますか？',message:'選択したフローを削除します。この操作は取り消せません。',confirmLabel:'削除する',danger:true}))return mutate(s=>s.flows=s.flows.filter(f=>f.id!==id));return;}
 if(a==='result-feature')return openPanel(id);
 if(a==='result-keep-note'){
  await appLifecycle?.close();
  window.switchAppView?.('memo');
  if(id)openKeepNoteModal(id);
  else openKeepComposer('text',false);
  return;
 }
 if(a==='result-memo'){await appLifecycle?.close();window.switchAppView?.('memo',{focusId:'keep-search-input'});return;}
 if(a==='result-bookmark'){const url=new URL(id);if(!['https:','http:'].includes(url.protocol))throw Error('このURLは開けません。');window.open(url.href,'_blank','noopener,noreferrer');return;}
 if(a==='result-bm-folder'){await appLifecycle?.close();window.switchAppView?.('home');window.switchBookmarkTab?.('ブックマーク');window.openBookmarkFolder?.(id);return;}
 if(a==='result-bm-cat'){await appLifecycle?.close();window.switchAppView?.('home');window.switchBookmarkTab?.(id);return;}
 if(a==='result-game'){
  await appLifecycle?.close();
  window.openGameBoxGame?.(id);
  return;
 }
 if(a==='result-tool'){
  if(id==='calendar'){await appLifecycle?.close();window.switchAppView?.('schedule');return;}
  if(id==='add-task'){await appLifecycle?.close();window.switchAppView?.('schedule',{focusId:'todo-input'});return;}
  if(id==='add-memo'){await appLifecycle?.close();window.switchAppView?.('memo');openKeepComposer('text',false);return;}
  if(id==='add-event'){await appLifecycle?.close();window.switchAppView?.('schedule');window.openScheduleEventDialog?.();return;}
  await appLifecycle?.close();
  if(id==='timer'){window.switchAppView?.('clock');window.switchClockToolTab?.('timer');return;}
  if(id==='stopwatch'){window.switchAppView?.('clock');window.switchClockToolTab?.('stopwatch');return;}
  if(id==='add-bookmark'){window.switchAppView?.('home');window.openBookmarkDialog?.('link');return;}
  if(id==='add-folder'){window.switchAppView?.('home');window.openFolderDialog?.();return;}
  if(id==='gamebox'){window.openGameBoxGame?.('');return;}
  if(id==='stability'){$('stability-check-open')?.click();return;}
  const openQuickCat=cat=>{
   if(!$('settings-panel')?.classList.contains('active'))window.toggleSettings?.();
   $(`settings-tab-${cat}`)?.click();
  };
  if(id==='appearance'){openQuickCat('appearance');return;}
  if(id==='profile'){window.openUsernameSettings?.();return;}
  if(id==='clock-settings'){openQuickCat('clock');return;}
  return;
 }

}
async function reminders(){if(!state)return;const now=Date.now(),due=[];for(const event of state.events)for(const occurrence of eventOccurrences(event,new Date(now-86400000),new Date(now+86400000)))for(const offset of [1440,60,10]){const at=+new Date(occurrence.start)-offset*60000,key=event.id+occurrence.start+offset;if(at<=now&&at>now-60000&&!state.notifications.includes(key))due.push({key,title:event.title,offset});}if(!due.length)return;try{await mutate(s=>s.notifications=[...s.notifications,...due.map(x=>x.key)].slice(-1000));for(const item of due){$('cc-notice').textContent=`予定: ${item.title}（${item.offset}分前）`;$('cc-notice').hidden=false;if('Notification'in window&&Notification.permission==='granted')new Notification('LifeTop Calendar',{body:item.title});if(state.sound){try{const ac=new AudioContext(),o=ac.createOscillator(),g=ac.createGain();g.gain.value=.05;o.connect(g).connect(ac.destination);o.start();o.stop(ac.currentTime+.15);o.onended=()=>ac.close();}catch{}}}}catch(e){status(e.message,true);}}
function mountCanvasApp(){
 const d=document.createElement('dialog');d.id='cc-dialog';d.className='cc-dialog cc-app-view cc-app-popup ui-scope';d.dataset.theme=document.body.dataset.theme||'dark';d.innerHTML=`<header class="cc-app-header"><div class="cc-app-header-inner"><div class="cc-app-brand">${icon('search')}<h1 id="cc-title">統合検索</h1></div><button class="cc-control cc-close-btn pasidea-button pasidea-button-outline" type="button" data-cc="close" aria-label="閉じる"><span class="pasidea-button-face">${icon('close')}<span class="cc-close-label">閉じる</span></span></button></div></header><div class="cc-app-shell"><section class="cc-app-main"><p id="cc-dialog-status" class="cc-app-status" role="status" aria-live="polite"></p><div id="cc-body"><p class="cc-loading" role="status">読み込み中…</p></div></section></div>`;d.setAttribute('aria-labelledby','cc-title');document.body.append(d);
return d;
}
export async function initCanvas(){
 initHomeSummary();
 document.addEventListener('lifetop:calendar-open',()=>{if(state)openPanel('calendar');else{calendarOpenRequested=true;status('カレンダーを読み込んでいます。');}});
 let section;
 section=document.createElement('section');section.className='cc-home ui-scope';section.hidden=true;section.innerHTML=`<p id="cc-notice" role="status" hidden></p><p id="cc-status" role="status" aria-live="polite"></p>`;const hostAnchor=document.getElementById('main-content');hostAnchor?.prepend(section);
 document.addEventListener('click',e=>{const b=e.target.closest('[data-cc]');if(!b)return;e.preventDefault();if(b.dataset.cc==='access-home'){document.querySelector('.bookmark-card')?.scrollIntoView({behavior:'auto'});return;}b.disabled=true;Promise.resolve(handle(b.dataset.cc,b.dataset.id)).catch(error=>status(error.message,true)).finally(()=>b.disabled=false);});
 document.addEventListener('keydown',e=>{if(e.key!=='Escape')return;const menu=document.querySelector('.cc-row-menu[open]');if(menu){e.preventDefault();e.stopImmediatePropagation();menu.open=false;menu.querySelector('summary').focus();}},true);
 document.addEventListener('toggle',e=>{const menu=e.target;if(!menu.matches?.('.cc-row-menu')||!menu.open)return;document.querySelectorAll('.cc-row-menu[open]').forEach(other=>{if(other!==menu)other.open=false;});const popup=menu.querySelector('.cc-menu-content'),box=menu.querySelector('summary').getBoundingClientRect();popup.style.position='fixed';popup.style.left=Math.max(8,Math.min(box.right-216,innerWidth-224))+'px';popup.style.right='auto';popup.style.top=Math.min(box.bottom+4,innerHeight-popup.offsetHeight-8)+'px';},true);
 document.addEventListener('pointerdown',e=>{if(!e.target.closest('.cc-row-menu'))document.querySelectorAll('.cc-row-menu[open]').forEach(menu=>menu.open=false);});
 document.addEventListener('keydown',e=>{if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='k'){e.preventDefault();if(state)openPanel('search');}});
 try{state=await readCanvas();await backupLegacy(localStorage.getItem(STORAGE_KEY));const oldTasks=userConfig.todoList;const migrated=oldTasks.map(t=>normalizeTask(t));if(JSON.stringify(oldTasks)!==JSON.stringify(migrated)){userConfig.todoList=migrated;if(!save()){userConfig.todoList=oldTasks;throw Error('タスク移行を保存できません。旧データを維持しました。');}renderLegacyTasks();}renderCanvasSettingsStorage();status('');if(calendarOpenRequested){calendarOpenRequested=false;openPanel('calendar');}if($('cc-dialog')?.open)render();if(location.hash==='#memo')window.switchUtilityTab?.('memo');if(location.hash==='#todo')window.switchUtilityTab?.('todo');}catch(e){section.querySelectorAll('button').forEach(b=>b.disabled=true);status('Connected Canvasを開始できません。既存機能は引き続き利用できます。'+e.message,true);return;}
 onLocalSave(()=>{renderCanvasSettingsStorage();if($('cc-dialog')?.open){if(panel==='search'&&$('cc-results'))searchResults(searchQuery);else render();}});
 document.addEventListener('lifetop:schedule-updated',async()=>{try{state=await readCanvas();}catch{}if($('cc-dialog')?.open){if(panel==='search'&&$('cc-results'))searchResults(searchQuery);else render();}});
 document.addEventListener('lifetop:notes-rendered',()=>{if($('cc-dialog')?.open&&panel==='search'&&$('cc-results'))searchResults(searchQuery);});
 document.addEventListener('change',async e=>{try{if(e.target.hasAttribute('data-action-pin'))await mutate(s=>{const id=e.target.dataset.actionPin;s.pins=e.target.checked?[...new Set([...s.pins,id])]:s.pins.filter(k=>k!==id);});if(e.target.id==='cc-sound')await mutate(s=>s.sound=e.target.checked);}catch(error){status(error.message,true);}});
 setInterval(()=>void reminders(),30000);void reminders();
}
