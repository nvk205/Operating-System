/**
<<<<<<< HEAD
 * js/core/validator.js
 * Kiem tra tinh hop le cua trang thai he thong va cac dieu kien vector (C/C++ style).
=======
 * Tệp: js/core/validator.js
 * Nhiệm vụ: Kiểm tra tính hợp lệ của dữ liệu và so sánh vector.
>>>>>>> 5b603b9283c5a8f07a65fe0a8d85a3805fa62668
 */

export function isVectorLessOrEqual(vecA, vecB, m) {
    for (let k = 0; k < m; k++) {
        if (vecA[k] > vecB[k]) {
            return false;
        }
    }
    return true;
}

export function isZeroVector(vec, m) {
    for (let k = 0; k < m; k++) {
        if (vec[k] > 0) {
            return false;
        }
    }
    return true;
}

<<<<<<< HEAD
/**
 * Kiem tra cac rang buoc bat bien (Data Invariants) cua SystemState:
 * 1. Khong am va la so nguyen.
 * 2. Allocation[i][j] <= Max[i][j].
 * 3. Resource[j] == Available[j] + Tong(Allocation[i][j]).
 */
export function validateSystemState(state) {
    let n = state.n;
    let m = state.m;
    let resource = state.resource;
    let available = state.available;
    let max = state.max;
    let allocation = state.allocation;

    if (!Number.isInteger(n) || !Number.isInteger(m) || n < 1 || m < 1) {
        return {
            valid: false,
            errorField: "dimensions",
            message: "Số tiến trình n và số loại tài nguyên m phải là số nguyên dương."
        };
    }

    // 1. Kiem tra Available va Resource khong am
    for (let j = 0; j < m; j++) {
        if (!Number.isInteger(available[j]) || available[j] < 0) {
            return {
                valid: false,
                errorField: "available-" + j,
                message: "Giá trị Available[R" + j + "] = " + available[j] + " không hợp lệ (không được âm)."
            };
        }
        if (resource !== undefined && resource !== null) {
            if (!Number.isInteger(resource[j]) || resource[j] < 0) {
                return {
                    valid: false,
                    errorField: "resource-" + j,
                    message: "Giá trị Resource[R" + j + "] = " + resource[j] + " không hợp lệ (không được âm)."
                };
            }
        }
    }

    // 2. Kiem tra tung o trong Max va Allocation
    for (let i = 0; i < n; i++) {
        for (let j = 0; j < m; j++) {
            if (!Number.isInteger(max[i][j]) || max[i][j] < 0) {
                return {
                    valid: false,
                    errorField: "max-" + i + "-" + j,
                    message: "Giá trị Max[P" + i + "][R" + j + "] không hợp lệ (phải là số nguyên >= 0)."
                };
            }
            if (!Number.isInteger(allocation[i][j]) || allocation[i][j] < 0) {
                return {
                    valid: false,
                    errorField: "alloc-" + i + "-" + j,
                    message: "Giá trị Allocation[P" + i + "][R" + j + "] không hợp lệ (phải là số nguyên >= 0)."
                };
            }
            if (allocation[i][j] > max[i][j]) {
                return {
                    valid: false,
                    errorField: "alloc-" + i + "-" + j,
                    message: "Vi phạm Allocation <= Max tại P" + i + ", R" + j + " (Allocation = " + allocation[i][j] + " > Max = " + max[i][j] + ", làm Need âm)."
                };
            }
        }
    }

    // 3. Kiem tra bao toan tong tai nguyen Resource[j] = Available[j] + sum(Allocation[i][j])
    if (resource !== undefined && resource !== null) {
        for (let j = 0; j < m; j++) {
            let sumAlloc = 0;
            for (let i = 0; i < n; i++) {
                sumAlloc = sumAlloc + allocation[i][j];
            }
            let totalComputed = sumAlloc + available[j];
            if (totalComputed !== resource[j]) {
                return {
                    valid: false,
                    errorField: "resource-" + j,
                    message: "Lệch tổng tài nguyên tại R" + j + ": Tổng Allocation (" + sumAlloc + ") + Available (" + available[j] + ") = " + totalComputed + " khác Resource (" + resource[j] + ")."
                };
            }
        }
    }

    return {
        valid: true,
        errorField: null,
        message: "Dữ liệu trạng thái hệ thống hợp lệ."
    };
}

export function validateRequestPhase1(requestVector, needRow, m, resourceNames) {
    for (let k = 0; k < m; k++) {
        if (!Number.isInteger(requestVector[k]) || requestVector[k] < 0) {
            return {
                valid: false,
                reason: "Yêu cầu chứa giá trị không hợp lệ tại vị trí R" + k + "."
            };
        }
    }

=======
export function validateRequestPhase1(requestVector, needRow, m) {
>>>>>>> 5b603b9283c5a8f07a65fe0a8d85a3805fa62668
    let isValid = isVectorLessOrEqual(requestVector, needRow, m);
    if (isValid === false) {
        let detail = "";
        for (let k = 0; k < m; k++) {
            if (requestVector[k] > needRow[k]) {
<<<<<<< HEAD
                if (detail !== "") {
                    detail = detail + ", ";
                }
                let rName = resourceNames ? resourceNames[k] : ("R" + k);
                detail = detail + rName + " (yêu cầu " + requestVector[k] + " > Need là " + needRow[k] + ")";
            }
        }
        return {
            valid: false,
            reason: "Vượt quá nhu cầu tối đa còn lại (Need) tại: " + detail
        };
    }

    return { valid: true, reason: "" };
}

export function validateRequestPhase2(requestVector, available, m, resourceNames) {
=======
                detail += `R${k} (xin ${requestVector[k]} > Need ${needRow[k]}), `;
            }
        }
        return { valid: false, reason: "Vượt quá nhu cầu tối đa (Need) tại: " + detail };
    }
    return { valid: true, reason: "" };
}

export function validateRequestPhase2(requestVector, available, m) {
>>>>>>> 5b603b9283c5a8f07a65fe0a8d85a3805fa62668
    let isValid = isVectorLessOrEqual(requestVector, available, m);
    if (isValid === false) {
        let detail = "";
        for (let k = 0; k < m; k++) {
            if (requestVector[k] > available[k]) {
<<<<<<< HEAD
                if (detail !== "") {
                    detail = detail + ", ";
                }
                let rName = resourceNames ? resourceNames[k] : ("R" + k);
                detail = detail + rName + " (yêu cầu " + requestVector[k] + " > Available là " + available[k] + ")";
            }
        }
        return {
            valid: false,
            reason: "Không đủ tài nguyên rảnh hiện tại (Available) tại: " + detail
        };
    }

    return { valid: true, reason: "" };
}
=======
                detail += `R${k} (xin ${requestVector[k]} > Available ${available[k]}), `;
            }
        }
        return { valid: false, reason: "Không đủ tài nguyên rảnh (Available) tại: " + detail };
    }
    return { valid: true, reason: "" };
}
>>>>>>> 5b603b9283c5a8f07a65fe0a8d85a3805fa62668
