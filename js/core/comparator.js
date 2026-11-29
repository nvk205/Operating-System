/**
 * js/core/comparator.js
 * Doi chieu 4 chien luoc xu ly Deadlock tren cung mot bai toan va chuoi yeu cau:
 * 1. Banker's Algorithm (Avoidance)
 * 2. Cap phat ngay tho (Ostrich / Naive)
 * 3. Ngan chan (Prevention - Hold & Wait)
 * 4. Phat hien & Phuc hoi (Detection & Recovery)
 */

import { isVectorLessOrEqual, isZeroVector } from './validator.js';
import { calculateNeedMatrix, processResourceRequest } from './algorithm.js';
import { copyVector, copyMatrix, formatVector } from '../utils/helpers.js';

function checkRemainingDeadlock(n, m, avail, alloc, need) {
    let work = copyVector(avail, m);
    let finish = new Array(n);
    for (let i = 0; i < n; i++) {
        finish[i] = false;
    }

    let progress = true;
    while (progress === true) {
        progress = false;
        for (let i = 0; i < n; i++) {
            if (finish[i] === false && isVectorLessOrEqual(need[i], work, m) === true) {
                for (let j = 0; j < m; j++) {
                    work[j] = work[j] + alloc[i][j];
                }
                finish[i] = true;
                progress = true;
            }
        }
    }

    let deadlocked = [];
    let count = 0;
    for (let i = 0; i < n; i++) {
        if (finish[i] === false) {
            deadlocked[count] = i;
            count = count + 1;
        }
    }
    return deadlocked;
}

