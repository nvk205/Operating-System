# ĐẶC TẢ BÀI TOÁN VÀ KỸ NGHỆ THIẾT KẾ PROMPT

**Dự án:** Xây dựng Web App mô phỏng Banker's Algorithm của Dijkstra để tránh Deadlock, sinh yêu cầu tài nguyên, xác định trạng thái an toàn cùng Safe Sequence và đánh giá hiệu suất.
**Phạm vi tài liệu:** Đặc tả kỹ thuật làm đầu vào cho quy trình phát triển có hỗ trợ AI (AI-Assisted Engineering / Vibe Code có kiểm soát) và hệ thống hóa kỹ nghệ thiết kế Prompt (Prompt Engineering) xuyên suốt các vòng lặp phát triển sản phẩm.

---

## 1. Đặc tả bài toán (Problem Specification)

Trong quy trình phát triển phần mềm có sự tham gia của AI sinh mã (như Antigravity), bản **Đặc tả bài toán** đóng vai trò là "bản thiết kế gốc" (Single Source of Truth). Nếu thiếu đặc tả rõ ràng trước khi viết Prompt, AI sẽ dễ sinh ra mã nguồn rời rạc, trộn lẫn logic thuật toán với giao diện và phá vỡ cấu trúc dữ liệu giữa các lần chỉnh sửa.

### 1.1. Mô hình toán học của hệ thống tài nguyên đa thể hiện

Hệ thống gồm $n$ tiến trình $P = \{P_0, P_1, \dots, P_{n-1}\}$ cùng cạnh tranh $m$ loại tài nguyên $R = \{R_0, R_1, \dots, R_{m-1}\}$, trong đó mỗi loại tài nguyên có thể có nhiều thể hiện (multiple instances). Trạng thái hệ thống tại một thời điểm $T$ được biểu diễn hoàn chỉnh bởi bộ 5 cấu trúc:

* $\text{Resource}[m]$: Vector tổng số lượng thể hiện vật lý của từng loại tài nguyên.
* $\text{Available}[m]$: Vector số lượng thể hiện hiện đang rảnh rỗi trong kho.
* $\text{Max}[n][m]$: Ma trận nhu cầu tối đa mà mỗi tiến trình khai báo trước khi thực thi.
* $\text{Allocation}[n][m]$: Ma trận số lượng tài nguyên đã cấp phát và đang do từng tiến trình nắm giữ.
* $\text{Need}[n][m]$: Ma trận số lượng tài nguyên mỗi tiến trình còn cần thêm để hoàn thành.

**Bốn quy tắc bất biến dữ liệu (Data Invariants)** bắt buộc phải thỏa mãn với mọi $i \in \{0, \dots, n-1\}$ và $j \in \{0, \dots, m-1\}$:

1. **Tính nguyên không âm:** Mọi giá trị trong $\text{Resource}$, $\text{Available}$, $\text{Max}$, $\text{Allocation}$ đều là số nguyên $\ge 0$.
2. **Giới hạn nhu cầu tối đa:**
   $$0 \le \text{Allocation}[i][j] \le \text{Max}[i][j] \le \text{Resource}[j]$$
3. **Bảo toàn tổng tài nguyên hệ thống:**
   $$\text{Resource}[j] = \text{Available}[j] + \sum_{i=0}^{n-1} \text{Allocation}[i][j]$$
4. **Định nghĩa nhu cầu còn lại:**
   $$\text{Need}[i][j] = \text{Max}[i][j] - \text{Allocation}[i][j]$$

### 1.2. Đặc tả 4 bài toán lõi cần giải quyết

1. **Bài toán 1 — Kiểm tra trạng thái an toàn (Safety Algorithm):**
   * *Đầu vào:* Bộ trạng thái hợp lệ $(\text{Available}, \text{Max}, \text{Allocation}, \text{Need}, n, m)$.
   * *Đầu ra:* Xác định trạng thái `SAFE` hay `UNSAFE`, chuỗi an toàn $\langle P_{k_1}, P_{k_2}, \dots, P_{k_n} \rangle$ (nếu `SAFE`), danh sách tiến trình bị kẹt (nếu `UNSAFE`), toàn bộ nhật ký biến đổi từng bước (`stepLogs` kèm chỉ số các cột thiếu `shortageCols`) và số phép so sánh cơ sở `operationCount`.
