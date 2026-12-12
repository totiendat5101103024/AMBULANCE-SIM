> **Tài liệu tham khảo cũ:** Hướng dẫn sử dụng này còn mô tả một số thao tác và trạng thái của phiên bản trước. Hướng dẫn tự code lại đang áp dụng cho source hiện tại là [`docs/HUONG_DAN_AMBULANCE_v2.2.md`](docs/HUONG_DAN_AMBULANCE_v2.2.md) (có bản PDF cùng thư mục).

# HƯỚNG DẪN CÀI ĐẶT & SỬ DỤNG HỆ THỐNG WEB AMBULANCE-SIM

**AMBULANCE-SIM** là hệ thống mô phỏng trực quan bài toán **Quy hoạch Trạm Cấp cứu & Điều phối Xe cứu thương Đa đợt trên Đồ thị Phẳng** ($G = (V, E)$), phục vụ đồ án môn **Lý thuyết Đồ thị**. Hệ thống kết hợp kiến trúc lõi thuật toán C++17 (`include/`, `src/`) đồng bộ 1–1 với tầng thực thi ES Modules thời gian thực (`web/js/core/`) và giao diện **Command Center Dark UI**.

---

## 1. Cách khởi chạy ứng dụng Web

Do ứng dụng sử dụng chuẩn **ES Modules** (`<script type="module">`), trình duyệt yêu cầu mở trang thông qua giao thức `http://localhost` thay vì mở trực tiếp tệp `file://` (để tránh chính sách chặn CORS). Bạn có thể chọn **1 trong 4 cách** sau:

### Cách 1: VS Code Live Server *(Khuyên dùng nhanh nhất)*
1. Mở thư mục `ambulance-sim` trong **Visual Studio Code**.
2. Cài tiện ích mở rộng **Live Server** (của Ritwick Dey).
3. Nhấp chuột phải vào tệp `web/index.html` $\rightarrow$ chọn **Open with Live Server**.

### Cách 2: Python HTTP Server *(Đa nền tảng Linux / macOS / Windows)*
```bash
cd ambulance-sim/web
python3 -m http.server 8080
# Hoặc trên Windows: python -m http.server 8080
```
Sau đó mở trình duyệt tại địa chỉ: `http://localhost:8080`

### Cách 3: Node.js (`npx serve`)
```bash
cd ambulance-sim
npx serve web -l 8080
```

### Cách 4: PowerShell tích hợp sẵn trên Windows *(Không cần cài thêm phần mềm)*
```powershell
cd ambulance-sim
powershell -ExecutionPolicy Bypass -File .\serve_web.ps1
```
Mở trình duyệt tại địa chỉ: `http://127.0.0.1:8080`

---

## 2. Tổng quan bố cục giao diện & Thao tác Camera

Giao diện được thiết kế theo chuẩn **Trung tâm Điều hành Cấp cứu (Command Center)** tối ưu diện tích hiển thị bản đồ **trên 80% màn hình**:

- **Thanh tiêu đề KPI (`46px`)**:
  - `|V|`, `|E|`: Tổng số đỉnh (giao lộ) và tổng số đoạn đường hiện có.
  - `Trạm`: Số trạm cấp cứu đang hoạt động.
  - `Sẵn sàng`: Số xe cứu thương đang trực tại trạm (`IDLE`).
  - `Đang cứu`: Số xe đang trên đường đến hiện trường (`EN_ROUTE`) hoặc đang sơ cứu (`ON_SCENE`).
  - `↩ Về trạm`: Số xe đang chở nạn nhân chạy về trạm (`RETURNING_TO_BASE`).
  - `⏳ Chờ xe đợt sau`: Bật sáng màu vàng hổ phách khi số nạn nhân vượt quá số xe rảnh của đợt đầu.
  - Nút `☾/☀` chuyển giao diện sáng/tối (lựa chọn được lưu trên trình duyệt) và `⛶` (**Toàn màn hình**).
