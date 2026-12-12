# Phụ lục: Quy ước C++ dễ học — bản v2.2

Phụ lục này ghi lại cách viết được chọn cho phiên bản tự xây dựng lại **AMBULANCE-SIM LITE · WASM**. Mục tiêu là dùng những điều người học C++ cơ bản đã biết, nhưng vẫn giữ nguyên cấu trúc dữ liệu và thuật toán cần thiết.

## 1. Quy tắc viết code

| Nội dung | Quy tắc bản v2.2 |
|---|---|
| `std::tuple` | Dùng `struct` có tên thuộc tính, ví dụ `DispatchPair`. |
| Lambda đơn giản | Chuyển sang hàm riêng có tên hoặc vòng lặp thường khi dễ đọc hơn. |
| `std::move()` | Dùng copy/phép gán bình thường ở các vị trí đã kiểm tra là an toàn. |
| `if (init; condition)` | Tách khai báo biến lên dòng trước, sau đó mới viết `if`. |
| ID, chỉ số, số lượng, biến đếm | Dùng `int` trong code nghiệp vụ để thống nhất với ID đỉnh/cạnh. |
| `static_cast` chỉ để chuyển chỉ số | Bỏ; không còn ép `int` sang `size_t` chỉ để truy cập vector. |
| `static_cast` khi xử lý JSON/Unicode | Giữ nếu cần chuyển số JSON `double` sang `int` sau khi kiểm tra giới hạn, hoặc chuyển byte/ký tự UTF-8. |
| `static_cast<double>` | Giữ khi cần bảo đảm phép tính thực hiện bằng số thực. |
| `++`, `--`, `+=`, `-=` | Giữ cách viết thông thường. |
| Toán tử ba ngôi `?:` | Giữ. |
| `if` một dòng | Cho phép khi điều kiện và câu lệnh ngắn, rõ nghĩa; nhánh dài dùng `{}` nhiều dòng. |

### Vì sao dùng `int` thay cho `size_t` trong source?

`std::vector::size()` theo chuẩn C++ vẫn trả về một kiểu số nguyên không dấu. Bản v2.2 không thay đổi thư viện chuẩn; source chỉ nhận kết quả `.size()` vào biến `int` ở những nơi dữ liệu của đồ án được giới hạn nhỏ (đồ thị mẫu, số trạm, số tai nạn và giới hạn parser). Sau đó, vòng lặp và phép so sánh dùng thống nhất `int`.

Ví dụ:

```cpp
const int nodeCount = graph.nodeCount();
for (int i = 0; i < nodeCount; i++) {
    // Xử lý đỉnh thứ i.
}
```

Khi truy cập vector, vẫn phải kiểm tra chỉ số không âm và nhỏ hơn số phần tử trước khi dùng `[]`. Không nên áp dụng cách nhận `.size()` vào `int` cho một chương trình xử lý tập dữ liệu khổng lồ không có giới hạn; ở đó cần thiết kế kiểm tra giới hạn phù hợp.

## 2. Các chuyển đổi kiểu còn được giữ

Không đặt mục tiêu xóa tất cả `static_cast`. Một số chỗ là cần thiết:

- `CoreApi::readInt()` nhận số JSON dưới dạng `double`; hàm kiểm tra số hữu hạn, số nguyên và giới hạn `int`, sau đó gán vào `int` bằng phép gán thông thường (`result = number`). Việc chuyển đổi ngầm chỉ diễn ra sau khi đã xác nhận giá trị nằm trong miền an toàn.
- `json_reader.cpp` chuyển code point thành các byte UTF-8 (`char`) và xử lý byte không dấu.
- `json_writer.cpp` xử lý byte khi escape ký tự JSON.
- Bộ test có thể chuyển giá trị số sang `double` để so sánh gần đúng.

Ngược lại, các cast chỉ để đổi một chỉ số `int` sang `size_t` đã được bỏ.

## 3. Các điều chỉnh cụ thể đã áp dụng

