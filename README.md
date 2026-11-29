# Mô phỏng Thuật toán Banker (Deadlock Avoidance Simulator)

Ứng dụng Web mô phỏng cơ chế tránh bế tắc (Deadlock Avoidance) trong Hệ điều hành bằng thuật toán Banker của Edsger Dijkstra, hỗ trợ sinh yêu cầu tài nguyên tự động (3 chế độ), kiểm tra trạng thái an toàn, tìm chuỗi Safe Sequence, đối chiếu đa thuật toán và kiểm thử tự động 10 Test Cases chuẩn.

## 1. Cấu trúc Thư mục Dự án

```text
algorithm-simulator/
├── index.html                  # Giao diện 5 Tab độc lập (Lý thuyết, Mô phỏng, So sánh, Kiểm thử, Dự án)
├── README.md                   # Hướng dẫn chạy cục bộ và mô tả kiến trúc
├── css/
│   ├── base.css                # Biến màu (:root), reset CSS, bố cục tổng thể
│   ├── components.css          # Nút bấm, thẻ, bảng, badge, mục lục lý thuyết
│   └── simulation.css          # Ma trận, màu highlight trạng thái, khung log
└── js/                         # Mã nguồn chia theo ES Modules
    ├── main.js                 # Entry point: gắn sự kiện và điều phối 5 Tab
    ├── config.js               # Hằng số cấu hình, thông tin nhóm & lộ trình 12 tuần
    ├── state.js                # Quản lý trạng thái trung tâm và snapshot Reset
    ├── scenarios.js            # 3 kịch bản chuẩn, kịch bản đối chiếu và 10 Test Cases (TC01–TC10)
    ├── core/                   # Tầng 1: Thuật toán lõi thuần túy phong cách C/C++ (không chứa DOM)
    │   ├── validator.js        # Kiểm tra ràng buộc dữ liệu & 2 pha kiểm tra Request
    │   ├── algorithm.js        # Tính Need, Safety Algorithm, Resource-Request & Rollback
    │   ├── generator.js        # Sinh yêu cầu 3 chế độ & mô phỏng khi không có Banker
    │   └── comparator.js       # Đối chiếu 4 chiến lược (Banker, Naive, Prevention, Detection)
    ├── ui/                     # Tầng 2: Hiển thị & hiệu ứng
    │   ├── renderer.js         # Vẽ bảng ma trận, kết quả so sánh và bảng kiểm thử
    │   ├── animator.js         # Điều khiển Play, Pause, Next, Prev, Reset và tốc độ
    │   └── logger.js           # In giải thích chi tiết từng bước ra khung nhật ký
    └── utils/                  # Tầng 3: Tiện ích dùng chung
        └── helpers.js          # Sao chép sâu vector/ma trận và định dạng chuỗi
```

## 2. Hướng dẫn chạy trên máy cục bộ (Local)

Do dự án sử dụng chuẩn **ES Modules** (`<script type="module">`), trình duyệt sẽ chặn tải module nếu mở trực tiếp bằng đường dẫn `file://`. Hãy chạy bằng một trong hai cách sau:

* **Cách 1 (Khuyên dùng - VS Code):** Cài tiện ích **Live Server**, nhấp chuột phải vào file `index.html` và chọn **Open with Live Server**.
* **Cách 2 (Terminal có Python):** Mở Terminal tại thư mục `algorithm-simulator/` và chạy:
  ```bash
  python -m http.server 8000
  ```
  Sau đó mở trình duyệt và truy cập `http://localhost:8000`.

## 3. Quy ước Mã nguồn Tầng Lõi (`js/core/`)
Toàn bộ thuật toán trong thư mục `js/core/` được viết theo phong cách C/C++ tường minh (chỉ dùng vòng lặp `for`/`while`, mảng 1 chiều, mảng 2 chiều và câu lệnh `if/else`, không dùng các hàm bậc cao `.map`, `.filter`, `.reduce`, `.every`) và hoàn toàn không phụ thuộc DOM/HTML.
