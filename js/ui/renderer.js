/**
 * js/ui/renderer.js
 * Ve cac bang ma tran, trang thai mo phong (Tab 2), doi chieu (Tab 3),
 * bang kiem thu (Tab 4) va thong tin du an (Tab 5).
 */

import { formatVector, formatSequence } from '../utils/helpers.js';
import { TEAM_MEMBERS, ROADMAP_WEEKS } from '../config.js';

export function renderSimulationWorkspace(state, activeStepLog, isLocked) {
    let n = state.n;
    let m = state.m;
    let disabledAttr = isLocked ? " disabled" : "";

    // 1. Cap nhat o kich thuoc n, m va mo ta kich ban
    let inputN = document.getElementById("input-n");
    let inputM = document.getElementById("input-m");
    let descEl = document.getElementById("scenario-description");
    if (inputN) {
        inputN.value = n;
        inputN.disabled = isLocked;
    }
    if (inputM) {
        inputM.value = m;
        inputM.disabled = isLocked;
    }
    if (descEl) {
        descEl.textContent = state.description || "";
    }

    // 2. Ve hang Resource, Available va Work hien tai
    let vecContainer = document.getElementById("vectors-panel");
    if (vecContainer) {
        let workVec = activeStepLog ? activeStepLog.workAfter : state.available;
        let html = '<div class="vector-grid">';

        // Resource[m]
        html = html + '<div class="vector-card"><div class="vector-title">Resource (Tổng)</div><div class="vector-cells">';
        for (let j = 0; j < m; j++) {
            html = html
                + '<div class="v-cell">'
                + '<label>' + state.resourceNames[j] + '</label>'
                + '<input type="number" min="0" class="mat-input vec-resource" data-j="' + j + '" value="' + state.resource[j] + '"' + disabledAttr + '>'
                + '</div>';
        }
        html = html + '</div></div>';

        // Available[m]
        html = html + '<div class="vector-card"><div class="vector-title">Available (Đang rảnh)</div><div class="vector-cells">';
        for (let j = 0; j < m; j++) {
            html = html
                + '<div class="v-cell">'
                + '<label>' + state.resourceNames[j] + '</label>'
                + '<input type="number" min="0" class="mat-input vec-available" data-j="' + j + '" value="' + state.available[j] + '"' + disabledAttr + '>'
                + '</div>';
        }
        html = html + '</div></div>';

        // Work[m] (chi doc)
        html = html + '<div class="vector-card vector-work"><div class="vector-title">Work (Đang kiểm tra)</div><div class="vector-cells">';
        for (let j = 0; j < m; j++) {
            html = html
                + '<div class="v-cell">'
                + '<label>' + state.resourceNames[j] + '</label>'
                + '<div class="v-readonly">' + workVec[j] + '</div>'
                + '</div>';
        }
        html = html + '</div></div>';

        html = html + '</div>';
        vecContainer.innerHTML = html;
    }

    // 3. Ve bang ma tran tong hop: Process | Allocation | Max | Need | Finish
    let tableContainer = document.getElementById("matrices-container");
    if (tableContainer) {
        let resHeaderCols = "";
        for (let j = 0; j < m; j++) {
            resHeaderCols = resHeaderCols + '<th>' + state.resourceNames[j] + '</th>';
        }

        let html = '<table class="matrix-table"><thead>'
            + '<tr>'
            + '<th rowspan="2">Tiến trình</th>'
            + '<th colspan="' + m + '" class="th-group th-alloc">Allocation (Đang giữ)</th>'
            + '<th colspan="' + m + '" class="th-group th-max">Max (Tối đa)</th>'
            + '<th colspan="' + m + '" class="th-group th-need">Need (Còn thiếu)</th>'
            + '<th rowspan="2">Finish</th>'
            + '</tr>'
            + '<tr>' + resHeaderCols + resHeaderCols + resHeaderCols + '</tr>'
            + '</thead><tbody>';

        for (let i = 0; i < n; i++) {
            let rowClass = "";
            let finishText = "False";
            let finishBadgeClass = "badge-wait";

            if (activeStepLog) {
                let isFinished = activeStepLog.finishState[i];
                if (isFinished === true) {
                    finishText = "True";
                    finishBadgeClass = "badge-safe";
                }
                if (activeStepLog.processId === i) {
                    rowClass = activeStepLog.status === "SELECTED" ? "row-selected" : "row-waiting";
                } else if (isFinished === true) {
                    rowClass = "row-done";
                }
            }

            html = html + '<tr class="' + rowClass + '">';
            html = html + '<td class="td-pid"><strong>' + state.processNames[i] + '</strong></td>';

            // Allocation cells
            for (let j = 0; j < m; j++) {
                html = html + '<td><input type="number" min="0" class="mat-input mat-alloc" data-i="' + i + '" data-j="' + j + '" value="' + state.allocation[i][j] + '"' + disabledAttr + '></td>';
            }

            // Max cells
            for (let j = 0; j < m; j++) {
                html = html + '<td><input type="number" min="0" class="mat-input mat-max" data-i="' + i + '" data-j="' + j + '" value="' + state.max[i][j] + '"' + disabledAttr + '></td>';
            }

            // Need cells (readonly)
            for (let j = 0; j < m; j++) {
                html = html + '<td class="td-need">' + state.need[i][j] + '</td>';
            }

            // Finish cell
            html = html + '<td><span class="badge ' + finishBadgeClass + '">' + finishText + '</span></td>';
            html = html + '</tr>';
        }

        html = html + '</tbody></table>';
        tableContainer.innerHTML = html;
    }

    // 4. Cap nhat khu vuc nhap Request (chon Process va cac o vector Request)
    renderRequestInputs(state, isLocked);
}

