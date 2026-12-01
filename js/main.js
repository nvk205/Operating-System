/**
 * js/main.js
 * Entry point: khoi tao ung dung 5 Tab va gan cac su kien tuong tac.
 */

import { appState, setSystemState, clearSimulationProgress, resetToInitialSnapshot } from './state.js';
import { APP_CONFIG } from './config.js';
import {
    SIMULATOR_SCENARIOS,
    getScenarioById,
    getMasterTestSuite
} from './scenarios.js';
import { validateSystemState } from './core/validator.js';
import { calculateNeedMatrix, runSafetyAlgorithm, processResourceRequest } from './core/algorithm.js';
import { generateRandomRequest, simulateWithoutBanker } from './core/generator.js';
import { createInitialSchedulerState, stepSchedulerTick } from './core/scheduler.js';
import { runContentionBenchmark, runScalabilityBenchmark } from './core/benchmark_engine.js';
import {
    renderSimulationWorkspace,
    renderWaitingQueuePanel,
    renderLiveSchedulerControls,
    renderSimulationModeUI,
    renderSimulationViewModeUI,
    renderRagForCurrentState,
    renderFloatingControlDock,
    renderFloatingDockVisibility,
    renderQuickRequests,
    renderStatusBanner,
    renderNoBankerComparison,
    renderStepCounter,
    renderBenchmarkResults,
    renderTestSuiteTable,
    renderProjectInfoTab,
    setRequestFormValues
} from './ui/renderer.js';
import {
    pauseAnimation,
    togglePlayPause,
    stepNext,
    stepPrev,
    setAnimationSpeed,
    resetSimulation,
    renderCurrentAnimationFrame
} from './ui/animator.js';
import { clearLogPanel, renderLogHeader, renderLiveTickLogs } from './ui/logger.js';
import {
    cloneSystemState,
    copyVector,
    buildDefaultProcessNames,
    buildDefaultResourceNames,
    formatSequence,
    formatVector
} from './utils/helpers.js';

let masterTestSuite = [];
let testOutcomes = [];

function stopLiveAutoTick() {
    if (appState.liveTimerId !== null) {
        clearInterval(appState.liveTimerId);
        appState.liveTimerId = null;
    }
    appState.isLiveRunning = false;
}

function formatDomainExplanation(text, domainMeta) {
    if (!text || !domainMeta || domainMeta.processActionVerb !== "giải ngân") {
        return text;
    }
    return text
        .replace(/Cấp phát/g, "Giải ngân")
        .replace(/cấp phát/g, "giải ngân")
        .replace(/kho rảnh/g, "két dự trữ")
        .replace(/kho tài nguyên/g, "két dự trữ");
}

function getLatestTickSummary() {
    if (!appState.schedulerState || !appState.schedulerState.tickLogs || appState.schedulerState.tickLogs.length === 0) {
        return null;
    }
    return appState.schedulerState.tickLogs[appState.schedulerState.tickLogs.length - 1];
}

function renderLiveSchedulerFrame(lastTickSummary) {
    let st = appState.currentSystemState;
    let sched = appState.schedulerState;
    let meta = st.domainMeta || {};
    let entityLower = meta.entityLabel ? meta.entityLabel.toLowerCase() : "tiến trình";

    renderSimulationWorkspace(st, null, appState.isLiveRunning, false, {
        schedulerState: sched,
        lastTickSummary: lastTickSummary
    });
    renderWaitingQueuePanel(st, sched, appState.liveUseBanker);
    renderLiveSchedulerControls(st, sched, appState.liveUseBanker, appState.isLiveRunning, lastTickSummary);
    renderLiveTickLogs(sched.tickLogs, meta);

    if (sched.isDeadlocked === true) {
        renderStatusBanner(
            "danger",
            "PHÁT HIỆN DEADLOCK SỐNG TẠI TICK #" + sched.tick + "!",
            "Toàn bộ " + entityLower + " chưa hoàn thành đều đang kẹt trong hàng đợi chờ và không thể tự giải phóng.",
            []
        );
    } else if (sched.allCompleted === true) {
        renderStatusBanner(
            "safe",
            "HOÀN THÀNH TOÀN BỘ VÒNG ĐỜI (" + sched.tick + " TICK)!",
            "Mọi " + entityLower + " đã nhận đủ nhu cầu và hoàn trả toàn bộ về " + (meta.poolLabel || "kho tài nguyên") + ".",
            []
        );
    } else {
        renderStatusBanner(null, "", "", []);
    }
}

