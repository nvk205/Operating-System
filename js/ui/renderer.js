/**
 * js/ui/renderer.js
 * Ve giao dien Tab 2 (compact 1 man hinh + highlight o thieu tai nguyen),
 * Tab 3 (bang dinh luong + bieu do), Tab 4 (Test Suite) va Tab 5.
 */

import { formatVector, formatSequence } from '../utils/helpers.js';
import { TEAM_MEMBERS, ROADMAP_WEEKS } from '../config.js';
import { drawContentionChart, drawScalabilityChart } from './charts.js';

export function renderSimulationWorkspace(state, activeStepLog, isLocked, isEditMode) {
    let n = state.n;
    let m = state.m;
    let disabledAttr = isLocked ? " disabled" : "";

    let inputN = document.getElementById("input-n");
    let inputM = document.getElementById("input-m");
    let descEl = document.getElementById("scenario-description");
    let editBtn = document.getElementById("btn-toggle-edit");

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
    if (editBtn) {
        editBtn.disabled = isLocked;
        if (isEditMode === true) {
            editBtn.textContent = "Xong chỉnh sửa";
            editBtn.classList.add("btn-primary");
            editBtn.classList.remove("btn-outline");
        } else {
            editBtn.textContent = "Sửa ma trận";
            editBtn.classList.add("btn-outline");
            editBtn.classList.remove("btn-primary");
        }
    }

    // 1. Cap nhat thanh giai thich buoc hien hanh ngay tren bang
    let stepFocusEl = document.getElementById("active-step-focus");
    if (stepFocusEl) {
        if (activeStepLog) {
            stepFocusEl.textContent = activeStepLog.shortSummary;
            stepFocusEl.className = activeStepLog.status === "SELECTED"
                ? "step-focus-text focus-safe"
                : "step-focus-text focus-warn";
        } else {
            stepFocusEl.textContent = "Sẵn sàng: Bấm 'Kiểm tra an toàn' hoặc 'Gửi yêu cầu' để quan sát từng bước.";
            stepFocusEl.className = "step-focus-text";
        }
    }

    // 2. Ve hang Resource, Available va Work dang bang ngang sieu gon
    let vecContainer = document.getElementById("vectors-panel");
    if (vecContainer) {
        let workVec = activeStepLog ? activeStepLog.workAfter : state.available;
        let shortageCols = (activeStepLog && activeStepLog.shortageCols) ? activeStepLog.shortageCols : [];

        let html = '<div class="vector-strip">';

        // Resource[m]
        html = html + '<div class="v-box"><span class="v-label">Resource (Tổng):</span><div class="v-items">';
        for (let j = 0; j < m; j++) {
            if (isEditMode === true && isLocked === false) {
                html = html + '<span class="v-tag">' + state.resourceNames[j] + ' <input type="number" min="0" class="mat-input-sm vec-resource" data-j="' + j + '" value="' + state.resource[j] + '"></span>';
            } else {
                html = html + '<span class="v-tag">' + state.resourceNames[j] + ': <strong>' + state.resource[j] + '</strong></span>';
            }
        }
        html = html + '</div></div>';

        // Available[m]
        html = html + '<div class="v-box"><span class="v-label">Available (Rảnh):</span><div class="v-items">';
        for (let j = 0; j < m; j++) {
            if (isEditMode === true && isLocked === false) {
                html = html + '<span class="v-tag">' + state.resourceNames[j] + ' <input type="number" min="0" class="mat-input-sm vec-available" data-j="' + j + '" value="' + state.available[j] + '"></span>';
            } else {
                html = html + '<span class="v-tag">' + state.resourceNames[j] + ': <strong>' + state.available[j] + '</strong></span>';
            }
        }
        html = html + '</div></div>';

        // Work[m] (highlight do o thieu neu dang WAITING)
        html = html + '<div class="v-box v-box-work"><span class="v-label">Work (Đang xét):</span><div class="v-items">';
        for (let j = 0; j < m; j++) {
            let isShort = false;
            for (let s = 0; s < shortageCols.length; s++) {
                if (shortageCols[s] === j) {
                    isShort = true;
                    break;
                }
            }
            let shortCls = isShort ? " v-tag-shortage" : "";
            html = html + '<span class="v-tag' + shortCls + '">' + state.resourceNames[j] + ': <strong>' + workVec[j] + '</strong></span>';
        }
        html = html + '</div></div>';

        html = html + '</div>';
        vecContainer.innerHTML = html;
    }

    // 3. Ve bang ma tran chinh (che do xem gon hoac che do sua input)
    let tableContainer = document.getElementById("matrices-container");
    if (tableContainer) {
        let resHeaderCols = "";
        for (let j = 0; j < m; j++) {
            resHeaderCols = resHeaderCols + '<th>' + state.resourceNames[j] + '</th>';
        }

        let html = '<table class="matrix-table"><thead>'
            + '<tr>'
            + '<th rowspan="2">Tiến trình</th>'
            + '<th colspan="' + m + '" class="th-group th-alloc">Allocation (Giữ)</th>'
            + '<th colspan="' + m + '" class="th-group th-max">Max (Tối đa)</th>'
            + '<th colspan="' + m + '" class="th-group th-need">Need (Còn thiếu)</th>'
            + '<th rowspan="2">Finish</th>'
            + '</tr>'
            + '<tr>' + resHeaderCols + resHeaderCols + resHeaderCols + '</tr>'
            + '</thead><tbody>';

        let shortageCols = (activeStepLog && activeStepLog.shortageCols) ? activeStepLog.shortageCols : [];

        for (let i = 0; i < n; i++) {
            let rowClass = "";
            let finishText = "False";
            let finishBadgeClass = "badge-wait";
            let isCurrentRow = false;

            if (activeStepLog) {
                let isFinished = activeStepLog.finishState[i];
                if (isFinished === true) {
                    finishText = "True";
                    finishBadgeClass = "badge-safe";
                }
                if (activeStepLog.processId === i) {
                    isCurrentRow = true;
                    rowClass = activeStepLog.status === "SELECTED" ? "row-selected" : "row-waiting";
                } else if (isFinished === true) {
                    rowClass = "row-done";
                }
            }

            html = html + '<tr class="' + rowClass + '">';
            html = html + '<td class="td-pid"><strong>' + state.processNames[i] + '</strong></td>';

            // Allocation
            for (let j = 0; j < m; j++) {
                if (isEditMode === true && isLocked === false) {
                    html = html + '<td><input type="number" min="0" class="mat-input-sm mat-alloc" data-i="' + i + '" data-j="' + j + '" value="' + state.allocation[i][j] + '"></td>';
                } else {
                    html = html + '<td>' + state.allocation[i][j] + '</td>';
                }
            }

            // Max
            for (let j = 0; j < m; j++) {
                if (isEditMode === true && isLocked === false) {
                    html = html + '<td><input type="number" min="0" class="mat-input-sm mat-max" data-i="' + i + '" data-j="' + j + '" value="' + state.max[i][j] + '"></td>';
                } else {
                    html = html + '<td>' + state.max[i][j] + '</td>';
                }
            }

            // Need (to do dung o thieu tai nguyen khi dang xet dong nay)
            for (let j = 0; j < m; j++) {
                let isShortCell = false;
                if (isCurrentRow === true) {
                    for (let s = 0; s < shortageCols.length; s++) {
                        if (shortageCols[s] === j) {
                            isShortCell = true;
                            break;
                        }
                    }
                }
                let cellCls = isShortCell ? "td-need cell-shortage" : "td-need";
                html = html + '<td class="' + cellCls + '">' + state.need[i][j] + '</td>';
            }

            html = html + '<td><span class="badge ' + finishBadgeClass + '">' + finishText + '</span></td>';
            html = html + '</tr>';
        }

        html = html + '</tbody></table>';
        tableContainer.innerHTML = html;
    }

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
                + '<input type="number" min="0" class="mat-input-sm req-input" data-j="' + j + '" value="' + val + '"' + disabledAttr + '>'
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
        container.innerHTML = '<span class="muted-text">Dùng nút sinh tự động hoặc nhập trực tiếp vector Request.</span>';
        return;
    }

    let html = '<span class="quick-label">Gợi ý nhanh:</span>';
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
        el.textContent = "0 / 0";
    } else {
        let displayIdx = currentIndex < 0 ? 0 : (currentIndex + 1);
        el.textContent = displayIdx + " / " + totalSteps;
    }
}