2. **Bài toán 2 — Xử lý yêu cầu cấp phát và Hoàn tác (Resource-Request & Rollback):**
   * *Đầu vào:* Mã tiến trình $i$, vector yêu cầu $\text{Request}_i[m]$ và trạng thái hiện tại.
   * *Luồng xử lý bắt buộc:* Kiểm tra Pha 1 ($\text{Request}_i \le \text{Need}_i$, vi phạm $\to$ `ERROR_EXCEED_NEED`) **trước** Pha 2 ($\text{Request}_i \le \text{Available}$, không đủ $\to$ `WAIT_INSUFFICIENT_AVAILABLE`). Nếu qua cả 2 pha, thực hiện giả lập cấp phát (Pretend Allocation) rồi gọi Safety Algorithm: nếu `SAFE` $\to$ chấp thuận (`GRANTED_SAFE`); nếu `UNSAFE` $\to$ **Rollback** khôi phục nguyên trạng 3 vector (`Available`, `Allocation[i]`, `Need[i]`) và trả về `DENIED_UNSAFE_ROLLBACK`.
3. **Bài toán 3 — Mô phỏng vòng đời tiến trình liên tục & Phản chứng (Live Tick Scheduler & Without Banker):**
   * *Cơ chế:* Tái hiện chu trình *Request $\to$ Sử dụng $\to$ Hoàn tất trả tài nguyên (khi $\text{Need}_i = \vec{0}$) $\to$ Đánh thức hàng đợi chờ (`Waiting Queue`)*. Hỗ trợ bật/tắt Banker để so sánh trực tiếp giữa trạng thái an toàn và chu trình Deadlock (Circular Wait) hiển thị trên Đồ thị Cấp phát Tài nguyên (RAG).
4. **Bài toán 4 — Đánh giá hiệu suất định lượng đa chiến lược (Benchmarking):**
   * *Cơ chế:* Dùng bộ sinh số giả ngẫu nhiên có hạt giống cố định (Seeded Park-Miller LCG) tạo cùng một tập tải tổng hợp ở 3 mức tranh chấp (`LOW`, `MEDIUM`, `HIGH`) cho 4 chiến lược (*Banker*, *Naive/Ostrich*, *Prevention Hold & Wait*, *Detection & Recovery*), đồng thời đo độ phức tạp tiệm cận $O(m \times n^2)$ qua 6 mốc quy mô $n \in \{5, 10, 20, 40, 80, 120\}$.

### 1.3. Hợp đồng cấu trúc dữ liệu (Data Schema Contract)

Để các module do AI sinh ra ở nhiều thời điểm khác nhau có thể kết nối trơn tru mà không phải viết lại toàn bộ mã nguồn, nhóm đóng băng **7 cấu trúc dữ liệu chuẩn** ngay từ giai đoạn thiết kế:

| Cấu trúc | Tệp tạo / quản lý | Các trường dữ liệu cốt lõi |
| :--- | :--- | :--- |
| **`SystemState`** | `scenarios.js`, `state.js` | `scenarioId`, `n`, `m`, `processNames[]`, `resourceNames[]`, `resource[]`, `available[]`, `max[][]`, `allocation[][]`, `need[][]`, `domainMeta` |
| **`StepLog`** | `core/algorithm.js` | `step`, `pass`, `processId`, `status` (`SELECTED`/`WAITING`), `shortageCols[]`, `shortSummary`, `workBefore[]`, `workAfter[]`, `finishState[]` |
| **`SafetyResult`** | `core/algorithm.js` | `isSafe`, `status`, `safeSequence[]`, `uncompletedProcesses[]`, `finalWork[]`, `stepLogs[]`, `operationCount` |
| **`RequestResult`** | `core/algorithm.js` | `status`, `isGranted`, `isSafe`, `rollbackPerformed`, `safeSequence[]`, `stepLogs[]`, `operationCount`, `explanation` |
| **`SchedulerState`** | `core/scheduler.js` | `tick`, `completed[]`, `waitingQueue[]` (`processId`, `requestVector`, `waitedTicks`, `reason`), `tickLogs[]`, `isDeadlocked` |
| **`BenchmarkRow`** | `core/benchmark_engine.js` | `level`, `strategyId`, `trials`, `acceptanceRate`, `deadlockRate`, `utilizationRate`, `avgKillsPerTrial`, `avgOpsPerRequest` |
| **`TestCase`** | `scenarios.js` | `testId` (`TC01`–`TC10`), `group`, `actionType`, `inputState`, `requestPayload`, `expectedStatus`, `expectedSequence[]` |