function switchTab(targetTabId) {
    if (appState.activeTab === "tab-simulation" && targetTabId !== "tab-simulation") {
        pauseAnimation();
        if (appState.isLiveRunning === true) {
            stopLiveAutoTick();
            if (appState.simMode === "live" && appState.schedulerState) {
                renderLiveSchedulerFrame(getLatestTickSummary());
            }
        }
    }

    appState.activeTab = targetTabId;
    renderFloatingDockVisibility();

    let buttons = document.querySelectorAll(".nav-tab-btn");
    for (let i = 0; i < buttons.length; i++) {
        let btn = buttons[i];
        if (btn.getAttribute("data-tab") === targetTabId) {
            btn.classList.add("active");
        } else {
            btn.classList.remove("active");
        }
    }

    let panes = document.querySelectorAll(".tab-pane");
    for (let i = 0; i < panes.length; i++) {
        let pane = panes[i];
        if (pane.id === targetTabId) {
            pane.classList.add("active");
        } else {
            pane.classList.remove("active");
        }
    }

    if (targetTabId === "tab-compare" && appState.lastContentionRows.length > 0) {
        let metricSel = document.getElementById("bench-chart-metric");
        let metric = metricSel ? metricSel.value : "utilizationRate";
        renderBenchmarkResults(appState.lastContentionRows, appState.lastScalabilityRows, metric);
    }

    window.scrollTo({ top: 0, behavior: "smooth" });
}

function syncStateFromMatrixInputs() {
    if (appState.isEditMode === false) {
        return true;
    }

    let state = appState.currentSystemState;
    let n = state.n;
    let m = state.m;

    let resInputs = document.querySelectorAll(".vec-resource");
    let availInputs = document.querySelectorAll(".vec-available");
    let allocInputs = document.querySelectorAll(".mat-alloc");
    let maxInputs = document.querySelectorAll(".mat-max");

    for (let j = 0; j < resInputs.length; j++) {
        state.resource[j] = parseInt(resInputs[j].value, 10);
    }
    for (let j = 0; j < availInputs.length; j++) {
        state.available[j] = parseInt(availInputs[j].value, 10);
    }
    for (let idx = 0; idx < allocInputs.length; idx++) {
        let i = parseInt(allocInputs[idx].getAttribute("data-i"), 10);
        let j = parseInt(allocInputs[idx].getAttribute("data-j"), 10);
        state.allocation[i][j] = parseInt(allocInputs[idx].value, 10);
    }
    for (let idx = 0; idx < maxInputs.length; idx++) {
        let i = parseInt(maxInputs[idx].getAttribute("data-i"), 10);
        let j = parseInt(maxInputs[idx].getAttribute("data-j"), 10);
        state.max[i][j] = parseInt(maxInputs[idx].value, 10);
    }

    let check = validateSystemState(state);
    let errBox = document.getElementById("validation-error-box");

    if (check.valid === false) {
        if (errBox) {
            errBox.textContent = "Lỗi dữ liệu đầu vào: " + check.message;
            errBox.classList.remove("hidden");
        }
        return false;
    }

    if (errBox) {
        errBox.textContent = "";
        errBox.classList.add("hidden");
    }

    state.need = calculateNeedMatrix(state.max, state.allocation, n, m);
    return true;
}

function readRequestForm() {
    let selectPid = document.getElementById("req-process-select");
    let pid = selectPid ? parseInt(selectPid.value, 10) : 0;
    let inputs = document.querySelectorAll("#req-vector-inputs .req-input");
    let reqVec = new Array(inputs.length);
    for (let j = 0; j < inputs.length; j++) {
        let v = parseInt(inputs[j].value, 10);
        reqVec[j] = isNaN(v) ? -1 : v;
    }
    return { processId: pid, requestVector: reqVec };
}

function loadScenario(scenarioId) {
    pauseAnimation();
    stopLiveAutoTick();
    appState.isEditMode = false;
    let loaded = getScenarioById(scenarioId);
    setSystemState(loaded.state, loaded.quickRequests);
    appState.lastLiveAvailBefore = null;
    appState.schedulerState = createInitialSchedulerState(appState.currentSystemState);

    let errBox = document.getElementById("validation-error-box");
    if (errBox) errBox.classList.add("hidden");

    let genNote = document.getElementById("generated-req-note");
    if (genNote) genNote.classList.add("hidden");

    renderQuickRequests(appState.quickRequests);
    renderNoBankerComparison(null);

    if (appState.simMode === "live") {
        renderLiveSchedulerFrame(null);
    } else {
        renderSimulationWorkspace(appState.currentSystemState, null, false, false);
        renderStatusBanner(null, "", "", []);
        renderStepCounter(-1, 0);
        clearLogPanel();
    }
}

