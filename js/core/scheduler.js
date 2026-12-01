/**
 * js/core/scheduler.js
 * Dong co lap lich mo phong vong doi lien tuc theo nhip (Live Tick-based OS Scheduler)
 * kem Hang doi cho (Waiting Queue) theo phong cach C/C++ tuong minh.
 */

import { processResourceRequest, calculateNeedMatrix } from './algorithm.js';
import { isVectorLessOrEqual, isZeroVector } from './validator.js';
import { copyVector, formatVector, getRandomInt } from '../utils/helpers.js';

function getDomainTerms(systemState) {
    let meta = systemState.domainMeta;
    let isBank = false;
    if (meta && meta.processActionVerb === "giải ngân") {
        isBank = true;
    }
    return {
        domainLabel: (meta && meta.domainLabel) ? meta.domainLabel : "Hệ điều hành",
        resourceUnit: (meta && meta.resourceUnit) ? meta.resourceUnit : "đơn vị",
        verb: (meta && meta.processActionVerb) ? meta.processActionVerb : "cấp phát",
        pool: (meta && meta.poolLabel) ? meta.poolLabel : (isBank ? "két dự trữ" : "kho tài nguyên"),
        entity: (meta && meta.entityLabel) ? meta.entityLabel : (isBank ? "Dự án" : "Tiến trình"),
        releaseVerb: isBank ? "hoàn trả" : "thu hồi"
    };
}

function getProcessLabel(systemState, pid) {
    if (systemState.processNames && pid >= 0 && pid < systemState.processNames.length) {
        return systemState.processNames[pid];
    }
    return "P" + pid;
}

function isProcessInQueue(waitingQueue, pid) {
    for (let i = 0; i < waitingQueue.length; i++) {
        if (waitingQueue[i].processId === pid) {
            return true;
        }
    }
    return false;
}

function removeQueueItemAt(waitingQueue, idx) {
    let len = waitingQueue.length;
    for (let k = idx; k < len - 1; k++) {
        waitingQueue[k] = waitingQueue[k + 1];
    }
    waitingQueue.length = len - 1;
}

function generateTickRequestVector(needRow, m) {
    let req = new Array(m);
    let positiveCols = new Array(m);
    let posCount = 0;

    for (let j = 0; j < m; j++) {
        if (needRow[j] > 0) {
            positiveCols[posCount] = j;
            posCount = posCount + 1;

            // Doi khi xin mot phan nho de mo phong xin tai nguyen tung dot
            let upper = needRow[j];
            if (upper > 1 && getRandomInt(0, 99) < 70) {
                upper = Math.floor((needRow[j] + 1) / 2);
                if (upper < 1) {
                    upper = 1;
                }
            }
            req[j] = getRandomInt(0, upper);
        } else {
            req[j] = 0;
        }
    }

    // Bao dam vector yeu cau thoa man 0 < Request <= Need[i]
    if (isZeroVector(req, m) === true && posCount > 0) {
        let pickIdx = positiveCols[getRandomInt(0, posCount - 1)];
        req[pickIdx] = 1;
    }

    return req;
}

function completeAndReleaseProcess(systemState, schedulerState, pid) {
    let m = systemState.m;
    let released = copyVector(systemState.allocation[pid], m);
    for (let j = 0; j < m; j++) {
        systemState.available[j] = systemState.available[j] + systemState.allocation[pid][j];
        systemState.allocation[pid][j] = 0;
    }
    schedulerState.completed[pid] = true;
    return released;
}

function buildBlockReason(status, terms, reqStr, availStr) {
    if (status === "DENIED_UNSAFE_ROLLBACK") {
        return "Banker từ chối & Rollback (nếu " + terms.verb + " " + reqStr + " sẽ rơi vào trạng thái Unsafe)";
    }
    return "Chưa đủ " + terms.pool + " (yêu cầu " + reqStr + " > hiện có " + availStr + ")";
}

function appendTickLog(schedulerState, entry) {
    let idx = schedulerState.tickLogs.length;
    schedulerState.tickLogs[idx] = entry;
}

export function createInitialSchedulerState(systemState) {
    let n = systemState.n;
    let m = systemState.m;
    if (systemState.need === null || systemState.need === undefined) {
        systemState.need = calculateNeedMatrix(systemState.max, systemState.allocation, n, m);
    }

    let completed = new Array(n);
    let completedCount = 0;

    for (let i = 0; i < n; i++) {
        let done = isZeroVector(systemState.need[i], m);
        completed[i] = done;
        if (done === true) {
            completedCount = completedCount + 1;
        }
    }

    return {
        tick: 0,
        completed: completed,
        waitingQueue: [],
        tickLogs: [],
        isDeadlocked: false,
        allCompleted: (completedCount === n)
    };
}