- **Bảng điều khiển bên trái (3 bước)**: Có thể đóng/mở bằng nút `☰` góc trái trên.
- Khu vực Phân tích và hộp Hướng dẫn không còn hiển thị trong giao diện chính; các thao tác mô phỏng trọng tâm được giữ cạnh bản đồ.
- **Thao tác Camera & Lưới tọa độ 100%**:
  - **Zoom (Thu phóng)**: Cuộn con lăn chuột tại vị trí bất kỳ trên bản đồ (hoặc dùng nút `+ / −` góc dưới phải). Lưới tọa độ `25px` / `100px` tự động tính nghịch đảo ma trận Camera kết hợp `ResizeObserver` và `devicePixelRatio` để phủ kín **100% khung nhìn** ở mọi mức thu phóng.
  - **Pan (Trượt bản đồ)**: Kéo **chuột phải**, **chuột giữa**, giữ **`Space + kéo chuột trái`**, hoặc kéo chuột trái vào vùng trống khi đang ở công cụ Chọn (`V`).
  - **Khớp khung nhìn**: Bấm nút `⌖ Khớp khung` hoặc nhấn phím `F`.

---

## 3. Bảng tổng hợp Phím tắt & Thanh công cụ nổi

| Phím tắt | Công cụ trên thanh nổi | Chức năng & Thao tác chi tiết |
| :---: | :--- | :--- |
| **`V`** | **👆 Chọn / Di chuyển** | • Bấm vào 1 đỉnh để mở **Thẻ thông tin & tác vụ nhanh** (sửa trực tiếp tọa độ `X, Y`, xem bậc đỉnh `deg`, đặt/gỡ Trạm, chỉnh số người bị thương, nối từ đỉnh này, xóa đỉnh).<br>• Giữ `Shift + Bấm` hoặc **`Shift + Kéo chuột`** quét khung chữ nhật để chọn nhiều đỉnh, kéo di chuyển cả nhóm hoặc xóa hàng loạt. |
| **`N`** | **📍 Thêm điểm** | • Bấm lên bản đồ để tạo đỉnh giao lộ mới (`A, B, C...`, tự bỏ qua chữ `I`).<br>• Hỗ trợ tùy chọn `🧲 Bắt lưới 25px` và ô nhập tọa độ `(X, Y)` chính xác.<br>• **Tự tách ngã ba**: Bấm cách thân một đoạn đường có sẵn $\le 10\text{px}$ sẽ tự động chiếu vuông góc và tách cạnh đó thành ngã ba. |
| **`S`** | **🏥 Chọn Trạm** | Bấm trực tiếp lên một đỉnh giao lộ để **Đặt** hoặc **Gỡ** Trạm cứu thương (`S1, S2...`). |
| **`A`** | **Tai nạn** | Bấm vào giao lộ hoặc thân đoạn đường để đặt hiện trường. Nếu bấm lên đường, vị trí được chiếu lên polyline và không được quá sát giao lộ; dùng nút `+ / −` trong danh sách hiện trường để chỉnh số nạn nhân. |
| **`P`** | **🧭 Đường đi A→B** | Bấm chọn lần lượt **Điểm đầu A** và **Điểm đích B** để chạy thuật toán **Dijkstra** tô sáng lộ trình nhanh nhất kèm tổng quãng đường (`km`) và thời gian (`phút`). |
| **`E`** | **🔗 Nối đường** | • Chọn 1 trong 3 cấp đường: **Cao tốc (`80 km/h` - xanh cyan)**, **Đường chính (`50 km/h` - trắng xám)**, **Đường nhánh (`30 km/h` - xám tối)**.<br>• Hiển thị xem trước `km`, `phút` và số điểm cắt ngay cạnh con trỏ.<br>• Hỗ trợ **⛓️ Nối liên tiếp (Chain Mode)** và **✂️ Tự tách & gộp giao điểm phẳng** trong bán kính `12px` (kèm vòng sáng vàng thông báo). |
| **`X`** | **🗑️ Xóa** | Bấm vào đỉnh hoặc đoạn đường để xóa ngay lập tức (tự động dọn sạch các cạnh liên thuộc, không để lại cạnh mồ côi). |
| **`Ctrl+Z`** | **↩ Hoàn tác** | Khôi phục trạng thái đồ thị, trạm và điểm tai nạn trước đó (lưu tối đa 50 bước). |
| **`F`** | **⌖ Khớp khung** | Tự động căn giữa và thu phóng vừa khít toàn bộ đồ thị vào màn hình. |

---

## 4. Hướng dẫn sử dụng Ảnh nền bản đồ thật (`🖼️ Up ảnh bản đồ`)

Để số hóa mạng lưới giao thông thực tế của một khu vực (ví dụ ảnh chụp Google Maps / OpenStreetMap tại TP.HCM):