function handleToggleEditMode() {
    pauseAnimation();
    if (appState.isEditMode === true) {
        if (syncStateFromMatrixInputs() === false) {
            return;
        }
        appState.isEditMode = false;
        appState.initialSnapshot = cloneSystemState(appState.currentSystemState);
        appState.schedulerState = createInitialSchedulerState(appState.currentSystemState);
    } else {
        appState.isEditMode = true;
        clearSimulationProgress();
        renderNoBankerComparison(null);
        if (appState.simViewMode === "rag") {
            appState.simViewMode = "split";
            renderSimulationViewModeUI("split");
        }
    }
    renderSimulationWorkspace(appState.currentSystemState, null, false, appState.isEditMode);
}

function handleResizeDimensions() {
    pauseAnimation();
    stopLiveAutoTick();
    let newN = parseInt(document.getElementById("input-n").value, 10);
    let newM = parseInt(document.getElementById("input-m").value, 10);

    if (isNaN(newN) || newN < APP_CONFIG.MIN_PROCESSES || newN > APP_CONFIG.MAX_PROCESSES ||
        isNaN(newM) || newM < APP_CONFIG.MIN_RESOURCES || newM > APP_CONFIG.MAX_RESOURCES) {
        alert("Vui lòng nhập n từ " + APP_CONFIG.MIN_PROCESSES + " đến " + APP_CONFIG.MAX_PROCESSES + " và m từ " + APP_CONFIG.MIN_RESOURCES + " đến " + APP_CONFIG.MAX_RESOURCES + ".");
        return;
    }

    let maxMat = new Array(newN);
    let allocMat = new Array(newN);
    let availVec = new Array(newM);
    let resVec = new Array(newM);

    for (let j = 0; j < newM; j++) {
        availVec[j] = 2;
        resVec[j] = 2;
    }

    for (let i = 0; i < newN; i++) {
        maxMat[i] = new Array(newM);
        allocMat[i] = new Array(newM);
        for (let j = 0; j < newM; j++) {
            allocMat[i][j] = 1;
            maxMat[i][j] = 3;
            resVec[j] = resVec[j] + allocMat[i][j];
        }
    }

    let needMat = calculateNeedMatrix(maxMat, allocMat, newN, newM);
    let customState = {
        scenarioId: "custom",
        title: "Cấu hình tùy chỉnh (" + newN + "x" + newM + ")",
        description: "Trạng thái tùy chỉnh. Đang bật chế độ sửa số liệu để bạn nhập giá trị.",
        domainMeta: {
            domainLabel: "Hệ điều hành (Tùy chỉnh)",
            resourceUnit: "đơn vị tài nguyên",
            processActionVerb: "cấp phát",
            poolLabel: "kho tài nguyên",
            entityLabel: "Tiến trình"
        },
        n: newN,
        m: newM,
        processNames: buildDefaultProcessNames(newN),
        resourceNames: buildDefaultResourceNames(newM),
        resource: resVec,
        available: availVec,
        max: maxMat,
        allocation: allocMat,
        need: needMat
    };

    appState.isEditMode = true;
    if (appState.simViewMode === "rag") {
        appState.simViewMode = "split";
        renderSimulationViewModeUI("split");
    }
    setSystemState(customState, []);
    appState.schedulerState = createInitialSchedulerState(appState.currentSystemState);
    renderSimulationWorkspace(appState.currentSystemState, null, false, true);
    renderQuickRequests([]);
    renderStatusBanner(null, "", "", []);
    renderNoBankerComparison(null);
    renderStepCounter(-1, 0);
    clearLogPanel();
}

function handleRunSafetyCheck() {
    pauseAnimation();
    if (syncStateFromMatrixInputs() === false) return;
    appState.isEditMode = false;

    clearSimulationProgress();
    renderNoBankerComparison(null);

    let st = appState.currentSystemState;
    let safetyRes = runSafetyAlgorithm(st.available, st.max, st.allocation, st.need, st.n, st.m, st.resourceNames);

    appState.lastSafetyResult = safetyRes;
    appState.currentStepLogs = safetyRes.stepLogs;
    appState.currentStepIndex = safetyRes.stepLogs.length > 0 ? 0 : -1;

    if (safetyRes.isSafe === true) {
        renderStatusBanner("safe", "HỆ THỐNG AN TOÀN (SAFE STATE)", "Dùng Next hoặc Play trên thanh điều khiển bảng để xem từng bước quét.", safetyRes.safeSequence);
    } else {
        renderStatusBanner("danger", "HỆ THỐNG KHÔNG AN TOÀN (UNSAFE STATE)", "Không thể hoàn thành toàn bộ tiến trình. Dùng Next/Play để xem điểm kẹt.", []);
    }

    renderCurrentAnimationFrame();
}