export function stepSchedulerTick(systemState, schedulerState, useBanker) {
    let n = systemState.n;
    let m = systemState.m;
    let terms = getDomainTerms(systemState);

    if (systemState.need === null || systemState.need === undefined) {
        systemState.need = calculateNeedMatrix(systemState.max, systemState.allocation, n, m);
    }

    // Kiem tra neu da ket thuc hoac da Deadlock truoc do
    let completedCountInit = 0;
    let uncompletedCountInit = 0;
    let uncompletedInQueueInit = 0;
    let candidates = [];
    let candCount = 0;

    for (let i = 0; i < n; i++) {
        if (schedulerState.completed[i] === true) {
            completedCountInit = completedCountInit + 1;
        } else {
            uncompletedCountInit = uncompletedCountInit + 1;
            if (isProcessInQueue(schedulerState.waitingQueue, i) === true) {
                uncompletedInQueueInit = uncompletedInQueueInit + 1;
            } else if (isZeroVector(systemState.need[i], m) === false) {
                candidates[candCount] = i;
                candCount = candCount + 1;
            }
        }
    }

    if (uncompletedCountInit === 0 || schedulerState.allCompleted === true) {
        schedulerState.allCompleted = true;
        return {
            tick: schedulerState.tick,
            useBanker: useBanker,
            processId: -1,
            processName: "",
            requestVector: null,
            outcome: "ALL_COMPLETED",
            statusType: "success",
            explanation: "Tất cả " + n + " " + terms.entity.toLowerCase() + " đã hoàn thành và " + terms.releaseVerb + " toàn bộ tài nguyên về " + terms.pool + ".",
            wokenProcesses: [],
            completedNow: false,
            isDeadlocked: false,
            allCompleted: true,
            waitingCount: schedulerState.waitingQueue.length,
            completedCount: completedCountInit
        };
    }

    if (schedulerState.isDeadlocked === true || (candCount === 0 && uncompletedInQueueInit === uncompletedCountInit)) {
        schedulerState.isDeadlocked = true;
        return {
            tick: schedulerState.tick,
            useBanker: useBanker,
            processId: -1,
            processName: "",
            requestVector: null,
            outcome: "DEADLOCKED",
            statusType: "danger",
            explanation: "Hệ thống đang bị Deadlock: toàn bộ " + uncompletedCountInit + " " + terms.entity.toLowerCase() + " chưa xong đều kẹt trong hàng đợi chờ.",
            wokenProcesses: [],
            completedNow: false,
            isDeadlocked: true,
            allCompleted: false,
            waitingCount: schedulerState.waitingQueue.length,
            completedCount: completedCountInit
        };
    }

    // 1. Tang tick len 1 va chon ngau nhien 1 tien trinh dang hoat dong ngoai waitingQueue
    schedulerState.tick = schedulerState.tick + 1;
    let currentTick = schedulerState.tick;

    let pid = candidates[getRandomInt(0, candCount - 1)];
    let pName = getProcessLabel(systemState, pid);
    let req = generateTickRequestVector(systemState.need[pid], m);
    let reqStr = formatVector(req, m);

    let outcome = "GRANTED";
    let statusType = "success";
    let explanation = "";
    let completedNow = false;
    let wokenProcesses = [];
    let wokenCount = 0;
    let newlyQueuedPid = -1;

    // 2. Che do co Banker (useBanker === true)
    if (useBanker === true) {
        let reqRes = processResourceRequest(pid, req, systemState);

        if (reqRes.isGranted === true) {
            let availStr = formatVector(systemState.available, m);

            if (isZeroVector(systemState.need[pid], m) === true) {
                completedNow = true;
                outcome = "COMPLETED";
                let releasedVec = completeAndReleaseProcess(systemState, schedulerState, pid);
                let releasedStr = formatVector(releasedVec, m);
                let availAfterRelStr = formatVector(systemState.available, m);

                explanation = pName + " được " + terms.verb + " " + reqStr + " (An toàn). Đã đủ Max nên hoàn thành và " + terms.releaseVerb + " " + releasedStr + " về " + terms.pool + " (hiện có " + availAfterRelStr + ").";

                // Tu dong duyet waitingQueue de danh thuc cac tien trinh du dieu kien Safe
                let wokeAny = true;
                while (wokeAny === true) {
                    wokeAny = false;
                    let qIdx = 0;
                    while (qIdx < schedulerState.waitingQueue.length) {
                        let waitItem = schedulerState.waitingQueue[qIdx];
                        let wakeRes = processResourceRequest(waitItem.processId, waitItem.requestVector, systemState);
                        if (wakeRes.isGranted === true) {
                            let wPid = waitItem.processId;
                            let wName = getProcessLabel(systemState, wPid);
                            let wReq = copyVector(waitItem.requestVector, m);
                            let wDone = false;

                            removeQueueItemAt(schedulerState.waitingQueue, qIdx);
                            wokeAny = true;

                            if (isZeroVector(systemState.need[wPid], m) === true) {
                                wDone = true;
                                completeAndReleaseProcess(systemState, schedulerState, wPid);
                            }

                            wokenProcesses[wokenCount] = {
                                processId: wPid,
                                processName: wName,
                                requestVector: wReq,
                                completed: wDone
                            };
                            wokenCount = wokenCount + 1;
                        } else {
                            waitItem.reason = buildBlockReason(
                                wakeRes.status,
                                terms,
                                formatVector(waitItem.requestVector, m),
                                formatVector(systemState.available, m)
                            );
                            qIdx = qIdx + 1;
                        }
                    }
                }
            } else {
                outcome = "GRANTED";
                explanation = pName + " xin " + terms.verb + " " + reqStr + " → Banker CHẤP THUẬN (Safe). " + terms.pool + " còn " + availStr + ".";
            }
        } else {
            // Bi tu choi do WAIT_INSUFFICIENT_AVAILABLE hoac DENIED_UNSAFE_ROLLBACK
            let blockReason = buildBlockReason(
                reqRes.status,
                terms,
                reqStr,
                formatVector(systemState.available, m)
            );
            let qLen = schedulerState.waitingQueue.length;
            schedulerState.waitingQueue[qLen] = {
                processId: pid,
                requestVector: copyVector(req, m),
                waitedTicks: 0,
                reason: blockReason
            };
            newlyQueuedPid = pid;

            if (reqRes.status === "DENIED_UNSAFE_ROLLBACK") {
                outcome = "ROLLBACK";
                statusType = "warning";
                explanation = pName + " xin " + terms.verb + " " + reqStr + " → Banker TỪ CHỐI & ROLLBACK vì gây Unsafe. Đưa " + pName + " vào hàng đợi chờ.";
            } else {
                outcome = "WAIT";
                statusType = "warning";
                explanation = pName + " xin " + terms.verb + " " + reqStr + " → Không đủ " + terms.pool + " (" + formatVector(systemState.available, m) + "). Đưa " + pName + " vào hàng đợi chờ.";
            }
        }
    } else {
        // 3. Che do Naive (useBanker === false): Chi kiem tra Request <= Available
        let hasEnough = isVectorLessOrEqual(req, systemState.available, m);
        if (hasEnough === true) {
            for (let j = 0; j < m; j++) {
                systemState.available[j] = systemState.available[j] - req[j];
                systemState.allocation[pid][j] = systemState.allocation[pid][j] + req[j];
                systemState.need[pid][j] = systemState.need[pid][j] - req[j];
            }

            if (isZeroVector(systemState.need[pid], m) === true) {
                completedNow = true;
                outcome = "COMPLETED";
                let releasedVec = completeAndReleaseProcess(systemState, schedulerState, pid);
                let releasedStr = formatVector(releasedVec, m);
                let availAfterRelStr = formatVector(systemState.available, m);

                explanation = "[Naive] " + pName + " được " + terms.verb + " " + reqStr + " và hoàn thành, " + terms.releaseVerb + " " + releasedStr + " về " + terms.pool + " (" + availAfterRelStr + ").";

                // Danh thuc cac tien trinh trong waitingQueue co Request <= available
                let wokeAny = true;
                while (wokeAny === true) {
                    wokeAny = false;
                    let qIdx = 0;
                    while (qIdx < schedulerState.waitingQueue.length) {
                        let waitItem = schedulerState.waitingQueue[qIdx];
                        if (isVectorLessOrEqual(waitItem.requestVector, systemState.available, m) === true) {
                            let wPid = waitItem.processId;
                            let wName = getProcessLabel(systemState, wPid);
                            let wReq = copyVector(waitItem.requestVector, m);
                            let wDone = false;

                            for (let j = 0; j < m; j++) {
                                systemState.available[j] = systemState.available[j] - wReq[j];
                                systemState.allocation[wPid][j] = systemState.allocation[wPid][j] + wReq[j];
                                systemState.need[wPid][j] = systemState.need[wPid][j] - wReq[j];
                            }

                            removeQueueItemAt(schedulerState.waitingQueue, qIdx);
                            wokeAny = true;

                            if (isZeroVector(systemState.need[wPid], m) === true) {
                                wDone = true;
                                completeAndReleaseProcess(systemState, schedulerState, wPid);
                            }

                            wokenProcesses[wokenCount] = {
                                processId: wPid,
                                processName: wName,
                                requestVector: wReq,
                                completed: wDone
                            };
                            wokenCount = wokenCount + 1;
                        } else {
                            waitItem.reason = buildBlockReason(
                                "WAIT_INSUFFICIENT_AVAILABLE",
                                terms,
                                formatVector(waitItem.requestVector, m),
                                formatVector(systemState.available, m)
                            );
                            qIdx = qIdx + 1;
                        }
                    }
                }
            } else {
                outcome = "GRANTED";
                explanation = "[Naive] " + pName + " xin " + terms.verb + " " + reqStr + " → Cấp ngay không kiểm tra Safe. " + terms.pool + " còn " + formatVector(systemState.available, m) + ".";
            }
        } else {
            let blockReason = buildBlockReason(
                "WAIT_INSUFFICIENT_AVAILABLE",
                terms,
                reqStr,
                formatVector(systemState.available, m)
            );
            let qLen = schedulerState.waitingQueue.length;
            schedulerState.waitingQueue[qLen] = {
                processId: pid,
                requestVector: copyVector(req, m),
                waitedTicks: 0,
                reason: blockReason
            };
            newlyQueuedPid = pid;
            outcome = "WAIT";
            statusType = "warning";
            explanation = "[Naive] " + pName + " xin " + terms.verb + " " + reqStr + " → Không đủ " + terms.pool + " (" + formatVector(systemState.available, m) + "). Đưa " + pName + " vào hàng đợi chờ.";
        }
    }

    if (wokenCount > 0) {
        let wokenText = "";
        for (let w = 0; w < wokenCount; w++) {
            if (w > 0) {
                wokenText = wokenText + ", ";
            }
            wokenText = wokenText + wokenProcesses[w].processName + " " + formatVector(wokenProcesses[w].requestVector, m);
            if (wokenProcesses[w].completed === true) {
                wokenText = wokenText + " (Xong)";
            }
        }
        explanation = explanation + " Đánh thức hàng đợi: " + wokenText + ".";
    }

    // 4. Kiem tra Deadlock song & Hoan thanh toan bo
    let completedCount = 0;
    let uncompletedCount = 0;
    let uncompletedInQueue = 0;

    for (let i = 0; i < n; i++) {
        if (schedulerState.completed[i] === true) {
            completedCount = completedCount + 1;
        } else {
            uncompletedCount = uncompletedCount + 1;
            if (isProcessInQueue(schedulerState.waitingQueue, i) === true) {
                uncompletedInQueue = uncompletedInQueue + 1;
            }
        }
    }

    if (uncompletedCount === 0) {
        schedulerState.allCompleted = true;
    } else if (uncompletedInQueue === uncompletedCount) {
        schedulerState.isDeadlocked = true;
        statusType = "danger";
        explanation = explanation + " CẢNH BÁO DEADLOCK: Toàn bộ " + uncompletedCount + " " + terms.entity.toLowerCase() + " chưa hoàn thành đều đang kẹt trong hàng đợi chờ!";
    }

    // 5. Cap nhat waitedTicks cho cac tien trinh con lai trong waitingQueue
    for (let q = 0; q < schedulerState.waitingQueue.length; q++) {
        let item = schedulerState.waitingQueue[q];
        if (item.processId !== newlyQueuedPid) {
            item.waitedTicks = item.waitedTicks + 1;
        }
    }

    let summary = {
        tick: currentTick,
        useBanker: useBanker,
        processId: pid,
        processName: pName,
        requestVector: req,
        outcome: outcome,
        statusType: statusType,
        explanation: explanation,
        wokenProcesses: wokenProcesses,
        completedNow: completedNow,
        isDeadlocked: schedulerState.isDeadlocked,
        allCompleted: schedulerState.allCompleted,
        waitingCount: schedulerState.waitingQueue.length,
        completedCount: completedCount
    };

    appendTickLog(schedulerState, summary);
    return summary;
}
