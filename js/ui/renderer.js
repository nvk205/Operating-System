/**
 * js/ui/renderer.js
 * Ve giao dien Tab 2 (compact 1 man hinh + highlight o thieu tai nguyen),
 * Tab 3 (bang dinh luong + bieu do), Tab 4 (Test Suite) va Tab 5.
 */

import { appState } from '../state.js';
import { formatVector, formatSequence } from '../utils/helpers.js';
import { TEAM_MEMBERS, ROADMAP_WEEKS } from '../config.js';
import { drawContentionChart, drawScalabilityChart } from './charts.js';
import { renderResourceAllocationGraph } from './rag_svg.js';

export function renderSimulationWorkspace(state, activeStepLog, isLocked, isEditMode, liveContext) {
    let n = state.n;
    let m = state.m;
    let isLive = (liveContext !== undefined && liveContext !== null);
    let schedulerState = isLive ? liveContext.schedulerState : null;
    let lastTickSummary = isLive ? liveContext.lastTickSummary : null;
    let domainMeta = state.domainMeta || {
        domainLabel: "Hệ điều hành (OS Kernel)",
        resourceUnit: "đơn vị tài nguyên",
        processActionVerb: "cấp phát",
        poolLabel: "kho tài nguyên",
        entityLabel: "Tiến trình"
    };

    let inputN = document.getElementById("input-n");
    let inputM = document.getElementById("input-m");
    let descEl = document.getElementById("scenario-description");
    let editBtn = document.getElementById("btn-toggle-edit");
    let domainBadgeEl = document.getElementById("domain-badge-pill");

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
    if (domainBadgeEl) {
        domainBadgeEl.textContent = domainMeta.domainLabel;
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

    // 1. Cap nhat thanh giai thich buoc hien hanh ngay tren bang (che do Step)
    let stepFocusEl = document.getElementById("active-step-focus");
    if (stepFocusEl && isLive === false) {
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

    // 2. Ve hang Resource, Available va Work / Allocated dang bang ngang sieu gon
    let vecContainer = document.getElementById("vectors-panel");
    if (vecContainer) {
        let workVec = activeStepLog ? activeStepLog.workAfter : state.available;
        let shortageCols = (activeStepLog && activeStepLog.shortageCols) ? activeStepLog.shortageCols : [];

        let html = '<div class="vector-strip">';

        // Resource[m]
        html = html + '<div class="v-box"><span class="v-label">Resource (Tổng):</span><div class="v-items">';
        for (let j = 0; j < m; j++) {
            if (isEditMode === true && isLocked === false && isLive === false) {
                html = html + '<span class="v-tag">' + state.resourceNames[j] + ' <input type="number" min="0" class="mat-input-sm vec-resource" data-j="' + j + '" value="' + state.resource[j] + '"></span>';
            } else {
                html = html + '<span class="v-tag">' + state.resourceNames[j] + ': <strong>' + state.resource[j] + '</strong></span>';
            }
        }
        html = html + '</div></div>';

        // Available[m]
        let availTitle = isLive ? ("Available (" + domainMeta.poolLabel + "):") : "Available (Rảnh):";
        html = html + '<div class="v-box"><span class="v-label">' + availTitle + '</span><div class="v-items">';
        for (let j = 0; j < m; j++) {
            if (isEditMode === true && isLocked === false && isLive === false) {
                html = html + '<span class="v-tag">' + state.resourceNames[j] + ' <input type="number" min="0" class="mat-input-sm vec-available" data-j="' + j + '" value="' + state.available[j] + '"></span>';
            } else {
                html = html + '<span class="v-tag">' + state.resourceNames[j] + ': <strong>' + state.available[j] + '</strong></span>';
            }
        }
        html = html + '</div></div>';

        // Box thu 3: Work (Step mode) hoac Dang dung / Allocated (Live mode)
        if (isLive) {
            html = html + '<div class="v-box v-box-work"><span class="v-label">Đang ' + domainMeta.processActionVerb + ' (Allocated):</span><div class="v-items">';
            for (let j = 0; j < m; j++) {
                let used = state.resource[j] - state.available[j];
                html = html + '<span class="v-tag">' + state.resourceNames[j] + ': <strong>' + used + '</strong></span>';
            }
            html = html + '</div></div>';
        } else {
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
        }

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

        let statusColTitle = isLive ? "Trạng thái" : "Finish";
        let entityTitle = isLive ? domainMeta.entityLabel : "Tiến trình";

        let html = '<table class="matrix-table"><thead>'
            + '<tr>'
            + '<th rowspan="2">' + entityTitle + '</th>'
            + '<th colspan="' + m + '" class="th-group th-alloc">Allocation (Giữ)</th>'
            + '<th colspan="' + m + '" class="th-group th-max">Max (Tối đa)</th>'
            + '<th colspan="' + m + '" class="th-group th-need">Need (Còn thiếu)</th>'
            + '<th rowspan="2">' + statusColTitle + '</th>'
            + '</tr>'
            + '<tr>' + resHeaderCols + resHeaderCols + resHeaderCols + '</tr>'
            + '</thead><tbody>';

        let shortageCols = (activeStepLog && activeStepLog.shortageCols) ? activeStepLog.shortageCols : [];

        for (let i = 0; i < n; i++) {
            let rowClass = "";
            let finishText = "False";
            let finishBadgeClass = "badge-wait";
            let isCurrentRow = false;

            if (isLive && schedulerState) {
                let inQueue = false;
                for (let q = 0; q < schedulerState.waitingQueue.length; q++) {
                    if (schedulerState.waitingQueue[q].processId === i) {
                        inQueue = true;
                        break;
                    }
                }

                if (schedulerState.completed[i] === true) {
                    finishText = "Hoàn thành";
                    finishBadgeClass = "badge-safe";
                    rowClass = "row-done";
                } else if (inQueue === true) {
                    if (schedulerState.isDeadlocked === true) {
                        finishText = "Deadlock";
                        finishBadgeClass = "badge-danger";
                        rowClass = "row-deadlocked";
                    } else {
                        finishText = "Đang chờ";
                        finishBadgeClass = "badge-wait";
                        rowClass = "row-waiting";
                    }
                } else {
                    finishText = "Sẵn sàng";
                    finishBadgeClass = "badge-wait";
                }

                if (lastTickSummary && lastTickSummary.processId === i) {
                    if (lastTickSummary.outcome === "GRANTED" || lastTickSummary.outcome === "COMPLETED") {
                        rowClass = "row-selected";
                    } else if (schedulerState.isDeadlocked === false) {
                        rowClass = "row-waiting";
                    }
                }
            } else if (activeStepLog) {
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
                if (isEditMode === true && isLocked === false && isLive === false) {
                    html = html + '<td><input type="number" min="0" class="mat-input-sm mat-alloc" data-i="' + i + '" data-j="' + j + '" value="' + state.allocation[i][j] + '"></td>';
                } else {
                    html = html + '<td>' + state.allocation[i][j] + '</td>';
                }
            }

            // Max
            for (let j = 0; j < m; j++) {
                if (isEditMode === true && isLocked === false && isLive === false) {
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
    renderDomainView(state, schedulerState);
    renderRagForCurrentState(state, activeStepLog, liveContext);
    if (isLive === false) {
        renderFloatingControlDock(null);
    }
}

export function renderSimulationViewModeUI(simViewMode) {
    let mode = simViewMode || "matrix";
    let stage = document.getElementById("sim-visual-stage");
    let matBox = document.getElementById("matrices-container");
    let ragCard = document.getElementById("rag-container-card");
    let btnMat = document.getElementById("btn-view-matrix");
    let btnRag = document.getElementById("btn-view-rag");
    let btnSplit = document.getElementById("btn-view-split");

    if (btnMat) btnMat.classList.toggle("active", mode === "matrix");
    if (btnRag) btnRag.classList.toggle("active", mode === "rag");
    if (btnSplit) btnSplit.classList.toggle("active", mode === "split");

    if (stage) {
        stage.classList.remove("mode-matrix", "mode-rag", "mode-split");
        stage.classList.add("mode-" + mode);
    }
    if (matBox) matBox.classList.toggle("hidden", mode === "rag");
    if (ragCard) ragCard.classList.toggle("hidden", mode === "matrix");
}

export function renderRagForCurrentState(state, activeStepLog, liveContext) {
    if (!state) return;

    let showClaim = (appState.showClaimEdges === true);
    let chkClaim = document.getElementById("chk-show-claim-edges");
    if (chkClaim) {
        chkClaim.checked = showClaim;
    }

    let noteEl = document.getElementById("rag-status-note");
    let targetState = state;
    let options = {
        activeStepLog: activeStepLog || null,
        waitingQueue: [],
        isDeadlocked: false,
        deadlockedProcesses: [],
        showClaimEdges: showClaim,
        completedFlags: null
    };

    if (liveContext && liveContext.schedulerState) {
        let sched = liveContext.schedulerState;
        let dlProcs = [];
        if (sched.isDeadlocked === true) {
            for (let i = 0; i < state.n; i++) {
                if (sched.completed[i] === false) {
                    dlProcs.push(i);
                }
            }
        }
        options.activeStepLog = null;
        options.waitingQueue = sched.waitingQueue || [];
        options.isDeadlocked = (sched.isDeadlocked === true);
        options.deadlockedProcesses = dlProcs;
        options.completedFlags = sched.completed;
        if (noteEl) {
            noteEl.textContent = options.isDeadlocked ? "(CẢNH BÁO: Chu trình Deadlock!)" : "";
        }
    } else if (appState.lastNoBankerResult && appState.lastNoBankerResult.isDeadlockOccurred === true) {
        let nb = appState.lastNoBankerResult;
        targetState = nb.simulatedState || state;
        options.activeStepLog = null;
        options.waitingQueue = nb.deadlockWaitingQueue || [];
        options.isDeadlocked = true;
        options.deadlockedProcesses = nb.deadlockedProcesses || [];
        if (noteEl) {
            noteEl.textContent = "(Mô phỏng KHÔNG có Banker: Deadlock!)";
        }
    } else {
        if (noteEl) {
            noteEl.textContent = "";
        }
    }

    renderResourceAllocationGraph("rag-svg-host", targetState, options);
}

export function renderDomainView(state, schedulerState) {
    let container = document.getElementById("domain-view-panel");
    if (!container || !state) return;

    let meta = state.domainMeta || {
        domainLabel: "Hệ điều hành (OS Kernel)",
        resourceUnit: "đơn vị tài nguyên",
        processActionVerb: "cấp phát",
        poolLabel: "kho tài nguyên",
        entityLabel: "Tiến trình"
    };

    let n = state.n;
    let m = state.m;

    let resBarsHtml = "";
    for (let j = 0; j < m; j++) {
        let total = state.resource[j];
        let avail = state.available[j];
        let used = total - avail;
        if (used < 0) used = 0;
        let pct = total > 0 ? Math.round((used / total) * 100) : 0;
        if (pct > 100) pct = 100;

        let fillCls = "progress-fill";
        if (pct >= 90) fillCls = fillCls + " fill-res-full";
        else if (pct >= 70) fillCls = fillCls + " fill-res-high";

        resBarsHtml = resBarsHtml
            + '<div class="progress-row">'
            + '<div class="progress-row-top">'
            + '<span><strong>' + state.resourceNames[j] + '</strong></span>'
            + '<span>' + used + ' / ' + total + ' (' + pct + '%)</span>'
            + '</div>'
            + '<div class="progress-track"><div class="' + fillCls + '" style="width:' + pct + '%;"></div></div>'
            + '</div>';
    }

    let procBarsHtml = "";
    for (let i = 0; i < n; i++) {
        let sumAlloc = 0;
        let sumMax = 0;
        for (let j = 0; j < m; j++) {
            sumAlloc = sumAlloc + state.allocation[i][j];
            sumMax = sumMax + state.max[i][j];
        }

        let isDone = (schedulerState && schedulerState.completed && schedulerState.completed[i] === true);
        let pct = sumMax > 0 ? Math.round((sumAlloc / sumMax) * 100) : 100;
        if (pct > 100) pct = 100;
        if (isDone) pct = 100;

        let rightText = isDone
            ? "100% — Đã hoàn thành"
            : (sumAlloc + " / " + sumMax + " (" + pct + "%)");
        let fillCls = isDone ? "progress-fill fill-proc-done" : "progress-fill";

        procBarsHtml = procBarsHtml
            + '<div class="progress-row">'
            + '<div class="progress-row-top">'
            + '<span><strong>' + state.processNames[i] + '</strong></span>'
            + '<span>' + rightText + '</span>'
            + '</div>'
            + '<div class="progress-track"><div class="' + fillCls + '" style="width:' + pct + '%;"></div></div>'
            + '</div>';
    }

    container.innerHTML = ''
        + '<div class="domain-view-header">'
        + '<h3>Góc nhìn Ứng dụng thực tế: ' + meta.domainLabel + '</h3>'
        + '<span class="domain-view-sub">Đơn vị: ' + meta.resourceUnit + ' &bull; Thao tác: ' + meta.processActionVerb + '</span>'
        + '</div>'
        + '<div class="domain-view-grid">'
        + '<div class="domain-col-box">'
        + '<div class="domain-col-title">Mức sử dụng ' + meta.poolLabel + ' (Đang dùng / Tổng Resource)</div>'
        + '<div class="domain-progress-list">' + resBarsHtml + '</div>'
        + '</div>'
        + '<div class="domain-col-box">'
        + '<div class="domain-col-title">Mức độ hoàn thành theo ' + meta.entityLabel + ' (Allocation / Max)</div>'
        + '<div class="domain-progress-list">' + procBarsHtml + '</div>'
        + '</div>'
        + '</div>';
}

export function renderWaitingQueuePanel(state, schedulerState, useBanker) {
    let modeBadge = document.getElementById("queue-mode-badge");
    let completedEl = document.getElementById("completed-processes-list");
    let queueEl = document.getElementById("waiting-queue-list");
    if (!state || !schedulerState) return;

    if (modeBadge) {
        if (useBanker) {
            modeBadge.textContent = "Banker ON (An toàn)";
            modeBadge.className = "badge badge-safe";
        } else {
            modeBadge.textContent = "Banker OFF (Naive)";
            modeBadge.className = "badge badge-danger";
        }
    }

    if (completedEl) {
        let doneHtml = '<span class="quick-label">Đã hoàn thành:</span>';
        let doneCount = 0;
        for (let i = 0; i < state.n; i++) {
            if (schedulerState.completed[i] === true) {
                doneHtml = doneHtml + '<span class="completed-pill">' + state.processNames[i] + ' &#10003;</span>';
                doneCount = doneCount + 1;
            }
        }
        if (doneCount === 0) {
            doneHtml = doneHtml + '<span class="muted-text">Chưa có</span>';
        }
        completedEl.innerHTML = doneHtml;
    }

    if (queueEl) {
        let q = schedulerState.waitingQueue;
        if (!q || q.length === 0) {
            let emptyMsg = schedulerState.allCompleted
                ? "Tất cả tiến trình đã hoàn thành và trả đủ tài nguyên."
                : "Hàng đợi chờ đang trống. Chưa có tiến trình nào bị chặn.";
            queueEl.innerHTML = '<div class="queue-empty">' + emptyMsg + '</div>';
            return;
        }

        let html = "";
        let dlCls = schedulerState.isDeadlocked ? " queue-card-deadlock" : "";
        for (let i = 0; i < q.length; i++) {
            let item = q[i];
            let pName = state.processNames[item.processId] || ("P" + item.processId);
            let allocStr = formatVector(state.allocation[item.processId], state.m);
            let reqStr = formatVector(item.requestVector, state.m);

            html = html
                + '<div class="queue-card' + dlCls + '">'
                + '<div class="queue-card-top">'
                + '<strong>' + pName + ' (P' + item.processId + ')</strong>'
                + '<span class="queue-wait-badge">Đã chờ: ' + item.waitedTicks + ' tick</span>'
                + '</div>'
                + '<div class="queue-card-meta">Đang giữ Alloc: ' + allocStr + ' &bull; Đang chờ Req: ' + reqStr + '</div>'
                + '<div class="queue-card-reason">Lý do: ' + item.reason + '</div>'
                + '</div>';
        }
        queueEl.innerHTML = html;
    }
}

export function renderLiveSchedulerControls(state, schedulerState, useBanker, isLiveRunning, lastTickSummary) {
    let tickEl = document.getElementById("live-tick-counter");
    let doneEl = document.getElementById("live-completed-pill");
    let waitEl = document.getElementById("live-waiting-pill");
    let focusEl = document.getElementById("live-tick-focus");
    let autoBtn = document.getElementById("btn-live-auto-tick");
    let nextBtn = document.getElementById("btn-live-next-tick");
    let chkBanker = document.getElementById("chk-live-banker");
    let lblBanker = document.getElementById("lbl-live-banker");

    let completedCount = 0;
    for (let i = 0; i < state.n; i++) {
        if (schedulerState.completed[i] === true) {
            completedCount = completedCount + 1;
        }
    }

    if (tickEl) tickEl.textContent = "Tick: " + schedulerState.tick;
    if (doneEl) doneEl.textContent = "Xong: " + completedCount + "/" + state.n;
    if (waitEl) waitEl.textContent = "Chờ: " + schedulerState.waitingQueue.length;

    if (chkBanker) {
        chkBanker.checked = useBanker;
        let pill = chkBanker.parentElement;
        if (pill) {
            if (useBanker) {
                pill.classList.remove("naive-on");
            } else {
                pill.classList.add("naive-on");
            }
        }
    }
    if (lblBanker) {
        lblBanker.textContent = useBanker ? "Bật Banker" : "Tắt Banker (Naive)";
    }

    let isFinished = (schedulerState.isDeadlocked === true || schedulerState.allCompleted === true);
    if (nextBtn) {
        nextBtn.disabled = isFinished;
    }
    if (autoBtn) {
        autoBtn.disabled = isFinished;
        if (isLiveRunning === true) {
            autoBtn.textContent = "Pause Auto";
            autoBtn.className = "btn btn-sm btn-warning";
        } else {
            autoBtn.textContent = "Auto Tick (Play)";
            autoBtn.className = "btn btn-sm btn-safe";
        }
    }

    if (focusEl) {
        if (lastTickSummary) {
            focusEl.textContent = "Tick #" + lastTickSummary.tick + ": " + lastTickSummary.explanation;
            focusEl.className = (lastTickSummary.statusType === "success")
                ? "step-focus-text focus-safe"
                : "step-focus-text focus-warn";
        } else {
            focusEl.textContent = "Sẵn sàng chạy Live Scheduler theo nhịp Tick.";
            focusEl.className = "step-focus-text";
        }
    }

    renderFloatingControlDock(lastTickSummary);
}

export function renderFloatingDockVisibility() {
    let isSimTab = (appState.activeTab === "tab-simulation");
    let isEnabled = (appState.isFloatingControls === true);
    let shouldShow = isSimTab && isEnabled;

    let dockEl = document.getElementById("floating-control-dock");
    let mainEl = document.getElementById("main-container");
    let toggleBtn = document.getElementById("btn-toggle-floating-dock");
    let collapseBtn = document.getElementById("btn-dock-collapse");

    if (dockEl) {
        dockEl.classList.toggle("hidden", !shouldShow);
        dockEl.classList.toggle("collapsed", appState.isFloatingCollapsed === true);
    }
    if (mainEl) {
        mainEl.classList.toggle("has-floating-dock", shouldShow);
    }
    if (toggleBtn) {
        toggleBtn.classList.toggle("active", isEnabled);
        toggleBtn.setAttribute("aria-pressed", isEnabled ? "true" : "false");
        toggleBtn.textContent = isEnabled ? "📌 Bảng điều khiển nổi: BẬT" : "📌 Bảng điều khiển nổi: TẮT";
    }
    if (collapseBtn) {
        collapseBtn.textContent = (appState.isFloatingCollapsed === true) ? "Mở rộng" : "Thu gọn";
    }
}

export function renderFloatingControlDock(liveLastTickSummary) {
    renderFloatingDockVisibility();

    let isLive = (appState.simMode === "live");
    let stepGroup = document.getElementById("dock-step-controls");
    let liveGroup = document.getElementById("dock-live-controls");
    if (stepGroup) stepGroup.classList.toggle("hidden", isLive);
    if (liveGroup) liveGroup.classList.toggle("hidden", !isLive);

    let dockSpeed = document.getElementById("dock-speed-slider");
    let dockSpeedLbl = document.getElementById("dock-speed-label");
    if (dockSpeed) dockSpeed.value = String(appState.speedMs);
    if (dockSpeedLbl) dockSpeedLbl.textContent = appState.speedMs + "ms";

    let st = appState.currentSystemState;
    if (!st) return;

    let vecLabelEl = document.getElementById("dock-vector-label");
    let vecStripEl = document.getElementById("dock-vector-strip");
    let safeSeqEl = document.getElementById("dock-safe-seq");

    if (!isLive) {
        let total = appState.currentStepLogs ? appState.currentStepLogs.length : 0;
        let idx = appState.currentStepIndex;
        let activeLog = (idx >= 0 && idx < total) ? appState.currentStepLogs[idx] : null;

        let counterEl = document.getElementById("dock-step-counter");
        if (counterEl) {
            counterEl.textContent = total === 0 ? "0 / 0" : ((idx < 0 ? 0 : idx + 1) + " / " + total);
        }

        let playBtn = document.getElementById("btn-dock-play-pause");
        if (playBtn) {
            if (appState.isAnimating === true) {
                playBtn.textContent = "Pause";
                playBtn.className = "btn btn-sm btn-warning";
            } else {
                playBtn.textContent = "Play";
                playBtn.className = "btn btn-sm btn-primary";
            }
        }

        let sumEl = document.getElementById("dock-step-summary");
        if (sumEl) {
            if (activeLog) {
                sumEl.textContent = activeLog.shortSummary;
                sumEl.className = activeLog.status === "SELECTED"
                    ? "dock-summary-text focus-safe"
                    : "dock-summary-text focus-warn";
            } else {
                sumEl.textContent = "Sẵn sàng: Bấm 'Kiểm tra an toàn' hoặc 'Gửi yêu cầu' để xem từng bước.";
                sumEl.className = "dock-summary-text";
            }
        }

        if (vecLabelEl) {
            vecLabelEl.textContent = activeLog ? "Work hiện tại:" : "Work ban đầu (Available):";
        }

        if (vecStripEl) {
            let html = "";
            if (activeLog && activeLog.workAfter && activeLog.workBefore) {
                let sCols = activeLog.shortageCols || [];
                for (let j = 0; j < st.m; j++) {
                    let val = activeLog.workAfter[j];
                    let prevVal = activeLog.workBefore[j];
                    let delta = val - prevVal;
                    let isShort = false;
                    for (let s = 0; s < sCols.length; s++) {
                        if (sCols[s] === j) {
                            isShort = true;
                            break;
                        }
                    }

                    if (activeLog.status === "SELECTED" && delta > 0) {
                        html = html + '<span class="dock-vec-chip dock-chip-pulse">'
                            + st.resourceNames[j] + ': <strong>' + val + '</strong>'
                            + ' <span class="dock-delta-plus">(+' + delta + ')</span></span>';
                    } else if (activeLog.status === "WAITING" && isShort) {
                        let needVal = activeLog.needVector ? activeLog.needVector[j] : "?";
                        html = html + '<span class="dock-vec-chip dock-chip-shortage">'
                            + st.resourceNames[j] + ': <strong>' + val + '</strong>'
                            + '<span class="dock-shortage-note">Thiếu (cần ' + needVal + ' &gt; ' + prevVal + ')</span></span>';
                    } else {
                        html = html + '<span class="dock-vec-chip">'
                            + st.resourceNames[j] + ': <strong>' + val + '</strong></span>';
                    }
                }
            } else {
                for (let j = 0; j < st.m; j++) {
                    html = html + '<span class="dock-vec-chip">'
                        + st.resourceNames[j] + ': <strong>' + st.available[j] + '</strong></span>';
                }
            }
            vecStripEl.innerHTML = html;
        }

        if (safeSeqEl) {
            let partialSeq = [];
            if (total > 0 && idx >= 0) {
                let limit = idx >= total ? total - 1 : idx;
                for (let k = 0; k <= limit; k++) {
                    if (appState.currentStepLogs[k].status === "SELECTED") {
                        partialSeq.push(appState.currentStepLogs[k].processId);
                    }
                }
            }
            if (partialSeq.length > 0) {
                let seqHtml = '<span>Safe Sequence:</span> ';
                for (let p = 0; p < partialSeq.length; p++) {
                    seqHtml = seqHtml + '<span class="dock-seq-pill">P' + partialSeq[p] + '</span>';
                    if (p < partialSeq.length - 1) {
                        seqHtml = seqHtml + '<span class="dock-seq-arrow">&rarr;</span>';
                    }
                }
                safeSeqEl.innerHTML = seqHtml;
            } else {
                safeSeqEl.innerHTML = '<span style="color:#94a3b8;">Safe Sequence tạm tính: Chưa có</span>';
            }
        }
    } else {
        let sched = appState.schedulerState;
        if (!sched) return;

        let summary = liveLastTickSummary;
        if (!summary && sched.tickLogs && sched.tickLogs.length > 0) {
            summary = sched.tickLogs[sched.tickLogs.length - 1];
        }

        let tickPill = document.getElementById("dock-live-tick-pill");
        let queuePill = document.getElementById("dock-live-queue-pill");
        let bankerBadge = document.getElementById("dock-live-banker-badge");
        let liveNextBtn = document.getElementById("btn-dock-live-next");
        let liveAutoBtn = document.getElementById("btn-dock-live-auto");
        let liveSumEl = document.getElementById("dock-live-summary");

        if (tickPill) tickPill.textContent = "Tick: " + sched.tick;
        if (queuePill) queuePill.textContent = "Queue: " + sched.waitingQueue.length;
        if (bankerBadge) {
            if (appState.liveUseBanker) {
                bankerBadge.textContent = "Bật Banker";
                bankerBadge.className = "badge badge-safe";
            } else {
                bankerBadge.textContent = "Tắt Banker (Naive)";
                bankerBadge.className = "badge badge-danger";
            }
        }

        let isFinished = (sched.isDeadlocked === true || sched.allCompleted === true);
        if (liveNextBtn) liveNextBtn.disabled = isFinished;
        if (liveAutoBtn) {
            liveAutoBtn.disabled = isFinished;
            if (appState.isLiveRunning === true) {
                liveAutoBtn.textContent = "Pause Auto";
                liveAutoBtn.className = "btn btn-sm btn-warning";
            } else {
                liveAutoBtn.textContent = "Auto Tick (Play)";
                liveAutoBtn.className = "btn btn-sm btn-safe";
            }
        }

        if (liveSumEl) {
            if (summary) {
                liveSumEl.textContent = "Tick #" + summary.tick + ": " + summary.explanation;
                liveSumEl.className = (summary.statusType === "success")
                    ? "dock-summary-text focus-safe"
                    : "dock-summary-text focus-warn";
            } else {
                liveSumEl.textContent = "Sẵn sàng chạy Live Scheduler theo nhịp Tick.";
                liveSumEl.className = "dock-summary-text";
            }
        }

        if (vecLabelEl) {
            vecLabelEl.textContent = "Available hiện tại:";
        }

        if (vecStripEl) {
            let prevAvail = appState.lastLiveAvailBefore;
            let html = "";
            for (let j = 0; j < st.m; j++) {
                let val = st.available[j];
                let delta = (prevAvail && j < prevAvail.length) ? (val - prevAvail[j]) : 0;
                if (delta > 0) {
                    html = html + '<span class="dock-vec-chip dock-chip-pulse">'
                        + st.resourceNames[j] + ': <strong>' + val + '</strong>'
                        + ' <span class="dock-delta-plus">(+' + delta + ')</span></span>';
                } else if (delta < 0) {
                    html = html + '<span class="dock-vec-chip">'
                        + st.resourceNames[j] + ': <strong>' + val + '</strong>'
                        + ' <span class="dock-delta-minus">(' + delta + ')</span></span>';
                } else {
                    html = html + '<span class="dock-vec-chip">'
                        + st.resourceNames[j] + ': <strong>' + val + '</strong></span>';
                }
            }
            vecStripEl.innerHTML = html;
        }

        if (safeSeqEl) {
            let doneCount = 0;
            for (let i = 0; i < st.n; i++) {
                if (sched.completed[i] === true) doneCount = doneCount + 1;
            }
            if (sched.isDeadlocked === true) {
                safeSeqEl.innerHTML = '<span class="badge badge-danger">DEADLOCK!</span>';
            } else if (sched.allCompleted === true) {
                safeSeqEl.innerHTML = '<span class="badge badge-safe">Hoàn thành ' + doneCount + '/' + st.n + '</span>';
            } else {
                safeSeqEl.innerHTML = '<span>Hoàn thành: <strong>' + doneCount + '/' + st.n + '</strong></span>';
            }
        }
    }
}

export function renderSimulationModeUI(simMode) {
    let isLive = (simMode === "live");
    let btnStep = document.getElementById("btn-mode-step");
    let btnLive = document.getElementById("btn-mode-live");
    let stepToolbar = document.getElementById("step-mode-toolbar-actions");
    let liveToolbar = document.getElementById("live-mode-toolbar-actions");
    let stepBar = document.getElementById("step-active-bar");
    let liveBar = document.getElementById("live-active-bar");
    let manualCard = document.getElementById("manual-request-card");
    let queueCard = document.getElementById("waiting-queue-card");
    let logTitle = document.getElementById("sim-log-title");

    if (btnStep) {
        if (isLive) btnStep.classList.remove("active");
        else btnStep.classList.add("active");
    }
    if (btnLive) {
        if (isLive) btnLive.classList.add("active");
        else btnLive.classList.remove("active");
    }

    if (stepToolbar) stepToolbar.classList.toggle("hidden", isLive);
    if (liveToolbar) liveToolbar.classList.toggle("hidden", !isLive);
    if (stepBar) stepBar.classList.toggle("hidden", isLive);
    if (liveBar) liveBar.classList.toggle("hidden", !isLive);
    if (manualCard) manualCard.classList.toggle("hidden", isLive);
    if (queueCard) queueCard.classList.toggle("hidden", !isLive);

    if (logTitle) {
        logTitle.textContent = isLive
            ? "Nhật ký Live Scheduler (Theo Tick)"
            : "Nhật ký chi tiết từng bước";
    }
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
    let dockEl = document.getElementById("dock-step-counter");
    let text = totalSteps === 0 ? "0 / 0" : ((currentIndex < 0 ? 0 : (currentIndex + 1)) + " / " + totalSteps);
    if (el) el.textContent = text;
    if (dockEl) dockEl.textContent = text;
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
