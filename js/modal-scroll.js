// Cover native dialogs and legacy overlay panels, including nested modals.
export function initModalScroll() {
    let locked = false, y = 0, previous;
    const sync = () => {
        const open = !!document.querySelector('dialog[open],.settings-panel.active,.popup-modal.active,.help-modal.active,.weather-modal.active,.game-modal.active');
        if (open === locked) return;
        locked = open;
        if (open) {
            y = window.scrollY;
            const loading = !!document.getElementById('loading-screen');
            previous = ['position','top','width','overflow'].map(key => document.body.style[key]);
            if (!loading && previous[3] === 'hidden') previous[3] = '';
            Object.assign(document.body.style, {position:'fixed',top:`-${y}px`,width:'100%',overflow:'hidden'});
        } else {
            const loading = !!document.getElementById('loading-screen');
            ['position','top','width','overflow'].forEach((key,i) => {
                document.body.style[key] = (key === 'overflow' && !loading && previous[i] === 'hidden') ? '' : previous[i];
            });
            document.body.classList?.remove('ui-modal-open');
            window.scrollTo({top:y,behavior:'instant'});
        }
    };
    const observer = new MutationObserver(sync);
    observer.observe(document.body,{subtree:true,childList:true,attributes:true,attributeFilter:['class','open']});
    sync();
    return { sync, disconnect: () => observer.disconnect() };
}
