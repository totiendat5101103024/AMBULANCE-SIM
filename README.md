# AMBULANCE-SIM LITE · WASM

Đồ án cuối kỳ môn **Lý thuyết đồ thị và ứng dụng** — C++17, WebAssembly và JavaScript.

Ứng dụng mô phỏng mạng đường quanh HCMUE, dùng **Dijkstra** để tìm đường, **K-Center Exact** để bố trí trạm và **Greedy Dispatch** để phân công xe cứu thương. C++ thực hiện các thuật toán; JavaScript quản lý bản đồ, giao diện và hoạt ảnh.

## Quy tắc mô phỏng cứu hộ

Mỗi xe được phân công một bệnh nhân trong một lượt. Khi xe **đến hiện trường**, bệnh nhân được ghi nhận là đã cứu ngay và trạng thái tai nạn được cập nhật. Xe tiếp tục tiếp nhận bệnh nhân rồi quay về đúng trạm gốc; xe chỉ trở lại trạng thái sẵn sàng khi về đến trạm. Việc ghi nhận cứu hộ không bị cộng lần thứ hai khi xe hoàn tất hành trình về.

Mạng đường được mô hình là vô hướng. Xe có thể rẽ tại các nút giao được mô hình hóa. Tổng bệnh nhân trong một lượt demo không vượt tổng số xe có trong đội xe.

## Kiến trúc hiện tại

### Lõi C++17

- `graph.hpp/.cpp`: quản lý đỉnh, cạnh và danh sách kề.
- `geometry.hpp/.cpp`: chỉ giữ điểm, khoảng cách và kiểm tra hai điểm trùng nhau — các thao tác mà `DoThi` thực sự sử dụng.
- `shortest_path.hpp/.cpp`: Dijkstra dạng cơ bản, dùng vòng lặp tìm đỉnh chưa xét có thời gian nhỏ nhất; không dùng `priority_queue` và không dùng ma trận trọng số để chạy thuật toán.
- `station_placement.hpp/.cpp`: K-Center Exact, vét cạn tổ hợp.
- `stations.hpp/.cpp`: quản lý trạm và số xe.
- `dispatch.hpp/.cpp`: Greedy Dispatch một lượt. Danh sách cặp trạm–tai nạn được sắp xếp một lần; số xe phân công lưu ngay trên từng cặp, không dùng ma trận `phanCongXe`.
- `core_api.hpp/.cpp`: facade nhận/trả JSON, chuyển ID dữ liệu sang ID nội bộ và gọi các thuật toán.

**Không còn bản C++ của Planar Insert.** Web vẫn dùng `web/js/core/planar_insert.js` để thêm đường, tìm giao điểm và tách cạnh trên bản đồ. C++ không biên dịch module này.

### JSON

