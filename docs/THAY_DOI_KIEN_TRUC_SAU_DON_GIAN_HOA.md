# Kiến trúc hiện tại sau đợt đơn giản hóa

**Dự án:** AMBULANCE-SIM LITE v2.9  
**Cập nhật:** 14/12/2026

Tài liệu này mô tả kiến trúc đang có trong source sau khi đơn giản hóa. Khi ví dụ cũ trong `HUONG_DAN_AMBULANCE_v2.9.md` khác với source, hãy ưu tiên source và tài liệu cập nhật này.

## 1. Mục tiêu đồ án

Đồ án mô phỏng mạng đường quanh HCMUE bằng đồ thị vô hướng có trọng số. Phần thuật toán chính gồm:

1. **Dijkstra:** tìm đường có tổng thời gian nhỏ nhất.
2. **K-Center Exact:** thử các tổ hợp vị trí trạm và chọn nghiệm có thời gian phục vụ tệ nhất nhỏ nhất.
3. **Greedy Dispatch:** ghép trạm với hiện trường theo thời gian đến tăng dần rồi phân xe theo thứ tự đó.

JavaScript quản lý bản đồ có thể chỉnh sửa, giao diện và hoạt ảnh. C++ giữ phần mô hình đồ thị và thuật toán. Web gọi C++ qua adapter WASM.

## 2. Cấu trúc C++

Các file chính và trách nhiệm:

- `graph.hpp/.cpp`: đỉnh, cạnh, danh sách kề và thao tác cơ bản trên đồ thị.
- `geometry.hpp/.cpp`: `Diem`, khoảng cách và kiểm tra hai điểm trùng nhau.
- `road_type.hpp/.cpp`: loại đường, tốc độ mặc định và công thức đổi độ dài/tốc độ ra phút.
- `shortest_path.hpp/.cpp`: Dijkstra, truy vết đường đi và ma trận thời gian.
- `station_placement.hpp/.cpp`: K-Center Exact.
- `stations.hpp/.cpp`: danh sách trạm, sức chứa và số xe sẵn sàng.
- `dispatch.hpp/.cpp`: Greedy Dispatch và kết quả lộ trình.
- `core_api.hpp/.cpp`: kiểm tra JSON, ánh xạ ID và gọi thuật toán.
- `apps/ambulance_cli.cpp`: chạy lõi từ dòng lệnh.
- `bindings/wasm_bindings.cpp`: xuất API C++ sang WebAssembly.

C++ không còn `planar_insert.cpp`/`.hpp`. Planar Insert chỉ còn trong `web/js/core/planar_insert.js` vì thao tác vẽ và chỉnh sửa diễn ra ở trình duyệt. `geometry.cpp` được giữ ở mức tối thiểu vì `DoThi` vẫn cần tọa độ, khoảng cách và kiểm tra hai điểm trùng nhau.

\newpage

## 3. Mô hình đồ thị

`DoThi` quản lý ba cấu trúc:

```cpp
std::map<int, Dinh> danhSachDinh_;
std::map<int, Canh> danhSachCanh_;
std::map<int, std::set<int>> danhSachKe_;
```

- `danhSachDinh_`: tra thông tin đỉnh theo ID.
- `danhSachCanh_`: tra thông tin cạnh theo ID.
- `danhSachKe_`: với mỗi đỉnh, lưu ID các cạnh nối vào đỉnh đó.

Đồ thị là vô hướng nên khi thêm một cạnh `(u, v)`, ID cạnh phải được ghi vào danh sách kề của cả `u` và `v`. Khi xóa cạnh, phải xóa ID ở cả hai danh sách kề trước khi xóa cạnh khỏi `danhSachCanh_`.

## 4. Dijkstra

Phiên bản hiện tại dùng cách cơ bản: mảng khoảng cách, mảng đánh dấu đã xét và vòng lặp tìm đỉnh chưa xét có thời gian nhỏ nhất. Không dùng `priority_queue` và không dựng ma trận trọng số riêng.

```cpp
vector<double> dist(soLuongDinh, THOI_GIAN_VO_CUNG);
vector<bool> daXet(soLuongDinh, false);

// Lặp tối đa V lần:
// 1. Tìm đỉnh u chưa xét có dist[u] nhỏ nhất.
// 2. Nếu không còn đỉnh tới được thì dừng.
// 3. Đánh dấu u đã xét.
// 4. Duyệt các cạnh kề của u và cập nhật dist/cha.
```

Với quy mô mạng HCMUE nhỏ, cách `O(V^2 + E)` dễ đọc và phù hợp mục tiêu trình bày. Kết quả đường đi còn lưu ID cạnh để Web vẽ đúng tuyến.

## 5. Một đơn vị thời gian: phút

Toàn bộ trọng số trong lõi C++ dùng phút (`thoiGianPhut`). Không lưu song song giờ và phút.

```text
timeMin = lengthKm / speedKmh * 60
```

Dijkstra cộng phút; ma trận khoảng cách lưu phút; K-Center so sánh phút; Greedy sắp xếp theo phút đến. `lengthKm` và `speedKmh` vẫn giữ nguyên vì chúng là thuộc tính vật lý của cạnh và là khóa JSON công khai.

