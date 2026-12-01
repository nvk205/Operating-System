/**
 * js/scenarios.js
 * Kho du lieu kich ban mo phong (Tab 2) va 10 Test Cases (Tab 4).
 */

import { calculateNeedMatrix } from './core/algorithm.js';
import { runContentionBenchmark } from './core/benchmark_engine.js';
import { cloneSystemState, copyDomainMeta } from './utils/helpers.js';

function makeState(id, title, description, n, m, processNames, resourceNames, resource, available, max, allocation, domainMeta) {
    let need = calculateNeedMatrix(max, allocation, n, m);
    return {
        scenarioId: id,
        title: title,
        description: description,
        domainMeta: copyDomainMeta(domainMeta),
        n: n,
        m: m,
        processNames: processNames,
        resourceNames: resourceNames,
        resource: resource,
        available: available,
        max: max,
        allocation: allocation,
        need: need
    };
}

export const SIMULATOR_SCENARIOS = [
    {
        domainMeta: {
            domainLabel: "Hệ điều hành (OS Kernel)",
            resourceUnit: "đơn vị tài nguyên",
            processActionVerb: "cấp phát",
            poolLabel: "kho tài nguyên",
            entityLabel: "Tiến trình"
        },
        state: makeState(
            "silberschatz_classic",
            "Kịch bản 1: Hệ điều hành chuẩn (Silberschatz 5x3 — Safe)",
            "5 tiến trình (P0–P4) dùng chung 3 loại tài nguyên (A: 10, B: 5, C: 7). Thử cấp phát Safe (P1 xin 1,0,2), Wait (P4 xin 3,3,0) và Rollback (P0 xin 0,2,0).",
            5, 3,
            ["P0", "P1", "P2", "P3", "P4"],
            ["A", "B", "C"],
            [10, 5, 7],
            [3, 3, 2],
            [
                [7, 5, 3],
                [3, 2, 2],
                [9, 0, 2],
                [2, 2, 2],
                [4, 3, 3]
            ],
            [
                [0, 1, 0],
                [2, 0, 0],
                [3, 0, 2],
                [2, 1, 1],
                [0, 0, 2]
            ],
            {
                domainLabel: "Hệ điều hành (OS Kernel)",
                resourceUnit: "đơn vị tài nguyên",
                processActionVerb: "cấp phát",
                poolLabel: "kho tài nguyên",
                entityLabel: "Tiến trình"
            }
        ),
        quickRequests: [
            { label: "P1 xin (1, 0, 2) [Safe]", processId: 1, request: [1, 0, 2] },
            { label: "P4 xin (3, 3, 0) [Wait sau P1]", processId: 4, request: [3, 3, 0] },
            { label: "P0 xin (0, 2, 0) [Rollback sau P1]", processId: 0, request: [0, 2, 0] }
        ]
    },
    {
        domainMeta: {
            domainLabel: "Phân bổ Phần cứng (Hardware I/O)",
            resourceUnit: "kênh thiết bị",
            processActionVerb: "cấp phát",
            poolLabel: "kho tài nguyên phần cứng",
            entityLabel: "Tiến trình"
        },
        state: makeState(
            "os_hardware_5x4",
            "Kịch bản 2: Phân bổ Phần cứng 4 Tài nguyên (CS401 Ex1 — Safe)",
            "5 tiến trình cạnh tranh 4 loại tài nguyên (A, B, C, D) với Available = (1, 5, 2, 0). Kiểm chứng nhiều loại tài nguyên và lỗi vượt Need.",
            5, 4,
            ["P0", "P1", "P2", "P3", "P4"],
            ["A", "B", "C", "D"],
            [3, 17, 16, 12],
            [1, 5, 2, 0],
            [
                [0, 2, 1, 0],
                [1, 6, 5, 2],
                [2, 3, 6, 6],
                [0, 6, 5, 2],
                [0, 6, 5, 6]
            ],
            [
                [0, 1, 1, 0],
                [1, 2, 3, 1],
                [1, 3, 6, 5],
                [0, 6, 3, 2],
                [0, 0, 1, 4]
            ],
            {
                domainLabel: "Phân bổ Phần cứng (Hardware I/O)",
                resourceUnit: "kênh thiết bị",
                processActionVerb: "cấp phát",
                poolLabel: "kho tài nguyên phần cứng",
                entityLabel: "Tiến trình"
            }
        ),
        quickRequests: [
            { label: "P1 xin (0, 2, 1, 0) [Safe]", processId: 1, request: [0, 2, 1, 0] },
            { label: "P1 xin (2, 1, 1, 0) [Lỗi vượt Need]", processId: 1, request: [2, 1, 1, 0] }
        ]
    },
    {
        domainMeta: {
            domainLabel: "Hệ điều hành (Unsafe Demo)",
            resourceUnit: "đơn vị tài nguyên",
            processActionVerb: "cấp phát",
            poolLabel: "kho tài nguyên",
            entityLabel: "Tiến trình"
        },
        state: makeState(
            "unsafe_init_4x3",
            "Kịch bản 3: Trạng thái Không an toàn ngay từ T0 (CS401 Ex2 — Unsafe)",
            "4 tiến trình và 3 tài nguyên với Available = (2, 1, 1). P0, P2, P3 chạy được nhưng P1 bị mắc kẹt do thiếu tài nguyên B (cần 3 > tối đa thu hồi 1).",
            4, 3,
            ["P0", "P1", "P2", "P3"],
            ["A", "B", "C"],
            [9, 2, 5],
            [2, 1, 1],
            [
                [2, 1, 1],
                [5, 4, 4],
                [3, 1, 1],
                [1, 1, 1]
            ],
            [
                [1, 0, 1],
                [2, 1, 2],
                [3, 0, 0],
                [1, 0, 1]
            ],
            {
                domainLabel: "Hệ điều hành (Unsafe Demo)",
                resourceUnit: "đơn vị tài nguyên",
                processActionVerb: "cấp phát",
                poolLabel: "kho tài nguyên",
                entityLabel: "Tiến trình"
            }
        ),
        quickRequests: []
    },
    {
        domainMeta: {
            domainLabel: "Nghiệp vụ Tín dụng Ngân hàng",
            resourceUnit: "tỷ/triệu đơn vị quỹ",
            processActionVerb: "giải ngân",
            poolLabel: "két dự trữ",
            entityLabel: "Dự án"
        },
        state: makeState(
            "banking_credit_4x3",
            "Kịch bản 4: Nghiệp vụ Tín dụng Ngân hàng (4 Dự án x 3 Loại Quỹ — Safe)",
            "4 dự án vay vốn (DA0–DA3) chia sẻ 3 quỹ tín dụng: Tiền mặt VND (12), Hạn mức USD (8), Bảo lãnh (6). Két dự trữ hiện có (4, 3, 2).",
            4, 3,
            ["DA0 (BĐS)", "DA1 (Năng lượng)", "DA2 (Xuất khẩu)", "DA3 (Hạ tầng)"],
            ["Tiền mặt VND", "Hạn mức USD", "Bảo lãnh"],
            [12, 8, 6],
            [4, 3, 2],
            [
                [6, 4, 3],
                [7, 3, 2],
                [5, 4, 5],
                [8, 5, 3]
            ],
            [
                [2, 1, 1],
                [3, 2, 0],
                [1, 1, 2],
                [2, 1, 1]
            ],
            {
                domainLabel: "Nghiệp vụ Tín dụng Ngân hàng",
                resourceUnit: "tỷ/triệu đơn vị quỹ",
                processActionVerb: "giải ngân",
                poolLabel: "két dự trữ",
                entityLabel: "Dự án"
            }
        ),
        quickRequests: [
            { label: "DA0 xin giải ngân (2, 1, 1) [Safe]", processId: 0, request: [2, 1, 1] },
            { label: "DA2 xin giải ngân (1, 1, 3) [Wait thiếu Bảo lãnh]", processId: 2, request: [1, 1, 3] },
            { label: "DA3 xin giải ngân (4, 2, 0) [Rollback Unsafe]", processId: 3, request: [4, 2, 0] }
        ]
    }
];