export function renderRequestInputs(state, isLocked) {
    let selectPid = document.getElementById("req-process-select");
    let vecInputs = document.getElementById("req-vector-inputs");
    let disabledAttr = isLocked ? " disabled" : "";

    if (selectPid) {
        let prevVal = parseInt(selectPid.value, 10);
        if (isNaN(prevVal) || prevVal < 0 || prevVal >= state.n) {
            prevVal = 0;
        }
        let optHtml = "";
        for (let i = 0; i < state.n; i++) {
            let sel = (i === prevVal) ? " selected" : "";
            optHtml = optHtml + '<option value="' + i + '"' + sel + '>' + state.processNames[i] + '</option>';
        }
        selectPid.innerHTML = optHtml;
        selectPid.disabled = isLocked;
    }

    if (vecInputs) {
        // Giu lai gia tri hien co neu cung so cot m
        let existingInputs = vecInputs.querySelectorAll(".req-input");
        let preserved = [];
        if (existingInputs.length === state.m) {
            for (let j = 0; j < state.m; j++) {
                preserved[j] = existingInputs[j].value;
            }
        }

        let html = "";
        for (let j = 0; j < state.m; j++) {
            let val = preserved.length === state.m ? preserved[j] : "0";
            html = html
                + '<div class="req-cell">'
                + '<label>' + state.resourceNames[j] + '</label>'
                + '<input type="number" min="0" class="mat-input req-input" data-j="' + j + '" value="' + val + '"' + disabledAttr + '>'
                + '</div>';
        }
        vecInputs.innerHTML = html;
    }
}

export function setRequestFormValues(processId, requestVector) {
    let selectPid = document.getElementById("req-process-select");
    if (selectPid) {
        selectPid.value = String(processId);
    }
    let inputs = document.querySelectorAll("#req-vector-inputs .req-input");
    for (let j = 0; j < inputs.length; j++) {
        if (j < requestVector.length) {
            inputs[j].value = String(requestVector[j]);
        }
    }
}

export function renderQuickRequests(quickRequests) {
    let container = document.getElementById("quick-requests-bar");
    if (!container) return;

    if (!quickRequests || quickRequests.length === 0) {
        container.innerHTML = '<span class="muted-text">Sử dụng nút sinh tự động hoặc nhập tay vector yêu cầu.</span>';
        return;
    }

    let html = '<span class="quick-label">Gợi ý thử nhanh:</span>';
    for (let i = 0; i < quickRequests.length; i++) {
        html = html + '<button type="button" class="btn btn-chip quick-req-btn" data-index="' + i + '">' + quickRequests[i].label + '</button>';
    }
    container.innerHTML = html;
}

