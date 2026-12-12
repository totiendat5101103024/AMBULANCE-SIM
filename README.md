# AMBULANCE-SIM LITE · WASM — Đồ án cuối kỳ Lý thuyết Đồ thị

Ứng dụng mô phỏng mạng lưới giao thông, quy hoạch trạm cấp cứu và điều phối xe cứu thương.
Lõi thuật toán dùng C++17; Web gọi lõi qua WebAssembly. JavaScript đảm nhiệm giao diện, hình học
bản đồ và hoạt ảnh.

Sau khi đến hiện trường, mỗi xe tiếp nhận một bệnh nhân và quay về **đúng bệnh viện/trạm gốc của
xe đó**. Bệnh nhân chỉ được tính là đã cứu khi xe về tới nơi. Giao diện Web đã bỏ ngăn
**Tùy chọn nâng cao** để tập trung vào các thao tác chính.

## Tài liệu

- Hướng dẫn tự code lại (PDF): [docs/HUONG_DAN_AMBULANCE_v2.2.pdf](docs/HUONG_DAN_AMBULANCE_v2.2.pdf)
- Hướng dẫn tự code lại (Markdown): [docs/HUONG_DAN_AMBULANCE_v2.2.md](docs/HUONG_DAN_AMBULANCE_v2.2.md)
- Quy ước C++ dễ học: [docs/huong_dan/PHU_LUC_CODE_DE_HOC.md](docs/huong_dan/PHU_LUC_CODE_DE_HOC.md)

## Chạy Web

```bash
python3 -m http.server 8080 --directory web
```

Mở `http://127.0.0.1:8080`. Không mở bằng `file://`. Thư mục `web/wasm/` chứa artifact
WebAssembly đã đóng gói sẵn.

## Build và kiểm thử C++

```bash
cmake -S . -B build
cmake --build build -j
ctest --test-dir build --output-on-failure
```

Hoặc dùng Makefile:

```bash
make test
```

Để build lại WebAssembly từ source C++ mới, cần cài Emscripten:

```bash
source /path/to/emsdk/emsdk_env.sh
emcmake cmake -S . -B build-wasm -DCMAKE_BUILD_TYPE=Release
cmake --build build-wasm -j
```

Build WASM sẽ cập nhật `web/wasm/ambulance.js` và `web/wasm/ambulance.wasm`.

## Dữ liệu HCMUE

Dữ liệu mẫu hiện tại nằm tại `web/data/hcmue_500m_10nodes.json`. Bản đồ nền OSM là lớp tham khảo;
đồ thị thuật toán gồm 10 đỉnh và 18 cạnh. Dữ liệu HCMUE đang được dùng ở chế độ bản đồ nền/đồ thị
tham chiếu; việc chỉnh sửa mạng đường thực hiện trên bản đồ mô phỏng có thể chỉnh sửa.

Vận tốc giả định của đồ án là 30/50/80 km/h theo loại đường, không phải dữ liệu giao thông trực
tiếp. Đồ thị hiện tại giả định đường hai chiều.

## Nguồn dữ liệu và giấy phép

- OpenStreetMap contributors, ODbL 1.0: https://www.openstreetmap.org/copyright
- Geofabrik Vietnam extract: https://download.geofabrik.de/asia/vietnam.html
- Giữ attribution `© OpenStreetMap contributors` khi công bố dữ liệu phái sinh.
