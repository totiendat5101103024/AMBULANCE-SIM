# AMBULANCE-SIM LITE · WASM — Đồ án cuối kỳ Lý thuyết Đồ thị

Bản chính thức **v2.9 · HCMUE Connected Schematic**. Ứng dụng mô phỏng mạng đường quanh HCMUE, quy hoạch vị trí trạm bằng K-Center Exact và điều phối xe bằng Greedy Dispatch. C++17 thực hiện các thuật toán đồ thị; Web gọi lõi qua WebAssembly; JavaScript quản lý bản đồ, giao diện và hoạt ảnh.

Các tuyến đường là hai chiều và xe có thể rẽ tại những nút giao được mô hình hóa trong đồ thị. Mỗi xe nhận một bệnh nhân rồi quay về đúng trạm gốc; chỉ khi về tới nơi mới được tính là đã cứu và xe trở lại trạng thái sẵn sàng. Tổng bệnh nhân ACTIVE trong một lượt không vượt tổng số xe hiện có; cả Web và C++ đều áp dụng giới hạn này.

## Quy ước tên trong source

Tên class, struct, enum, hàm, biến, tham số và thuộc tính nội bộ do đồ án định nghĩa được viết bằng **tiếng Việt không dấu**. Hàm và biến dùng `camelCase`, kiểu dữ liệu dùng `PascalCase`. Ví dụ: `DoThi`, `Dinh`, `Canh`, `quanLyTram`, `keHoachDieuPhoi`, `giaoHaiDuongThang`, `maTram`, `dsMaDinhDangChon`.

Các ngoại lệ được giữ nguyên theo yêu cầu tương thích: `CoreApi`, `JsonValue`, `JsonWriter`, `CanvasRenderer`, `ToolbarUI`, hàm `dijkstra`, trường `lengthKm`, `speedKmh`, ký hiệu `EPS`, các tên ngắn dễ hiểu như `dx`, `dy`, `result`, `dist`, `lambda`, `mu`. Khóa JSON (ví dụ `nodeId`, `stationNodeId`, `isIntersection`) và tên API được xuất qua Emscripten (ví dụ `loadGraph`, `graphInfo`, `shortestPath`) cũng giữ tiếng Anh. Tên DOM `id`, `class`, `data-*`, API trình duyệt, thư viện chuẩn và thư viện bên ngoài không đổi.

C++ được viết theo phong cách dễ đọc: biến trung gian có tên rõ ràng, mỗi phép gán quan trọng tách riêng, tránh gộp nhiều thao tác vào một dòng. Ví dụ, hàm tạo điểm gán riêng `result.x` và `result.y`. Các file `.cpp` dùng `using namespace std;`; các file `.hpp` không dùng directive này và ghi rõ `std::`.

## Tài liệu

Tài liệu Markdown và PDF trong `docs/` được đồng bộ với source, bao gồm tên kiểu dữ liệu, hàm và quy ước viết mã.

- PDF: [docs/HUONG_DAN_AMBULANCE_v2.9.pdf](docs/HUONG_DAN_AMBULANCE_v2.9.pdf)
- Markdown: [docs/HUONG_DAN_AMBULANCE_v2.9.md](docs/HUONG_DAN_AMBULANCE_v2.9.md)

## Chạy Web

```bash
python3 -m http.server 8080 --directory web
```

Mở <http://127.0.0.1:8080>. Không mở trực tiếp bằng `file://`.

## Build và kiểm thử C++

```bash
cmake -S . -B build -DCMAKE_BUILD_TYPE=Debug
cmake --build build --parallel 2
ctest --test-dir build --output-on-failure
```

Hoặc:

```bash
make test
```

Chạy test JavaScript:

```bash
for file in tests/*.mjs; do node "$file" || exit 1; done
```

## Sơ đồ HCMUE

Dữ liệu: `web/data/hcmue_schematic_connected_network.json` — 26 nút (10 mốc HCMUE + 16 giao lộ), 31 tuyến, 278 điểm polyline. `CanvasRenderer` tạo footprint nhà dọc hai bên đường; không tải bản đồ nền OSM hay dữ liệu nhà riêng. Bản đồ HCMUE là lớp tham chiếu chỉ đọc.