function handleSendRequest() {
    pauseAnimation();
    if (syncStateFromMatrixInputs() === false) return;
    appState.isEditMode = false;

    let req = readRequestForm();
    let st = appState.currentSystemState;

    clearSimulationProgress();
    renderNoBankerComparison(null);

    let reqRes = processResourceRequest(req.processId, req.requestVector, st);
    let displayExpl = formatDomainExplanation(reqRes.explanation, st.domainMeta);
    reqRes.explanation = displayExpl;

    appState.lastRequestResult = reqRes;
    appState.currentStepLogs = reqRes.stepLogs || [];
    appState.currentStepIndex = appState.currentStepLogs.length > 0 ? 0 : -1;

    let isBank = (st.domainMeta && st.domainMeta.processActionVerb === "giải ngân");
    let grantedTitle = isBank ? "CHẤP THUẬN GIẢI NGÂN (SAFE STATE)" : "CHẤP THUẬN CẤP PHÁT (SAFE STATE)";

    if (reqRes.status === "GRANTED_SAFE") {
        renderStatusBanner("safe", grantedTitle, displayExpl, reqRes.safeSequence);
        renderCurrentAnimationFrame();
    } else if (reqRes.status === "DENIED_UNSAFE_ROLLBACK") {
        renderStatusBanner("danger", "TỪ CHỐI & ĐÃ ROLLBACK (UNSAFE)", displayExpl, []);
        renderCurrentAnimationFrame();
    } else if (reqRes.status === "WAIT_INSUFFICIENT_AVAILABLE") {
        renderStatusBanner("warning", "TẠM HOÃN TIẾN TRÌNH (WAIT)", displayExpl, []);
        renderSimulationWorkspace(st, null, false, false);
        renderStepCounter(-1, 0);
        renderLogHeader("warning", displayExpl);
    } else {
        renderStatusBanner("danger", "LỖI VI PHẠM YÊU CẦU", displayExpl, []);
        renderSimulationWorkspace(st, null, false, false);
        renderStepCounter(-1, 0);
        renderLogHeader("danger", displayExpl);
    }
}

/* ==========================================================================
 * CHE DO 2: LIVE TICK-BASED OS SCHEDULER
 * ========================================================================== */

function switchSimMode(targetMode) {
    if (targetMode === appState.simMode) return;

    pauseAnimation();
    stopLiveAutoTick();

    if (targetMode === "live" && appState.isEditMode === true) {
        if (syncStateFromMatrixInputs() === false) {
            return;
        }
        appState.isEditMode = false;
        appState.initialSnapshot = cloneSystemState(appState.currentSystemState);
    }

    appState.simMode = targetMode;
    appState.lastLiveAvailBefore = null;
    renderSimulationModeUI(targetMode);

    if (targetMode === "live") {
        clearSimulationProgress();
        renderNoBankerComparison(null);
        appState.schedulerState = createInitialSchedulerState(appState.currentSystemState);
        renderLiveSchedulerFrame(null);
    } else {
        clearSimulationProgress();
        renderSimulationWorkspace(appState.currentSystemState, null, false, false);
        renderStatusBanner(null, "", "", []);
        renderNoBankerComparison(null);
        renderStepCounter(-1, 0);
        clearLogPanel();
    }
}

function handleLiveNextTick(fromInterval) {
    if (fromInterval !== true && appState.isLiveRunning === true) {
        stopLiveAutoTick();
    }
    if (!appState.schedulerState) {
        appState.schedulerState = createInitialSchedulerState(appState.currentSystemState);
    }

    appState.lastLiveAvailBefore = copyVector(appState.currentSystemState.available, appState.currentSystemState.m);

    let summary = stepSchedulerTick(
        appState.currentSystemState,
        appState.schedulerState,
        appState.liveUseBanker
    );

    if (summary.isDeadlocked === true || summary.allCompleted === true) {
        stopLiveAutoTick();
    }
    renderLiveSchedulerFrame(summary);
}

function handleLiveToggleAutoTick() {
    if (!appState.schedulerState) {
        appState.schedulerState = createInitialSchedulerState(appState.currentSystemState);
    }

    if (appState.isLiveRunning === true) {
        stopLiveAutoTick();
        renderLiveSchedulerFrame(getLatestTickSummary());
        return;
    }

    if (appState.schedulerState.isDeadlocked === true || appState.schedulerState.allCompleted === true) {
        return;
    }

    appState.isLiveRunning = true;
    handleLiveNextTick(true);

    if (appState.isLiveRunning === true) {
        appState.liveTimerId = setInterval(function () {
            handleLiveNextTick(true);
        }, appState.speedMs);
    }
}