### 1.4. Đặc tả ràng buộc kiến trúc và phi chức năng

* **Kiến trúc 3 tầng ES Modules:** Tách biệt hoàn toàn **Tầng Lõi (`js/core/`)**, **Tầng Hiển thị (`js/ui/`)** và **Tầng Tiện ích (`js/utils/`)**, không dùng framework bên ngoài để chạy trực tiếp qua Live Server hoặc HTTP Server tĩnh.
* **Quy ước lập trình C/C++ tường minh tại tầng lõi:** Toàn bộ tệp trong `js/core/` tuyệt đối **không chứa mã DOM** (`document.`, `window.`) và chỉ dùng vòng lặp `for`/`while`, mảng 1D/2D và `if`/`else`; nghiêm cấm `.map()`, `.filter()`, `.reduce()`, `.every()`, `.some()`, `.find()`, `.forEach()` và toán tử spread `...` để mọi thành viên nắm chắc logic cốt lõi khi bảo vệ.
* **An toàn bộ nhớ tham chiếu (Deep Clone):** Không gán trực tiếp mảng bằng phép `=`; mọi snapshot và bản sao lưu Rollback phải dùng `copyVector()` / `copyMatrix()` trong `js/utils/helpers.js`.
* **Tính khả dụng trên trình duyệt ở mức thu phóng 100%:** Giao diện 5 Tab độc lập; Tab 2 hiển thị gọn trên 1 màn hình với chế độ Bảng điều khiển nổi (`Floating Control Dock`) giúp theo dõi biến động `Work` ngay cả khi cuộn xuống Đồ thị RAG.

---

## 2. Kỹ nghệ thiết kế Prompt (Prompt Engineering Methodology)

### 2.1. Khác biệt giữa "Vibe Code tự phát" và "AI-Assisted Engineering có kiểm soát"

Nếu chỉ nhập một câu lệnh chung chung kiểu *"Hãy viết web mô phỏng thuật toán Banker bằng HTML/JS"*, AI thường mắc 4 lỗi nghiêm trọng: (1) dồn toàn bộ mã vào một tệp duy nhất khó bảo trì; (2) dùng nhiều cú pháp JS ẩn vòng lặp khiến sinh viên khó giải thích thuật toán; (3) bỏ qua cơ chế Rollback hoặc kiểm tra sai thứ tự `Request <= Available` trước `Need`; (4) tạo giao diện dài dọc làm che khuất nút điều khiển và kết quả khi trình chiếu.

Để làm chủ AI, nhóm áp dụng quy trình **Kỹ nghệ Prompt 4 bước**: **Đặc tả trước $\to$ Chia nhỏ theo module $\to$ Ràng buộc chặt $\to$ Kiểm chứng và phản hồi bằng lỗi thực tế**.

### 2.2. Khung cấu trúc 5 phần của một Prompt chuẩn trong dự án

Mọi Prompt đưa vào công cụ Antigravity đều được viết theo cùng một khuôn mẫu gồm 5 khối bắt buộc:

1. **Khối 1 — Ngữ cảnh và Phạm vi bảo vệ (Context & Regression Guard):** Chỉ rõ thư mục dự án, danh sách tệp được phép sửa/tạo mới, và yêu cầu **tuyệt đối không làm hỏng** các phân hệ đã nghiệm thu (như Tab 3 và 10 Test Cases `TC01`–`TC10` ở Tab 4).
2. **Khối 2 — Ràng buộc kỹ thuật cứng (Hard Constraints):** Nêu rõ danh sách cú pháp cấm trong `js/core/`, yêu cầu không dùng thư viện đồ thị/biểu đồ ngoài (dùng thuần Canvas/SVG), và yêu cầu tái sử dụng đúng tên hàm có sẵn.
3. **Khối 3 — Đặc tả Giao diện Hàm & Dữ liệu (API & Data Contract):** Quy định chính xác tên file, tên hàm, tham số đầu vào và cấu trúc đối tượng trả về (ví dụ: `renderResourceAllocationGraph(containerId, systemState, options)`).
4. **Khối 4 — Đặc tả Hành vi chi tiết theo từng trường hợp (Edge-case & Behavioral Spec):** Liệt kê tường minh các nhánh `if/else`, trạng thái biên (ví dụ khi `activeStepLog` là `null` so với khác `null`, khi `isDeadlocked === true`, khi chuyển Tab phải dừng timer).
5. **Khối 5 — Yêu cầu Tự kiểm toán cuối Prompt (Self-Audit Instruction):** Ép AI sau khi sửa mã phải tự kiểm tra chéo toàn bộ `id` trong `index.html`, đường dẫn `import`/`export` và quy ước C/C++ trước khi kết thúc.

### 2.3. Bốn kỹ thuật Prompting cốt lõi đã vận dụng

* **Prompting ràng buộc tiêu cực (Negative Constraint Prompting):** Liệt kê tường minh những gì AI *không được làm* (cấm `document.` trong `core/`, cấm `.find()` trong `scheduler.js`, cấm đổi thứ tự chỉ mục `0, 1, 2` trong `SIMULATOR_SCENARIOS` để không lệch Test Suite).
* **Prompting tăng tiến theo tầng (Incremental Layered Prompting):** Xây dựng từ dưới lên theo đúng phụ thuộc kiến trúc: *Core & Validator $\to$ Benchmark Engine $\to$ Live Scheduler & Domain View $\to$ SVG RAG $\to$ Floating Dock & Dynamic Sync*. Chỉ chuyển sang Prompt tiếp theo sau khi kiểm thử ổn định bước trước.
* **Prompting gỡ lỗi định hướng bằng hình ảnh (Visual-Feedback Bugfix Prompting):** Khi chạy thử ở mức zoom 100% phát hiện lỗi giao diện (khuất thanh điều khiển, nhãn `TÀI NGUYÊN` đè lên `R0`, lặp chữ `Done`, ô `Vector Request` tự về `0, 0, 0`, hay hộp tài nguyên trên RAG đứng yên khi bấm `Next`), nhóm chụp ảnh màn hình, tự chẩn đoán nguyên nhân gốc ở đúng tên file/biến (`activeStepLog.workAfter`, `finishState`) rồi viết Prompt khoanh vùng sửa chính xác vào file đó.
* **Prompting kiểm toán và giải thích ngược (Audit & Reverse-Engineering Prompting):** Dùng AI đóng vai giảng viên phản biện để quét lỗi tĩnh trong workspace, truy vết luồng dữ liệu End-to-End và tạo bộ câu hỏi vấn đáp bám sát từng dòng code thực tế cho 4 thành viên ôn tập.

---

## 3. Nhật ký tiến hóa chuỗi Prompt thực tế trong dự án

Bảng dưới đây ghi lại đầy đủ 6 vòng lặp thiết kế Prompt từ lúc dựng khung cơ bản đến bản hoàn thiện sản phẩm:

