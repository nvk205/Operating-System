/**
 * js/utils/helpers.js
 * Cac ham tien ich dung chung: sao chep sau mang/ma tran va dinh dang chuoi.
 */

export function copyVector(source, m) {
    let dest = new Array(m);
    for (let j = 0; j < m; j++) {
        dest[j] = source[j];
    }
    return dest;
}

export function copyMatrix(source, n, m) {
    let dest = new Array(n);
    for (let i = 0; i < n; i++) {
        dest[i] = new Array(m);
        for (let j = 0; j < m; j++) {
            dest[i][j] = source[i][j];
        }
    }
    return dest;
}

export function copyStringArray(source, len) {
    let dest = new Array(len);
    for (let i = 0; i < len; i++) {
        dest[i] = source[i];
    }
    return dest;
}

export function copyDomainMeta(meta) {
    if (!meta) {
        return {
            domainLabel: "Hệ điều hành (OS Kernel)",
            resourceUnit: "đơn vị tài nguyên",
            processActionVerb: "cấp phát",
            poolLabel: "kho tài nguyên",
            entityLabel: "Tiến trình"
        };
    }
    return {
        domainLabel: meta.domainLabel || "Hệ điều hành",
        resourceUnit: meta.resourceUnit || "đơn vị",
        processActionVerb: meta.processActionVerb || "cấp phát",
        poolLabel: meta.poolLabel || "kho tài nguyên",
        entityLabel: meta.entityLabel || "Tiến trình"
    };
}

export function cloneSystemState(state) {
    let n = state.n;
    let m = state.m;
    return {
        scenarioId: state.scenarioId || "custom",
        title: state.title || "Trang thai tuy chinh",
        description: state.description || "",
        domainMeta: copyDomainMeta(state.domainMeta),
        n: n,
        m: m,
        processNames: state.processNames ? copyStringArray(state.processNames, n) : buildDefaultProcessNames(n),
        resourceNames: state.resourceNames ? copyStringArray(state.resourceNames, m) : buildDefaultResourceNames(m),
        resource: copyVector(state.resource, m),
        available: copyVector(state.available, m),
        max: copyMatrix(state.max, n, m),
        allocation: copyMatrix(state.allocation, n, m),
        need: copyMatrix(state.need, n, m)
    };
}

export function buildDefaultProcessNames(n) {
    let names = new Array(n);
    for (let i = 0; i < n; i++) {
        names[i] = "P" + i;
    }
    return names;
}

export function buildDefaultResourceNames(m) {
    let letters = ["A", "B", "C", "D", "E", "F"];
    let names = new Array(m);
    for (let j = 0; j < m; j++) {
        names[j] = j < letters.length ? letters[j] : ("R" + j);
    }
    return names;
}

export function formatVector(vec, m) {
    let len = m !== undefined ? m : vec.length;
    let result = "(";
    for (let j = 0; j < len; j++) {
        result = result + vec[j];
        if (j < len - 1) {
            result = result + ", ";
        }
    }
    result = result + ")";
    return result;
}

export function formatSequence(seq) {
    if (!seq || seq.length === 0) {
        return "Khong ton tai";
    }
    let result = "<";
    for (let i = 0; i < seq.length; i++) {
        result = result + "P" + seq[i];
        if (i < seq.length - 1) {
            result = result + ", ";
        }
    }
    result = result + ">";
    return result;
}

export function formatProcessList(indices) {
    let result = "";
    for (let i = 0; i < indices.length; i++) {
        result = result + "P" + indices[i];
        if (i < indices.length - 1) {
            result = result + ", ";
        }
    }
    return result;
}

export function getRandomInt(minVal, maxVal) {
    if (maxVal <= minVal) {
        return minVal;
    }
    let range = maxVal - minVal + 1;
    return minVal + Math.floor(Math.random() * range);
}