export function renderStatusBanner(type, title, detail, safeSequence) {
    let banner = document.getElementById("sim-result-banner");
    if (!banner) return;

    if (!type) {
        banner.className = "result-banner hidden";
        banner.innerHTML = "";
        return;
    }

    let seqHtml = "";
    if (safeSequence && safeSequence.length > 0) {
        seqHtml = '<div class="safe-seq-box"><strong>Safe Sequence:</strong> ';
        for (let i = 0; i < safeSequence.length; i++) {
            seqHtml = seqHtml + '<span class="seq-pill">P' + safeSequence[i] + '</span>';
            if (i < safeSequence.length - 1) {
                seqHtml = seqHtml + '<span class="seq-arrow">&rarr;</span>';
            }
        }
        seqHtml = seqHtml + '</div>';
    }

    banner.className = "result-banner banner-" + type;
    banner.innerHTML = '<div class="banner-title">' + title + '</div>'
        + '<div class="banner-detail">' + detail + '</div>'
        + seqHtml;
}

export function renderNoBankerComparison(result) {
    let box = document.getElementById("no-banker-result");
    if (!box) return;

    if (!result) {
        box.className = "comparison-alert hidden";
        box.innerHTML = "";
        return;
    }

    let cls = result.isDeadlockOccurred ? "comparison-alert alert-danger" : "comparison-alert alert-info";
    let logsHtml = "<ul>";
    for (let i = 0; i < result.timelineLogs.length; i++) {
        logsHtml = logsHtml + "<li>" + result.timelineLogs[i] + "</li>";
    }
    logsHtml = logsHtml + "</ul>";

    box.className = cls;
    box.innerHTML = '<strong>Đối chiếu khi KHÔNG dùng Banker\'s Algorithm:</strong> ' + result.summary + logsHtml;
}

export function renderStepCounter(currentIndex, totalSteps) {
    let el = document.getElementById("step-counter");
    if (!el) return;
    if (totalSteps === 0) {
        el.textContent = "Bước: 0 / 0";
    } else {
        let displayIdx = currentIndex < 0 ? 0 : (currentIndex + 1);
        el.textContent = "Bước: " + displayIdx + " / " + totalSteps;
    }
}

export function renderBenchmarkTab(scenario, results) {
    let setupEl = document.getElementById("benchmark-setup-table");
    if (setupEl) {
        let st = scenario.baseState;
        let html = '<p class="muted-text">' + scenario.description + '</p>';
        html = html + '<table class="simple-table"><thead><tr><th>Tiến trình</th><th>Allocation</th><th>Max</th><th>Need</th></tr></thead><tbody>';
        for (let i = 0; i < st.n; i++) {
            html = html + '<tr><td><strong>P' + i + '</strong></td>'
                + '<td>' + formatVector(st.allocation[i], st.m) + '</td>'
                + '<td>' + formatVector(st.max[i], st.m) + '</td>'
                + '<td>' + formatVector(st.need[i], st.m) + '</td></tr>';
        }
        html = html + '</tbody></table>';
        setupEl.innerHTML = html;
    }

    let resultEl = document.getElementById("benchmark-results-area");
    if (!resultEl || !results) return;

    let html = '<table class="simple-table benchmark-table"><thead><tr>'
        + '<th>Chiến lược xử lý Deadlock</th>'
        + '<th>Duyệt ngay</th>'
        + '<th>Hoãn / Rollback</th>'
        + '<th>Tiến trình Deadlock</th>'
        + '<th>Tiến trình bị Hủy</th>'
        + '<th>Độ phức tạp</th>'
        + '<th>Hiệu suất tài nguyên</th>'
        + '</tr></thead><tbody>';

    for (let i = 0; i < results.length; i++) {
        let r = results[i];
        let dlCls = r.deadlockedProcesses > 0 ? ' class="cell-danger"' : ' class="cell-safe"';
        let killCls = r.killedProcesses > 0 ? ' class="cell-warn"' : '';
        html = html + '<tr>'
            + '<td><strong>' + r.strategyName + '</strong></td>'
            + '<td>' + r.grantedImmediate + ' / 2</td>'
            + '<td>' + r.delayedOrRollback + '</td>'
            + '<td' + dlCls + '>' + r.deadlockedProcesses + ' / 4</td>'
            + '<td' + killCls + '>' + r.killedProcesses + '</td>'
            + '<td><code>' + r.complexity + '</code></td>'
            + '<td>' + r.utilization + '</td>'
            + '</tr>';
    }
    html = html + '</tbody></table>';

    // Bieu do thanh ngang truc quan hoa dien bien tung chien luoc
    html = html + '<div class="benchmark-logs-grid">';
    for (let i = 0; i < results.length; i++) {
        let r = results[i];
        let cardCls = "bench-card";
        if (r.strategyId === "banker") cardCls = "bench-card bench-banker";
        if (r.deadlockedProcesses > 0) cardCls = "bench-card bench-deadlock";

        html = html + '<div class="' + cardCls + '"><h4>' + r.strategyName + '</h4><ul>';
        for (let k = 0; k < r.logs.length; k++) {
            html = html + '<li>' + r.logs[k] + '</li>';
        }
        html = html + '</ul></div>';
    }
    html = html + '</div>';

    resultEl.innerHTML = html;
}

