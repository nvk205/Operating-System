/**
 * js/core/generator.js
 * Sinh yeu cau tai nguyen tu dong (3 che do) va mo phong khi khong co Banker.
 */

import { isZeroVector, isVectorLessOrEqual } from './validator.js';
import { calculateNeedMatrix, runSafetyAlgorithm } from './algorithm.js';
import { copyVector, copyMatrix, formatVector, getRandomInt } from '../utils/helpers.js';

export function generateRandomRequest(currentState, mode) {
    let n = currentState.n;
    let m = currentState.m;
    let available = currentState.available;
    let max = currentState.max;
    let allocation = currentState.allocation;
    let need = currentState.need;

    if (need === null || need === undefined) {
        need = calculateNeedMatrix(max, allocation, n, m);
    }

    let activeProcesses = [];
    let activeCount = 0;
    for (let i = 0; i < n; i++) {
        if (isZeroVector(need[i], m) === false) {
            activeProcesses[activeCount] = i;
            activeCount = activeCount + 1;
        }
    }

    if (activeCount === 0) {
        let zeroReq = new Array(m);
        for (let j = 0; j < m; j++) {
            zeroReq[j] = 0;
        }
        return {
            processId: 0,
            requestVector: zeroReq,
            mode: mode,
            description: "Mọi tiến trình đã nhận đủ nhu cầu tối đa."
        };
    }

    if (mode === "VALID_RANDOM") {
        let randIdx = getRandomInt(0, activeCount - 1);
        let targetPid = activeProcesses[randIdx];
        let requestVec = new Array(m);

        for (let j = 0; j < m; j++) {
            let upperBound = need[targetPid][j];
            if (available[j] < upperBound && available[j] > 0) {
                upperBound = available[j];
            }
            requestVec[j] = getRandomInt(0, upperBound);
        }

        if (isZeroVector(requestVec, m) === true) {
            for (let j = 0; j < m; j++) {
                if (need[targetPid][j] > 0) {
                    requestVec[j] = 1;
                    break;
                }
            }
        }

        return {
            processId: targetPid,
            requestVector: requestVec,
            mode: "VALID_RANDOM",
            description: "Sinh yêu cầu hợp lệ (Request <= Need) cho P" + targetPid + ": " + formatVector(requestVec, m)
        };
    }

    if (mode === "STRESS_UNSAFE") {
        for (let idx = 0; idx < activeCount; idx++) {
            let pid = activeProcesses[idx];

            for (let attempt = 0; attempt < 15; attempt++) {
                let candidateReq = new Array(m);
                let equalsFullNeed = true;

                for (let j = 0; j < m; j++) {
                    let maxAllowed = need[pid][j];
                    if (available[j] < maxAllowed) {
                        maxAllowed = available[j];
                    }
                    if (attempt === 0) {
                        candidateReq[j] = maxAllowed;
                    } else {
                        candidateReq[j] = getRandomInt(0, maxAllowed);
                    }
                    if (candidateReq[j] !== need[pid][j]) {
                        equalsFullNeed = false;
                    }
                }

                if (equalsFullNeed === true) {
                    for (let j = 0; j < m; j++) {
                        if (candidateReq[j] > 0) {
                            candidateReq[j] = candidateReq[j] - 1;
                            break;
                        }
                    }
                }

                if (isZeroVector(candidateReq, m) === false) {
                    let tempAvail = copyVector(available, m);
                    let tempAlloc = copyMatrix(allocation, n, m);
                    let tempNeed = copyMatrix(need, n, m);

                    for (let j = 0; j < m; j++) {
                        tempAvail[j] = tempAvail[j] - candidateReq[j];
                        tempAlloc[pid][j] = tempAlloc[pid][j] + candidateReq[j];
                        tempNeed[pid][j] = tempNeed[pid][j] - candidateReq[j];
                    }

                    let checkRes = runSafetyAlgorithm(tempAvail, max, tempAlloc, tempNeed, n, m, currentState.resourceNames);
                    if (checkRes.isSafe === false) {
                        return {
                            processId: pid,
                            requestVector: candidateReq,
                            mode: "STRESS_UNSAFE",
                            description: "Sinh yêu cầu rút cạn tài nguyên rảnh cho P" + pid + ": " + formatVector(candidateReq, m) + " (Ép trạng thái Unsafe để kiểm thử Rollback)."
                        };
                    }
                }
            }
        }

        let fallbackPid = activeProcesses[0];
        let maxDrainReq = new Array(m);
        for (let j = 0; j < m; j++) {
            let limit = need[fallbackPid][j];
            if (available[j] < limit) {
                limit = available[j];
            }
            maxDrainReq[j] = limit;
        }
        return {
            processId: fallbackPid,
            requestVector: maxDrainReq,
            mode: "STRESS_UNSAFE",
            description: "Hệ thống hiện dư tài nguyên; sinh yêu cầu tối đa cho P" + fallbackPid + ": " + formatVector(maxDrainReq, m)
        };
    }

    // INVALID_EXCEED
    let randIdx = getRandomInt(0, activeCount - 1);
    let targetPid = activeProcesses[randIdx];
    let invalidReq = new Array(m);

    for (let j = 0; j < m; j++) {
        let baseLimit = need[targetPid][j];
        if (available[j] < baseLimit) {
            baseLimit = available[j];
        }
        invalidReq[j] = getRandomInt(0, baseLimit);
    }

    let targetRes = getRandomInt(0, m - 1);
    let exceedType = getRandomInt(0, 1);

    if (exceedType === 1 && need[targetPid][targetRes] > available[targetRes]) {
        invalidReq[targetRes] = available[targetRes] + 1;
        return {
            processId: targetPid,
            requestVector: invalidReq,
            mode: "INVALID_EXCEED",
            description: "Sinh yêu cầu kiểm thử bộ lọc cho P" + targetPid + ": " + formatVector(invalidReq, m) + " (Vượt Available -> phải Wait)."
        };
    } else {
        invalidReq[targetRes] = need[targetPid][targetRes] + getRandomInt(1, 2);
        return {
            processId: targetPid,
            requestVector: invalidReq,
            mode: "INVALID_EXCEED",
            description: "Sinh yêu cầu kiểm thử bộ lọc cho P" + targetPid + ": " + formatVector(invalidReq, m) + " (Vượt Need -> báo lỗi vi phạm)."
        };
    }
}

