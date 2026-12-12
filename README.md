# AMBULANCE-SIM LITE · WASM — Đồ án cuối kỳ Lý thuyết Đồ thị

Bản chính thức **v2.5 · HCMUE Schematic**. Ứng dụng mô phỏng mạng lưới giao thông, quy hoạch vị trí
trạm cấp cứu bằng K-Center Exact và điều phối xe cứu thương bằng Greedy Dispatch. Lõi thuật toán
viết bằng C++17, Web gọi lõi qua WebAssembly; JavaScript phụ trách giao diện, hình học bản đồ,
đỉnh ảo cho tai nạn giữa đường và hoạt ảnh.

Sau khi đến hiện trường, mỗi xe tiếp nhận một bệnh nhân rồi quay về đúng bệnh viện/trạm gốc của
xe đó. Chỉ khi xe về tới nơi, bệnh nhân mới được tính là đã cứu và xe mới trở lại trạng thái
`IDLE`. Giao diện Web không còn khung “Tùy chọn nâng cao”.

## Tài liệu chính thức

- Hướng dẫn tự code lại (PDF): [docs/HUONG_DAN_AMBULANCE_v2.5.pdf](docs/HUONG_DAN_AMBULANCE_v2.5.pdf)
- Hướng dẫn tự code lại (Markdown): [docs/HUONG_DAN_AMBULANCE_v2.5.md](docs/HUONG_DAN_AMBULANCE_v2.5.md)

Thư mục `docs/` chỉ giữ hai định dạng của cùng một hướng dẫn hiện hành.

## Chạy Web

Từ thư mục dự án:

```bash
python3 -m http.server 8080 --directory web
```

Mở <http://127.0.0.1:8080>. Không mở trực tiếp bằng `file://`. Thư mục `web/wasm/` chứa
artifact WebAssembly đã đóng gói sẵn.

## Build và kiểm thử C++

```bash
cmake -S . -B build -DCMAKE_BUILD_TYPE=Release
cmake --build build -j2
ctest --test-dir build --output-on-failure
```

Hoặc dùng Makefile:

```bash
make test
```

Các bài test JavaScript chạy bằng Node.js:

```bash
for file in tests/*.mjs; do node "$file" || exit 1; done
```

## Dữ liệu HCMUE

Sơ đồ nằm tại `web/data/hcmue_schematic_10nodes.json`: 10 giao lộ, 18 tuyến và các polyline đã
giản lược theo bố cục khu vực quanh HCMUE. Bản đồ dùng nền lưới và phong cách hiển thị tối giản;
renderer tự tạo footprint nhà dọc hai bên đường, không tải mạng đường nền hoặc dữ liệu nhà riêng.
Sơ đồ HCMUE là lớp tham chiếu chỉ đọc.

Mỗi cạnh chỉ lưu một polyline `geometry` cùng `lengthKm`, `speedKmh` và `timeMin`; không lưu bản
sao hình học theo từng đoạn. Khi đặt tai nạn giữa đường, polyline được chia tại vị trí tai nạn và
chiều dài/thời gian được chia theo cùng tỉ lệ, bảo toàn tổng của cạnh gốc.

Các tốc độ mặc định là 30/50/80 km/h cho `local`/`main`/`highway`; C++ chỉ nhận đúng ba chuỗi
chữ thường này và không kiểm tra dải min/max. Tốc độ không dương dùng mặc định; tốc độ tùy chỉnh
phải hữu hạn và được giữ nguyên. Dữ liệu HCMUE cung cấp `timeMin` riêng nên thời gian đã lưu
được bảo toàn khi nạp. Đồ thị giả định mọi tuyến là hai chiều.

## Nguồn dữ liệu và giấy phép

Hình học sơ đồ HCMUE được giản lược và tái trình bày từ dữ liệu OpenStreetMap. Khi công bố hoặc
phân phối dự án, giữ attribution `© OpenStreetMap contributors` và giấy phép Open Database License
(ODbL) 1.0:

- <https://www.openstreetmap.org/copyright>

## Build lại WebAssembly

Môi trường build hiện tại chưa có Emscripten; artifact `web/wasm/ambulance.js` và
`web/wasm/ambulance.wasm` được giữ nguyên từ bản trước. Khi cài Emscripten, build lại từ source C++
cuối cùng bằng:

```bash
source /path/to/emsdk/emsdk_env.sh
emcmake cmake -S . -B build-wasm -DCMAKE_BUILD_TYPE=Release
cmake --build build-wasm -j2
```

Sau khi build thành công, kiểm tra cả hai artifact trong `web/wasm/` và chạy lại toàn bộ test.


### Giao diện HCMUE hiện tại

- Sơ đồ HCMUE vẽ nhà giản lược dọc hai bên polyline đường; không dùng đường chéo nối thẳng các đỉnh để tô miền phố.
- Các popup/toast và banner trạng thái nổi đã được gỡ khỏi giao diện. Trạng thái backend vẫn thể hiện bằng huy hiệu nhỏ trên thanh tiêu đề.