export function renderTestSuiteTable(testCases, testOutcomes) {
    let container = document.getElementById("test-suite-body");
    let summaryEl = document.getElementById("test-summary-badge");
    if (!container) return;

    let passCount = 0;
    let runCount = 0;
    let html = "";

    for (let i = 0; i < testCases.length; i++) {
        let tc = testCases[i];
        let out = testOutcomes ? testOutcomes[i] : null;
        let statusBadge = '<span class="badge badge-wait">Chưa chạy</span>';
        let actualText = "—";

        if (out) {
            runCount = runCount + 1;
            actualText = out.actualSummary;
            if (out.passed === true) {
                passCount = passCount + 1;
                statusBadge = '<span class="badge badge-safe">PASS</span>';
            } else {
                statusBadge = '<span class="badge badge-danger">FAIL</span>';
            }
        }

        let canOpenInSim = (tc.actionType === "SAFETY_CHECK" || tc.actionType === "RESOURCE_REQUEST");
        let openBtn = canOpenInSim
            ? '<button type="button" class="btn btn-sm btn-outline open-sim-btn" data-index="' + i + '">Mở ở Tab 2</button>'
            : '<span class="muted-text">—</span>';

        html = html + '<tr>'
            + '<td><strong>' + tc.testId + '</strong></td>'
            + '<td>' + tc.group + '</td>'
            + '<td>' + tc.title + '</td>'
            + '<td><code>' + tc.expectedSummary + '</code></td>'
            + '<td>' + actualText + '</td>'
            + '<td>' + statusBadge + '</td>'
            + '<td class="td-actions">'
            + '<button type="button" class="btn btn-sm btn-primary run-one-test-btn" data-index="' + i + '">Chạy</button> '
            + openBtn
            + '</td>'
            + '</tr>';
    }

    container.innerHTML = html;

    if (summaryEl) {
        if (runCount === 0) {
            summaryEl.textContent = "Tổng số: " + testCases.length + " Test Cases (Chưa chạy)";
            summaryEl.className = "badge badge-wait";
        } else {
            summaryEl.textContent = "Kết quả: " + passCount + " / " + runCount + " PASS";
            summaryEl.className = (passCount === runCount) ? "badge badge-safe" : "badge badge-danger";
        }
    }
}

export function renderProjectInfoTab() {
    let teamContainer = document.getElementById("team-cards-grid");
    if (teamContainer) {
        let html = "";
        for (let i = 0; i < TEAM_MEMBERS.length; i++) {
            let mem = TEAM_MEMBERS[i];
            html = html + '<div class="card member-card">'
                + '<div class="member-badge">' + mem.id + '</div>'
                + '<h4>' + mem.name + '</h4>'
                + '<p class="member-role">' + mem.role + '</p>'
                + '<p class="member-files"><strong>File phụ trách:</strong> <code>' + mem.files + '</code></p>'
                + '<p>' + mem.tasks + '</p>'
                + '</div>';
        }
        teamContainer.innerHTML = html;
    }

    let roadContainer = document.getElementById("roadmap-table-body");
    if (roadContainer) {
        let html = "";
        for (let i = 0; i < ROADMAP_WEEKS.length; i++) {
            let item = ROADMAP_WEEKS[i];
            html = html + '<tr>'
                + '<td><strong>' + item.phase + '</strong></td>'
                + '<td>' + item.weeks + '</td>'
                + '<td>' + item.title + '</td>'
                + '<td>' + item.owner + '</td>'
                + '<td>' + item.deliverable + '</td>'
                + '</tr>';
        }
        roadContainer.innerHTML = html;
    }
}