1. **Bước 1 — Tải ảnh lên**: Bấm nút **🖼️ Up ảnh bản đồ** ở Bước 1 (hoặc **kéo thả trực tiếp tệp ảnh** PNG/JPG/WEBP vào giữa khung bản đồ).
2. **Bước 2 — Căn chỉnh tỷ lệ & độ mờ**: Trên thanh điều khiển ảnh nổi phía trên bản đồ:
   - Kéo thanh **Độ mờ (`10%–100%`)** về khoảng `45%–60%` để nhìn rõ cả ảnh bản đồ lẫn lưới tọa độ.
   - Kéo thanh **Tỷ lệ (`20%–300%`)** sao cho kích thước đường phố khớp với quy ước `60px = 1 km`.
   - Bấm nút **🔓 Đang di chuyển ảnh** rồi kéo chuột để căn chỉnh vị trí ảnh, hoặc bấm **⌖ Căn giữa**.
3. **Bước 3 — Khóa cố định ảnh nền**: Bấm lại nút để chuyển về trạng thái **🔒 Khóa ảnh** (tránh xê dịch ảnh trong lúc vẽ đồ thị).
4. **Bước 4 — Xóa đường mẫu & Vẽ mạng đường thật**: Bấm nút **🧹 Xóa đường mẫu (giữ ảnh)**, sau đó dùng công cụ `📍 Thêm điểm (N)` và `🔗 Nối đường (E)` chấm các giao lộ và nối các tuyến đường thực tế đè lên ảnh bản đồ.

---

## 5. Quy trình Mô phỏng Điều phối 3 bước & Kiểm thử Kịch bản Thực tế

### Bước 1: Thiết lập đồ thị phẳng & Kiểm tra công thức Euler
- Vẽ mạng đường hoặc bấm **🗺️ Dữ liệu mẫu**.
- Khi nối một tuyến đường cắt ngang nhiều đoạn đường hiện có, thuật toán `planar_insert` tự động phát hiện giao điểm, **gộp các giao điểm gần nhau hoặc gần đỉnh có sẵn trong bán kính `12px` thành 1 đỉnh giao lộ chung duy nhất** (`I1, I2...`), và chia lại trọng số thời gian tỉ lệ thuận với khoảng cách Euclid.
- Công thức Euler vẫn được giữ trong phần lõi và các bài kiểm thử lý thuyết đồ thị:
  $$F = E - V + C + 1$$
  Bất đẳng thức $E \le 3V - 6$ là điều kiện cần cho đồ thị phẳng đơn với $V \ge 3$, không phải phép kiểm tra đủ để kết luận đồ thị phẳng. Các thông tin phân tích này không còn hiển thị thành một panel riêng trên giao diện Web hiện tại.

### Bước 2: Quy hoạch vị trí Trạm bằng thuật toán K-Center Minimax
- Nhập số lượng trạm $k$ và số xe mỗi trạm (`1..5`), bấm **🏥 Đặt trạm tự động (K-Center)**.
- Hệ thống giải bài toán **Minimax Facility Location** (vét cạn chính xác trên đồ thị vừa và nhỏ, kết hợp thuật toán 2-xấp xỉ **Gonzalez + Local Swap** trên đồ thị lớn) nhằm cực tiểu hóa thời gian phản ứng đến đỉnh thiệt thòi nhất, đồng thời tô màu vùng phục vụ Voronoi của từng trạm.

### Bước 3: Kiểm thử kịch bản 1 Xe = 1 Người, Đón Đợt 2+ & Chạy về trạm (RTB)
1. Bấm nút **⚡ Kịch bản 4 xe cứu 5 người (Đợt 2+)** ở Bước 3 (thiết lập 2 trạm $\times$ 2 xe = **4 xe cứu thương** và 1 hiện trường có **5 người bị thương**).
2. Bấm **▶ Xuất kích Điều phối**:
   - **Đợt 1**: Cả 4 xe xuất kích theo đường ngắn nhất Dijkstra đến đón 4 nạn nhân (tuân thủ nghiêm ngặt quy tắc **1 xe chỉ chở tối đa 1 người bị thương**). Nạn nhân thứ 5 chuyển sang trạng thái chờ với cảnh báo `⏳ Chờ xe đợt sau: 1`.
   - **Chu trình 4 giai đoạn**: `IDLE` (Sẵn sàng) $\rightarrow$ `EN_ROUTE` (Đến hiện trường) $\rightarrow$ `ON_SCENE` (Sơ cứu tại chỗ) $\rightarrow$ `RETURNING_TO_BASE` (Chạy về trạm — vẽ bằng **đường nét đứt chuyển động màu xanh ngọc `#10b981`** kèm mũi tên chỉ hướng và nhãn `AMB-xx👤 ↩ Sx`).
   - **Tự động xuất kích Đợt 2+**: Ngay khoảnh khắc chiếc xe chạy về trạm **sớm nhất** bàn giao xong nạn nhân thứ nhất, hệ thống lập tức phát lệnh **Đợt 2** cho xe đó quay lại hiện trường đón nạn nhân thứ 5 về trạm an toàn!
