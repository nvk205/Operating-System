/**
 * js/state.js
 * Quan ly trang thai trung tam cua ung dung.
 */

import { APP_CONFIG } from './config.js';
import { cloneSystemState } from './utils/helpers.js';

export const appState = {
    activeTab: "tab-simulation",
    simMode: "step", // "step" | "live"
    simViewMode: "matrix", // "matrix" | "rag" | "split"
    showClaimEdges: false,
    isFloatingControls: true,
    isFloatingCollapsed: false,
    currentSystemState: null,
    initialSnapshot: null,
    quickRequests: [],
    isEditMode: false,
    currentStepLogs: [],
    currentStepIndex: -1,
    isAnimating: false,
    timerId: null,
    speedMs: APP_CONFIG.DEFAULT_SPEED_MS,
    lastSafetyResult: null,
    lastRequestResult: null,
    lastNoBankerResult: null,
    // Live Tick Scheduler state
    schedulerState: null,
    lastLiveAvailBefore: null,
    liveUseBanker: true,
    isLiveRunning: false,
    liveTimerId: null,
    // Tab 3
    lastContentionRows: [],
    lastScalabilityRows: []
};

export function setSystemState(newState, quickRequests) {
    appState.currentSystemState = cloneSystemState(newState);
    appState.initialSnapshot = cloneSystemState(newState);
    if (quickRequests !== undefined) {
        appState.quickRequests = quickRequests;
    }
    clearSimulationProgress();
}

export function resetToInitialSnapshot() {
    if (appState.initialSnapshot !== null) {
        appState.currentSystemState = cloneSystemState(appState.initialSnapshot);
    }
    clearSimulationProgress();
}

export function clearSimulationProgress() {
    appState.currentStepLogs = [];
    appState.currentStepIndex = -1;
    appState.lastSafetyResult = null;
    appState.lastRequestResult = null;
    appState.lastNoBankerResult = null;
}