- `src/dispatch.cpp`: thay `tuple` bằng `DispatchPair` (`arrivalTimeMin`, `stationIndex`, `accidentIndex`); các chỉ số dùng `int`; comparator có tên giữ tie-break thời gian → trạm → tai nạn.
- `src/core_api.cpp`, `apps/ambulance_cli.cpp`: tách biến ra khỏi `if` initializer; các vòng lặp trên danh sách dùng `int`.
- `src/planar_insert.cpp`, `src/stations.cpp`, `src/road_type.cpp`: dùng hàm so sánh/lặp tường minh thay lambda đơn giản.
- `src/graph.cpp`: dùng hàm `failInvariant()` cho kiểm tra invariant cần thông báo lỗi.
- `include/ambulance/graph.hpp`: `nodeCount()` và `edgeCount()` trả `int`.
- `include/ambulance/shortest_path.hpp`: `DistanceMatrix::size()` trả `int`; `src/shortest_path.cpp` dùng `int` cho chỉ số hàng/cột.
- `include/ambulance/stations.hpp`: `StationRegistry::size()` trả `int`.
- `include/ambulance/json_reader.hpp`, `src/json_reader.cpp`: `JsonValue::size()`, `at()`, chiều sâu parser dùng `int`.
- `src/station_placement.cpp`: chỉ số trong tìm kiếm K-Center Exact dùng `int`; vẫn giữ `priority_queue` trong Dijkstra (người học đã biết cấu trúc này).
- `src/road_type.cpp`: `roadTypeFromInt()` dùng `switch`; `roadTypeFromString()` đổi chữ ASCII A–Z thành a–z bằng phép tính ký tự, không dùng hai `static_cast` lồng nhau.

## 4. Hành trình xe cứu thương và giao diện Web

Mỗi xe lưu `homeStationNodeId`, `homeStationNumber`, `homeStationCode`. Vòng đời hiện tại:

```text
IDLE → EN_ROUTE → ON_SCENE → RETURNING → IDLE
```

C++/WASM lập tuyến từ trạm xuất phát tới hiện trường. Sau khi nhận bệnh nhân, Web gọi `reverseRoute()` để đảo thứ tự đỉnh, cạnh, hình học và chặng đường. Vì graph hiện tại là vô hướng, tuyến đảo chiều chính là tuyến quay về hợp lệ. Xe luôn về đúng bệnh viện/trạm gốc của mình, không chọn bệnh viện gần nhất.

Bệnh nhân chỉ được tăng vào số đã cứu khi xe tới trạm gốc. Khi đó xe chuyển về `IDLE` và `recomputeStationAvailability()` cộng lại số xe sẵn sàng cho trạm. Nếu còn bệnh nhân chờ, người dùng có thể chủ động bấm Xuất kích sau khi xe về; hệ thống không tự tạo đợt điều phối mới.

Giao diện Web đã bỏ toàn bộ ngăn “Tùy chọn nâng cao” cùng handler/checkbox chỉ phục vụ ngăn đó. Ba nhóm thao tác chính được giữ lại; nút nạp dữ liệu mẫu nằm trên thanh công cụ nổi. Voronoi mặc định vẫn được vẽ theo lựa chọn mặc định của renderer, không còn checkbox bật/tắt trong sidebar.

## 5. Kiểm thử

- Native C++: build CMake với `-Wall -Wextra -Wpedantic -Wshadow -Werror`.
- CTest: 5/5 bộ test, 40 test case và 303 assertions PASS.
- Node.js: 8/8 file `.mjs` PASS, gồm `test_vehicle_return.mjs` và kiểm tra UI không có ngăn nâng cao.
- Môi trường đóng gói không có Emscripten (`emcc`/`emcmake`), nên `web/wasm/ambulance.js` và `web/wasm/ambulance.wasm` được giữ từ bản trước. Node test có kiểm tra tương thích với artifact WASM đang đóng gói; cần build lại artifact bằng Emscripten khi có toolchain.

## 6. Những thứ cố ý giữ nguyên

`template`, `std::priority_queue`, `vector`, `map`, `set`, `queue`, `const`, `auto`, tham chiếu `&`, con trỏ, thuật toán Dijkstra/K-Center Exact/Greedy, JSON contract và API WASM được giữ. Mục tiêu là làm rõ cách viết, không đổi bản chất thuật toán.