export function simulateWithoutBanker(processId, requestVector, currentState) {
    let n = currentState.n;
    let m = currentState.m;
    let simAvailable = copyVector(currentState.available, m);
    let simAllocation = copyMatrix(currentState.allocation, n, m);
    let simNeed = copyMatrix(currentState.need, n, m);

    let timelineLogs = [];
    let logCount = 0;

    if (isVectorLessOrEqual(requestVector, simAvailable, m) === false) {
        return {
            grantedImmediately: false,
            isDeadlockOccurred: false,
            executedProcesses: [],
            deadlockedProcesses: [],
            remainingAvailable: simAvailable,
            timelineLogs: [
                "Ngay cả khi không dùng Banker, kho rảnh " + formatVector(simAvailable, m) + " không đủ cấp ngay " + formatVector(requestVector, m) + "."
            ],
            summary: "Không thể cấp phát ngay do thiếu tài nguyên vật lý tức thời."
        };
    }

    let availBeforeStr = formatVector(simAvailable, m);
    for (let j = 0; j < m; j++) {
        simAvailable[j] = simAvailable[j] - requestVector[j];
        simAllocation[processId][j] = simAllocation[processId][j] + requestVector[j];
        simNeed[processId][j] = simNeed[processId][j] - requestVector[j];
    }

    timelineLogs[logCount] = "Bước 1 (Cấp phát ngây thơ): Thấy Request " + formatVector(requestVector, m) + " <= Available " + availBeforeStr + " nên giao ngay cho P" + processId + ". Kho rảnh còn " + formatVector(simAvailable, m) + ".";
    logCount = logCount + 1;

    let finish = new Array(n);
    for (let i = 0; i < n; i++) {
        finish[i] = false;
    }

    let executedProcesses = [];
    let execCount = 0;
    let progress = true;

    while (progress === true && execCount < n) {
        progress = false;
        for (let i = 0; i < n; i++) {
            if (finish[i] === false && isVectorLessOrEqual(simNeed[i], simAvailable, m) === true) {
                let beforeStr = formatVector(simAvailable, m);
                for (let j = 0; j < m; j++) {
                    simAvailable[j] = simAvailable[j] + simAllocation[i][j];
                }
                finish[i] = true;
                executedProcesses[execCount] = i;
                execCount = execCount + 1;
                progress = true;

                timelineLogs[logCount] = "Tiến trình P" + i + " nhận đủ Need " + formatVector(simNeed[i], m) + " từ " + beforeStr + ", chạy xong và nhả " + formatVector(simAllocation[i], m) + " -> Kho rảnh: " + formatVector(simAvailable, m) + ".";
                logCount = logCount + 1;
            }
        }
    }

    let deadlockedProcesses = [];
    let deadlockCount = 0;
    for (let i = 0; i < n; i++) {
        if (finish[i] === false) {
            deadlockedProcesses[deadlockCount] = i;
            deadlockCount = deadlockCount + 1;
        }
    }

    if (deadlockCount > 0) {
        let finalAvailStr = formatVector(simAvailable, m);
        let graphAlloc = copyMatrix(simAllocation, n, m);
        let graphNeed = copyMatrix(simNeed, n, m);
        let deadlockWaitingQueue = [];

        for (let i = 0; i < n; i++) {
            if (finish[i] === true) {
                for (let j = 0; j < m; j++) {
                    graphAlloc[i][j] = 0;
                    graphNeed[i][j] = 0;
                }
            }
        }

        for (let d = 0; d < deadlockCount; d++) {
            let pIdx = deadlockedProcesses[d];
            timelineLogs[logCount] = "DEADLOCK tại P" + pIdx + ": Đang giữ " + formatVector(simAllocation[pIdx], m) + ", cần thêm " + formatVector(simNeed[pIdx], m) + " nhưng kho chỉ còn " + finalAvailStr + " -> Treo vĩnh viễn!";
            logCount = logCount + 1;

            let waitVec = new Array(m);
            for (let j = 0; j < m; j++) {
                waitVec[j] = (simNeed[pIdx][j] > simAvailable[j]) ? simNeed[pIdx][j] : 0;
            }
            deadlockWaitingQueue[d] = {
                processId: pIdx,
                requestVector: waitVec,
                waitedTicks: 0,
                reason: "Deadlock khi cấp phát không có Banker"
            };
        }

        return {
            grantedImmediately: true,
            isDeadlockOccurred: true,
            executedProcesses: executedProcesses,
            deadlockedProcesses: deadlockedProcesses,
            deadlockWaitingQueue: deadlockWaitingQueue,
            simulatedState: {
                n: n,
                m: m,
                domainMeta: currentState.domainMeta,
                processNames: currentState.processNames,
                resourceNames: currentState.resourceNames,
                resource: copyVector(currentState.resource, m),
                available: copyVector(simAvailable, m),
                max: copyMatrix(currentState.max, n, m),
                allocation: graphAlloc,
                need: graphNeed
            },
            remainingAvailable: simAvailable,
            timelineLogs: timelineLogs,
            summary: "Nếu không có Banker: Hệ thống bị KẸT CỨNG (Deadlock) với " + deadlockCount + "/" + n + " tiến trình treo vĩnh viễn!"
        };
    }

    return {
        grantedImmediately: true,
        isDeadlockOccurred: false,
        executedProcesses: executedProcesses,
        deadlockedProcesses: [],
        remainingAvailable: simAvailable,
        timelineLogs: timelineLogs,
        summary: "Yêu cầu này vốn an toàn nên không có Banker các tiến trình vẫn hoàn thành."
    };
}
