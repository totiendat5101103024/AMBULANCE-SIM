# AMBULANCE-SIM LITE · WASM — Đồ án cuối kỳ Lý thuyết Đồ thị

Bản chính thức **v2.9 · HCMUE Connected Schematic · C++ theo phong cách bài thực hành Dijkstra/DFS**. Ứng dụng mô phỏng mạng đường quanh HCMUE, quy hoạch vị trí trạm bằng K-Center Exact và điều phối xe bằng Greedy Dispatch. C++17 giữ các thuật toán đồ thị; Web gọi lõi qua WebAssembly; JavaScript phụ trách bản đồ, giao diện và hoạt ảnh.

Mọi tuyến đường là hai chiều, có thể rẽ tại mọi nút giao được biểu diễn trong đồ thị. Xe nhận một bệnh nhân rồi quay về đúng trạm gốc; chỉ khi về tới nơi mới được tính là đã cứu và xe trở lại sẵn sàng. Tổng bệnh nhân ACTIVE trong một lượt không vượt tổng số xe đang có; cả Web và C++ đều áp dụng giới hạn này.

## Tài liệu

Hướng dẫn v2.9 phản ánh source hiện tại: thuật toán viết theo từng bước, dùng `using namespace std;`, không dùng `namespace amb`, ưu tiên `int` và trình bày thuật toán theo từng bước. CoreApi chỉ trả mã vị trí khi dữ liệu Web không hợp lệ.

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

Dữ liệu: `web/data/hcmue_schematic_connected_network.json` — 26 nút (10 mốc HCMUE + 16 giao lộ), 31 tuyến, 278 điểm polyline. Renderer tạo footprint nhà dọc hai bên đường; không tải bản đồ nền OSM hay dữ liệu nhà riêng. Bản đồ HCMUE là lớp tham chiếu chỉ đọc.

Mỗi cạnh chỉ lưu một polyline `geometry`, `lengthKm`, `speedKmh` và `timeMin`. Tai nạn giữa đường tạo đỉnh ảo trong đồ thị phụ; chiều dài và thời gian hai phần được chia theo cùng tỷ lệ.

## Hành vi demo

- Trang mở đầu không có tai nạn mẫu.
- Tổng số bệnh nhân đang chọn không vượt tổng số xe hiện có. Ví dụ 4 xe thì tối đa 4 bệnh nhân trong một lượt.
- Xe quay về đúng trạm gốc; chỉ khi về đến nơi mới tính cứu xong.
- Không hiển thị popup/toast/banner nổi.

## Tốc độ và đơn vị

Tốc độ mặc định: `local` = 30 km/h, `main` = 50 km/h, `highway` = 80 km/h. Dữ liệu HCMUE có `timeMin` riêng nên thời gian đã lưu được bảo toàn. 60 px = 1 km; thuật toán Dijkstra dùng `timeH` ở lõi, CoreApi trả thời gian phút.

## OpenStreetMap attribution

Hình học sơ đồ HCMUE được giản lược từ dữ liệu OpenStreetMap. Giữ attribution `© OpenStreetMap contributors` và giấy phép ODbL 1.0: <https://www.openstreetmap.org/copyright>.

## Build lại WebAssembly

Môi trường đóng gói hiện không có Emscripten; hai artifact `web/wasm/ambulance.js` và `web/wasm/ambulance.wasm` được giữ từ baseline trước. Khi có Emscripten:

```bash
source /path/to/emsdk/emsdk_env.sh
emcmake cmake -S . -B build-wasm -DCMAKE_BUILD_TYPE=Release
cmake --build build-wasm --parallel 2
```

Sau đó kiểm tra hai artifact và chạy lại toàn bộ test.

## Quy ước code C++ của v2.9

- Dùng `using namespace std;` và không dùng `namespace amb`.
- Dùng `int` cho ID, chỉ số và biến đếm; dùng `double` cho thời gian/khoảng cách có phần thập phân.
- Dijkstra viết trực tiếp `priority_queue<pair<double, int>, vector<pair<double, int>>, greater<pair<double, int>>>`.
- Dùng `1e15` để biểu diễn chưa tìm thấy đường đi; CoreApi chuyển giá trị này thành `null` trong JSON.
- Phép toán điểm dùng các hàm `addPoints()`, `subtractPoints()`, `multiplyPoint()` thay vì nạp chồng toán tử.
- Giữ kiểm tra dữ liệu ở ranh giới JSON/CoreApi và giữ điều kiện cần thiết để bảo vệ Graph; không lặp lại cùng kiểm tra bên trong thuật toán.
