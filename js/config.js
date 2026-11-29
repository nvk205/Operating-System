/**
 * js/config.js
 * Hang so cau hinh he thong, thong tin nhom va lo trinh 12 tuan.
 */

export const APP_CONFIG = {
    MIN_PROCESSES: 2,
    MAX_PROCESSES: 10,
    MIN_RESOURCES: 2,
    MAX_RESOURCES: 6,
    DEFAULT_SPEED_MS: 900,
    MIN_SPEED_MS: 250,
    MAX_SPEED_MS: 2000
};

export const REQUEST_STATUS_LABELS = {
    GRANTED_SAFE: "Chấp thuận cấp phát (Safe)",
    DENIED_UNSAFE_ROLLBACK: "Từ chối & Rollback (Unsafe)",
    WAIT_INSUFFICIENT_AVAILABLE: "Tạm hoãn - Thiếu Available (Wait)",
    ERROR_EXCEED_NEED: "Lỗi vi phạm - Vượt Need",
    ERROR_INVALID_PROCESS: "Lỗi mã tiến trình không hợp lệ"
};

export const TEAM_MEMBERS = [
    {
        id: "TV1",
        name: "Thành viên 1",
        role: "Phụ trách Thuật toán lõi (Core Algorithm)",
        files: "js/core/algorithm.js, js/utils/helpers.js",
        tasks: "Cài đặt tính ma trận Need, Safety Algorithm, Resource-Request Algorithm và cơ chế Rollback theo quy ước tường minh C/C++."
    },
    {
        id: "TV2",
        name: "Thành viên 2",
        role: "Phụ trách Dữ liệu, Sinh Request & Kiểm thử",
        files: "js/core/validator.js, js/core/generator.js, js/core/comparator.js, js/scenarios.js",
        tasks: "Xây dựng bộ lọc ràng buộc dữ liệu, 3 chế độ sinh yêu cầu tự động, mô-đun đối chiếu đa thuật toán và bộ 10 Test Cases (TC01–TC10)."
    },
    {
        id: "TV3",
        name: "Thành viên 3",
        role: "Phụ trách Giao diện & Nội dung học thuật",
        files: "index.html, css/base.css, css/components.css, css/simulation.css",
        tasks: "Thiết kế khung SPA 5 Tab, biên soạn Tab Lý thuyết trực quan cuộn dọc, Tab Phân tích so sánh và hoàn thiện tài liệu báo cáo."
    },
    {
        id: "TV4",
        name: "Thành viên 4",
        role: "Phụ trách Trạng thái & Điều khiển Tương tác",
        files: "js/state.js, js/main.js, js/ui/renderer.js, js/ui/animator.js, js/ui/logger.js",
        tasks: "Kết nối giao diện với tầng Core, xây dựng bảng ma trận động, bộ điều khiển chạy từng bước (Play/Pause/Next/Prev/Reset) và khung nhật ký."
    }
];

export const ROADMAP_WEEKS = [
    {
        phase: "Giai đoạn 1",
        weeks: "Tuần 1 – 2",
        title: "Nghiên cứu lý thuyết & Thiết kế kiến trúc",
        owner: "Cả nhóm (4 thành viên)",
        deliverable: "Chốt Data Schema 7 cấu trúc dữ liệu, Wireframe 5 Tab, cấu trúc cây thư mục Git."
    },
    {
        phase: "Giai đoạn 2",
        weeks: "Tuần 3 – 4",
        title: "Xây dựng tầng thuật toán lõi & Bộ dữ liệu chuẩn",
        owner: "TV1, TV2, TV3",
        deliverable: "Hoàn thành validator.js, algorithm.js, scenarios.js và khung HTML/CSS nền."
    },
    {
        phase: "Giai đoạn 3",
        weeks: "Tuần 5 – 6",
        title: "Mở rộng sinh yêu cầu, đối chiếu & Giao diện tĩnh",
        owner: "TV1, TV2, TV3, TV4",
        deliverable: "Hoàn thành generator.js (3 chế độ), comparator.js, nội dung Tab 1/3/5 và renderer.js."
    },
    {
        phase: "Giai đoạn 4",
        weeks: "Tuần 7 – 10",
        title: "Tích hợp Tab Mô phỏng, Chạy từng bước & Tab Kiểm thử",
        owner: "TV2, TV4, TV1",
        deliverable: "Chạy mượt Play/Pause/Next/Prev/Reset, Rollback trực quan, biểu đồ Tab 3 và Test Suite Tab 4."
    },
    {
        phase: "Giai đoạn 5",
        weeks: "Tuần 11 – 12",
        title: "Kiểm thử toàn diện, Báo cáo & Diễn tập bảo vệ",
        owner: "Cả nhóm (4 thành viên)",
        deliverable: "100% Test Case PASS, hoàn thiện báo cáo đồ án, README và kịch bản thuyết trình."
    }
];