function handleLiveReset() {
    stopLiveAutoTick();
    resetToInitialSnapshot();
    appState.lastLiveAvailBefore = null;
    appState.schedulerState = createInitialSchedulerState(appState.currentSystemState);
    renderLiveSchedulerFrame(null);
}

function handleGenerateRequest(mode) {
    pauseAnimation();
    if (syncStateFromMatrixInputs() === false) return;

    let generated = generateRandomRequest(appState.currentSystemState, mode);
    setRequestFormValues(generated.processId, generated.requestVector);

    let genNote = document.getElementById("generated-req-note");
    if (genNote) {
        genNote.textContent = generated.description;
        genNote.classList.remove("hidden");
    }
}

function handleCompareNoBanker() {
    pauseAnimation();
    if (syncStateFromMatrixInputs() === false) return;

    let req = readRequestForm();
    let noBankerRes = simulateWithoutBanker(req.processId, req.requestVector, appState.currentSystemState);
    appState.lastNoBankerResult = noBankerRes;
    renderNoBankerComparison(noBankerRes);

    if (noBankerRes.isDeadlockOccurred === true && appState.simViewMode === "matrix") {
        appState.simViewMode = "split";
        renderSimulationViewModeUI("split");
    }
    renderRagForCurrentState(appState.currentSystemState, null, null);
}

function switchSimViewMode(targetView) {
    appState.simViewMode = targetView;
    renderSimulationViewModeUI(targetView);
    refreshActiveRag();
}

function refreshActiveRag() {
    if (appState.simMode === "live" && appState.schedulerState) {
        renderRagForCurrentState(appState.currentSystemState, null, {
            schedulerState: appState.schedulerState,
            lastTickSummary: getLatestTickSummary()
        });
    } else {
        let activeLog = null;
        if (appState.currentStepIndex >= 0 && appState.currentStepIndex < appState.currentStepLogs.length) {
            activeLog = appState.currentStepLogs[appState.currentStepIndex];
        }
        renderRagForCurrentState(appState.currentSystemState, activeLog, null);
    }
}

/* ==========================================================================
 * TAB 3: THUC NGHIEM BENCHMARK & XUAT CSV
 * ========================================================================== */

function executeFullBenchmark() {
    let n = parseInt(document.getElementById("bench-n").value, 10) || 6;
    let m = parseInt(document.getElementById("bench-m").value, 10) || 3;
    let trials = parseInt(document.getElementById("bench-trials").value, 10) || 60;
    let seed = parseInt(document.getElementById("bench-seed").value, 10) || 2026;
    let detInterval = parseInt(document.getElementById("bench-det-interval").value, 10) || 6;
    let metric = document.getElementById("bench-chart-metric").value || "utilizationRate";

    let contentionRows = runContentionBenchmark({
        n: n,
        m: m,
        trials: trials,
        seed: seed,
        detInterval: detInterval
    });

    let scalabilityRows = runScalabilityBenchmark(m, seed, detInterval);

    appState.lastContentionRows = contentionRows;
    appState.lastScalabilityRows = scalabilityRows;

    renderBenchmarkResults(contentionRows, scalabilityRows, metric);
}

function exportBenchmarkToCsv() {
    let cRows = appState.lastContentionRows;
    let sRows = appState.lastScalabilityRows;
    if (!cRows || cRows.length === 0) {
        alert("Vui lòng chạy thực nghiệm trước khi xuất CSV.");
        return;
    }

    let lines = [];
    lines.push("THUC NGHIEM 1: HIEU SUAT THEO MUC DO TRANH CHAP");
    lines.push("Muc tai,Chien luoc,So phien,Duyet ngay (%),Ty le Deadlock (%),Hieu suat Tai nguyen (%),TB Tien trinh bi Huy,TB Phep so sanh / Req");

    for (let i = 0; i < cRows.length; i++) {
        let r = cRows[i];
        lines.push([
            r.level,
            r.strategyName,
            r.trials,
            r.acceptanceRate,
            r.deadlockRate,
            r.utilizationRate,
            r.avgKillsPerTrial,
            r.avgOpsPerRequest
        ].join(","));
    }

    lines.push("");
    lines.push("THUC NGHIEM 2: KHA NANG MO RONG O(m * n^2)");
    lines.push("Quy mo n,Tai nguyen m,Banker Ops/Req,Detection Ops/Req,Naive/Prev Ops/Req,Banker (us),Detection (us),Naive/Prev (us)");

    for (let i = 0; i < sRows.length; i++) {
        let s = sRows[i];
        lines.push([
            s.n,
            s.m,
            s.bankerOps,
            s.detectionOps,
            s.directOps,
            s.bankerMicros,
            s.detectionMicros,
            s.directMicros
        ].join(","));
    }

    let csvContent = "\uFEFF" + lines.join("\n");
    let blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    let url = URL.createObjectURL(blob);
    let link = document.createElement("a");
    link.href = url;
    link.download = "banker_benchmark_results.csv";
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
}