3. Bạn cũng có thể:
   - Bỏ chọn **Tự động chạy về trạm sau sơ cứu** để giữ xe ở hiện trường và bấm thủ công **↩ Gọi về trạm** cho từng xe (trong tab *🚑 Đội xe*) hoặc bấm **↩ Cho tất cả xe về trạm ngay**.
   - Đổi chiến lược hồi trạm giữa **Về trạm gốc (`Home Station`)** và **Về trạm gần nhất (`Nearest Station`)** để so sánh hiệu quả quay vòng đội xe.

---

## 6. Tai nạn dọc đường và Dark mode

### Ghi nhận tai nạn thủ công

1. Đặt trạm cứu thương trước khi tạo hiện trường.
2. Chọn công cụ `A` trên thanh công cụ hoặc nhấn phím `A`.
3. Bấm trực tiếp lên một giao lộ để đặt tai nạn tại đỉnh; hoặc bấm gần thân một cạnh để đặt tai nạn trên đường.
4. Với tai nạn trên cạnh, chương trình chiếu điểm bấm lên polyline OSM. Điểm quá xa thân đường hoặc quá sát hai đầu giao lộ sẽ bị từ chối.
5. Danh sách hiện trường bên trái cho phép tăng/giảm số nạn nhân hoặc xóa hiện trường trước khi xuất kích.

### Mô phỏng tai nạn ngẫu nhiên

Sau khi đặt đủ `k` trạm, nhập số vị trí và tổng số nạn nhân, sau đó bấm **Tạo tai nạn & xuất kích**. Hệ thống lấy mẫu các cạnh có thể tiếp cận, chọn vị trí ngẫu nhiên trên phần thân đường và phân phối số nạn nhân. Mỗi lượt không chọn trùng cạnh; tổng nạn nhân tối đa là 5 theo giới hạn mô phỏng hiện tại. Xem `docs/RANDOM_ACCIDENT_DEMO.md` để biết chi tiết.

### Vì sao Dijkstra vẫn không thay đổi?

Tai nạn nằm giữa cạnh được chuyển thành một đỉnh ảo trong bản sao đồ thị định tuyến. Cạnh gốc được chia thành hai đoạn tại tọa độ tai nạn; tổng chiều dài và thời gian của hai phần được bảo toàn. Dijkstra chạy trên bản sao đó như trên một đồ thị thông thường. Đồ thị HCMUE gốc vẫn giữ 10 đỉnh, 18 cạnh và các tuyến `routeSegments` OSM ban đầu.

### Dark mode

Bấm nút `☾` ở góc phải thanh tiêu đề để bật giao diện tối; bấm `☀` để quay lại giao diện sáng. Lựa chọn được lưu trong `localStorage` của trình duyệt hiện tại.

### Phân tích và hướng dẫn trên giao diện

Panel Phân tích và hộp thoại Hướng dẫn đã được bỏ khỏi giao diện Web để dành không gian cho bản đồ và ba bước thao tác. Các thuật toán phân tích vẫn còn trong source và các bài kiểm thử; tài liệu kỹ thuật được lưu trong `docs/` và file hướng dẫn này.

### Kịch bản demo ngắn

1. Nạp bản đồ HCMUE, đặt hai trạm bằng K-Center.
2. Bật công cụ `A`, đặt một tai nạn trên thân đường và một tai nạn tại giao lộ.
3. Quan sát marker tai nạn, danh sách hiện trường và tuyến Dijkstra từ trạm đến vị trí tai nạn.
4. Xóa các hiện trường thủ công, tạo kịch bản ngẫu nhiên và theo dõi xe cứu thương di chuyển.
5. Chuyển Light/Dark để cho thấy cả lớp giao diện và bản đồ đều đổi bảng màu.
