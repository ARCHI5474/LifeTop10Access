import { initModalScroll } from './modal-scroll.js';
import { initIcons } from './icons.js?v=9.0';
import { initUISystem } from './ui-system.js?v=10-access-plus';
import { initCanvas } from './connected-canvas.js?v=10-access-plus';
import { initMotion } from './motion.js?v=10.0-ui2';
import { initLoading } from './loading.js?v=9.0';
import { applyAdvancedSettings, setAdvancedSetting, resetAdvancedSettings } from './advanced.js?v=10-access2';
import { initProfile } from './profile.js?v=9.0';
import { initGameBox } from './gamebox-plus.js?v=1';
import { initExtraGames } from './extra-games.js?v=10-access-plus';
import { initCasualGames } from './casual-games.js?v=10-access-plus';
import { initFeaturedGames } from './featured-games.js?v=1.0';
import { initKagamimochiGame } from './kagamimochi-game.js?v=1.0';
import { initDataManagement } from './data-management.js?v=9.0';
import { initSyncExplanation } from './sync-explanation.js?v=9.0';
import { initResponsiveUI } from './responsive-ui.js?v=9.0';
import { initStabilityCheck } from './stability-check.js?v=9.0';
import { applyStyles, renderBgSelector } from "./styles.js?v=9.0";
import { initAppNavigation, switchAppView } from './app-nav.js';
import { initScheduleWorkspace, openScheduleEventDialog } from './schedule.js';

/* LifeTop - application entry point */
import { loadData } from "./storage.js?v=9.0";
import {
    initPickers,
    setTheme,
    setColorCombo,
    setPresetWallpaper,
    setFontFamily,
    saveUsername,
    toggleClock12h,
    toggleClockSec,
    setBg,
    toggleSettings,
    toggleHelp
} from "./settings.js?v=9.2";
import { updateClock, updateGreeting } from "./clock.js?v=9.0";
import { initSearchSuggestions } from "./search.js?v=9.0";
import {
    toggleBookmarkEditMode,
    renderBookmarks,
    switchBookmarkTab,
    scrollTabs,
    addBookmark,
    createBookmarkFolder,
    openBookmarkDialog,
    openFolderDialog,
    switchBookmarkDialogMode,
    closeBookmarkDialog,
    openBookmarkFolder,
    closeBookmarkFolder,
    renameBookmarkFolder,
    moveBookmark,
    reorderBookmark,
    promptMoveToFolder,
    removeBookmarkFromFolder,
    deleteBookmark,
    undoDeleteBookmark,
    handleFaviconLoad,
    handleFaviconError
} from "./bookmarks.js?v=9.2";
import {
    renderTodoList,
    addTodo,
    toggleTodo,
    deleteTodo,
    clearCompletedTodos,
    undoDeleteTodo,
    setTodoFilter,
    initUtilityTabs,
    switchUtilityTab
} from "./todo.js?v=9.1";
import {
    initMemoEditor,
    formatMemo,
    copyMemoContent
} from "./memo.js?v=9.0";
import {
    initGames,
    setSnakeMode,
    startOrToggleSnake,
    pauseSnakeGame,
    restartSnakeGame,
    setSnakeDirection,
    setPuzzleSize,
    initPuzzleBoard,
    clickPuzzleTile,
    showPuzzleHint,
    setOthelloMode,
    setOthelloPlayerColor,
    initOthelloGame,
    playOthelloMove,
    undoOthelloMove
} from "./games.js?v=10-access-plus";
import { showWeatherDetail, closeWeatherDetail } from "./weather.js?v=9.0";
import {
    initClockTools,
    switchClockToolTab,
    setTimerPreset,
    applyCustomTimerInputs,
    adjustTimer,
    toggleTimer,
    resetTimer,
    stopAlarmSound,
    toggleStopwatch,
    resetStopwatch,
    recordLap
} from "./clock-tools.js?v=9.0";
import { switchNewsCategory, refreshNews, refreshTrends } from "./news.js?v=9.0";