export function getScenarioById(id) {
    for (let i = 0; i < SIMULATOR_SCENARIOS.length; i++) {
        if (SIMULATOR_SCENARIOS[i].state.scenarioId === id) {
            return {
                state: cloneSystemState(SIMULATOR_SCENARIOS[i].state),
                quickRequests: SIMULATOR_SCENARIOS[i].quickRequests,
                domainMeta: copyDomainMeta(SIMULATOR_SCENARIOS[i].domainMeta)
            };
        }
    }
    return {
        state: cloneSystemState(SIMULATOR_SCENARIOS[0].state),
        quickRequests: SIMULATOR_SCENARIOS[0].quickRequests,
        domainMeta: copyDomainMeta(SIMULATOR_SCENARIOS[0].domainMeta)
    };
}

export function getMasterTestSuite() {
    let tc01State = cloneSystemState(SIMULATOR_SCENARIOS[0].state);
    let tc02State = cloneSystemState(SIMULATOR_SCENARIOS[1].state);
    let tc03State = cloneSystemState(SIMULATOR_SCENARIOS[2].state);

    let afterTC04State = makeState(
        "after_tc04",
        "Trạng thái sau TC04 (P1 đã nhận 1,0,2)",
        "Available = (2, 3, 0), Allocation[P1] = (3, 0, 2), Need[P1] = (0, 2, 0).",
        5, 3,
        ["P0", "P1", "P2", "P3", "P4"],
        ["A", "B", "C"],
        [10, 5, 7],
        [2, 3, 0],
        [
            [7, 5, 3],
            [3, 2, 2],
            [9, 0, 2],
            [2, 2, 2],
            [4, 3, 3]
        ],
        [
            [0, 1, 0],
            [3, 0, 2],
            [3, 0, 2],
            [2, 1, 1],
            [0, 0, 2]
        ]
    );

    let tc09State = makeState(
        "boundary_zero_avail",
        "Trường hợp biên Available = (0, 0)",
        "Kho rảnh bằng 0 nhưng P2 có Need = (0, 0) sẵn sàng kết thúc.",
        3, 2,
        ["P0", "P1", "P2"],
        ["R0", "R1"],
        [1, 2],
        [0, 0],
        [
            [1, 1],
            [1, 1],
            [0, 1]
        ],
        [
            [1, 0],
            [0, 1],
            [0, 1]
        ]
    );

    return [
        {
            testId: "TC01",
            group: "Safety Algorithm",
            title: "Hệ thống chuẩn 5x3 Silberschatz (Available = 3,3,2)",
            actionType: "SAFETY_CHECK",
            inputState: tc01State,
            requestPayload: null,
            expectedStatus: "SAFE",
            expectedSequence: [1, 3, 4, 0, 2],
            expectedSummary: "SAFE — <P1, P3, P4, P0, P2>"
        },
        {
            testId: "TC02",
            group: "Safety Algorithm",
            title: "Hệ thống 5x4 CS401 Ex1 (Available = 1,5,2,0)",
            actionType: "SAFETY_CHECK",
            inputState: tc02State,
            requestPayload: null,
            expectedStatus: "SAFE",
            expectedSequence: [0, 3, 4, 1, 2],
            expectedSummary: "SAFE — <P0, P3, P4, P1, P2>"
        },
        {
            testId: "TC03",
            group: "Safety Algorithm",
            title: "Trạng thái Unsafe ban đầu 4x3 CS401 Ex2 (Available = 2,1,1)",
            actionType: "SAFETY_CHECK",
            inputState: tc03State,
            requestPayload: null,
            expectedStatus: "UNSAFE",
            expectedSequence: [],
            expectedSummary: "UNSAFE — Kẹt tiến trình P1"
        },
        {
            testId: "TC04",
            group: "Resource-Request",
            title: "Từ TC01, P1 yêu cầu (1, 0, 2) -> Cấp phát hợp lệ",
            actionType: "RESOURCE_REQUEST",
            inputState: cloneSystemState(tc01State),
            requestPayload: { processId: 1, requestVector: [1, 0, 2] },
            expectedStatus: "GRANTED_SAFE",
            expectedSequence: [1, 3, 4, 0, 2],
            expectedSummary: "GRANTED_SAFE — Avail mới (2,3,0)"
        },
        {
            testId: "TC05",
            group: "Resource-Request",
            title: "Sau TC04, P4 yêu cầu (3, 3, 0) -> Vượt Available (Chờ)",
            actionType: "RESOURCE_REQUEST",
            inputState: cloneSystemState(afterTC04State),
            requestPayload: { processId: 4, requestVector: [3, 3, 0] },
            expectedStatus: "WAIT_INSUFFICIENT_AVAILABLE",
            expectedSequence: [],
            expectedSummary: "WAIT — Thiếu tài nguyên A (3 > 2)"
        },
        {
            testId: "TC06",
            group: "Rollback",
            title: "Sau TC04, P0 yêu cầu (0, 2, 0) -> Unsafe & Rollback",
            actionType: "RESOURCE_REQUEST",
            inputState: cloneSystemState(afterTC04State),
            requestPayload: { processId: 0, requestVector: [0, 2, 0] },
            expectedStatus: "DENIED_UNSAFE_ROLLBACK",
            expectedSequence: [],
            expectedSummary: "DENIED_UNSAFE_ROLLBACK — Khôi phục (2,3,0)"
        },
        {
            testId: "TC07",
            group: "Lỗi giao thức",
            title: "Từ TC02, P1 yêu cầu (2, 1, 1, 0) -> Vượt quá Need[1]",
            actionType: "RESOURCE_REQUEST",
            inputState: cloneSystemState(tc02State),
            requestPayload: { processId: 1, requestVector: [2, 1, 1, 0] },
            expectedStatus: "ERROR_EXCEED_NEED",
            expectedSequence: [],
            expectedSummary: "ERROR_EXCEED_NEED — A: 2 > Need 0"
        },
        {
            testId: "TC08",
            group: "Input Validator",
            title: "Kiểm tra 3 lỗi bất biến (Số âm, Alloc > Max, Lệch Resource)",
            actionType: "VALIDATOR_CHECK",
            inputState: cloneSystemState(tc01State),
            requestPayload: null,
            expectedStatus: "INVALID_STATE",
            expectedSequence: [],
            expectedSummary: "Chặn đủ 3/3 trường hợp nhập sai"
        },
        {
            testId: "TC09",
            group: "Trường hợp biên",
            title: "Kho rảnh Available = (0, 0) nhưng P2 có Need = (0, 0)",
            actionType: "SAFETY_CHECK",
            inputState: tc09State,
            requestPayload: null,
            expectedStatus: "SAFE",
            expectedSequence: [2, 0, 1],
            expectedSummary: "SAFE — <P2, P0, P1>"
        },
        {
            testId: "TC10",
            group: "Benchmark Engine",
            title: "Kiểm chứng Benchmark đa phiên (Seed 2026, HIGH contention, 20 trials)",
            actionType: "BENCHMARK_CHECK",
            inputState: null,
            requestPayload: { n: 6, m: 3, trials: 20, seed: 2026, detInterval: 6 },
            expectedStatus: "BENCHMARK_PASS",
            expectedSequence: [],
            expectedSummary: "Banker: 0% DL | Naive > 0% DL"
        }
    ];
}
