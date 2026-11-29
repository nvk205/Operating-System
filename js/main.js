/**
 * js/main.js
 * Entry point: khoi tao ung dung 5 Tab va gan cac su kien tuong tac.
 */

import { appState, setSystemState, clearSimulationProgress } from './state.js';
import { APP_CONFIG } from './config.js';
import {
    SIMULATOR_SCENARIOS,
    BENCHMARK_SCENARIO,
    getScenarioById,
    getMasterTestSuite
} from './scenarios.js';
import { validateSystemState } from './core/validator.js';
import { calculateNeedMatrix, runSafetyAlgorithm, processResourceRequest } from './core/algorithm.js';
import { generateRandomRequest, simulateWithoutBanker } from './core/generator.js';
import { runComparativeBenchmark } from './core/comparator.js';
import {
    renderSimulationWorkspace,
    renderQuickRequests,
    renderStatusBanner,
    renderNoBankerComparison,
    renderStepCounter,
    renderBenchmarkTab,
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
import { clearLogPanel, renderLogHeader } from './ui/logger.js';
import {
    cloneSystemState,
    buildDefaultProcessNames,
    buildDefaultResourceNames,
    formatSequence,
    formatVector
} from './utils/helpers.js';

let masterTestSuite = [];
let testOutcomes = [];

/* ==========================================================================
 * DIEU HUONG 5 TAB DOC LAP
 * ========================================================================== */

function switchTab(targetTabId) {
    // Tu dong tam dung hoat anh khi roi khoi Tab Mo phong
    if (appState.activeTab === "tab-simulation" && targetTabId !== "tab-simulation") {
        pauseAnimation();
    }

    appState.activeTab = targetTabId;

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

    window.scrollTo({ top: 0, behavior: "smooth" });
}

/* ==========================================================================
 * DOC VA KIEM TRA DU LIEU NHAP TU TAB 2
 * ========================================================================== */

function syncStateFromMatrixInputs() {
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

/* ==========================================================================
 * XU LY CAC HANH DONG CHINH TAI TAB 2
 * ========================================================================== */

function loadScenario(scenarioId) {
    pauseAnimation();
    let loaded = getScenarioById(scenarioId);
    setSystemState(loaded.state, loaded.quickRequests);

    let errBox = document.getElementById("validation-error-box");
    if (errBox) errBox.classList.add("hidden");

    renderSimulationWorkspace(appState.currentSystemState, null, false);
    renderQuickRequests(appState.quickRequests);
    renderStatusBanner(null, "", "", []);
    renderNoBankerComparison(null);
    renderStepCounter(-1, 0);
    clearLogPanel();
}

function handleResizeDimensions() {
    pauseAnimation();
    let newN = parseInt(document.getElementById("input-n").value, 10);
    let newM = parseInt(document.getElementById("input-m").value, 10);

    if (isNaN(newN) || newN < APP_CONFIG.MIN_PROCESSES || newN > APP_CONFIG.MAX_PROCESSES ||
        isNaN(newM) || newM < APP_CONFIG.MIN_RESOURCES || newM > APP_CONFIG.MAX_RESOURCES) {
        alert("Vui lòng nhập số tiến trình n từ " + APP_CONFIG.MIN_PROCESSES + " đến " + APP_CONFIG.MAX_PROCESSES + " và tài nguyên m từ " + APP_CONFIG.MIN_RESOURCES + " đến " + APP_CONFIG.MAX_RESOURCES + ".");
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
        description: "Trạng thái tùy chỉnh do người dùng khởi tạo. Bạn có thể sửa trực tiếp các ô số trong bảng.",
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

    setSystemState(customState, []);
    renderSimulationWorkspace(appState.currentSystemState, null, false);
    renderQuickRequests([]);
    renderStatusBanner(null, "", "", []);
    renderNoBankerComparison(null);
    renderStepCounter(-1, 0);
    clearLogPanel();
}

function handleRunSafetyCheck() {
    pauseAnimation();
    if (syncStateFromMatrixInputs() === false) return;

    clearSimulationProgress();
    renderNoBankerComparison(null);

    let st = appState.currentSystemState;
    let safetyRes = runSafetyAlgorithm(st.available, st.max, st.allocation, st.need, st.n, st.m, st.resourceNames);

    appState.lastSafetyResult = safetyRes;
    appState.currentStepLogs = safetyRes.stepLogs;
    appState.currentStepIndex = safetyRes.stepLogs.length > 0 ? 0 : -1;

    if (safetyRes.isSafe === true) {
        renderStatusBanner("safe", "HỆ THỐNG AN TOÀN (SAFE STATE)", "Nhấn Next hoặc Tự động chạy (Play) để theo dõi chi tiết từng bước quét.", safetyRes.safeSequence);
    } else {
        renderStatusBanner("danger", "HỆ THỐNG KHÔNG AN TOÀN (UNSAFE STATE)", "Không thể hoàn thành toàn bộ tiến trình. Dùng Next/Play để xem điểm bế tắc.", []);
    }

    renderCurrentAnimationFrame();
}

function handleSendRequest() {
    pauseAnimation();
    if (syncStateFromMatrixInputs() === false) return;

    let req = readRequestForm();
    let st = appState.currentSystemState;

    clearSimulationProgress();
    renderNoBankerComparison(null);

    let reqRes = processResourceRequest(req.processId, req.requestVector, st);
    appState.lastRequestResult = reqRes;
    appState.currentStepLogs = reqRes.stepLogs || [];
    appState.currentStepIndex = appState.currentStepLogs.length > 0 ? 0 : -1;

    if (reqRes.status === "GRANTED_SAFE") {
        renderStatusBanner("safe", "CHẤP THUẬN CẤP PHÁT (SAFE STATE)", reqRes.explanation, reqRes.safeSequence);
        renderCurrentAnimationFrame();
    } else if (reqRes.status === "DENIED_UNSAFE_ROLLBACK") {
        renderStatusBanner("danger", "TỪ CHỐI & ĐÃ ROLLBACK (UNSAFE)", reqRes.explanation, []);
        renderCurrentAnimationFrame();
    } else if (reqRes.status === "WAIT_INSUFFICIENT_AVAILABLE") {
        renderStatusBanner("warning", "TẠM HOÃN TIẾN TRÌNH (WAIT)", reqRes.explanation, []);
        renderSimulationWorkspace(st, null, false);
        renderStepCounter(-1, 0);
        renderLogHeader("warning", reqRes.explanation);
    } else {
        renderStatusBanner("danger", "LỖI VI PHẠM YÊU CẦU", reqRes.explanation, []);
        renderSimulationWorkspace(st, null, false);
        renderStepCounter(-1, 0);
        renderLogHeader("danger", reqRes.explanation);
    }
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
}

/* ==========================================================================
 * XU LY TAB 4: CHAY BO 10 TEST CASES (TC01 - TC10)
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
        // Kiem thu 3 ca nhap sai: so am, Alloc > Max, lech Resource
        let s1 = cloneSystemState(tc.inputState);
        s1.available[0] = -1;
        let r1 = validateSystemState(s1);

        let s2 = cloneSystemState(tc.inputState);
        s2.allocation[0][1] = 6; // Max[0][1] = 5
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
        let results = runComparativeBenchmark(tc.inputState, tc.requestPayload);
        let banker = results[0];
        let naive = results[1];
        let detection = results[3];

        let ok = (banker.deadlockedProcesses === 0 && banker.grantedImmediate === 1 && banker.delayedOrRollback === 1)
            && (naive.deadlockedProcesses === 4)
            && (detection.killedProcesses === 1 && detection.deadlockedProcesses === 0);

        return {
            passed: ok,
            actualSummary: "Banker: " + banker.deadlockedProcesses + " DL | Naive: " + naive.deadlockedProcesses + " DL | Detection: Kill " + detection.killedProcesses
        };
    }

    return { passed: false, actualSummary: "Loại kiểm thử không hỗ trợ" };
}

function runAllTests() {
    testOutcomes = new Array(masterTestSuite.length);
    for (let i = 0; i < masterTestSuite.length; i++) {
        testOutcomes[i] = executeSingleTestCase(masterTestSuite[i]);
    }
    renderTestSuiteTable(masterTestSuite, testOutcomes);
}

/* ==========================================================================
 * KHOI TAO UNG DUNG VA GAN SU KIEN
 * ========================================================================== */

function initApp() {
    // 1. Gan su kien chuyen 5 Tab
    let navButtons = document.querySelectorAll(".nav-tab-btn");
    for (let i = 0; i < navButtons.length; i++) {
        navButtons[i].addEventListener("click", function () {
            switchTab(this.getAttribute("data-tab"));
        });
    }

    // 2. Do danh sach kich ban vao dropdown Tab 2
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

    // 3. Gan su kien cac nut Tab 2
    document.getElementById("btn-apply-size").addEventListener("click", handleResizeDimensions);
    document.getElementById("btn-check-safety").addEventListener("click", handleRunSafetyCheck);
    document.getElementById("btn-send-request").addEventListener("click", handleSendRequest);
    document.getElementById("btn-compare-nobanker").addEventListener("click", handleCompareNoBanker);

    document.getElementById("btn-gen-valid").addEventListener("click", function () { handleGenerateRequest("VALID_RANDOM"); });
    document.getElementById("btn-gen-unsafe").addEventListener("click", function () { handleGenerateRequest("STRESS_UNSAFE"); });
    document.getElementById("btn-gen-invalid").addEventListener("click", function () { handleGenerateRequest("INVALID_EXCEED"); });

    // Tu dong tinh lai Need khi sua o ma tran
    document.getElementById("matrices-container").addEventListener("change", function () {
        if (syncStateFromMatrixInputs() === true) {
            renderSimulationWorkspace(appState.currentSystemState, null, false);
        }
    });
    document.getElementById("vectors-panel").addEventListener("change", function () {
        syncStateFromMatrixInputs();
    });

    // Goi y thu nhanh
    document.getElementById("quick-requests-bar").addEventListener("click", function (e) {
        if (e.target && e.target.classList.contains("quick-req-btn")) {
            let idx = parseInt(e.target.getAttribute("data-index"), 10);
            let q = appState.quickRequests[idx];
            if (q) {
                setRequestFormValues(q.processId, q.request);
            }
        }
    });

    // Thanh dieu khien Animator
    document.getElementById("btn-play-pause").addEventListener("click", togglePlayPause);
    document.getElementById("btn-step-prev").addEventListener("click", stepPrev);
    document.getElementById("btn-step-next").addEventListener("click", stepNext);
    document.getElementById("btn-reset-sim").addEventListener("click", resetSimulation);

    let speedSlider = document.getElementById("speed-slider");
    let speedLabel = document.getElementById("speed-label");
    if (speedSlider) {
        speedSlider.value = String(APP_CONFIG.DEFAULT_SPEED_MS);
        speedSlider.addEventListener("input", function () {
            let ms = parseInt(this.value, 10);
            if (speedLabel) speedLabel.textContent = ms + " ms";
            setAnimationSpeed(ms);
        });
    }

    // 4. Khoi tao Tab 3 (Doi chieu da thuat toan)
    let benchInitial = runComparativeBenchmark(BENCHMARK_SCENARIO.baseState, BENCHMARK_SCENARIO.requestList);
    renderBenchmarkTab(BENCHMARK_SCENARIO, benchInitial);
    document.getElementById("btn-run-benchmark").addEventListener("click", function () {
        let res = runComparativeBenchmark(BENCHMARK_SCENARIO.baseState, BENCHMARK_SCENARIO.requestList);
        renderBenchmarkTab(BENCHMARK_SCENARIO, res);
    });

    // 5. Khoi tao Tab 4 (Bo 10 Test Cases)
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
                setSystemState(tc.inputState, []);
                renderSimulationWorkspace(appState.currentSystemState, null, false);
                renderQuickRequests([]);
                renderStatusBanner(null, "", "", []);
                renderNoBankerComparison(null);
                clearLogPanel();
                if (tc.requestPayload && tc.requestPayload.requestVector) {
                    setRequestFormValues(tc.requestPayload.processId, tc.requestPayload.requestVector);
                }
                switchTab("tab-simulation");
            }
        }
    });

    // 6. Khoi tao Tab 5 (Thong tin nhom & lo trinh)
    renderProjectInfoTab();

    // 7. Nap kich ban mac dinh cho Tab 2
    loadScenario(SIMULATOR_SCENARIOS[0].state.scenarioId);
}

document.addEventListener("DOMContentLoaded", initApp);