C++ dùng thư viện header-only [nlohmann/json](https://github.com/nlohmann/json) thay cho parser/writer tự viết. Các khóa JSON công khai vẫn giữ nguyên tiếng Anh, ví dụ `nodeId`, `stationNodeId`, `accidentNodeId`, `lengthKm`, `speedKmh`, `timeMin`.

### Thời gian

Trong lõi C++, trọng số cạnh, Dijkstra, ma trận khoảng cách, K-Center và Greedy đều dùng **phút** (`thoiGianPhut`). Công thức tạo thời gian từ chiều dài và tốc độ:

\[
 t_{phut} = \frac{lengthKm}{speedKmh} \times 60
\]

Không còn lưu song song `thoiGianGio` và `thoiGianPhut` trong C++ hoặc JavaScript. `lengthKm` và `speedKmh` vẫn được giữ vì là thuộc tính của đường.

## Quy ước tên và phong cách code

Tên class, struct, enum, hàm, biến, tham số và thuộc tính nội bộ của đồ án dùng tiếng Việt không dấu. Hàm/biến dùng `camelCase`; kiểu dữ liệu dùng `PascalCase`.

Các tên được giữ nguyên theo quy ước dự án: `CoreApi`, `CanvasRenderer`, `ToolbarUI`, hàm `dijkstra`, trường `lengthKm`, `speedKmh`, ký hiệu `EPS`, cùng những tên ngắn rõ nghĩa như `dx`, `dy`, `result`, `dist`, `lambda`, `mu`. Các khóa JSON, DOM `id`/`class`/`data-*`, API trình duyệt, thư viện chuẩn và tên API xuất qua Emscripten cũng giữ nguyên.

C++ được viết theo từng bước để người mới dễ đọc: dùng biến trung gian khi giúp giải thích rõ hơn, tách các phép gán quan trọng, gán riêng từng trường như `result.x` và `result.y`. Không dùng `static_cast` trong mã nghiệp vụ; chỉ số và ID của đồ án dùng `int` theo quy ước phạm vi dự án.

## Cài dependency

Ubuntu:

```bash
sudo apt update
sudo apt install build-essential cmake nlohmann-json3-dev
```

CMake yêu cầu package `nlohmann_json` phiên bản 3.9.0 trở lên vì dự án dùng `ordered_json`. Nếu build WebAssembly bằng Emscripten, máy build cũng phải nhìn thấy header và CMake package của `nlohmann/json`.

## Build và kiểm thử C++

CMake:

```bash
cmake -S . -B build -DCMAKE_BUILD_TYPE=Debug
cmake --build build --parallel 2
ctest --test-dir build --output-on-failure
```

Hoặc Make:

```bash
make clean
make test
```

Các bộ test C++ hiện tại:

- `test_phase1_graph`: cấu trúc đỉnh, cạnh và danh sách kề.
- `test_phase3_paths_stations`: Dijkstra và K-Center Exact.
- `test_phase4_dispatch`: Greedy Dispatch.
- `test_core_api`: hợp đồng JSON/WASM và ánh xạ ID.

Các kiểm thử giao điểm/tách cạnh đã chuyển sang JavaScript vì đó là module thực tế được Web sử dụng.

## Kiểm thử JavaScript

```bash
for file in tests/*.mjs; do
    node "$file" || exit 1
done
```

`test_planar_insert.mjs` kiểm tra giao cắt X, giao chữ T và trường hợp hai đoạn chồng lấn. `test_vehicle_return.mjs` xác nhận bệnh nhân được ghi nhận đã cứu khi xe tới hiện trường, không đợi đến khi về trạm, đồng thời bảo đảm không cộng hai lần.

## Chạy Web

```bash
python3 -m http.server 8080 --directory web
```

Mở <http://127.0.0.1:8080>. Không mở trực tiếp bằng `file://`.

Dữ liệu mạng HCMUE: `web/data/hcmue_schematic_connected_network.json` — 26 nút, 31 tuyến và 278 điểm polyline. Hình học sơ đồ được giản lược từ OpenStreetMap; giữ attribution `© OpenStreetMap contributors` và giấy phép ODbL 1.0: <https://www.openstreetmap.org/copyright>.

## Build lại WebAssembly

Khi có Emscripten:

```bash
source /path/to/emsdk/emsdk_env.sh
emcmake cmake -S . -B build-wasm -DCMAKE_BUILD_TYPE=Release
cmake --build build-wasm --parallel 2
```

CMake build WASM từ `bindings/wasm_bindings.cpp` và lõi C++. Các tên API xuất qua Emscripten như `loadGraph`, `graphInfo`, `shortestPath`, `distanceMatrix`, `placeStationsExact`, `runGreedyDispatch`, `reset` được giữ nguyên để tương thích adapter. Sau khi build lại, kiểm tra `web/wasm/ambulance.js`, `web/wasm/ambulance.wasm`, sau đó chạy các bài test JavaScript và thử trực tiếp mô phỏng.

## Hành vi giao diện

- Trang mở đầu không tự tạo tai nạn mẫu.
- Không có chức năng tải ảnh nền tùy chỉnh; Canvas dùng nền và lưới mặc định.
- Nhà là phần trang trí Canvas, không phải đỉnh/cạnh của đồ thị.
- Tai nạn có thể nằm tại đỉnh hoặc trên đoạn đường; tai nạn giữa đường được biểu diễn bằng đỉnh ảo trong đồ thị điều phối JavaScript.
- Xe đi theo tuyến C++ trả về, đến hiện trường thì cập nhật số bệnh nhân đã cứu; sau khi tiếp nhận, xe quay lại đúng trạm gốc và chỉ được tính sẵn sàng khi về đến nơi.


## Tài liệu cập nhật

- [Kiến trúc sau đợt đơn giản hóa](docs/THAY_DOI_KIEN_TRUC_SAU_DON_GIAN_HOA.md)
- [Bản PDF kiến trúc sau đợt đơn giản hóa](docs/THAY_DOI_KIEN_TRUC_SAU_DON_GIAN_HOA.pdf)
- [Hướng dẫn chi tiết v2.9](docs/HUONG_DAN_AMBULANCE_v2.9.md)