export function renderBenchmarkResults(contentionRows, scalabilityRows, selectedMetric) {
    let tableEl = document.getElementById("benchmark-contention-table");
    if (tableEl && contentionRows) {
        let html = '<table class="simple-table"><thead><tr>'
            + '<th>Mức tải</th>'
            + '<th>Chiến lược xử lý Deadlock</th>'
            + '<th>Duyệt ngay (%)</th>'
            + '<th>Tỷ lệ Deadlock (%)</th>'
            + '<th>Hiệu suất Tài nguyên (%)</th>'
            + '<th>TB Tiến trình bị Hủy</th>'
            + '<th>TB Phép so sánh / Req</th>'
            + '</tr></thead><tbody>';

        for (let i = 0; i < contentionRows.length; i++) {
            let r = contentionRows[i];
            let dlCls = r.deadlockRate > 0 ? ' class="cell-danger"' : ' class="cell-safe"';
            let killCls = r.avgKillsPerTrial > 0 ? ' class="cell-warn"' : '';
            let rowBg = r.strategyId === "banker" ? ' style="background:#f0fdf4;"' : '';

            html = html + '<tr' + rowBg + '>'
                + '<td>' + r.levelLabel + '</td>'
                + '<td><strong>' + r.strategyName + '</strong></td>'
                + '<td>' + r.acceptanceRate + '%</td>'
                + '<td' + dlCls + '>' + r.deadlockRate + '%</td>'
                + '<td><strong>' + r.utilizationRate + '%</strong></td>'
                + '<td' + killCls + '>' + r.avgKillsPerTrial + '</td>'
                + '<td><code>' + r.avgOpsPerRequest + '</code></td>'
                + '</tr>';
        }
        html = html + '</tbody></table>';
        tableEl.innerHTML = html;
    }

    let scaleEl = document.getElementById("benchmark-scalability-table");
    if (scaleEl && scalabilityRows) {
        let html = '<table class="simple-table"><thead><tr>'
            + '<th>Quy mô n</th>'
            + '<th>Banker Ops/Req</th>'
            + '<th>Detection Ops/Req</th>'
            + '<th>Naive/Prev Ops/Req</th>'
            + '<th>Banker (µs)</th>'
            + '<th>Detection (µs)</th>'
            + '<th>Naive/Prev (µs)</th>'
            + '</tr></thead><tbody>';

        for (let i = 0; i < scalabilityRows.length; i++) {
            let s = scalabilityRows[i];
            html = html + '<tr>'
                + '<td><strong>n = ' + s.n + '</strong> (m=' + s.m + ')</td>'
                + '<td><code>' + s.bankerOps + '</code></td>'
                + '<td><code>' + s.detectionOps + '</code></td>'
                + '<td><code>' + s.directOps + '</code></td>'
                + '<td>' + s.bankerMicros + ' µs</td>'
                + '<td>' + s.detectionMicros + ' µs</td>'
                + '<td>' + s.directMicros + ' µs</td>'
                + '</tr>';
        }
        html = html + '</tbody></table>';
        scaleEl.innerHTML = html;
    }

    let unit = "%";
    if (selectedMetric === "avgOpsPerRequest") unit = "";
    if (selectedMetric === "avgKillsPerTrial") unit = "";

    drawContentionChart("chart-contention", contentionRows, selectedMetric || "utilizationRate", unit);
    drawScalabilityChart("chart-scalability", scalabilityRows);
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
