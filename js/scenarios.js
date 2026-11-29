/**
 * js/scenarios.js
 * Kho du lieu kich ban mo phong (Tab 2), kich ban doi chieu (Tab 3) va 10 Test Cases (Tab 4).
 */

import { calculateNeedMatrix } from './core/algorithm.js';
import { cloneSystemState } from './utils/helpers.js';

function makeState(id, title, description, n, m, processNames, resourceNames, resource, available, max, allocation) {
    let need = calculateNeedMatrix(max, allocation, n, m);
    return {
        scenarioId: id,
        title: title,
        description: description,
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
        state: makeState(
            "silberschatz_classic",
            "Kịch bản 1: Hệ điều hành chuẩn (Silberschatz 5x3 — Safe)",
            "5 tiến trình (P0–P4) dùng chung 3 loại tài nguyên phần cứng (A: 10, B: 5, C: 7). Phù hợp để thử cấp phát Safe (P1 xin 1,0,2), Wait (P4 xin 3,3,0) và Rollback (P0 xin 0,2,0).",
            5, 3,
            ["P0", "P1", "P2", "P3", "P4"],
            ["A (CPU)", "B (RAM)", "C (I/O)"],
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
            ]
        ),
        quickRequests: [
            { label: "P1 xin (1, 0, 2) [Safe]", processId: 1, request: [1, 0, 2] },
            { label: "P4 xin (3, 3, 0) [Wait sau khi P1 cấp]", processId: 4, request: [3, 3, 0] },
            { label: "P0 xin (0, 2, 0) [Unsafe sau khi P1 cấp]", processId: 0, request: [0, 2, 0] }
        ]
    },
    {
        state: makeState(
            "os_hardware_5x4",
            "Kịch bản 2: Phân bổ Phần cứng 4 Tài nguyên (CS401 Ex1 — Safe)",
            "5 tiến trình cạnh tranh 4 loại tài nguyên (A, B, C, D) với kho rảnh Available = (1, 5, 2, 0). Dùng để kiểm chứng trường hợp nhiều loại tài nguyên và chặn lỗi vượt Need.",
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
            ]
        ),
        quickRequests: [
            { label: "P1 xin (0, 2, 1, 0) [Safe]", processId: 1, request: [0, 2, 1, 0] },
            { label: "P1 xin (2, 1, 1, 0) [Lỗi vượt Need]", processId: 1, request: [2, 1, 1, 0] }
        ]
    },
    {
        state: makeState(
            "unsafe_init_4x3",
            "Kịch bản 3: Trạng thái Không an toàn ngay từ T0 (CS401 Ex2 — Unsafe)",
            "4 tiến trình và 3 tài nguyên với Available = (2, 1, 1). P0, P2, P3 hoàn thành được nhưng P1 bị mắc kẹt do thiếu tài nguyên B (cần 3 > tối đa thu hồi 1).",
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
            ]
        ),
        quickRequests: []
    }
];

export const BENCHMARK_SCENARIO = {
    title: "Bài toán Đối chiếu Đa thuật toán (4 Tiến trình x 3 Tài nguyên)",
    description: "Cùng trạng thái gốc an toàn T0 với Resource = (6, 4, 4), Available = (2, 1, 1) và chuỗi 2 yêu cầu liên tiếp: t=1 P1 xin (1,0,0), t=2 P2 xin (1,0,0).",
    baseState: makeState(
        "benchmark_4x3",
        "Kịch bản Đối chiếu 4x3",
        "Trạng thái gốc dùng chung cho cả 4 chiến lược xử lý Deadlock.",
        4, 3,
        ["P0", "P1", "P2", "P3"],
        ["R0", "R1", "R2"],
        [6, 4, 4],
        [2, 1, 1],
        [
            [3, 2, 1],
            [3, 2, 2],
            [4, 2, 3],
            [2, 2, 2]
        ],
        [
            [1, 1, 0],
            [1, 0, 1],
            [1, 1, 1],
            [1, 1, 1]
        ]
    ),
    requestList: [
        { processId: 1, request: [1, 0, 0], note: "t=1: P1 xin thêm 1 đơn vị R0" },
        { processId: 2, request: [1, 0, 0], note: "t=2: P2 xin thêm 1 đơn vị R0 (Đẩy kho R0 về 0)" }
    ]
};

export function getScenarioById(id) {
    for (let i = 0; i < SIMULATOR_SCENARIOS.length; i++) {
        if (SIMULATOR_SCENARIOS[i].state.scenarioId === id) {
            return {
                state: cloneSystemState(SIMULATOR_SCENARIOS[i].state),
                quickRequests: SIMULATOR_SCENARIOS[i].quickRequests
            };
        }
    }
    return {
        state: cloneSystemState(SIMULATOR_SCENARIOS[0].state),
        quickRequests: SIMULATOR_SCENARIOS[0].quickRequests
    };
}

/**
 * Bo 10 Test Cases chuan (TC01 - TC10) cho Tab 4
 */
export function getMasterTestSuite() {
    let tc01State = cloneSystemState(SIMULATOR_SCENARIOS[0].state);
    let tc02State = cloneSystemState(SIMULATOR_SCENARIOS[1].state);
    let tc03State = cloneSystemState(SIMULATOR_SCENARIOS[2].state);

    // Trang thai ngay sau TC04 (sau khi P1 nhan (1, 0, 2))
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
        "Kho rảnh bằng 0 nhưng P2 có Need = (0, 0) sẵn sàng kết thúc và mở khóa hệ thống.",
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
            group: "Benchmark",
            title: "Đối chiếu 4 chiến lược trên bài toán 4x3 (t=1 P1, t=2 P2)",
            actionType: "BENCHMARK_CHECK",
            inputState: cloneSystemState(BENCHMARK_SCENARIO.baseState),
            requestPayload: BENCHMARK_SCENARIO.requestList,
            expectedStatus: "BENCHMARK_PASS",
            expectedSequence: [],
            expectedSummary: "Banker: 0 DL | Naive: 4 DL | Detection: Kill 1"
        }
    ];
}
