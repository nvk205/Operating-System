/**
 * js/core/algorithm.js
 * Cai dat thuat toan Banker cua Dijkstra theo phong cach C/C++ tuong minh.
 * Quy uoc: Chi dung vong lap for/while, mang 1D/2D va if/else.
 */

import { isVectorLessOrEqual, validateRequestPhase1, validateRequestPhase2 } from './validator.js';
import { copyVector, formatVector, formatSequence } from '../utils/helpers.js';

export function calculateNeedMatrix(max, allocation, n, m) {
    let need = new Array(n);
    for (let i = 0; i < n; i++) {
        need[i] = new Array(m);
        for (let j = 0; j < m; j++) {
            need[i][j] = max[i][j] - allocation[i][j];
        }
    }
    return need;
}

export function runSafetyAlgorithm(available, max, allocation, need, n, m, resourceNames) {
    let currentNeed = need;
    if (currentNeed === null || currentNeed === undefined) {
        currentNeed = calculateNeedMatrix(max, allocation, n, m);
    }

    // Buoc 1: Khoi tao Work = Available va Finish[i] = false
    let work = copyVector(available, m);
    let finish = new Array(n);
    for (let i = 0; i < n; i++) {
        finish[i] = false;
    }

    let safeSequence = new Array(n);
    let safeCount = 0;
    let stepLogs = [];
    let stepIndex = 0;
    let passNumber = 1;
    let foundProcessInPass = true;

    // Buoc 2 & 3: Lap tim tien trinh chua xong co Need[i] <= Work
    while (safeCount < n && foundProcessInPass === true) {
        foundProcessInPass = false;

        for (let i = 0; i < n; i++) {
            if (finish[i] === false) {
                let workBefore = copyVector(work, m);
                let canExecute = isVectorLessOrEqual(currentNeed[i], work, m);

                let needStr = formatVector(currentNeed[i], m);
                let workBeforeStr = formatVector(workBefore, m);
                let allocStr = formatVector(allocation[i], m);

                if (canExecute === true) {
                    // Gia dinh Pi chay xong va giai phong Allocation[i]
                    for (let j = 0; j < m; j++) {
                        work[j] = work[j] + allocation[i][j];
                    }
                    finish[i] = true;
                    safeSequence[safeCount] = i;
                    safeCount = safeCount + 1;
                    foundProcessInPass = true;

                    let workAfter = copyVector(work, m);
                    let finishSnapshot = new Array(n);
                    for (let p = 0; p < n; p++) {
                        finishSnapshot[p] = finish[p];
                    }

                    let workAfterStr = formatVector(workAfter, m);

                    stepLogs[stepIndex] = {
                        step: stepIndex + 1,
                        pass: passNumber,
                        processId: i,
                        status: "SELECTED",
                        comparisonText: "Need[P" + i + "] = " + needStr + " <= Work = " + workBeforeStr,
                        reason: "Thỏa mãn Need <= Work. Cấp tài nguyên cho P" + i + " hoàn thành và thu hồi Allocation = " + allocStr + " -> Work mới = " + workAfterStr + ".",
                        needVector: copyVector(currentNeed[i], m),
                        workBefore: workBefore,
                        allocationVector: copyVector(allocation[i], m),
                        workAfter: workAfter,
                        finishState: finishSnapshot
                    };
                    stepIndex = stepIndex + 1;
                } else {
                    let shortageDetail = "";
                    for (let k = 0; k < m; k++) {
                        if (currentNeed[i][k] > workBefore[k]) {
                            if (shortageDetail !== "") {
                                shortageDetail = shortageDetail + ", ";
                            }
                            let rName = resourceNames ? resourceNames[k] : ("R" + k);
                            shortageDetail = shortageDetail + rName + " (cần " + currentNeed[i][k] + " > có " + workBefore[k] + ")";
                        }
                    }

                    let finishSnapshot = new Array(n);
                    for (let p = 0; p < n; p++) {
                        finishSnapshot[p] = finish[p];
                    }

                    stepLogs[stepIndex] = {
                        step: stepIndex + 1,
                        pass: passNumber,
                        processId: i,
                        status: "WAITING",
                        comparisonText: "Need[P" + i + "] = " + needStr + " > Work = " + workBeforeStr,
                        reason: "Thiếu tài nguyên tại " + shortageDetail + ". Tiến trình P" + i + " phải tạm chờ.",
                        needVector: copyVector(currentNeed[i], m),
                        workBefore: workBefore,
                        allocationVector: copyVector(allocation[i], m),
                        workAfter: copyVector(workBefore, m),
                        finishState: finishSnapshot
                    };
                    stepIndex = stepIndex + 1;
                }
            }
        }

        passNumber = passNumber + 1;
    }

    // Buoc 4: Kiem tra tat ca Finish[i] == true
    let isSystemSafe = true;
    let uncompletedProcesses = [];
    let uncompletedCount = 0;

    for (let i = 0; i < n; i++) {
        if (finish[i] === false) {
            isSystemSafe = false;
            uncompletedProcesses[uncompletedCount] = i;
            uncompletedCount = uncompletedCount + 1;
        }
    }

    let finalSafeSequence = [];
    if (isSystemSafe === true) {
        finalSafeSequence = safeSequence;
    }

    return {
        isSafe: isSystemSafe,
        status: isSystemSafe ? "SAFE" : "UNSAFE",
        safeSequence: finalSafeSequence,
        completedCount: safeCount,
        uncompletedProcesses: uncompletedProcesses,
        finalWork: work,
        finish: finish,
        stepLogs: stepLogs
    };
}

