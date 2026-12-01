/**
 * js/ui/animator.js
 * Dieu khien tien trinh chay tung buoc: Play, Pause, Next Step, Prev Step, Reset.
 */

import { appState, resetToInitialSnapshot } from '../state.js';
import {
    renderSimulationWorkspace,
    renderStatusBanner,
    renderStepCounter,
    renderNoBankerComparison
} from './renderer.js';
import { renderStepLogsUpTo, clearLogPanel } from './logger.js';

function buildLogHeaderHtml() {
    if (appState.lastRequestResult) {
        let r = appState.lastRequestResult;
        let meta = appState.currentSystemState ? appState.currentSystemState.domainMeta : null;
        let verb = (meta && meta.processActionVerb === "giải ngân") ? "Giải ngân" : "Cấp phát";
        if (r.status === "GRANTED_SAFE") {
            return '<div class="log-item log-success"><strong>[' + verb + ' giả định thành công]</strong> ' + r.explanation + '</div>';
        }
        if (r.status === "DENIED_UNSAFE_ROLLBACK") {
            return '<div class="log-item log-danger"><strong>[' + verb + ' giả định gây Unsafe -> Đã Rollback]</strong> ' + r.explanation + '</div>';
        }
    }
    return "";
}

function updateFinalBannerIfDone() {
    let total = appState.currentStepLogs.length;
    if (total === 0 || appState.currentStepIndex < total - 1) {
        return;
    }

    if (appState.lastRequestResult) {
        let res = appState.lastRequestResult;
        if (res.status === "GRANTED_SAFE") {
            renderStatusBanner("safe", "CHẤP THUẬN CẤP PHÁT (SAFE STATE)", res.explanation, res.safeSequence);
        } else if (res.status === "DENIED_UNSAFE_ROLLBACK") {
            renderStatusBanner("danger", "TỪ CHỐI & ĐÃ ROLLBACK (UNSAFE STATE)", res.explanation, []);
        }
    } else if (appState.lastSafetyResult) {
        let s = appState.lastSafetyResult;
        if (s.isSafe === true) {
            renderStatusBanner("safe", "HỆ THỐNG Ở TRẠNG THÁI AN TOÀN (SAFE STATE)", "Toàn bộ " + appState.currentSystemState.n + " tiến trình đều có thể hoàn thành.", s.safeSequence);
        } else {
            renderStatusBanner("danger", "HỆ THỐNG Ở TRẠNG THÁI KHÔNG AN TOÀN (UNSAFE STATE)", "Không tồn tại chuỗi an toàn cho toàn bộ tiến trình.", []);
        }
    }
}

export function renderCurrentAnimationFrame() {
    let total = appState.currentStepLogs.length;
    let activeLog = null;
    if (appState.currentStepIndex >= 0 && appState.currentStepIndex < total) {
        activeLog = appState.currentStepLogs[appState.currentStepIndex];
    }

    renderSimulationWorkspace(appState.currentSystemState, activeLog, appState.isAnimating, appState.isEditMode);
    renderStepCounter(appState.currentStepIndex, total);
    renderStepLogsUpTo(appState.currentStepLogs, appState.currentStepIndex, buildLogHeaderHtml());
    updatePlayPauseButtonUI();
    updateFinalBannerIfDone();
}

export function updatePlayPauseButtonUI() {
    let playBtn = document.getElementById("btn-play-pause");
    let dockPlayBtn = document.getElementById("btn-dock-play-pause");
    let targets = [playBtn, dockPlayBtn];
    for (let i = 0; i < targets.length; i++) {
        let btn = targets[i];
        if (!btn) continue;
        if (appState.isAnimating === true) {
            btn.textContent = "Pause";
            btn.classList.add("btn-warning");
            btn.classList.remove("btn-primary");
        } else {
            btn.textContent = "Play";
            btn.classList.add("btn-primary");
            btn.classList.remove("btn-warning");
        }
    }
}

export function pauseAnimation() {
    if (appState.timerId !== null) {
        clearInterval(appState.timerId);
        appState.timerId = null;
    }
    if (appState.isAnimating === true) {
        appState.isAnimating = false;
        renderCurrentAnimationFrame();
    } else {
        updatePlayPauseButtonUI();
    }
}

export function stepNext() {
    let total = appState.currentStepLogs.length;
    if (total === 0) return false;

    if (appState.currentStepIndex < total - 1) {
        appState.currentStepIndex = appState.currentStepIndex + 1;
        renderCurrentAnimationFrame();
        return true;
    } else {
        pauseAnimation();
        return false;
    }
}

export function stepPrev() {
    pauseAnimation();
    if (appState.currentStepIndex > 0) {
        appState.currentStepIndex = appState.currentStepIndex - 1;
        renderCurrentAnimationFrame();
    }
}

export function togglePlayPause() {
    let total = appState.currentStepLogs.length;
    if (total === 0) return;

    if (appState.isAnimating === true) {
        pauseAnimation();
        return;
    }

    if (appState.currentStepIndex >= total - 1) {
        appState.currentStepIndex = -1;
    }

    appState.isAnimating = true;
    renderCurrentAnimationFrame();

    appState.timerId = setInterval(function () {
        let advanced = stepNext();
        if (advanced === false) {
            pauseAnimation();
        }
    }, appState.speedMs);
}

export function setAnimationSpeed(newSpeedMs) {
    appState.speedMs = newSpeedMs;
    if (appState.isAnimating === true) {
        pauseAnimation();
        togglePlayPause();
    }
}

export function resetSimulation() {
    pauseAnimation();
    resetToInitialSnapshot();
    renderSimulationWorkspace(appState.currentSystemState, null, false, appState.isEditMode);
    renderStatusBanner(null, "", "", []);
    renderNoBankerComparison(null);
    renderStepCounter(-1, 0);
    clearLogPanel();
}