export function runComparativeBenchmark(baseState, requestList) {
    let n = baseState.n;
    let m = baseState.m;
    let reqCount = requestList.length;

    // ------------------------------------------------------------------
    // 1. BANKER'S ALGORITHM (AVOIDANCE)
    // ------------------------------------------------------------------
    let bankerState = {
        n: n,
        m: m,
        resourceNames: baseState.resourceNames,
        resource: copyVector(baseState.resource, m),
        available: copyVector(baseState.available, m),
        max: copyMatrix(baseState.max, n, m),
        allocation: copyMatrix(baseState.allocation, n, m),
        need: calculateNeedMatrix(baseState.max, baseState.allocation, n, m)
    };

    let bankerGranted = 0;
    let bankerDelayed = 0;
    let bankerLogs = [];

    for (let k = 0; k < reqCount; k++) {
        let item = requestList[k];
        let res = processResourceRequest(item.processId, item.request, bankerState);
        if (res.isGranted === true) {
            bankerGranted = bankerGranted + 1;
        } else {
            bankerDelayed = bankerDelayed + 1;
        }
        bankerLogs[k] = "t=" + (k + 1) + " [P" + item.processId + " xin " + formatVector(item.request, m) + "]: " + res.explanation;
    }
    bankerLogs[reqCount] = "Kết thúc: 0 tiến trình Deadlock, 0 tiến trình bị hủy. Mọi tiến trình đều hoàn thành theo Safe Sequence.";

    // ------------------------------------------------------------------
    // 2. CAP PHAT NGAY THO (OSTRICH / NAIVE)
    // ------------------------------------------------------------------
    let naiveAvail = copyVector(baseState.available, m);
    let naiveAlloc = copyMatrix(baseState.allocation, n, m);
    let naiveNeed = calculateNeedMatrix(baseState.max, baseState.allocation, n, m);

    let naiveGranted = 0;
    let naiveDelayed = 0;
    let naiveLogs = [];

    for (let k = 0; k < reqCount; k++) {
        let pid = requestList[k].processId;
        let req = requestList[k].request;

        if (isVectorLessOrEqual(req, naiveAvail, m) === true) {
            for (let j = 0; j < m; j++) {
                naiveAvail[j] = naiveAvail[j] - req[j];
                naiveAlloc[pid][j] = naiveAlloc[pid][j] + req[j];
                naiveNeed[pid][j] = naiveNeed[pid][j] - req[j];
            }
            naiveGranted = naiveGranted + 1;
            naiveLogs[k] = "t=" + (k + 1) + " [P" + pid + " xin " + formatVector(req, m) + "]: Cấp phát ngay. Available còn " + formatVector(naiveAvail, m) + ".";
        } else {
            naiveDelayed = naiveDelayed + 1;
            naiveLogs[k] = "t=" + (k + 1) + " [P" + pid + " xin " + formatVector(req, m) + "]: Chặn do không đủ Available.";
        }
    }

    let naiveDeadlocked = checkRemainingDeadlock(n, m, naiveAvail, naiveAlloc, naiveNeed);
    if (naiveDeadlocked.length > 0) {
        naiveLogs[reqCount] = "t=" + (reqCount + 1) + " [Đòi nốt Need]: DEADLOCK! " + naiveDeadlocked.length + "/" + n + " tiến trình bị kẹt vĩnh viễn tại Available = " + formatVector(naiveAvail, m) + ".";
    } else {
        naiveLogs[reqCount] = "t=" + (reqCount + 1) + ": Các tiến trình hoàn thành không xảy ra Deadlock.";
    }

    // ------------------------------------------------------------------
    // 3. NGAN CHAN DEADLOCK (PREVENTION - HOLD & WAIT / ALL-OR-NOTHING)
    // ------------------------------------------------------------------
    let prevAvail = copyVector(baseState.available, m);
    let prevAlloc = copyMatrix(baseState.allocation, n, m);
    let prevNeed = calculateNeedMatrix(baseState.max, baseState.allocation, n, m);

    let prevGranted = 0;
    let prevDelayed = 0;
    let prevLogs = [];

    for (let k = 0; k < reqCount; k++) {
        let pid = requestList[k].processId;
        let req = requestList[k].request;

        // Quy tac pha vo Hold & Wait: tien trinh dang giu tai nguyen khong duoc xin le te them
        let isHolding = isZeroVector(prevAlloc[pid], m) === false;
        let isRequestingAllNeed = true;
        for (let j = 0; j < m; j++) {
            if (req[j] !== prevNeed[pid][j]) {
                isRequestingAllNeed = false;
                break;
            }
        }

        if (isHolding === true && isRequestingAllNeed === false) {
            prevDelayed = prevDelayed + 1;
            prevLogs[k] = "t=" + (k + 1) + " [P" + pid + " xin " + formatVector(req, m) + "]: Bị chặn theo luật chống Hold & Wait (đang giữ tài nguyên, không được xin lẻ tẻ).";
        } else if (isVectorLessOrEqual(req, prevAvail, m) === true) {
            for (let j = 0; j < m; j++) {
                prevAvail[j] = prevAvail[j] - req[j];
                prevAlloc[pid][j] = prevAlloc[pid][j] + req[j];
                prevNeed[pid][j] = prevNeed[pid][j] - req[j];
            }
            prevGranted = prevGranted + 1;
            prevLogs[k] = "t=" + (k + 1) + " [P" + pid + " xin " + formatVector(req, m) + "]: Đủ điều kiện All-or-Nothing, chấp thuận.";
        } else {
            prevDelayed = prevDelayed + 1;
            prevLogs[k] = "t=" + (k + 1) + " [P" + pid + " xin " + formatVector(req, m) + "]: Chờ gom đủ toàn bộ Max.";
        }
    }
    prevLogs[reqCount] = "Kết thúc: 0 Deadlock nhưng nhiều yêu cầu bị khóa sớm, hiệu suất tận dụng tài nguyên thấp.";

    // ------------------------------------------------------------------
    // 4. PHAT HIEN & PHUC HOI (DETECTION & RECOVERY)
    // ------------------------------------------------------------------
    let detAvail = copyVector(naiveAvail, m);
    let detAlloc = copyMatrix(naiveAlloc, n, m);
    let detNeed = copyMatrix(naiveNeed, n, m);

    let detLogs = [];
    for (let k = 0; k < reqCount; k++) {
        detLogs[k] = naiveLogs[k];
    }

    let killedCount = 0;
    let killedList = [];
    let currentDeadlocked = checkRemainingDeadlock(n, m, detAvail, detAlloc, detNeed);

    // Neu phat hien deadlock, lan luot huy tien trinh nan nhan giu nhieu tai nguyen nhat cho den khi het ket
    while (currentDeadlocked.length > 0) {
        let victimIdx = currentDeadlocked[0];
        let maxHeldSum = -1;
        for (let d = 0; d < currentDeadlocked.length; d++) {
            let pIdx = currentDeadlocked[d];
            let heldSum = 0;
            for (let j = 0; j < m; j++) {
                heldSum = heldSum + detAlloc[pIdx][j];
            }
            if (heldSum > maxHeldSum) {
                maxHeldSum = heldSum;
                victimIdx = pIdx;
            }
        }

        let reclaimedStr = formatVector(detAlloc[victimIdx], m);
        for (let j = 0; j < m; j++) {
            detAvail[j] = detAvail[j] + detAlloc[victimIdx][j];
            detAlloc[victimIdx][j] = 0;
            detNeed[victimIdx][j] = 0;
        }
        killedList[killedCount] = victimIdx;
        killedCount = killedCount + 1;

        detLogs[detLogs.length] = "Phát hiện Deadlock -> Hủy (Kill) nạn nhân P" + victimIdx + ", thu hồi " + reclaimedStr + " -> Available mới: " + formatVector(detAvail, m) + ".";
        currentDeadlocked = checkRemainingDeadlock(n, m, detAvail, detAlloc, detNeed);
    }

    if (killedCount === 0) {
        detLogs[detLogs.length] = "Không phát hiện Deadlock, không cần hủy tiến trình.";
    } else {
        detLogs[detLogs.length] = "Phục hồi hoàn tất sau khi hủy " + killedCount + " tiến trình (mất toàn bộ tiến độ của tiến trình bị hủy).";
    }

    return [
        {
            strategyId: "banker",
            strategyName: "Banker's Algorithm (Avoidance)",
            grantedImmediate: bankerGranted,
            delayedOrRollback: bankerDelayed,
            deadlockedProcesses: 0,
            killedProcesses: 0,
            complexity: "O(m * n^2) mỗi lần xin",
            utilization: "Trung bình - Khá (Bảo thủ)",
            logs: bankerLogs
        },
        {
            strategyId: "naive",
            strategyName: "Cấp phát Ngây thơ (Ostrich)",
            grantedImmediate: naiveGranted,
            delayedOrRollback: naiveDelayed,
            deadlockedProcesses: naiveDeadlocked.length,
            killedProcesses: 0,
            complexity: "O(m) tức thời",
            utilization: naiveDeadlocked.length > 0 ? "0% khi treo hệ thống" : "Cao",
            logs: naiveLogs
        },
        {
            strategyId: "prevention",
            strategyName: "Ngăn chặn (Prevention - Hold & Wait)",
            grantedImmediate: prevGranted,
            delayedOrRollback: prevDelayed,
            deadlockedProcesses: 0,
            killedProcesses: 0,
            complexity: "O(m) đơn giản",
            utilization: "Thấp nhất (Khóa xin lẻ)",
            logs: prevLogs
        },
        {
            strategyId: "detection",
            strategyName: "Phát hiện & Phục hồi (Detection)",
            grantedImmediate: naiveGranted,
            delayedOrRollback: naiveDelayed,
            deadlockedProcesses: 0,
            killedProcesses: killedCount,
            complexity: "O(m * n^2) chạy định kỳ",
            utilization: "Cao (Mất dữ liệu khi Kill)",
            logs: detLogs
        }
    ];
}