Mỗi cạnh lưu một polyline `geometry`, `lengthKm`, `speedKmh` và `timeMin`. Tai nạn giữa đường tạo đỉnh ảo trong đồ thị phụ; chiều dài và thời gian hai phần được chia theo cùng tỷ lệ.

## Hành vi demo

- Trang mở đầu không có tai nạn mẫu.
- Tổng số bệnh nhân đang chọn không vượt tổng số xe hiện có. Ví dụ 4 xe thì tối đa 4 bệnh nhân trong một lượt.
- Xe quay về đúng trạm gốc; chỉ khi về đến nơi mới tính cứu xong.
- Không hiển thị popup/toast/banner nổi.
- Không còn chức năng tải ảnh nền tùy chỉnh; Canvas dùng nền mặc định và lưới hiện tại.

## Tốc độ và đơn vị

Tốc độ mặc định: `local` = 30 km/h, `main` = 50 km/h, `highway` = 80 km/h. Dữ liệu HCMUE có `timeMin` riêng nên thời gian đã lưu được bảo toàn. 60 px = 1 km; thuật toán Dijkstra dùng `thoiGianGio` ở lõi, CoreApi trả thời gian phút.

## OpenStreetMap attribution

Hình học sơ đồ HCMUE được giản lược từ dữ liệu OpenStreetMap. Giữ attribution `© OpenStreetMap contributors` và giấy phép ODbL 1.0: <https://www.openstreetmap.org/copyright>.

## Build lại WebAssembly

Môi trường đóng gói không có Emscripten; hai artifact `web/wasm/ambulance.js` và `web/wasm/ambulance.wasm` được giữ từ baseline trước. Khi có Emscripten:

```bash
source /path/to/emsdk/emsdk_env.sh
emcmake cmake -S . -B build-wasm -DCMAKE_BUILD_TYPE=Release
cmake --build build-wasm --parallel 2
```

Các chuỗi API Emscripten được giữ nguyên để tương thích với adapter Web. Khi build lại WASM, cần kiểm tra hai artifact và chạy lại toàn bộ test.

## Quy ước code C++ Beginner

- `.cpp` dùng `using namespace std;`; `.hpp` không dùng directive này và ghi rõ `std::vector`, `std::string`, `std::map` khi cần.
- Không dùng `namespace amb`.
- Class, struct, enum, hàm, biến, tham số và thuộc tính nội bộ của đồ án dùng tiếng Việt không dấu. Tên class/struct/enum dùng PascalCase; hàm/biến dùng camelCase.
- Giữ các ngoại lệ đã nêu ở phần quy ước tên: `CoreApi`, `JsonValue`, `JsonWriter`, `CanvasRenderer`, `ToolbarUI`, `dijkstra`, `lengthKm`, `speedKmh`, `EPS`, tên viết tắt ngắn và các hợp đồng JSON/WASM.
- Dùng `int` cho ID, chỉ số và biến đếm; dùng `double` cho thời gian/khoảng cách có phần thập phân.
- Dijkstra chọn đỉnh chưa xét có thời gian nhỏ nhất bằng vòng `for`, không dùng `priority_queue`; độ phức tạp là `O(V^2 + E)`.
- Dùng hằng `THOI_GIAN_VO_CUNG` trong `shortest_path.hpp` để biểu diễn chưa tìm thấy đường đi; CoreApi chuyển trường hợp này thành `null` trong JSON.
- Các hàm hình học và phép toán điểm được viết tường minh, ví dụ `congDiem()` gán riêng `result.x`, `result.y`, không nạp chồng toán tử.
- Giữ kiểm tra dữ liệu ở ranh giới JSON/CoreApi và các điều kiện cần thiết để bảo vệ đồ thị; không lặp lại cùng kiểm tra bên trong thuật toán.


## Quy ước viết mã C++

Các hàm C++ ưu tiên cách viết tường minh, dễ đọc khi học và trình bày: khai báo biến kết quả trước, gán từng trường riêng (ví dụ `result.x` rồi `result.y`), tách các bước tính toán thành biến trung gian có tên rõ nghĩa, và tránh gộp nhiều thao tác vào một dòng. Các ký hiệu ngắn, rõ nghĩa như `dx`, `dy`, `result`, `dist`, `lambda` và `mu` được giữ nguyên.
