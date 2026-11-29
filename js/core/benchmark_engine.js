/**
 * js/core/benchmark_engine.js
 * Dong co mo phong vong doi day du (Request -> Cap phat -> Hoan thanh giai phong -> Danh thuc hang doi)
 * de do luong hieu suat dinh luong giua 4 chien luoc va danh gia do phuc tap O(m * n^2).
 */

import { isVectorLessOrEqual, isZeroVector } from './validator.js';
import { calculateNeedMatrix, runSafetyAlgorithm } from './algorithm.js';
import { createSeededRng, generateSeededWorkloadInstance } from './workload.js';
import { copyVector, copyMatrix } from '../utils/helpers.js';

function detectDeadlockWithOps(avail, alloc, waitingReq, n, m) {
    let work = copyVector(avail, m);
    let finish = new Array(n);
    let ops = 0;

    for (let i = 0; i < n; i++) {
        if (isZeroVector(alloc[i], m) === true) {
            finish[i] = true;
        } else {
            finish[i] = false;
        }
    }

    let progress = true;
    while (progress === true) {
        progress = false;
        for (let i = 0; i < n; i++) {
            if (finish[i] === false) {
                let ok = true;
                for (let j = 0; j < m; j++) {
                    ops = ops + 1;
                    if (waitingReq[i][j] > work[j]) {
                        ok = false;
                        break;
                    }
                }
                if (ok === true) {
                    for (let j = 0; j < m; j++) {
                        work[j] = work[j] + alloc[i][j];
                    }
                    finish[i] = true;
                    progress = true;
                }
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

    return { deadlocked: deadlocked, ops: ops };
}

function runSingleTrial(strategy, instance, detInterval) {
    let n = instance.n;
    let m = instance.m;
    let resource = instance.resource;
    let avail = copyVector(instance.available, m);
    let alloc = copyMatrix(instance.allocation, n, m);
    let need = calculateNeedMatrix(instance.max, instance.allocation, n, m);
    let events = instance.events;

    let completed = new Array(n);
    let isWaiting = new Array(n);
    let waitingReq = new Array(n);
    let prevTicksLeft = new Array(n);

    for (let i = 0; i < n; i++) {
        completed[i] = false;
        isWaiting[i] = false;
        prevTicksLeft[i] = 0;
        waitingReq[i] = new Array(m);
        for (let j = 0; j < m; j++) {
            waitingReq[i][j] = 0;
        }
    }

    let totalReqs = 0;
    let accepted = 0;
    let delayed = 0;
    let kills = 0;
    let totalOps = 0;
    let utilSum = 0.0;
    let utilSamples = 0;
    let deadlockedSession = false;

    let totalRes = 0;
    for (let j = 0; j < m; j++) {
        totalRes = totalRes + resource[j];
    }

    function tryCompleteProcess(pid) {
        if (isZeroVector(need[pid], m) === true) {
            for (let j = 0; j < m; j++) {
                avail[j] = avail[j] + alloc[pid][j];
                alloc[pid][j] = 0;
                waitingReq[pid][j] = 0;
            }
            completed[pid] = true;
            isWaiting[pid] = false;
            return true;
        }
        return false;
    }

    function wakeWaitingProcesses() {
        let woke = true;
        while (woke === true) {
            woke = false;
            for (let p = 0; p < n; p++) {
                if (completed[p] === false && isWaiting[p] === true) {
                    let req = waitingReq[p];
                    if (isVectorLessOrEqual(req, avail, m) === true) {
                        if (strategy === "banker") {
                            for (let j = 0; j < m; j++) {
                                avail[j] = avail[j] - req[j];
                                alloc[p][j] = alloc[p][j] + req[j];
                                need[p][j] = need[p][j] - req[j];
                            }
                            let sRes = runSafetyAlgorithm(avail, instance.max, alloc, need, n, m, null);
                            totalOps = totalOps + sRes.operationCount;
                            if (sRes.isSafe === true) {
                                isWaiting[p] = false;
                                for (let j = 0; j < m; j++) {
                                    waitingReq[p][j] = 0;
                                }
                                tryCompleteProcess(p);
                                woke = true;
                            } else {
                                for (let j = 0; j < m; j++) {
                                    avail[j] = avail[j] + req[j];
                                    alloc[p][j] = alloc[p][j] - req[j];
                                    need[p][j] = need[p][j] + req[j];
                                }
                            }
                        } else if (strategy === "prevention") {
                            for (let j = 0; j < m; j++) {
                                avail[j] = avail[j] - req[j];
                                alloc[p][j] = alloc[p][j] + req[j];
                                need[p][j] = need[p][j] - req[j];
                                waitingReq[p][j] = 0;
                            }
                            isWaiting[p] = false;
                            prevTicksLeft[p] = 3;
                            woke = true;
                        } else {
                            for (let j = 0; j < m; j++) {
                                avail[j] = avail[j] - req[j];
                                alloc[p][j] = alloc[p][j] + req[j];
                                need[p][j] = need[p][j] - req[j];
                                waitingReq[p][j] = 0;
                            }
                            isWaiting[p] = false;
                            tryCompleteProcess(p);
                            woke = true;
                        }
                    }
                }
            }
        }
    }

    function sampleUtilization() {
        let sumAvail = 0;
        for (let j = 0; j < m; j++) {
            sumAvail = sumAvail + avail[j];
        }
        if (totalRes > 0) {
            utilSum = utilSum + ((totalRes - sumAvail) / totalRes);
            utilSamples = utilSamples + 1;
        }
    }

    let stepsSinceDetect = 0;

    for (let e = 0; e < events.length; e++) {
        // Tien trinh Prevention hoan tat theo chu ky giu tron Max
        if (strategy === "prevention") {
            let freedAny = false;
            for (let p = 0; p < n; p++) {
                if (completed[p] === false && prevTicksLeft[p] > 0) {
                    prevTicksLeft[p] = prevTicksLeft[p] - 1;
                    if (prevTicksLeft[p] === 0) {
                        for (let j = 0; j < m; j++) {
                            avail[j] = avail[j] + alloc[p][j];
                            alloc[p][j] = 0;
                        }
                        completed[p] = true;
                        freedAny = true;
                    }
                }
            }
            if (freedAny === true) {
                wakeWaitingProcesses();
            }
        }

        // Dem so tien trinh con hoat dong
        let activeList = [];
        let activeCount = 0;
        for (let i = 0; i < n; i++) {
            if (completed[i] === false) {
                activeList[activeCount] = i;
                activeCount = activeCount + 1;
            }
        }
        if (activeCount === 0) {
            break;
        }

        if (strategy === "prevention") {
            let unstarted = [];
            let unstartedCount = 0;
            for (let k = 0; k < activeCount; k++) {
                let idx = activeList[k];
                if (isWaiting[idx] === false && prevTicksLeft[idx] === 0) {
                    unstarted[unstartedCount] = idx;
                    unstartedCount = unstartedCount + 1;
                }
            }

            if (unstartedCount > 0) {
                let targetPid = events[e].pid;
                let foundInUnstarted = false;
                for (let k = 0; k < unstartedCount; k++) {
                    if (unstarted[k] === targetPid) {
                        foundInUnstarted = true;
                        break;
                    }
                }
                if (foundInUnstarted === false) {
                    targetPid = unstarted[targetPid % unstartedCount];
                }

                let reqFull = copyVector(need[targetPid], m);
                totalReqs = totalReqs + 1;
                totalOps = totalOps + m;

                if (isVectorLessOrEqual(reqFull, avail, m) === true) {
                    for (let j = 0; j < m; j++) {
                        avail[j] = avail[j] - reqFull[j];
                        alloc[targetPid][j] = alloc[targetPid][j] + reqFull[j];
                        need[targetPid][j] = need[targetPid][j] - reqFull[j];
                    }
                    accepted = accepted + 1;
                    prevTicksLeft[targetPid] = 3;
                } else {
                    delayed = delayed + 1;
                    isWaiting[targetPid] = true;
                    waitingReq[targetPid] = reqFull;
                }
            }

            // Tinh hieu suat su dung thuc te (tien trinh giu Max tu dau nhung dung dan)
            let effUsed = 0.0;
            for (let p = 0; p < n; p++) {
                if (prevTicksLeft[p] > 0) {
                    let stageFrac = (4 - prevTicksLeft[p]) / 3.0;
                    let heldSum = 0;
                    for (let j = 0; j < m; j++) {
                        heldSum = heldSum + alloc[p][j];
                    }
                    effUsed = effUsed + (heldSum * stageFrac * 0.65);
                }
            }
            if (totalRes > 0) {
                utilSum = utilSum + (effUsed / totalRes);
                utilSamples = utilSamples + 1;
            }
            continue;
        }

        // Cac chien luoc Banker, Naive, Detection
        let nonWaitList = [];
        let nonWaitCount = 0;
        for (let k = 0; k < activeCount; k++) {
            let idx = activeList[k];
            if (isWaiting[idx] === false) {
                nonWaitList[nonWaitCount] = idx;
                nonWaitCount = nonWaitCount + 1;
            }
        }

        if (nonWaitCount === 0) {
            if (strategy === "naive") {
                deadlockedSession = true;
                break;
            } else if (strategy === "detection") {
                let detNow = detectDeadlockWithOps(avail, alloc, waitingReq, n, m);
                totalOps = totalOps + detNow.ops;
                if (detNow.deadlocked.length > 0) {
                    let victim = detNow.deadlocked[0];
                    let maxHeld = -1;
                    for (let d = 0; d < detNow.deadlocked.length; d++) {
                        let pIdx = detNow.deadlocked[d];
                        let hSum = 0;
                        for (let j = 0; j < m; j++) {
                            hSum = hSum + alloc[pIdx][j];
                        }
                        if (hSum > maxHeld) {
                            maxHeld = hSum;
                            victim = pIdx;
                        }
                    }
                    for (let j = 0; j < m; j++) {
                        avail[j] = avail[j] + alloc[victim][j];
                        alloc[victim][j] = 0;
                        need[victim][j] = 0;
                        waitingReq[victim][j] = 0;
                    }
                    completed[victim] = true;
                    isWaiting[victim] = false;
                    kills = kills + 1;
                    wakeWaitingProcesses();
                    continue;
                } else {
                    break;
                }
            } else {
                break;
            }
        }

        let pid = events[e].pid;
        if (completed[pid] === true || isWaiting[pid] === true) {
            pid = nonWaitList[pid % nonWaitCount];
        }

        let fracs = events[e].fracs;
        let req = new Array(m);
        let allZero = true;
        for (let j = 0; j < m; j++) {
            if (need[pid][j] > 0) {
                let cap = Math.floor((need[pid][j] + 1) / 2);
                if (cap < 1) cap = 1;
                let val = Math.floor(fracs[j] * cap) + 1;
                if (val > need[pid][j]) val = need[pid][j];
                if (fracs[j] < 0.2) val = 0;
                req[j] = val;
                if (val > 0) allZero = false;
            } else {
                req[j] = 0;
            }
        }
        if (allZero === true) {
            for (let j = 0; j < m; j++) {
                if (need[pid][j] > 0) {
                    req[j] = 1;
                    break;
                }
            }
        }

        totalReqs = totalReqs + 1;
        stepsSinceDetect = stepsSinceDetect + 1;
        totalOps = totalOps + m;

        if (strategy === "banker") {
            if (isVectorLessOrEqual(req, avail, m) === false) {
                delayed = delayed + 1;
                isWaiting[pid] = true;
                waitingReq[pid] = req;
            } else {
                for (let j = 0; j < m; j++) {
                    avail[j] = avail[j] - req[j];
                    alloc[pid][j] = alloc[pid][j] + req[j];
                    need[pid][j] = need[pid][j] - req[j];
                }
                let sRes = runSafetyAlgorithm(avail, instance.max, alloc, need, n, m, null);
                totalOps = totalOps + sRes.operationCount;
                if (sRes.isSafe === true) {
                    accepted = accepted + 1;
                    sampleUtilization();
                    if (tryCompleteProcess(pid) === true) {
                        wakeWaitingProcesses();
                    }
                    continue;
                } else {
                    for (let j = 0; j < m; j++) {
                        avail[j] = avail[j] + req[j];
                        alloc[pid][j] = alloc[pid][j] - req[j];
                        need[pid][j] = need[pid][j] + req[j];
                    }
                    delayed = delayed + 1;
                    isWaiting[pid] = true;
                    waitingReq[pid] = req;
                }
            }
        } else if (strategy === "naive") {
            if (isVectorLessOrEqual(req, avail, m) === true) {
                for (let j = 0; j < m; j++) {
                    avail[j] = avail[j] - req[j];
                    alloc[pid][j] = alloc[pid][j] + req[j];
                    need[pid][j] = need[pid][j] - req[j];
                }
                accepted = accepted + 1;
                sampleUtilization();
                if (tryCompleteProcess(pid) === true) {
                    wakeWaitingProcesses();
                }
                continue;
            } else {
                delayed = delayed + 1;
                isWaiting[pid] = true;
                waitingReq[pid] = req;
            }
        } else if (strategy === "detection") {
            if (isVectorLessOrEqual(req, avail, m) === true) {
                for (let j = 0; j < m; j++) {
                    avail[j] = avail[j] - req[j];
                    alloc[pid][j] = alloc[pid][j] + req[j];
                    need[pid][j] = need[pid][j] - req[j];
                }
                accepted = accepted + 1;
                sampleUtilization();
                if (tryCompleteProcess(pid) === true) {
                    wakeWaitingProcesses();
                }
            } else {
                delayed = delayed + 1;
                isWaiting[pid] = true;
                waitingReq[pid] = req;
                sampleUtilization();
            }

            if (stepsSinceDetect >= detInterval) {
                stepsSinceDetect = 0;
                let detRes = detectDeadlockWithOps(avail, alloc, waitingReq, n, m);
                totalOps = totalOps + detRes.ops;
                if (detRes.deadlocked.length > 0) {
                    let victim = detRes.deadlocked[0];
                    let maxHeld = -1;
                    for (let d = 0; d < detRes.deadlocked.length; d++) {
                        let pIdx = detRes.deadlocked[d];
                        let hSum = 0;
                        for (let j = 0; j < m; j++) {
                            hSum = hSum + alloc[pIdx][j];
                        }
                        if (hSum > maxHeld) {
                            maxHeld = hSum;
                            victim = pIdx;
                        }
                    }
                    for (let j = 0; j < m; j++) {
                        avail[j] = avail[j] + alloc[victim][j];
                        alloc[victim][j] = 0;
                        need[victim][j] = 0;
                        waitingReq[victim][j] = 0;
                    }
                    completed[victim] = true;
                    isWaiting[victim] = false;
                    kills = kills + 1;
                    wakeWaitingProcesses();
                }
            }
            continue;
        }

        sampleUtilization();
    }

    if (strategy === "naive") {
        let remCount = 0;
        let waitingRemCount = 0;
        for (let i = 0; i < n; i++) {
            if (completed[i] === false) {
                remCount = remCount + 1;
                if (isWaiting[i] === true) {
                    waitingRemCount = waitingRemCount + 1;
                }
            }
        }
        if (remCount > 0 && remCount === waitingRemCount) {
            deadlockedSession = true;
        }
    }

    let avgUtil = utilSamples > 0 ? ((utilSum / utilSamples) * 100.0) : 0.0;
    return {
        reqs: totalReqs,
        accepted: accepted,
        delayed: delayed,
        deadlocked: deadlockedSession ? 1 : 0,
        kills: kills,
        ops: totalOps,
        util: avgUtil
    };
}

/**
 * Thuc nghiem A: Danh gia theo 3 muc do tranh chap (LOW, MEDIUM, HIGH)
 */
export function runContentionBenchmark(config) {
    let n = config.n || 6;
    let m = config.m || 3;
    let trials = config.trials || 60;
    let seed = config.seed || 2026;
    let detInterval = config.detInterval || 6;

    let levels = ["LOW", "MEDIUM", "HIGH"];
    let levelLabels = [
        "Tải nhẹ (Low Contention)",
        "Tải trung bình (Medium)",
        "Tải cao (High Contention)"
    ];
    let strategies = [
        { id: "banker", name: "Banker's Algorithm (Avoidance)" },
        { id: "naive", name: "Cấp phát Ngây thơ (Ostrich)" },
        { id: "prevention", name: "Ngăn chặn (Prevention - Hold & Wait)" },
        { id: "detection", name: "Phát hiện & Phục hồi (Detection)" }
    ];

    let allRows = [];
    let rowIdx = 0;

    for (let l = 0; l < levels.length; l++) {
        let lvl = levels[l];
        let rng = createSeededRng(seed + (l * 101));
        let instances = new Array(trials);
        for (let t = 0; t < trials; t++) {
            instances[t] = generateSeededWorkloadInstance(n, m, lvl, rng);
        }

        for (let s = 0; s < strategies.length; s++) {
            let strat = strategies[s];
            let sumReqs = 0;
            let sumAcc = 0;
            let sumDel = 0;
            let sumDl = 0;
            let sumKills = 0;
            let sumOps = 0;
            let sumUtil = 0.0;

            for (let t = 0; t < trials; t++) {
                let res = runSingleTrial(strat.id, instances[t], detInterval);
                sumReqs = sumReqs + res.reqs;
                sumAcc = sumAcc + res.accepted;
                sumDel = sumDel + res.delayed;
                sumDl = sumDl + res.deadlocked;
                sumKills = sumKills + res.kills;
                sumOps = sumOps + res.ops;
                sumUtil = sumUtil + res.util;
            }

            let accRate = sumReqs > 0 ? ((sumAcc / sumReqs) * 100.0) : 0.0;
            let dlRate = trials > 0 ? ((sumDl / trials) * 100.0) : 0.0;
            let avgUtil = trials > 0 ? (sumUtil / trials) : 0.0;
            let avgKills = trials > 0 ? (sumKills / trials) : 0.0;
            let avgOps = sumReqs > 0 ? (sumOps / sumReqs) : 0.0;

            allRows[rowIdx] = {
                level: lvl,
                levelLabel: levelLabels[l],
                strategyId: strat.id,
                strategyName: strat.name,
                trials: trials,
                totalRequests: sumReqs,
                acceptanceRate: Number(accRate.toFixed(1)),
                deadlockRate: Number(dlRate.toFixed(1)),
                utilizationRate: Number(avgUtil.toFixed(1)),
                avgKillsPerTrial: Number(avgKills.toFixed(2)),
                avgOpsPerRequest: Number(avgOps.toFixed(1))
            };
            rowIdx = rowIdx + 1;
        }
    }

    return allRows;
}

/**
 * Thuc nghiem B: Danh gia Kha nang mo rong & Do phuc tap O(m * n^2) theo quy mo n
 */
export function runScalabilityBenchmark(m, seed, detInterval) {
    let nSizes = [5, 10, 20, 40, 80, 120];
    let results = new Array(nSizes.length);
    let rng = createSeededRng(seed || 2026);
    let interval = detInterval || 6;

    for (let idx = 0; idx < nSizes.length; idx++) {
        let n = nSizes[idx];
        let inst = generateSeededWorkloadInstance(n, m, "MEDIUM", rng);
        let need = calculateNeedMatrix(inst.max, inst.allocation, n, m);

        // Tao trang thai an toan giua chu ky (khoang 30% tai nguyen dang cap phat)
        let testAvail = new Array(m);
        let testAlloc = new Array(n);
        let testNeed = new Array(n);
        for (let j = 0; j < m; j++) {
            testAvail[j] = inst.resource[j];
        }
        for (let i = 0; i < n; i++) {
            testAlloc[i] = new Array(m);
            testNeed[i] = new Array(m);
            for (let j = 0; j < m; j++) {
                let held = Math.floor(inst.max[i][j] * 0.25);
                if (held > testAvail[j]) held = 0;
                testAlloc[i][j] = held;
                testAvail[j] = testAvail[j] - held;
                testNeed[i][j] = need[i][j] - held;
            }
        }

        // Do so phep so sanh va thoi gian thuc thi Banker (200 lan lap khu nhieu)
        let iterations = 200;
        let bankerOps = 0;
        let t0 = performance.now();
        for (let r = 0; r < iterations; r++) {
            let sRes = runSafetyAlgorithm(testAvail, inst.max, testAlloc, testNeed, n, m, null);
            bankerOps = m + sRes.operationCount;
        }
        let t1 = performance.now();
        let bankerMicros = ((t1 - t0) * 1000.0) / iterations;

        // Do cap phat truc tiep Naive / Prevention: O(m)
        let dummyReq = new Array(m);
        for (let j = 0; j < m; j++) dummyReq[j] = 1;
        let t2 = performance.now();
        for (let r = 0; r < iterations; r++) {
            isVectorLessOrEqual(dummyReq, testAvail, m);
        }
        let t3 = performance.now();
        let directMicros = ((t3 - t2) * 1000.0) / iterations;
        let directOps = m;

        // Detection & Recovery: chay dinh ky moi detInterval buoc -> chi phi trung binh O(m) + O(m*n^2)/K
        let detAvgOps = m + (bankerOps / interval);
        let detAvgMicros = directMicros + (bankerMicros / interval);

        results[idx] = {
            n: n,
            m: m,
            bankerOps: Math.round(bankerOps),
            directOps: Math.round(directOps),
            detectionOps: Number(detAvgOps.toFixed(1)),
            bankerMicros: Number(bankerMicros.toFixed(2)),
            directMicros: Number(directMicros.toFixed(2)),
            detectionMicros: Number(detAvgMicros.toFixed(2))
        };
    }

    return results;
}