export function processResourceRequest(processId, requestVector, currentState) {
    let n = currentState.n;
    let m = currentState.m;
    let available = currentState.available;
    let max = currentState.max;
    let allocation = currentState.allocation;
    let need = currentState.need;
    let resourceNames = currentState.resourceNames;

    if (need === null || need === undefined) {
        need = calculateNeedMatrix(max, allocation, n, m);
        currentState.need = need;
    }

    if (processId < 0 || processId >= n) {
        return {
            status: "ERROR_INVALID_PROCESS",
            isGranted: false,
            isSafe: false,
            rollbackPerformed: false,
            safeSequence: [],
            stepLogs: [],
            pretendStateSummary: null,
            explanation: "Lỗi: Mã tiến trình P" + processId + " không tồn tại trong hệ thống."
        };
    }

    let reqStr = formatVector(requestVector, m);
    let availBeforeStr = formatVector(available, m);
    let needBeforeStr = formatVector(need[processId], m);

    // Buoc 1: Kiem tra Request_i <= Need_i
    let phase1 = validateRequestPhase1(requestVector, need[processId], m, resourceNames);
    if (phase1.valid === false) {
        return {
            status: "ERROR_EXCEED_NEED",
            isGranted: false,
            isSafe: true,
            rollbackPerformed: false,
            safeSequence: [],
            stepLogs: [],
            pretendStateSummary: null,
            explanation: "Từ chối (Lỗi vi phạm): P" + processId + " yêu cầu " + reqStr + " — " + phase1.reason + "."
        };
    }

    // Buoc 2: Kiem tra Request_i <= Available
    let phase2 = validateRequestPhase2(requestVector, available, m, resourceNames);
    if (phase2.valid === false) {
        return {
            status: "WAIT_INSUFFICIENT_AVAILABLE",
            isGranted: false,
            isSafe: true,
            rollbackPerformed: false,
            safeSequence: [],
            stepLogs: [],
            pretendStateSummary: null,
            explanation: "Tạm hoãn (Wait): P" + processId + " yêu cầu " + reqStr + " — " + phase2.reason + ". Tiến trình phải đợi tiến trình khác giải phóng tài nguyên."
        };
    }

    // Buoc 3: Sao luu trang thai cu va Gia lap cap phat (Pretend Allocation)
    let backupAvailable = copyVector(available, m);
    let backupAllocationRow = copyVector(allocation[processId], m);
    let backupNeedRow = copyVector(need[processId], m);

    for (let j = 0; j < m; j++) {
        available[j] = available[j] - requestVector[j];
        allocation[processId][j] = allocation[processId][j] + requestVector[j];
        need[processId][j] = need[processId][j] - requestVector[j];
    }

    let pretendAvailStr = formatVector(available, m);
    let pretendAllocStr = formatVector(allocation[processId], m);
    let pretendNeedStr = formatVector(need[processId], m);

    // Buoc 4: Chay Safety Algorithm tren trang thai gia lap
    let safetyResult = runSafetyAlgorithm(available, max, allocation, need, n, m, resourceNames);

    if (safetyResult.isSafe === true) {
        let seqStr = formatSequence(safetyResult.safeSequence);
        return {
            status: "GRANTED_SAFE",
            isGranted: true,
            isSafe: true,
            rollbackPerformed: false,
            safeSequence: safetyResult.safeSequence,
            uncompletedProcesses: [],
            stepLogs: safetyResult.stepLogs,
            pretendStateSummary: {
                processId: processId,
                requestStr: reqStr,
                availableBefore: availBeforeStr,
                availableAfterPretend: pretendAvailStr,
                allocationRowAfterPretend: pretendAllocStr,
                needRowAfterPretend: pretendNeedStr
            },
            explanation: "Chấp thuận cấp phát: Cấp " + reqStr + " cho P" + processId + " (Available còn " + pretendAvailStr + "), hệ thống vẫn ở Trạng thái An toàn (Safe) với chuỗi " + seqStr + "."
        };
    } else {
        // Bat buoc Rollback khoi phuc nguyen trang 3 ma tran
        for (let j = 0; j < m; j++) {
            available[j] = backupAvailable[j];
            allocation[processId][j] = backupAllocationRow[j];
            need[processId][j] = backupNeedRow[j];
        }

        let blockedText = "";
        let blockedCount = safetyResult.uncompletedProcesses.length;
        for (let b = 0; b < blockedCount; b++) {
            let pIdx = safetyResult.uncompletedProcesses[b];
            blockedText = blockedText + "P" + pIdx;
            if (b < blockedCount - 1) {
                blockedText = blockedText + ", ";
            }
        }

        let finalWorkStr = formatVector(safetyResult.finalWork, m);

        return {
            status: "DENIED_UNSAFE_ROLLBACK",
            isGranted: false,
            isSafe: false,
            rollbackPerformed: true,
            safeSequence: [],
            uncompletedProcesses: safetyResult.uncompletedProcesses,
            stepLogs: safetyResult.stepLogs,
            pretendStateSummary: {
                processId: processId,
                requestStr: reqStr,
                availableBefore: availBeforeStr,
                availableAfterPretend: pretendAvailStr,
                allocationRowAfterPretend: pretendAllocStr,
                needRowAfterPretend: pretendNeedStr,
                restoredAvailable: availBeforeStr,
                restoredAllocationRow: formatVector(backupAllocationRow, m),
                restoredNeedRow: needBeforeStr
            },
            explanation: "Từ chối & Rollback: Nếu cấp " + reqStr + " cho P" + processId + ", kho rảnh chỉ còn " + pretendAvailStr + ". Safety Algorithm dừng tại Work = " + finalWorkStr + " và kẹt các tiến trình: " + blockedText + ". Đã hoàn tác về Available = " + availBeforeStr + " để tránh nguy cơ Deadlock."
        };
    }
}