| Vòng lặp | Mục tiêu nâng cấp | Tệp đích & Ràng buộc chính trong Prompt | Vấn đề thực tế phát hiện sau khi chạy thử | Cách hiệu chỉnh ở vòng kế tiếp |
| :--- | :--- | :--- | :--- | :--- |
| **Vòng 1** | Dựng khung SPA 5 Tab, lõi Banker C-style và 10 Test Cases | `algorithm.js`, `validator.js`, `generator.js`, `scenarios.js`; ép C-style, lưu `shortageCols` và `operationCount` | Tab 3 ban đầu mới so sánh trên 1 kịch bản tĩnh; bảng ma trận Tab 2 kéo dài dọc đẩy nút `Prev/Next` xuống dưới | Thiết kế lại Tab 2 thành bố cục 2 cột ngang; chuyển Tab 3 sang Benchmark đa phiên |
| **Vòng 2** | Xây dựng động cơ Benchmark đa mức tải & biểu đồ Canvas | `workload.js` (Park-Miller LCG), `benchmark_engine.js`, `charts.js`; lặp 200 lần đo $\mu\text{s}$, xuất CSV UTF-8 BOM | Tab 2 mới dừng ở gửi từng yêu cầu rời rạc, chưa thể hiện vòng đời tiến trình và ngữ cảnh ứng dụng thực tế | Viết Prompt tách riêng `scheduler.js`, Hàng đợi chờ và Góc nhìn Tín dụng Ngân hàng |
| **Vòng 3** | Tích hợp Live Tick Scheduler, Waiting Queue & Domain View | `scheduler.js`, `scenarios.js`, `renderer.js`; giữ nguyên chỉ mục 0–2 cho Test Suite, thêm Kịch bản 4 (Ngân hàng) | Người học vẫn khó thấy trực quan vòng lặp chờ đợi (Circular Wait) chỉ từ bảng ma trận số | Viết Prompt dựng Đồ thị Cấp phát Tài nguyên (RAG) bằng SVG thuần |
| **Vòng 4** | Dựng Đồ thị RAG bằng SVG đồng bộ Tab 2 | `rag_svg.js`; dùng thuần SVG `viewBox`, vẽ dấu chấm thể hiện, 3 loại cạnh (Allocation, Request, Claim) và tô đỏ Deadlock | Ở mức zoom 100%, cuộn xuống xem RAG bị khuất bảng điều khiển và `Work`; chữ `TÀI NGUYÊN` hơi chạm `R0`; hộp tài nguyên không đổi khi bấm `Next` | Tách thành 2 Prompt sửa lỗi chuyên biệt ở Vòng 5 |
| **Vòng 5** | Bổ sung Floating Control Dock & đồng bộ động RAG theo từng bước | `simulation.css`, `renderer.js`, `animator.js`, `rag_svg.js`; ghim thanh nổi đáy màn hình, hiện `Work (+k)`, đổi cạnh trả tài nguyên ngược lên $P_i \to R_j$ | Xác nhận đồng bộ tốt ở zoom 100%, xóa lặp chữ `Done`, chấm xanh dương chuyển dần thành chấm rỗng `Work` qua từng bước `Next` | Chuyển sang giai đoạn Kiểm toán mã và chuẩn bị bảo vệ |
| **Vòng 6** | Kiểm toán tĩnh (Static Audit) & Giải thích ngược mã lõi | Quét toàn bộ `js/core/` và đối chiếu `index.html` | Đảm bảo 0 lỗi thiếu ID HTML, 0 lỗi `import`/`export`, 0 vi phạm quy ước C/C++ trong tầng lõi | Đóng băng mã nguồn (Code Freeze) và xuất số liệu CSV viết báo cáo |

---

## 4. Ba mẫu Prompt điển hình đã áp dụng thành công

Dưới đây là cấu trúc rút gọn của 3 Prompt tiêu biểu minh họa rõ cách nhóm kết hợp **đặc tả kỹ thuật** với **ràng buộc chống hồi quy**:

### Mẫu 1: Prompt xây dựng tầng lõi có ràng buộc C-style (`js/core/scheduler.js`)

```text
[Ngữ cảnh] Nâng cấp dự án `algorithm-simulator-v2/`, tuyệt đối không làm hỏng Tab 3 và 10 Test Cases (TC01–TC10) ở Tab 4.
[Ràng buộc cứng] Mọi file trong `js/core/` KHÔNG chứa `document.`/`window.`, chỉ dùng `for`/`while`, mảng 1D/2D và `if`/`else`; cấm `.map()`, `.filter()`, `.reduce()`, `.find()`, toán tử `...`.
[Đặc tả API] Tạo `js/core/scheduler.js` với 2 hàm:
- `createInitialSchedulerState(systemState)`: khởi tạo `tick`, `completed[n]`, `waitingQueue`, `tickLogs`, `isDeadlocked`.
- `stepSchedulerTick(systemState, schedulerState, useBanker)`:
  + Nếu `useBanker === true`: gọi `processResourceRequest()`; khi `Need[pid] == 0` thì trả `allocation[pid]` về `available` và tự động duyệt đánh thức `waitingQueue`.
  + Nếu `useBanker === false` (Naive): cấp ngay khi `req <= available`; đặt `isDeadlocked = true` nếu mọi tiến trình chưa xong đều nằm trong `waitingQueue`.
[Kiểm toán] Tự kiểm tra lại toàn bộ ID HTML, `import`/`export` và quy ước tầng `js/core/`.
```