// HTMLのイベントハンドラーから呼び出す関数
Object.assign(window, {
    switchAppView,
    openScheduleEventDialog,
    setTodoFilter,
    setAdvancedSetting,
    resetAdvancedSettings,
    switchClockToolTab,
    setTimerPreset,
    applyCustomTimerInputs,
    adjustTimer,
    toggleTimer,
    resetTimer,
    stopAlarmSound,
    toggleStopwatch,
    resetStopwatch,
    recordLap,
    openUsernameSettings() {
        if (!document.getElementById('settings-panel').classList.contains('active')) toggleSettings();
        document.getElementById('settings-tab-profile')?.click();
        const body = document.querySelector('#settings-panel .settings-body');
        if (body) body.scrollTop = 0;
        document.getElementById('username-input')?.focus({ preventScroll: true });
    },
    toggleSettings,
    toggleHelp,
    setSnakeMode,
    startOrToggleSnake,
    pauseSnakeGame,
    restartSnakeGame,
    setSnakeDirection,
    setPuzzleSize,
    initPuzzleBoard,
    clickPuzzleTile,
    showPuzzleHint,
    setOthelloMode,
    setOthelloPlayerColor,
    initOthelloGame,
    playOthelloMove,
    undoOthelloMove,
    setTheme,
    setColorCombo,
    setPresetWallpaper,
    setFontFamily,
    saveUsername,
    toggleClock12h,
    toggleClockSec,
    setBg,
    toggleBookmarkEditMode,
    switchBookmarkTab,
    scrollTabs,
    addBookmark,
    createBookmarkFolder,
    openBookmarkDialog,
    openFolderDialog,
    switchBookmarkDialogMode,
    closeBookmarkDialog,
    openBookmarkFolder,
    closeBookmarkFolder,
    renameBookmarkFolder,
    moveBookmark,
    reorderBookmark,
    promptMoveToFolder,
    removeBookmarkFromFolder,
    deleteBookmark,
    undoDeleteBookmark,
    handleFaviconLoad,
    handleFaviconError,
    switchUtilityTab,
    addTodo,
    toggleTodo,
    deleteTodo,
    clearCompletedTodos,
    undoDeleteTodo,
    formatMemo,
    copyMemoContent,
    showWeatherDetail,
    closeWeatherDetail,
    switchNewsCategory,
    refreshNews,
    refreshTrends
});

document.addEventListener('keydown', event => {
    if (event.isComposing || event.keyCode === 229) return;
    if (event.key === 'Escape') {
        if (document.querySelector('dialog[open]')) return;
        if (document.getElementById('weather-detail-modal')?.classList.contains('active')) {
            closeWeatherDetail();
        } else if (document.getElementById('bookmark-dialog')?.classList.contains('active')) {
            closeBookmarkDialog();
        } else if (document.getElementById('settings-panel')?.classList.contains('active')) {
            toggleSettings();
        } else if (document.getElementById('help-modal')?.classList.contains('active')) {
            toggleHelp();
        }
    }
});

window.addEventListener('DOMContentLoaded', () => {
    const finishLoading = initLoading();
    try {
        if ('serviceWorker' in navigator) {
            navigator.serviceWorker.getRegistrations()
                .then(registrations => registrations.forEach(registration => registration.unregister()))
                .catch(() => {});
        }

        initIcons();
        initResponsiveUI();
        initMotion();
        loadData();
        initUISystem();
        initAppNavigation();
        void initCanvas();
        void initScheduleWorkspace();

        applyStyles();
        renderBookmarks();
        renderTodoList();
        initUtilityTabs();
        initMemoEditor();
        initClockTools();
        initGames();
        renderBgSelector();
        initPickers();
        initSyncExplanation();
        initStabilityCheck();
        initDataManagement();
        initProfile();
        initSearchSuggestions();
        applyAdvancedSettings();
        initExtraGames();
        initCasualGames();
        initFeaturedGames();
        initKagamimochiGame();
        initGameBox();

        const bookmarkForm = document.getElementById('bookmark-dialog-form');
        bookmarkForm?.addEventListener('submit', (event) => {
            event.preventDefault();
            addBookmark();
        });

        updateClock();
        updateGreeting();
    } finally {
        finishLoading();
    }

    setInterval(updateClock, 1000);
    setInterval(updateGreeting, 1800000);
});

initModalScroll();
