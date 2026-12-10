import {icon} from './canvas-ui.js?v=10.0-ui8';

export function initHomeSummary(){
 const row=document.querySelector('.weather-summary-row');
 if(!row)return;
 row.setAttribute('aria-label','今日の情報');
 row.insertAdjacentHTML('beforeend',`
  <button type="button" id="home-calendar-card" class="weather-summary-card glass-card home-summary-card">
   <span class="home-summary-icon" aria-hidden="true">${icon('calendar_month')}</span>
   <span class="weather-summary-copy"><span class="weather-summary-label">カレンダー</span><span class="weather-summary-values"><strong id="home-calendar-date"></strong></span></span>
   <span class="material-symbols-outlined home-summary-chevron" aria-hidden="true">chevron_right</span>
  </button>`);
 document.getElementById('home-calendar-date').textContent=new Intl.DateTimeFormat('ja-JP',{month:'long',day:'numeric'}).format(new Date());
 document.getElementById('home-calendar-card').addEventListener('click',()=>document.dispatchEvent(new CustomEvent('lifetop:calendar-open')));
}