/* ==========================================================================
 * TAB 4: BO 10 TEST CASES (TC01 - TC10)
 * ========================================================================== */

function arraysEqual(arrA, arrB) {
    if (arrA.length !== arrB.length) return false;
    for (let i = 0; i < arrA.length; i++) {
        if (arrA[i] !== arrB[i]) return false;
    }
    return true;
}

function executeSingleTestCase(tc) {
    if (tc.actionType === "SAFETY_CHECK") {
        let st = cloneSystemState(tc.inputState);
        let res = runSafetyAlgorithm(st.available, st.max, st.allocation, st.need, st.n, st.m, st.resourceNames);
        let statusOk = (res.status === tc.expectedStatus);
        let seqOk = (tc.expectedStatus === "UNSAFE") ? (res.safeSequence.length === 0) : arraysEqual(res.safeSequence, tc.expectedSequence);
        let summary = res.status + (res.isSafe ? (" — " + formatSequence(res.safeSequence)) : (" — Kẹt P" + res.uncompletedProcesses[0]));
        return { passed: statusOk && seqOk, actualSummary: summary };
    }

    if (tc.actionType === "RESOURCE_REQUEST") {
        let st = cloneSystemState(tc.inputState);
        let availBefore = formatVector(st.available, st.m);
        let res = processResourceRequest(tc.requestPayload.processId, tc.requestPayload.requestVector, st);
        let availAfter = formatVector(st.available, st.m);

        let statusOk = (res.status === tc.expectedStatus);
        let extraOk = true;
        if (tc.expectedStatus === "DENIED_UNSAFE_ROLLBACK") {
            extraOk = (res.rollbackPerformed === true) && (availAfter === availBefore);
        }
        if (tc.expectedStatus === "GRANTED_SAFE") {
            extraOk = arraysEqual(res.safeSequence, tc.expectedSequence);
        }
        return {
            passed: statusOk && extraOk,
            actualSummary: res.status + " (Avail: " + availAfter + ")"
        };
    }

    if (tc.actionType === "VALIDATOR_CHECK") {
        let s1 = cloneSystemState(tc.inputState);
        s1.available[0] = -1;
        let r1 = validateSystemState(s1);

        let s2 = cloneSystemState(tc.inputState);
        s2.allocation[0][1] = 6;
        let r2 = validateSystemState(s2);

        let s3 = cloneSystemState(tc.inputState);
        s3.resource[0] = 99;
        let r3 = validateSystemState(s3);

        let blockedCount = 0;
        if (r1.valid === false) blockedCount++;
        if (r2.valid === false) blockedCount++;
        if (r3.valid === false) blockedCount++;

        return {
            passed: blockedCount === 3,
            actualSummary: "Chặn được " + blockedCount + "/3 trường hợp lỗi"
        };
    }

    if (tc.actionType === "BENCHMARK_CHECK") {
        let rows = runContentionBenchmark(tc.requestPayload);
        let highBanker = null;
        let highNaive = null;
        for (let i = 0; i < rows.length; i++) {
            if (rows[i].level === "HIGH" && rows[i].strategyId === "banker") highBanker = rows[i];
            if (rows[i].level === "HIGH" && rows[i].strategyId === "naive") highNaive = rows[i];
        }
        let ok = highBanker !== null && highNaive !== null && highBanker.deadlockRate === 0 && highNaive.deadlockRate > 0;
        return {
            passed: ok,
            actualSummary: "Banker: " + highBanker.deadlockRate + "% DL | Naive: " + highNaive.deadlockRate + "% DL"
        };
    }

    return { passed: false, actualSummary: "Không hỗ trợ" };
}

function runAllTests() {
    testOutcomes = new Array(masterTestSuite.length);
    for (let i = 0; i < masterTestSuite.length; i++) {
        testOutcomes[i] = executeSingleTestCase(masterTestSuite[i]);
    }
    renderTestSuiteTable(masterTestSuite, testOutcomes);
}

/* ==========================================================================
 * KHOI TAO UNG DUNG
 * ========================================================================== */

