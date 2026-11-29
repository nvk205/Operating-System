/**
 * js/core/workload.js
 * Bo sinh tai co hat giong (Seeded Park-Miller LCG) theo phong cach C/C++.
 * Dam bao 4 chien luoc xu ly Deadlock nhan cung mot tap du lieu dau vao
 * de do luong hieu suat khach quan.
 */

export function createSeededRng(seed) {
    let s = Math.floor(seed) % 2147483647;
    if (s <= 0) {
        s = s + 2147483646;
    }
    return { state: s };
}

export function rngNextFloat(rng) {
    rng.state = (rng.state * 48271) % 2147483647;
    return (rng.state - 1) / 2147483646.0;
}

export function rngNextInt(rng, lo, hi) {
    if (hi <= lo) {
        return lo;
    }
    let span = hi - lo + 1;
    return lo + Math.floor(rngNextFloat(rng) * span);
}

/**
 * Sinh mot phien mo phong (instance) gom resource, max, allocation ban dau
 * va chuoi su kien yeu cau (events) theo muc do tranh chap: "LOW" | "MEDIUM" | "HIGH"
 */
export function generateSeededWorkloadInstance(n, m, contentionLevel, rng) {
    let resLo = 12;
    let resHi = 16;
    let ratioLo = 0.24;
    let ratioHi = 0.48;

    if (contentionLevel === "LOW") {
        resLo = Math.max(14, n * 3);
        resHi = Math.max(18, n * 4);
        ratioLo = 0.15;
        ratioHi = 0.34;
    } else if (contentionLevel === "HIGH") {
        resLo = Math.max(8, Math.floor(n * 1.5));
        resHi = Math.max(12, Math.floor(n * 2.1));
        ratioLo = 0.45;
        ratioHi = 0.78;
    } else {
        resLo = Math.max(12, n * 2);
        resHi = Math.max(16, Math.floor(n * 2.6));
        ratioLo = 0.24;
        ratioHi = 0.48;
    }

    let resource = new Array(m);
    let available = new Array(m);
    for (let j = 0; j < m; j++) {
        let val = rngNextInt(rng, resLo, resHi);
        resource[j] = val;
        available[j] = val;
    }

    let maxMat = new Array(n);
    let allocMat = new Array(n);
    for (let i = 0; i < n; i++) {
        maxMat[i] = new Array(m);
        allocMat[i] = new Array(m);
        for (let j = 0; j < m; j++) {
            let loM = Math.floor(resource[j] * ratioLo);
            if (loM < 1) {
                loM = 1;
            }
            let hiM = Math.floor(resource[j] * ratioHi);
            if (hiM > resource[j]) {
                hiM = resource[j];
            }
            if (hiM < loM) {
                hiM = loM;
            }
            maxMat[i][j] = rngNextInt(rng, loM, hiM);
            allocMat[i][j] = 0;
        }
    }

    let totalEvents = n * 14;
    let events = new Array(totalEvents);
    for (let e = 0; e < totalEvents; e++) {
        let pid = rngNextInt(rng, 0, n - 1);
        let fracs = new Array(m);
        for (let j = 0; j < m; j++) {
            fracs[j] = rngNextFloat(rng);
        }
        events[e] = { pid: pid, fracs: fracs };
    }

    return {
        n: n,
        m: m,
        resource: resource,
        available: available,
        max: maxMat,
        allocation: allocMat,
        events: events
    };
}
