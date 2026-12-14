import assert from 'node:assert/strict';
import {test} from 'node:test';
import {emptyCanvas,validateCanvas,normalizeStoredCanvas,normalizeTask,eventOccurrences,folderTargetValid,validateFlow} from '../js/canvas-model.js';
test('legacy task conversion preserves IDs and content and is idempotent',()=>{const old={id:7,text:'<script>test</script>',completed:true,priority:true};const next=normalizeTask(old,1000);assert.equal(next.id,7);assert.equal(next.text,old.text);assert.equal(next.completedAt,1000);assert.equal(next.status,'done');assert.deepEqual(normalizeTask(next,2000),next);assert.equal(old.createdAt,undefined);});
test('nested folders reject cycles and cross-project targets',()=>{const folders=[{id:'a',projectId:'p',parentId:''},{id:'b',projectId:'p',parentId:'a'}];assert.equal(folderTargetValid(folders,'c','b','p'),true);assert.equal(folderTargetValid(folders,'a','b','p'),false);assert.equal(folderTargetValid(folders,'c','b','other'),false);assert.equal(folderTargetValid(folders,'c','missing','p'),false);});
test('recurrence includes overlapping events and month end, honors end date',()=>{const e={id:'e',start:'2026-01-31T10:00:00',end:'2026-01-31T11:00:00',repeat:'monthly',repeatUntil:'2026-03-31'};const result=eventOccurrences(e,new Date('2026-02-01'),new Date('2026-06-01'));assert.equal(result.length,2);assert.equal(new Date(result[0].start).getDate(),28);assert.equal(new Date(result[1].start).getDate(),31);assert.equal(eventOccurrences({...e,repeat:'none'},new Date('2026-01-31T10:30:00'),new Date('2026-02-01')).length,1);assert.deepEqual(eventOccurrences({...e,start:'invalid'},new Date(),new Date()),[]);});
test('new home defaults hide removed Quick Actions and Automation cards',()=>{const canvas=emptyCanvas();assert.equal(canvas.dashboard.layoutVersion,4);assert.equal(canvas.dashboard.hidden.includes('actions'),true);assert.equal(canvas.dashboard.hidden.includes('flow'),true);});
test('unsafe flows and malformed backups are rejected before replacement',()=>{assert.doesNotThrow(()=>validateCanvas(emptyCanvas()));assert.throws(()=>validateCanvas({...emptyCanvas(),dashboard:null}));assert.throws(()=>validateFlow([{type:'fetch',text:'https://evil.test'}]));assert.throws(()=>validateFlow([{type:'delete',text:'all'}]));assert.throws(()=>validateFlow(Array.from({length:21},()=>({type:'task',text:'x'}))));assert.doesNotThrow(()=>validateFlow([{type:'task',text:'test'},{type:'memo',text:'<img onerror=alert(1)>'}]));const bad=emptyCanvas();bad.events.push({id:'e',title:'bad',start:'2026-01-02',end:'2026-01-01',repeat:'none'});assert.throws(()=>validateCanvas(bad));});
test('legacy, workspace-only, and newer Studio files remain readable without blocking Connected Canvas',()=>{
    const s=emptyCanvas();
    s.files=[
        {id:'f1',name:'企画書',format:'lifetop-mini',version:1,app:'document',state:{html:'<p>ok</p>'}},
        {id:'f2',name:'旧メモファイル',projectId:'',content:'plain text'},
        {id:'f3',name:'将来版ボード',format:'lifetop-studio',version:2,app:'whiteboard',state:{nodes:[]}},
        {id:'f4',name:'配列状態ファイル',format:'lifetop-mini',version:'1.0',app:'sheet',state:[['A','B']]}
    ];
    assert.doesNotThrow(()=>validateCanvas(s));
    const odd=emptyCanvas();
    odd.files=[{id:'f5',name:'旧試作データ',format:1,version:-1,app:99,state:null}];
    assert.doesNotThrow(()=>validateCanvas(normalizeStoredCanvas(odd)));
    const malformed=emptyCanvas();
    malformed.files=[{id:'f6',name:'不正形式',format:{bad:true}}];
    assert.throws(()=>validateCanvas(malformed),/Studioファイルの形式が不正です/);
});