function initApp() {
    let navButtons = document.querySelectorAll(".nav-tab-btn");
    for (let i = 0; i < navButtons.length; i++) {
        navButtons[i].addEventListener("click", function () {
            switchTab(this.getAttribute("data-tab"));
        });
    }

    let scenarioSelect = document.getElementById("scenario-select");
    if (scenarioSelect) {
        let optHtml = "";
        for (let i = 0; i < SIMULATOR_SCENARIOS.length; i++) {
            let s = SIMULATOR_SCENARIOS[i].state;
            optHtml = optHtml + '<option value="' + s.scenarioId + '">' + s.title + '</option>';
        }
        scenarioSelect.innerHTML = optHtml;
        scenarioSelect.addEventListener("change", function () {
            loadScenario(this.value);
        });
    }

    document.getElementById("btn-toggle-edit").addEventListener("click", handleToggleEditMode);
    document.getElementById("btn-apply-size").addEventListener("click", handleResizeDimensions);
    document.getElementById("btn-check-safety").addEventListener("click", handleRunSafetyCheck);
    document.getElementById("btn-send-request").addEventListener("click", handleSendRequest);
    document.getElementById("btn-compare-nobanker").addEventListener("click", handleCompareNoBanker);

    document.getElementById("btn-gen-valid").addEventListener("click", function () { handleGenerateRequest("VALID_RANDOM"); });
    document.getElementById("btn-gen-unsafe").addEventListener("click", function () { handleGenerateRequest("STRESS_UNSAFE"); });
    document.getElementById("btn-gen-invalid").addEventListener("click", function () { handleGenerateRequest("INVALID_EXCEED"); });

    document.getElementById("matrices-container").addEventListener("change", function () {
        if (appState.isEditMode === true && syncStateFromMatrixInputs() === true) {
            renderSimulationWorkspace(appState.currentSystemState, null, false, true);
        }
    });
    document.getElementById("vectors-panel").addEventListener("change", function () {
        if (appState.isEditMode === true && syncStateFromMatrixInputs() === true) {
            renderRagForCurrentState(appState.currentSystemState, null, null);
        }
    });

    document.getElementById("quick-requests-bar").addEventListener("click", function (e) {
        if (e.target && e.target.classList.contains("quick-req-btn")) {
            let idx = parseInt(e.target.getAttribute("data-index"), 10);
            let q = appState.quickRequests[idx];
            if (q) {
                setRequestFormValues(q.processId, q.request);
            }
        }
    });

    document.getElementById("btn-play-pause").addEventListener("click", togglePlayPause);
    document.getElementById("btn-step-prev").addEventListener("click", stepPrev);
    document.getElementById("btn-step-next").addEventListener("click", stepNext);
    document.getElementById("btn-reset-sim").addEventListener("click", resetSimulation);

    // Che do 2: Live Scheduler controls
    document.getElementById("btn-mode-step").addEventListener("click", function () { switchSimMode("step"); });
    document.getElementById("btn-mode-live").addEventListener("click", function () { switchSimMode("live"); });

    // Che do hien thi Ma tran / Do thi RAG / Song song & Claim Edges
    document.getElementById("btn-view-matrix").addEventListener("click", function () { switchSimViewMode("matrix"); });
    document.getElementById("btn-view-rag").addEventListener("click", function () { switchSimViewMode("rag"); });
    document.getElementById("btn-view-split").addEventListener("click", function () { switchSimViewMode("split"); });
    document.getElementById("chk-show-claim-edges").addEventListener("change", function () {
        appState.showClaimEdges = this.checked;
        refreshActiveRag();
    });

    document.getElementById("chk-live-banker").addEventListener("change", function () {
        appState.liveUseBanker = this.checked;
        if (appState.simMode === "live" && appState.schedulerState) {
            renderLiveSchedulerFrame(getLatestTickSummary());
        }
    });
    document.getElementById("btn-live-next-tick").addEventListener("click", function () { handleLiveNextTick(false); });
    document.getElementById("btn-live-auto-tick").addEventListener("click", handleLiveToggleAutoTick);
    document.getElementById("btn-live-reset").addEventListener("click", handleLiveReset);

    // Floating Control Dock controls
    document.getElementById("btn-toggle-floating-dock").addEventListener("click", function () {
        appState.isFloatingControls = !appState.isFloatingControls;
        renderFloatingDockVisibility();
        if (appState.isFloatingControls === true) {
            renderFloatingControlDock(getLatestTickSummary());
        }
    });
    document.getElementById("btn-dock-collapse").addEventListener("click", function () {
        appState.isFloatingCollapsed = !appState.isFloatingCollapsed;
        renderFloatingDockVisibility();
    });
    document.getElementById("btn-dock-step-prev").addEventListener("click", stepPrev);
    document.getElementById("btn-dock-play-pause").addEventListener("click", togglePlayPause);
    document.getElementById("btn-dock-step-next").addEventListener("click", stepNext);
    document.getElementById("btn-dock-step-reset").addEventListener("click", resetSimulation);
    document.getElementById("btn-dock-live-next").addEventListener("click", function () { handleLiveNextTick(false); });
    document.getElementById("btn-dock-live-auto").addEventListener("click", handleLiveToggleAutoTick);
    document.getElementById("btn-dock-live-reset").addEventListener("click", handleLiveReset);

    let speedSlider = document.getElementById("speed-slider");
    let speedLabel = document.getElementById("speed-label");
    let liveSpeedSlider = document.getElementById("live-speed-slider");
    let liveSpeedLabel = document.getElementById("live-speed-label");
    let dockSpeedSlider = document.getElementById("dock-speed-slider");
    let dockSpeedLabel = document.getElementById("dock-speed-label");

    function updateSharedSpeed(ms) {
        if (speedSlider) speedSlider.value = String(ms);
        if (speedLabel) speedLabel.textContent = ms + "ms";
        if (liveSpeedSlider) liveSpeedSlider.value = String(ms);
        if (liveSpeedLabel) liveSpeedLabel.textContent = ms + "ms";
        if (dockSpeedSlider) dockSpeedSlider.value = String(ms);
        if (dockSpeedLabel) dockSpeedLabel.textContent = ms + "ms";
        setAnimationSpeed(ms);
        if (appState.isLiveRunning === true) {
            if (appState.liveTimerId !== null) {
                clearInterval(appState.liveTimerId);
            }
            appState.liveTimerId = setInterval(function () {
                handleLiveNextTick(true);
            }, appState.speedMs);
        }
    }

    if (speedSlider) {
        speedSlider.value = String(APP_CONFIG.DEFAULT_SPEED_MS);
        speedSlider.addEventListener("input", function () {
            updateSharedSpeed(parseInt(this.value, 10));
        });
    }
    if (liveSpeedSlider) {
        liveSpeedSlider.value = String(APP_CONFIG.DEFAULT_SPEED_MS);
        liveSpeedSlider.addEventListener("input", function () {
            updateSharedSpeed(parseInt(this.value, 10));
        });
    }
    if (dockSpeedSlider) {
        dockSpeedSlider.value = String(APP_CONFIG.DEFAULT_SPEED_MS);
        dockSpeedSlider.addEventListener("input", function () {
            updateSharedSpeed(parseInt(this.value, 10));
        });
    }

    // Tab 3: Benchmark
    document.getElementById("btn-run-benchmark").addEventListener("click", executeFullBenchmark);
    document.getElementById("btn-export-csv").addEventListener("click", exportBenchmarkToCsv);
    document.getElementById("bench-chart-metric").addEventListener("change", function () {
        if (appState.lastContentionRows.length > 0) {
            renderBenchmarkResults(appState.lastContentionRows, appState.lastScalabilityRows, this.value);
        }
    });
    executeFullBenchmark();

    // Tab 4: Test Suite
    masterTestSuite = getMasterTestSuite();
    testOutcomes = new Array(masterTestSuite.length);
    renderTestSuiteTable(masterTestSuite, testOutcomes);

    document.getElementById("btn-run-all-tests").addEventListener("click", runAllTests);
    document.getElementById("test-suite-body").addEventListener("click", function (e) {
        if (e.target && e.target.classList.contains("run-one-test-btn")) {
            let idx = parseInt(e.target.getAttribute("data-index"), 10);
            testOutcomes[idx] = executeSingleTestCase(masterTestSuite[idx]);
            renderTestSuiteTable(masterTestSuite, testOutcomes);
        }
        if (e.target && e.target.classList.contains("open-sim-btn")) {
            let idx = parseInt(e.target.getAttribute("data-index"), 10);
            let tc = masterTestSuite[idx];
            if (tc) {
                pauseAnimation();
                stopLiveAutoTick();
                appState.simMode = "step";
                renderSimulationModeUI("step");
                appState.isEditMode = false;
                setSystemState(tc.inputState, []);
                appState.schedulerState = createInitialSchedulerState(appState.currentSystemState);
                renderSimulationWorkspace(appState.currentSystemState, null, false, false);
                renderQuickRequests([]);
                renderStatusBanner(null, "", "", []);
                renderNoBankerComparison(null);
                renderStepCounter(-1, 0);
                clearLogPanel();
                if (tc.requestPayload && tc.requestPayload.requestVector) {
                    setRequestFormValues(tc.requestPayload.processId, tc.requestPayload.requestVector);
                }
                switchTab("tab-simulation");
            }
        }
    });

    // Tab 5: Project Info
    renderProjectInfoTab();

    // Nap kich ban mac dinh tai Tab 2
    renderSimulationModeUI(appState.simMode);
    renderSimulationViewModeUI(appState.simViewMode);
    loadScenario(SIMULATOR_SCENARIOS[0].state.scenarioId);
}

document.addEventListener("DOMContentLoaded", initApp);