## 6. K-Center Exact

K-Center nhận ma trận thời gian từ Dijkstra tất cả cặp đỉnh. Thuật toán duyệt các tổ hợp gồm đúng `k` đỉnh làm trạm. Với mỗi tổ hợp, nó tính thời gian từ mỗi đỉnh tới trạm gần nhất, sau đó lấy giá trị lớn nhất. Chọn tổ hợp có giá trị lớn nhất nhỏ nhất.

Đây là cách vét cạn, dễ giải thích và cho nghiệm chính xác với mạng nhỏ. Không thay bằng heuristic nếu mục tiêu đồ án đang là K-Center Exact.

## 7. Greedy Dispatch đã rút gọn

Greedy tạo danh sách cặp `(trạm, tai nạn)` có đường đi, sắp xếp một lần theo:

1. Thời gian đến tăng dần.
2. Nếu bằng nhau, chỉ số trạm tăng dần.
3. Nếu vẫn bằng nhau, chỉ số tai nạn tăng dần.

Số xe phân công được lưu ngay trên từng cặp. Thuật toán giảm `soXeConLai` và `soXeCan`, sau đó duyệt lại chính danh sách đã sắp xếp để tạo lộ trình. Không còn ma trận `phanCongXe` và không sắp xếp lại danh sách lần thứ hai.

## 8. CoreApi và ánh xạ ID

ID trong JSON là ID dữ liệu công khai. Graph tạo ID nội bộ liên tục bắt đầu từ 0. `CoreApi` dùng:

```cpp
std::map<int, int> maDinhDuLieuSangNoiBo_;
std::vector<int> maDinhNoiBoSangDuLieu_;
std::vector<int> maCanhNoiBoSangDuLieu_;
```

Map đổi ID đỉnh từ dữ liệu sang ID nội bộ. Hai vector đổi ngược ID nội bộ sang ID dữ liệu. Cách này dựa trên quy ước ID nội bộ được cấp liên tục và không có API xóa đỉnh/cạnh sau khi nạp đồ thị. Nếu thay đổi quy ước đó, cần đánh giá lại ánh xạ vector.

## 9. JSON dùng nlohmann/json

Parser và writer tự viết đã được xóa. C++ dùng `nlohmann::ordered_json`; `ordered_json` giữ thứ tự khóa khi serialize, thuận tiện cho kiểm thử và quan sát dữ liệu.

Ví dụ:

```cpp
using Json = nlohmann::ordered_json;

Json duLieu = Json::parse(duLieuJson, nullptr, false);
if (duLieu.is_discarded()) {
    return loiTaiViTri("loadGraph/json");
}
```

Thư viện chỉ đảm nhiệm parse/serialize. `CoreApi` vẫn phải kiểm tra trường bắt buộc, kiểu dữ liệu, ID có tồn tại, thời gian dương và các điều kiện nghiệp vụ.

Cài trên Ubuntu:

```bash
sudo apt update
sudo apt install build-essential cmake nlohmann-json3-dev
```

## 10. Trạng thái cứu hộ trong Web

Một xe thực hiện một lượt theo chu trình:

```text
IDLE -> EN_ROUTE -> ON_SCENE -> RETURNING -> IDLE
```

- Khi xe đến hiện trường (`ON_SCENE`): `rescuedCount` tăng và `assignedCount` giảm ngay một đơn vị. Bệnh nhân được ghi nhận đã cứu tại thời điểm này.
- Xe tiếp tục thời gian tiếp nhận rồi quay về trạm gốc.
- Khi xe về trạm (`IDLE`): xe mới được tính là sẵn sàng để điều phối lượt tiếp theo. Không cộng `rescuedCount` lần thứ hai.

Cờ `daGhiNhanCuuBenhNhan` ngăn việc ghi nhận trùng cho cùng một xe.

## 11. Kiểm thử

C++:

```bash
make clean
make test
```

Các nhóm: `test_phase1_graph` (đỉnh/cạnh), `test_phase3_paths_stations` (Dijkstra/K-Center), `test_phase4_dispatch` (Greedy) và `test_core_api` (JSON/ID/WASM).

JavaScript:

```bash
for file in tests/*.mjs; do node "$file" || exit 1; done
```

`test_planar_insert.mjs` kiểm tra giao cắt X, T và đoạn chồng lấn. `test_vehicle_return.mjs` kiểm tra cứu hộ ngay khi đến hiện trường, không cộng hai lần lúc về và chỉ khôi phục xe khi về trạm.

## 12. Những điều không được nhầm khi trình bày

Dijkstra tối ưu tổng thời gian, không phải tổng chiều dài km. K-Center Exact là vét cạn tổ hợp; Greedy Dispatch là quy tắc phân xe tham lam theo thời gian đến và không bảo đảm tối ưu toàn cục. Planar Insert thuộc JavaScript, không thuộc lõi C++ hiện tại. JSON là định dạng trao đổi nên khóa tiếng Anh được giữ nguyên. Bệnh nhân được ghi nhận đã cứu khi xe tới hiện trường; xe chỉ sẵn sàng lại khi quay về trạm.
