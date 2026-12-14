# AMBULANCE-SIM LITE · WASM

Đồ án cuối kỳ môn **Lý thuyết đồ thị và ứng dụng** — C++17, WebAssembly và JavaScript.

Ứng dụng mô phỏng mạng đường quanh HCMUE, dùng **Dijkstra** để tìm đường, **K-Center Exact** để bố trí trạm và **Greedy Dispatch** để phân công xe cứu thương. C++ thực hiện mô hình đồ thị và thuật toán; JavaScript quản lý bản đồ, giao diện và hoạt ảnh.

## Kiến trúc C++ hiện tại

- `graph.hpp/.cpp`: quản lý đỉnh, cạnh bằng `vector` và ma trận trọng số đối xứng. Trọng số là thời gian phút; không có cạnh dùng `THOI_GIAN_VO_CUNG`.
- `geometry.hpp/.cpp`: chỉ giữ `Diem`, `khoangCach()` và `cungMotDiem()` để Graph kiểm tra tọa độ.
- `road_type.hpp/.cpp`: loại đường, vận tốc mặc định, đổi pixel sang km và tính thời gian phút.
- `shortest_path.hpp/.cpp`: Dijkstra dùng `vector<double> dist`, `vector<int> dinhCha`, `vector<bool> daXet` và ma trận trọng số. Không dùng `map`, danh sách kề, `priority_queue`, `queue` hoặc `stack`.
- `station_placement.hpp/.cpp`: K-Center Exact, duyệt tổ hợp bằng đệ quy và dùng ma trận thời gian từ Dijkstra.
- `stations.hpp/.cpp`: quản lý số lượng trạm nhỏ bằng `vector<Tram>`.
- `dispatch.hpp/.cpp`: Greedy Dispatch, sắp xếp danh sách cặp một lần và tạo lộ trình ngay trong lượt phân công.
- `core_api.hpp/.cpp`: facade nhận/trả JSON, ánh xạ ID dữ liệu và gọi thuật toán.

Đỉnh/cạnh bị xóa được đánh dấu không hoạt động, không xóa vật lý khỏi vector. Vì vậy ID đã cấp không đổi và các vector kết quả Dijkstra có thể dùng ID nội bộ làm chỉ số trực tiếp.

## Thuật toán và nội dung môn học

- **Dijkstra:** thuật toán có trong tài liệu môn học, chạy trên ma trận trọng số bằng vòng lặp tìm đỉnh chưa xét có nhãn nhỏ nhất.
- **K-Center Exact:** thuật toán mở rộng để chọn vị trí trạm; dùng duyệt tổ hợp và minimax.
- **Greedy Dispatch:** heuristic mở rộng để phân công xe theo thời gian đến tăng dần; không bảo đảm tối ưu toàn cục.

Không cần đưa Prim/Kruskal/BFS/DFS vào đồ án chỉ để tăng số thuật toán. Chúng giải quyết các bài toán khác với yêu cầu định tuyến và đặt trạm hiện tại.

## Planar Insert và JSON

- C++ không còn `planar_insert.cpp/.hpp`. Web tiếp tục dùng `web/js/core/planar_insert.js` để thêm đường và xử lý giao điểm trên bản đồ.
- C++ dùng `nlohmann::ordered_json`; parser/writer tự viết đã được loại bỏ.
- Khóa JSON công khai vẫn giữ tiếng Anh, ví dụ `nodeId`, `accidentNodeId`, `lengthKm`, `speedKmh`, `timeMin`.

## Đơn vị thời gian

Lõi C++ dùng phút thống nhất:

\[
 t_{phut} = \frac{lengthKm}{speedKmh} \times 60
\]

Dijkstra, ma trận khoảng cách, K-Center và Greedy đều dùng `thoiGianPhut`. Không lưu song song `thoiGianGio` và `thoiGianPhut`.

## Trạng thái cứu hộ

Khi xe **đến hiện trường**, bệnh nhân được ghi nhận là đã cứu ngay và trạng thái tai nạn được cập nhật. Xe tiếp tục quay về đúng trạm gốc; chỉ khi về trạm xe mới trở lại trạng thái sẵn sàng. `rescuedCount` không bị cộng lần thứ hai lúc xe về.

## Phong cách code C++

Lấy `geometry.cpp` làm mẫu: dấu `{}` cùng dòng; nhánh điều kiện có khối rõ ràng; dùng biến trung gian; tách phép gán từng trường; `return result;` cho kết quả đã tính; không dùng `static_cast` hoặc `size_t` trong code nghiệp vụ; chỉ số/ID dùng `int`.

## Cài dependency

Ubuntu:

```bash
sudo apt update
sudo apt install build-essential cmake nlohmann-json3-dev
```

Dự án cần `nlohmann_json` phiên bản 3.9.0 trở lên vì sử dụng `ordered_json`.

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

Các nhóm kiểm thử C++:

- `test_phase1_graph`: thêm/xóa đỉnh, cạnh, ma trận trọng số và ID ổn định.
- `test_phase3_paths_stations`: Dijkstra, truy vết đường đi, ma trận tất cả cặp và K-Center Exact.
- `test_phase4_dispatch`: Greedy Dispatch.
- `test_core_api`: hợp đồng JSON/WASM và ánh xạ ID.

## Kiểm thử JavaScript

```bash
for file in tests/*.mjs; do
    node "$file" || exit 1
done
```

`test_planar_insert.mjs` kiểm tra giao cắt X, T và đoạn chồng lấn. `test_vehicle_return.mjs` xác nhận đã cứu khi xe đến hiện trường và xe chỉ sẵn sàng khi về trạm.

## Chạy Web

```bash
python3 -m http.server 8080 --directory web
```

Mở <http://127.0.0.1:8080>. Dữ liệu mạng HCMUE: `web/data/hcmue_schematic_connected_network.json` — 26 nút, 31 tuyến và 278 điểm polyline.

## Build lại WebAssembly

Khi có Emscripten:

```bash
source /path/to/emsdk/emsdk_env.sh
emcmake cmake -S . -B build-wasm -DCMAKE_BUILD_TYPE=Release
cmake --build build-wasm --parallel 2
```

Các tên API xuất qua Emscripten như `loadGraph`, `graphInfo`, `shortestPath`, `distanceMatrix`, `placeStationsExact`, `runGreedyDispatch`, `reset` được giữ nguyên để tương thích adapter.

## Tài liệu

- [Kiến trúc sau khi đơn giản hóa theo tài liệu môn học](docs/THAY_DOI_KIEN_TRUC_SAU_DON_GIAN_HOA.md)
- [Hướng dẫn chi tiết v2.9](docs/HUONG_DAN_AMBULANCE_v2.9.md) — một số ví dụ mô tả kiến trúc cũ; ưu tiên source và tài liệu kiến trúc mới khi có khác biệt.
