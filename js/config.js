/**
 * js/config.js
 * Hang so cau hinh he thong, thong tin nhom va lo trinh 12 tuan.
 */

export const APP_CONFIG = {
    MIN_PROCESSES: 2,
    MAX_PROCESSES: 10,
    MIN_RESOURCES: 2,
    MAX_RESOURCES: 6,
    DEFAULT_SPEED_MS: 850,
    MIN_SPEED_MS: 200,
    MAX_SPEED_MS: 2000
};

export const TEAM_MEMBERS = [
    {
        id: "TV1",
        name: "Thành viên 1",
        role: "Phụ trách Thuật toán lõi (Core Algorithm)",
        files: "js/core/algorithm.js, js/utils/helpers.js",
        tasks: "Cài đặt tính ma trận Need, Safety Algorithm (có lưu vết ô thiếu tài nguyên), Resource-Request Algorithm và cơ chế Rollback theo chuẩn C/C++."
    },
    {
        id: "TV2",
        name: "Thành viên 2",
        role: "Phụ trách Sinh tải, Benchmark Hiệu suất & Kiểm thử",
        files: "js/core/validator.js, js/core/generator.js, js/core/workload.js, js/core/benchmark_engine.js, js/scenarios.js",
        tasks: "Xây dựng bộ sinh tải có hạt giống (Seeded LCG), động cơ mô phỏng vòng đời đa mức tranh chấp, đo độ phức tạp O(m*n^2) và bộ 10 Test Cases."
    },
    {
        id: "TV3",
        name: "Thành viên 3",
        role: "Phụ trách Giao diện, Trực quan hóa & Nội dung học thuật",
        files: "index.html, css/base.css, css/components.css, css/simulation.css, js/ui/charts.js",
        tasks: "Thiết kế giao diện 2 cột gọn 1 màn hình cho Tab Mô phỏng, biểu đồ Canvas so sánh hiệu suất Tab 3, nội dung Tab Lý thuyết và báo cáo."
    },
    {
        id: "TV4",
        name: "Thành viên 4",
        role: "Phụ trách Trạng thái & Điều khiển Tương tác",
        files: "js/state.js, js/main.js, js/ui/renderer.js, js/ui/animator.js, js/ui/logger.js",
        tasks: "Kết nối giao diện với tầng Core, xây dựng thanh Active Step Bar ghim trên bảng ma trận, điều khiển Play/Pause/Next/Prev/Reset và xuất CSV."
    }
];

export const ROADMAP_WEEKS = [
    {
        phase: "Giai đoạn 1",
        weeks: "Tuần 1 – 2",
        title: "Nghiên cứu lý thuyết & Thiết kế kiến trúc 3 tầng",
        owner: "Cả nhóm (4 thành viên)",
        deliverable: "Đặc tả Data Schema, Wireframe 5 Tab, cấu trúc cây thư mục ES Modules."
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
        weeks: "Tuần 5 – 7",
        title: "Xây dựng bộ sinh tải có Seed & Động cơ Benchmark hiệu suất",
        owner: "TV1, TV2",
        deliverable: "Hoàn thành workload.js, benchmark_engine.js đo Acceptance, Deadlock, Utilization và Ops/req."
    },
    {
        phase: "Giai đoạn 4",
        weeks: "Tuần 8 – 10",
        title: "Tích hợp Tab Mô phỏng 1 màn hình, Biểu đồ Tab 3 & Tab Kiểm thử",
        owner: "TV3, TV4, TV2",
        deliverable: "Thanh Active Step Bar trên bảng, highlight ô thiếu tài nguyên, biểu đồ Canvas và xuất CSV."
    },
    {
        phase: "Giai đoạn 5",
        weeks: "Tuần 11 – 12",
        title: "Kiểm thử toàn diện, Báo cáo thực nghiệm & Diễn tập bảo vệ",
        owner: "Cả nhóm (4 thành viên)",
        deliverable: "10/10 Test Case PASS, hoàn thiện báo cáo đồ án và kịch bản thuyết trình."
    }
];