### Mẫu 2: Prompt xử lý lỗi trải nghiệm ở mức thu phóng 100% (Floating Control Dock)

```text
[Vấn đề thực tế] Khi đặt trình duyệt ở mức zoom 100% và cuộn xuống xem bảng ma trận hoặc đồ thị RAG, thanh điều khiển (`Prev/Play/Next`) và vector `Work` bị cuộn khuất.
[Đặc tả giải pháp] Bổ sung chế độ `Bảng điều khiển nổi` (`#floating-control-dock`, `position: fixed; bottom: 14px`) có nút bật/tắt (lưu trong `state.js`), tự động ẩn khi chuyển khỏi Tab 2 và tự tăng `padding-bottom` của khung chính để không che đáy trang.
[Đồng bộ dữ liệu] Hiển thị trực tiếp vector `Work` (`workAfter`) đối chiếu `workBefore`:
- Nếu `status === "SELECTED"` và `workAfter[j] > workBefore[j]`: hiện nhãn tăng xanh lá `(+delta)` kèm hiệu ứng nhấp nháy.
- Nếu `status === "WAITING"` tại cột thuộc `shortageCols`: tô viền đỏ cảnh báo thiếu.
- Ở chế độ Live Scheduler: hiển thị `Available` kèm nhãn tăng/giảm sau mỗi Tick.
```

### Mẫu 3: Prompt chẩn đoán gốc và sửa lỗi đồng bộ Đồ thị RAG (`js/ui/rag_svg.js`)

```text
[Chẩn đoán nguyên nhân] Hộp tài nguyên và cạnh cấp phát trên RAG đang đọc trực tiếp `systemState.available` và `allocation` cố định nên không đổi khi bấm `Next`.
[Yêu cầu sửa chính xác] Trong `js/ui/rag_svg.js`, khi `options.activeStepLog !== null`:
1. Số chấm rỗng lấy theo `activeStepLog.workAfter[j]`, số chấm xanh dương đặc bằng `resource[j] - workAfter[j]`, đổi nhãn thành `Work: <workAfter>/<resource>` kèm `(+delta)` xanh lá nếu vừa thu hồi.
2. Tiến trình đã xong ở bước trước (`finishState[i] === true` và `i !== processId`): làm mờ cạnh nét đứt `opacity: 0.22`.
3. Tiến trình vừa được chọn tại bước hiện tại (`i === processId && status === "SELECTED"`): đổi cạnh nối thành mũi tên nét đứt xanh lá hướng ngược lên `P_i -> R_j` ghi `+<Allocation> trả`.
4. Xóa chữ `Done` bị lặp phía dưới vòng tròn tiến trình.
```

---

## 5. Cơ chế kiểm chứng đầu ra của AI (Verification & Audit)

Vì AI vẫn có thể sinh ra sai sót tinh vi về tham chiếu mảng, độ chính xác toán học hoặc vô tình dùng cú pháp cấm, nhóm áp dụng **3 lớp kiểm chứng độc lập** cho mọi mã nguồn do AI tạo ra:

### 5.1. Lớp 1 — Kiểm chứng bằng Đáp án tính tay độc lập (Oracle Testing)

Trước khi tin tưởng kết quả hiển thị trên Web, nhóm tự giải tay từng bước cho toàn bộ 10 ca kiểm thử (`TC01`–`TC10`) làm chuẩn đối chiếu (Test Oracle):
* Xác minh chuỗi an toàn chuẩn Silberschatz $5 \times 3$ ($\langle P_1, P_3, P_4, P_0, P_2 \rangle$) và CS401 $5 \times 4$ ($\langle P_0, P_3, P_4, P_1, P_2 \rangle$).
* Xác minh thứ tự lọc pha 1 trước pha 2 ở `TC07` (phân biệt `ERROR_EXCEED_NEED` với `WAIT_INSUFFICIENT_AVAILABLE`).
* Xác minh tính toàn vẹn ma trận sau **Rollback** ở `TC06`: sau khi từ chối $P_0$ xin $(0, 2, 0)$, vector `Available` phải quay về đúng $(2, 3, 0)$ không bị lệch $1$ đơn vị nào.
* Xác minh ca biên `TC09` ($\text{Available} = (0, 0)$ nhưng $P_2$ có $\text{Need} = (0, 0)$ vẫn cho kết quả `SAFE`).

### 5.2. Lớp 2 — Kiểm toán tĩnh mã nguồn (Static Code Audit)

Sau mỗi lần tích hợp tính năng mới, nhóm thực hiện kiểm tra chéo tự động trên toàn bộ thư mục dự án theo 4 tiêu chí:
1. **Khớp nối DOM:** Mọi lời gọi `document.getElementById(...)` trong `js/` đều tồn tại đúng `id` trong `index.html` ($0$ ID thiếu).
2. **Khớp nối ES Modules:** Mọi tên hàm trong câu lệnh `import { ... } from '...'` đều có `export` tương ứng ở tệp đích ($0$ lỗi liên kết).
3. **Tuân thủ chuẩn C/C++ tại `js/core/`:** Quét từ khóa cấm (`document.`, `window.`, `.map(`, `.filter(`, `.reduce(`, `.find(`, `.forEach(`, `.some(`, `.every(`, `...`) đạt $0$ vi phạm.
4. **Cân bằng cú pháp:** Kiểm tra cặp ngoặc `{}`, `()`, `[]` trên toàn bộ tệp JavaScript trước khi đóng gói.

### 5.3. Lớp 3 — Kiểm định mô hình thực nghiệm và rà soát giả định

Đối với Tab 3 (Đánh giá hiệu suất), nhóm trực tiếp kiểm tra các công thức AI cài đặt trong `workload.js` và `benchmark_engine.js` để loại bỏ rủi ro sai lệch học thuật:
* Kiểm chứng phép nhân đồng dư Park-Miller LCG $48271 \times 2147483646 \approx 1.036 \times 10^{14} < 2^{53} - 1$ không gây tràn số trong chuẩn IEEE-754 của JavaScript.
* Kiểm chứng phương pháp lưu tỷ lệ thực `fracs[m]` $\in [0, 1)$ thay vì vector yêu cầu cố định để đảm bảo 4 chiến lược không gặp yêu cầu bất hợp lệ khi ma trận `Need` rẽ nhánh.
* Ghi nhận minh bạch các giả định mô hình hóa (như chu kỳ $3$ nhịp và hệ số hiệu dụng $0.65$ cho chiến lược *Prevention*, hay chiến lược chọn nạn nhân `maxHeld` cho *Detection & Recovery*) để giải trình rõ ràng trong báo cáo và trước hội đồng vấn đáp.

---

## 6. Tổng kết hiệu quả áp dụng Kỹ nghệ Prompt trong đồ án

Việc kết hợp giữa **Đặc tả bài toán chặt chẽ** và **Kỹ nghệ thiết kế Prompt phân tầng** giúp nhóm chuyển dịch trọng tâm công sức từ gõ mã lặp lại sang tư duy thiết kế hệ thống, kiểm chứng toán học và tối ưu trải nghiệm thực tế:

* **Tốc độ và chất lượng kiến trúc:** Hoàn thiện ứng dụng Web 5 Tab với đầy đủ tính năng nâng cao (Live Scheduler, Waiting Queue, SVG RAG động, Floating Dock, Benchmark đa mức tải và xuất CSV) trong khi vẫn giữ nguyên kiến trúc 3 tầng sạch sẽ và mã lõi dễ đọc.
* **Năng lực làm chủ sản phẩm:** Nhờ chia nhỏ Prompt theo từng hàm và tự chẩn đoán lỗi thực tế trước khi ra lệnh sửa, cả 4 thành viên đều hiểu rõ cơ chế hoạt động từ thuật toán lõi $O(m \times n^2)$ đến từng biến trạng thái giao diện, sẵn sàng bảo vệ độc lập trước hội đồng chấm thi.