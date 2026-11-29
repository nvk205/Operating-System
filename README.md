# Mô phỏng Thuật toán Banker (Deadlock Avoidance Simulator v2)

Ứng dụng Web mô phỏng cơ chế tránh bế tắc (Deadlock Avoidance) trong Hệ điều hành bằng thuật toán Banker của Edsger Dijkstra, nâng cấp giao diện Tab Mô phỏng gọn trên một màn hình duy nhất và tích hợp động cơ thực nghiệm định lượng đa mức tải (Contention & Scalability Benchmark).

## 1. Cấu trúc Thư mục Dự án

```text
algorithm-simulator-v2/
├── index.html                  # Giao diện 5 Tab độc lập
├── README.md                   # Hướng dẫn chạy cục bộ và mô tả kiến trúc
├── css/
│   ├── base.css                # Biến màu (:root), reset CSS, bố cục tổng thể
│   ├── components.css          # Nút bấm, thẻ, bảng, badge, mục lục lý thuyết
│   └── simulation.css          # Bố cục 2 cột Tab 2, Active Step Bar, highlight ô thiếu
└── js/
    ├── main.js                 # Entry point: điều phối 5 Tab, Benchmark và xuất CSV
    ├── config.js               # Hằng số cấu hình, thông tin nhóm & lộ trình 12 tuần
    ├── state.js                # Quản lý trạng thái trung tâm và chế độ sửa ma trận
    ├── scenarios.js            # 3 kịch bản chuẩn và bộ 10 Test Cases (TC01–TC10)
    ├── core/                   # Tầng 1: Thuật toán lõi thuần túy phong cách C/C++ (không chứa DOM)
    │   ├── validator.js        # Kiểm tra ràng buộc dữ liệu & 2 pha kiểm tra Request
    │   ├── algorithm.js        # Tính Need, Safety Algorithm (kèm shortageCols & opCount), Rollback
    │   ├── generator.js        # Sinh yêu cầu 3 chế độ & mô phỏng khi không có Banker
    │   ├── workload.js         # Bộ sinh tải có hạt giống (Seeded Park-Miller LCG)
    │   └── benchmark_engine.js # Thực nghiệm đa mức tải (LOW/MEDIUM/HIGH) & độ phức tạp O(m*n^2)
    ├── ui/                     # Tầng 2: Hiển thị & hiệu ứng
    │   ├── renderer.js         # Vẽ bảng ma trận gọn, highlight ô thiếu, bảng Benchmark & Test
    │   ├── animator.js         # Điều khiển Play, Pause, Next, Prev, Reset và tốc độ
    │   ├── logger.js           # In giải thích chi tiết từng bước ra khung nhật ký
    │   └── charts.js           # Vẽ biểu đồ cột nhóm và biểu đồ đường bằng HTML5 Canvas
    └── utils/                  # Tầng 3: Tiện ích dùng chung
        └── helpers.js          # Sao chép sâu vector/ma trận và định dạng chuỗi
```

## 2. Hướng dẫn chạy cục bộ (Local)

Mở thư mục `algorithm-simulator-v2/` bằng VS Code và chạy tiện ích **Live Server** trên file `index.html`, hoặc chạy lệnh sau tại Terminal:

```bash
python -m http.server 8000
```

Sau đó truy cập `http://localhost:8000` trên trình duyệt.
