---
title: "Hướng dẫn tự học và đọc hiểu dự án AMBULANCE-SIM LITE"
subtitle: "Đồ án Lý thuyết đồ thị và ứng dụng — Beginner C++17, WebAssembly và JavaScript"
date: "Bản cập nhật phong cách Beginner C++ trên nền source v2.9 — 12/12/2026"
toc-title: "Mục lục"
header-includes:
  - \usepackage{fvextra}
  - \RecustomVerbatimEnvironment{Highlighting}{Verbatim}{commandchars=\\\{\},breaklines=true,breakanywhere=true,breakindent=2em,fontsize=\footnotesize}
---

\newpage

# Giới thiệu và cách dùng tài liệu

## 1. Tài liệu này dành cho ai?

Tài liệu được viết để bạn có thể **tự đọc, tự gõ lại, tự build và tự giải thích dự án** mà không phải dựa vào người đã viết source ban đầu. Mức C++ giả định là đã học cú pháp cơ bản, hàm, `struct`, `class`, `vector`, `stack`, `queue`, `map`, `set` ở mức nhập môn. Không giả định bạn đã thành thạo template, iterator, con trỏ hay WebAssembly.

Cách tiếp cận là đi từ bài thực hành DFS của học phần: chia thuật toán thành các bước, đặt tên biến rõ bằng tiếng Việt không dấu, dùng `int` cho ID/chỉ số của bài toán, viết `for`/`while`/`if` trực tiếp và giải thích ngay tại chỗ. Dijkstra trong bản này dùng hai vòng `for` để tìm đỉnh chưa xét có thời gian nhỏ nhất, phù hợp với đồ thị HCMUE nhỏ. Đồ thị thực tế vẫn cần `map` và `set`; JSON vẫn cần parser.

## 2. Bản dự án đang được mô tả

Đây là hướng dẫn cho **AMBULANCE-SIM LITE · WASM v2.9 — HCMUE Beginner C++ Style**. Phạm vi chức năng vẫn là source v2.9; thay đổi trong bản hướng dẫn này tập trung vào cách viết mã C++ dễ đọc hơn: tên biến cục bộ tiếng Việt không dấu, Dijkstra dùng vòng lặp tìm đỉnh nhỏ nhất và header không đưa `using namespace std;` sang các file khác. Tài liệu không mô tả các chức năng cũ như `Engine`, K-Median, Min-Cost Max-Flow, Floyd–Warshall hay bảng thống kê Euler.

Các đặc điểm phải nhớ:

| Hạng mục | Trạng thái v2.9 |
|---|---|
| Ngôn ngữ lõi | C++17 |
| Mạng HCMUE | 26 nút, 31 tuyến, 278 điểm polyline |
| Mốc HCMUE | 10 nút có nhãn HCMUE-01 đến HCMUE-10 |
| Nút giao bổ sung | 16 nút giao thật, dùng chung bởi các tuyến có thể rẽ |
| Mô hình đường | Vô hướng; đi hai chiều; được rẽ tại mọi nút giao được mô hình hóa |
| Loại đường | `local`, `main`, `highway`; tốc độ mặc định 30/50/80 km/h |
| Đặt trạm | K-Center Exact, vét cạn tổ hợp |
| Tìm đường | Dijkstra; ma trận mọi cặp được tạo bằng cách chạy Dijkstra từ từng nút |
| Điều phối | Greedy Dispatch một lượt, không tự tạo lượt thứ hai |
| Xe | Mỗi xe nhận một bệnh nhân, quay về đúng trạm gốc; về tới nơi mới tính đã cứu |
| Tai nạn lúc mở Web | Không tạo tai nạn mẫu |
| Giới hạn bệnh nhân demo | Tổng bệnh nhân trong lượt không vượt tổng số xe của đội xe |
| Bản đồ HCMUE | Sơ đồ vector giản lược, nhà giả lập nằm dọc đường; không vẽ face chord |
| Popup | Không có toast/banner nổi |
| Thuật toán trong Web | C++ qua WASM; JS không tự tính Dijkstra/K-Center/Greedy thay thế |

Dữ liệu HCMUE: `web/data/hcmue_schematic_connected_network.json` (schemaVersion 2). Hình học đường được giản lược từ dữ liệu OpenStreetMap. Nếu phân phối hoặc công bố, giữ attribution `© OpenStreetMap contributors` và giấy phép ODbL 1.0 tại `https://www.openstreetmap.org/copyright`.

## Quy ước đặt tên và cách viết mã đã áp dụng

Các class, struct, enum, hàm, biến, tham số và thuộc tính nội bộ của đồ án dùng tiếng Việt không dấu. Hàm/biến theo camelCase; kiểu dữ liệu theo PascalCase. Các ngoại lệ gồm `CoreApi`, `JsonValue`, `JsonWriter`, `CanvasRenderer`, `ToolbarUI`, `dijkstra`, `lengthKm`, `speedKmh`, `EPS`, tên ngắn dễ hiểu (`dx`, `dy`, `result`, `dist`, `lambda`, `mu`), khóa JSON và API Emscripten.

Mã C++ được viết theo từng bước để dễ học và tự gõ lại: khai báo biến kết quả, tính các giá trị trung gian khi cần, gán riêng từng trường như `result.x` và `result.y`, hạn chế gộp nhiều phép tính hoặc nhiều câu lệnh vào một dòng. JavaScript cũng ưu tiên tên rõ nghĩa và thao tác tường minh.

## 3. Kiến trúc ở mức tổng quan

Dự án gồm ba tầng:

1. **Lõi thuật toán C++17**: mô hình DoThi, hình học, Dijkstra, K-Center Exact, quanLyTram và Greedy Dispatch.
2. **Lớp giao tiếp C++/WASM**: `CoreApi` nhận và trả JSON; `wasm_bindings.cpp` export lớp này; JS adapter nạp module và gọi API.
3. **Ứng dụng Web**: quản lý trạng thái, bản đồ Canvas, tương tác chuột, tai nạn ở giữa đường, giới hạn demo, hoạt ảnh xe và giao diện.

Luồng dữ liệu chính:

```text
Người dùng thao tác trên Web
        |
        v
TrangThaiUngDung / DoThiPhang / doThiDieuPhoi (JavaScript)
        |
        v
ambulance_wasm.js  -- JSON -->  CoreApi (C++)
                                 |
                                 +--> DoThi
                                 +--> Dijkstra / dijkstraTatCaCapDinh
                                 +--> K-Center Exact
                                 +--> Greedy Dispatch
        |
        <-- JSON kết quả
        |
        v
JavaScript áp kế hoạch, dựng tuyến để vẽ và chạy hoạt ảnh
```
## 4. Trạng thái build và giới hạn cần nói trung thực

Source native C++ của v2.9 đã được build và kiểm thử. Có 5 bộ test C++, 42 test case và 17.014 phép kiểm tra; có 8 bài test Node.js. Môi trường đóng gói không có Emscripten nên `web/wasm/ambulance.js` và `web/wasm/ambulance.wasm` được kế thừa từ bản trước, chưa build mới từ source v2.9. Các bài Node.js kiểm tra hợp đồng adapter/JSON đang được đóng gói, nhưng không thay thế việc build WASM mới khi có Emscripten.

## 5. Cách sử dụng tài liệu

Không nên đọc toàn bộ tài liệu rồi mới mở VS Code. Hãy dùng vòng lặp:

1. Đọc khái niệm và ví dụ của một file.
2. Mở source gốc bên cửa sổ VS Code tham khảo.
3. Tự gõ lại phần đang học vào project thực hành.
4. Build ngay sau mỗi module.
5. Chạy đúng test/checkpoint ở cuối chương.
6. Khi sai, so sánh với source và đọc phần lỗi thường gặp.

Các đoạn code trong tài liệu được đối chiếu với source đi kèm. Các file `.cpp` dùng `using namespace std;`, vì vậy trong đó có thể viết trực tiếp `vector`, `string`, `map`. Các file `.hpp` không dùng `using namespace std;`; kiểu thư viện chuẩn được ghi rõ như `std::vector`, `std::string`, `std::map` để tránh làm ảnh hưởng file khác khi `#include`. Các kiểu, hàm và thuộc tính nội bộ do đồ án định nghĩa dùng tiếng Việt không dấu. Ngoại lệ gồm `CoreApi`, `JsonValue`, `JsonWriter`, `CanvasRenderer`, `ToolbarUI`, `dijkstra()`, `lengthKm`, `speedKmh`, `EPS`, các tên ngắn dễ hiểu, khóa JSON và tên API Emscripten. Khi chép code, hãy kiểm tra `#include` và chữ ký hàm.

## 6. Những gì đã thay đổi qua các bản

| Nội dung | Các phiên bản cũ | Bản v2.9 hiện tại |
|---|---|---|
| Dataset HCMUE | Sơ đồ ít nút hơn và lớp nền/face cũ | 26 nút, 31 tuyến, mạng liên thông, nút giao biểu diễn rõ |
| Road type | Nhiều alias, kiểm tra dải tốc độ | 3 chuỗi chuẩn; tốc độ mặc định; không kiểm tra min/max |
| Kiểu chỉ số | Có nơi dùng `size_t`/cast | Dùng `int` cho ID, chỉ số và biến đếm trong mã nghiệp vụ |
| Báo lỗi thuật toán | Hàm mang chuỗi `errorMessage` | Hàm chủ yếu trả `bool`; CoreApi trả vị trí lỗi ngắn bằng `loiTaiViTri()` |
| Shortest path | Có nội dung Floyd/Euler trong tài liệu cũ | Dijkstra + dijkstraTatCaCapDinh; không có Floyd–Warshall hay phân tích Euler |
| Dispatch | Ví dụ có thể tạo người chờ sang lượt khác | UI giới hạn tổng người theo tổng đội xe của lượt demo |
| Xe cứu thương | Có phiên bản chưa mô phỏng hành trình về | Xe quay về đúng bệnh viện gốc, về tới nơi mới tăng số người đã cứu |
| UI | Có toast/banner và tùy chọn nâng cao ở bản cũ | Không có popup toast/banner nổi và không có nhóm thiết lập nâng cao |
| Code style | Tên biến tiếng Anh; header dùng `using namespace std;` | Biến cục bộ thuật toán dùng tiếng Việt không dấu; `.cpp` dùng `using namespace std;`; `.hpp` ghi rõ `std::` |
| Dijkstra | Hàng đợi ưu tiên và `1e15` được lặp lại ở nhiều nơi | Hai vòng `for` chọn đỉnh; dùng hằng chung `THOI_GIAN_VO_CUNG` |

## 7. Lộ trình tự học

| Bước | Nội dung | File |
|---|---|---|
| 1 | Loại đường, tốc độ mặc định, đơn vị | `road_type.hpp/.cpp` |
| 2 | Điểm, khoảng cách, chiếu điểm, giao đoạn | `geometry.hpp/.cpp` |
| 3 | Đỉnh, cạnh, danh sách kề | `graph.hpp/.cpp` |
| 4 | Chèn cạnh, tách giao điểm, bắt dính cạnh | `planar_insert.hpp/.cpp` |
| 5 | Dijkstra, truy vết đường đi, ma trận thời gian | `shortest_path.hpp/.cpp` |
| 6 | K-Center Exact | `station_placement.hpp/.cpp` |
| 7 | Danh sách trạm và xe | `stations.hpp/.cpp` |
| 8 | Greedy Dispatch | `dispatch.hpp/.cpp` |
| 9 | JSON Reader/Writer và CoreApi | `json_reader.*`, `json_writer.*`, `core_api.*` |
| 10 | CLI và WASM bindings | `apps/`, `bindings/` |
| 11 | Hình học và đồ thị chỉnh sửa ở Web | `web/js/core/` |
| 12 | Adapter và đồng bộ đồ thị | `web/js/adapters/ambulance_wasm.js` |
| 13 | Trạng thái, tai nạn và hoạt ảnh xe | `web/js/state.js`, `web/js/core/dispatch.js` |
| 14 | GocNhin, renderer và UI | `web/js/canvas/`, `web/js/ui/`, `web/js/main.js` |
| 15 | Build WASM, test và triển khai | `CMakeLists.txt`, `web/wasm/` |

## 8. Kiến thức cần chuẩn bị

**C++:** biến, kiểu số nguyên/số thực, hàm, tham số, `struct`, `class`, `enum class`, `const`, tham chiếu `&`, con trỏ cơ bản, `vector`, `map`, `set`, `sort`, `template` ở mức đọc hiểu. Không cần học `priority_queue` để hiểu Dijkstra của phiên bản này.

**JavaScript:** biến `const`/`let`, function, object/array, `Map`, `Set`, class, `import`/`export`, Promise, `async`/`await`, DOM event, Canvas cơ bản.

**Đồ thị:** đỉnh, cạnh, bậc đỉnh, danh sách kề, đồ thị vô hướng có trọng số, đường đi, liên thông, đường đi ngắn nhất, bài toán tâm/K-Center, tham lam.

**Công cụ:** terminal Ubuntu, `g++`, CMake hoặc Make, Node.js, web server tĩnh, VS Code. Emscripten chỉ cần khi tự build lại WASM.

## 9. Đối chiếu kiến thức môn học với source

| Kiến thức | Được thể hiện ở đâu | Ý nghĩa trong đồ án |
|---|---|---|
| Đồ thị vô hướng có trọng số | `DoThi`, `Canh` | Mạng đường hai chiều, trọng số là thời gian |
| Danh sách kề | `DoThi::danhSachKe_` | Từ một đỉnh tìm các cạnh nối với nó |
| Tích có hướng và giao đoạn | `geometry.cpp` | Nhận biết hai tuyến có cắt nhau không |
| Đồ thị phẳng | `planar_insert.cpp`, JS `planar_insert.js` | Tách giao điểm thành nút chung khi vẽ/chỉnh sửa |
| Đường đi ngắn nhất | `dijkstra()` | Tìm thời gian tối thiểu giữa các điểm |
| Ma trận khoảng cách | `dijkstraTatCaCapDinh()` | Dữ liệu đầu vào của K-Center Exact |
| Tâm và K-Center | `tinhViTriDatTramChinhXac()`; CoreApi là `placeStationsExact()` | Chọn k vị trí trạm sao cho đỉnh xa nhất gần trạm nhất có thời gian nhỏ nhất |
| Tham lam | `allocateGreedy()` | Phân xe theo cặp trạm-hiện trường gần nhất trước |
| Mô phỏng trạng thái | `dispatch.js` | Thể hiện chuyến đi, đón người, về trạm |

Dự án hiện **không cài** Floyd–Warshall, Euler traversal, K-Median, Gonzalez heuristic hoặc Min-Cost Max-Flow. Không trình bày các thuật toán đó như chức năng hiện có.

# Đề bài, ràng buộc và quyết định thiết kế

## 1. Bài toán đồ án

Đồ án mô phỏng một mạng đường quanh HCMUE. Người dùng có thể quan sát mạng đường, đặt các trạm cứu thương, tạo tình huống có bệnh nhân và chạy một lượt điều phối. Mục tiêu học thuật là thể hiện những nội dung của học phần Lý thuyết đồ thị và ứng dụng:

1. Mô hình hóa đường phố thành đồ thị có trọng số.
2. Tìm đường có tổng thời gian nhỏ nhất bằng Dijkstra.
3. Chọn vị trí đặt `k` trạm bằng K-Center Exact.
4. Phân công xe theo chiến lược tham lam Greedy Dispatch.
5. Dùng mô phỏng để quan sát kết quả của thuật toán.

Đây là mô hình học tập, không phải hệ thống điều phối cấp cứu dùng ngoài đời. Các giả định được đơn giản hóa có chủ đích để thuật toán có thể giải thích và kiểm thử.

## 2. Các giả định giao thông

- Đồ thị là **vô hướng**: xe có thể đi trên mỗi tuyến theo cả hai chiều.
- Mọi nút giao được biểu diễn trong đồ thị đều cho phép rẽ sang các tuyến kề.
- Không mô phỏng đường một chiều, dải phân cách, cấm rẽ, quay đầu hay ưu tiên tín hiệu giao thông.
- Xe cứu thương được xem là xe ưu tiên; mô hình không cộng thời gian chờ đèn đỏ hoặc tắc đường.
- Trọng số cạnh là **thời gian di chuyển**, không phải chỉ khoảng cách hình học.
- Polyline chỉ mô tả hình dạng tuyến đường để vẽ. Kết nối thuật toán đến từ ID hai đầu cạnh và danh sách kề, không phải vì hai đường trên màn hình nhìn có vẻ chạm nhau.

Điểm quan trọng cuối cùng: nếu hai polyline cắt nhau ở giữa nhưng không có một node chung ở vị trí đó, thuật toán không tự hiểu đó là giao lộ. Để được phép rẽ, giao điểm phải được mô hình thành node và các cạnh phải kết thúc tại node ấy.

## 3. Bản đồ HCMUE hiện tại

Dữ liệu nằm trong:

```text
web/data/hcmue_schematic_connected_network.json
```
Mạng HCMUE có:

| Thành phần | Số lượng |
|---|---:|
| Nút tổng cộng | 26 |
| Tuyến/cạnh | 31 |
| Nút mốc có nhãn HCMUE-01 ... HCMUE-10 | 10 |
| Nút giao bổ sung | 16 |
| Điểm hình học trên các polyline | 278 |

Mạng được thiết kế liên thông. Mười điểm mốc giữ vai trò những vị trí dễ nhận biết; mười sáu nút bổ sung là những giao lộ dùng để các tuyến giao nhau có kết nối đồ thị thật. Từng cạnh có một `geometry` (polyline), một `lengthKm`, một `speedKmh` và một `timeMin`. Phiên bản hiện tại không lưu `routeSegments` lặp lại hình học.

### 3.1. Vì sao phải thêm giao lộ?

Bản giản lược đầu tiên chỉ nối các điểm mốc bằng một số tuyến. Có nơi các tuyến nhìn gần nhau nhưng không có node giao nhau, hoặc renderer dùng đường nối thẳng giữa các đỉnh để tạo miền phố. Để phù hợp giả định “được rẽ tại mọi ngã rẽ”, mạng mới biểu diễn các nút giao thành node dùng chung.

Ví dụ, giả sử hai tuyến đường gặp nhau tại J:

```text
A ----- J ----- B
        |
        |
        C
```
Trong đồ thị phải có ba cạnh `A-J`, `J-B`, `J-C`. Khi xe đến J, Dijkstra có thể chọn bất kỳ cạnh nào trong ba cạnh theo cả hai chiều. Không được chỉ vẽ một hình chữ X mà không chia cạnh và tạo node J.

### 3.2. Polyline và kết nối đồ thị là hai việc khác nhau

Ví dụ cạnh A-B có hình dạng cong:

```text
A o----+---+------o B
       |   |
       +---+
```
Các điểm trung gian chỉ giúp đường vẽ cong. Chúng không phải giao lộ nếu không có ID node tại đó. Ngược lại, nếu có giao lộ J, hai cạnh phải cùng tham chiếu ID node J.

## 4. Loại đường và tốc độ

Dự án có ba loại đường:

| Giá trị enum | Chuỗi JSON | Tốc độ mặc định |
|---|---|---:|
| `LoaiDuong::Local` | `local` | 30 km/h |
| `LoaiDuong::Main` | `main` | 50 km/h |
| `LoaiDuong::Highway` | `highway` | 80 km/h |

Các tốc độ này được dùng khi thêm một cạnh mới mà đầu vào không cung cấp tốc độ dương. Dữ liệu HCMUE đã lưu `timeMin` nên khi nạp, chương trình giữ thời gian gốc trong dữ liệu; không tính lại thời gian bằng tốc độ mặc định.

Hàm `docLoaiDuongTuChuoi()` hiện nhận đúng ba chuỗi chữ thường ở trên. Không hỗ trợ alias `residential`, `arterial` hoặc tự đổi chữ hoa thành chữ thường. Điều này phù hợp với JSON hiện tại và giúp hàm ngắn, dễ hiểu.

## 5. Đặt trạm: K-Center Exact

Cho tập node `V` và số trạm `k`, chọn đúng `k` node làm trạm sao cho thời gian từ node xa nhất đến trạm gần nhất là nhỏ nhất:

$$
\min_{S \subseteq V, |S|=k} \max_{v\in V}\min_{s\in S} d(s,v)
$$

Trong đó `d(s,v)` là thời gian đường đi ngắn nhất theo Dijkstra.

Đây là K-Center Exact: chương trình thử tất cả tổ hợp `k` node. Với mạng nhỏ 26 node, cách vét cạn dễ giải thích và cho nghiệm tối ưu theo mô hình. Chi phí tăng theo số tổ hợp `C(n,k)`, do đó không nên mặc định cách này phù hợp với mạng có hàng nghìn node.

## 6. Điều phối xe: Greedy Dispatch một lượt

Greedy Dispatch xây dựng các cặp có thể phục vụ `(trạm, tai nạn)` kèm thời gian đi từ trạm đến hiện trường, sắp xếp từ nhỏ đến lớn rồi lần lượt phân xe nếu trạm còn xe và tai nạn còn người chưa được nhận.

Đây là thuật toán tham lam theo cặp gần nhất trước. Nó không khẳng định nghiệm tối ưu toàn cục như một bài toán matching/flow.

Trong một lượt demo:

- Mỗi xe nhận tối đa một bệnh nhân.
- Tổng số bệnh nhân được tạo không vượt tổng số xe hiện có.
- Mỗi xe xuất phát từ trạm gốc của nó, đi đến hiện trường và sau khi đón một bệnh nhân thì quay về chính trạm gốc đó.
- Bệnh nhân chỉ được tính là đã cứu khi xe về đến trạm.
- Không tự tạo lượt điều phối thứ hai cho người còn chờ.

Ví dụ: có 2 trạm, mỗi trạm 2 xe thì tổng đội xe bằng 4; một lượt demo chỉ được tạo tối đa 4 bệnh nhân.

## 7. Ranh giới giữa C++ và JavaScript

C++ là nơi thực hiện thuật toán chính: DoThi, Dijkstra, all-pairs Dijkstra, K-Center Exact và Greedy Dispatch. Web gọi các hàm này thông qua `CoreApi` được biên dịch sang WebAssembly.

JavaScript không có bản thay thế cho các thuật toán trên. JavaScript phụ trách:

- Trạng thái ứng dụng và dữ liệu giao diện.
- Vẽ bản đồ, camera, nhãn, các footprint nhà minh họa.
- Chỉnh sửa đồ thị ở bản đồ mẫu.
- Tạo node ảo khi người dùng đặt tai nạn giữa đường.
- Gọi C++ qua adapter, nhận kế hoạch và chạy hoạt ảnh xe.

Khi tai nạn nằm giữa cạnh, JS tạo một đồ thị dispatch tạm thời bằng cách chia cạnh tại điểm tai nạn. Dinh ảo này chỉ tồn tại trong lượt tính đó; mạng HCMUE gốc không bị sửa.

## 8. Những gì phiên bản này không làm

Để tránh trình bày quá phạm vi, không mô tả các chức năng sau như thể chúng đang tồn tại:

- Floyd-Warshall: không có trong source hiện tại.
- Euler traversal/đếm miền trong lõi C++: đã loại khỏi phiên bản hiện tại.
- K-Median, Gonzalez heuristic, Min-Cost Max-Flow: không được triển khai.
- Điều phối nhiều đợt hoặc tự động điều xe quay lại nhận bệnh nhân thứ hai: không có.
- Cấm rẽ, một chiều, giải phân cách, tín hiệu giao thông hoặc tính toán tắc đường: không mô phỏng.
- Nền OSM đầy đủ với 1.146 đoạn đường và footprint công trình: không còn trong dữ liệu runtime HCMUE; nhà hiện tại là footprint giản lược do renderer dựng dọc đường.

# Cấu trúc thư mục và biên dịch

## 1. Cấu trúc source

```text
AMBULANCE_SIM_LITE/
|-- apps/
|   `-- ambulance_cli.cpp
|-- bindings/
|   `-- wasm_bindings.cpp
|-- docs/
|   |-- HUONG_DAN_AMBULANCE_v2.9.md
|   `-- HUONG_DAN_AMBULANCE_v2.9.pdf
|-- include/ambulance/
|   |-- core_api.hpp
|   |-- dispatch.hpp
|   |-- geometry.hpp
|   |-- graph.hpp
|   |-- json_reader.hpp
|   |-- json_writer.hpp
|   |-- planar_insert.hpp
|   |-- road_type.hpp
|   |-- shortest_path.hpp
|   |-- station_placement.hpp
|   `-- stations.hpp
|-- src/
|   |-- core_api.cpp
|   |-- dispatch.cpp
|   |-- geometry.cpp
|   |-- graph.cpp
|   |-- json_reader.cpp
|   |-- json_writer.cpp
|   |-- planar_insert.cpp
|   |-- road_type.cpp
|   |-- shortest_path.cpp
|   |-- station_placement.cpp
|   `-- stations.cpp
|-- tests/
|   |-- graph_test_helpers.hpp
|   |-- test_framework.hpp
|   |-- test_core_api.cpp
|   |-- test_phase1_graph.cpp
|   |-- test_phase2_intersection.cpp
|   |-- test_phase3_paths_stations.cpp
|   |-- test_phase4_dispatch.cpp
|   |-- test_demo_accident_lock.mjs
|   |-- test_hcmue_dataset.mjs
|   |-- test_random_accidents.mjs
|   |-- test_randomize_accidents_race.mjs
|   |-- test_sample_canvas_dark_theme.mjs
|   |-- test_theme_startup.mjs
|   |-- test_ui_features.mjs
|   `-- test_vehicle_return.mjs
|-- web/
|   |-- css/ (dark-theme.css, light-map-theme.css, styles.css)
|   |-- data/ (hcmue_schematic_connected_network.json)
|   |-- js/
|   |   |-- adapters/ (ambulance_wasm.js)
|   |   |-- canvas/ (camera.js, renderer.js)
|   |   |-- core/ (dispatch.js, geometry.js, planar_faces.js, planar_insert.js)
|   |   |-- ui/ (panels.js, toolbar.js)
|   |   |-- main.js
|   |   `-- state.js
|   |-- wasm/ (ambulance.js, ambulance.wasm)
|   `-- index.html
|-- CMakeLists.txt
|-- Makefile
|-- README.md
|-- serve_web.ps1
`-- .gitignore
```
Vai trò cần nhớ:

- `include/ambulance/`: khai báo `struct`, `class`, hằng số và chữ ký hàm; không đặt `using namespace std;` trong các header này.
- `src/`: phần cài đặt C++; đây là nơi đọc thuật toán `DoThi`, Dijkstra, K-Center và Greedy Dispatch.
- `tests/`: kiểm tra từng giai đoạn của lõi C++ và các hành vi Web/adapter bằng Node.js.
- `apps/` và `bindings/`: hai cách gọi `CoreApi`, lần lượt qua terminal và WebAssembly.
- `web/`: giao diện, dữ liệu bản đồ, adapter WASM và hoạt ảnh xe.
- `docs/`: hai bản hướng dẫn Markdown và PDF được cập nhật đồng bộ.

## 2. Tại sao chia `.hpp` và `.cpp`?

Header `.hpp` công bố kiểu dữ liệu và chữ ký hàm để file khác biết có thể sử dụng gì. Source `.cpp` chứa cách thực hiện các hàm đó.

Ví dụ trong `road_type.hpp`, một khai báo hàm có thể viết:

```cpp
bool docLoaiDuongTuChuoi(const std::string& name, LoaiDuong& out);
```
`std::string` được viết đầy đủ vì header không dùng `using namespace std;`. Tương tự, trong `graph.hpp` bạn sẽ gặp `std::vector`, `std::map`, `std::set` và `std::pair`.

Trong `road_type.cpp`, dự án dùng:

```cpp
#include "ambulance/road_type.hpp"

using namespace std;

bool docLoaiDuongTuChuoi(const string& name, LoaiDuong& out) {
    // Phan xu ly cua ham.
}
```
Ở file `.cpp`, `using namespace std;` cho phép viết `string` thay vì `std::string`. Quy tắc của dự án là:

| Loại file | Cách viết |
|---|---|
| `.hpp` | Không có `using namespace std;`; ghi `std::vector`, `std::string`, `std::map`... |
| `.cpp` | Dùng `using namespace std;` sau các dòng `#include` |
| Tên lớp/hàm/thuộc tính nội bộ | Dùng tiếng Việt không dấu; ngoại lệ là API/JSON và các tên được giữ theo quy ước |
| Tên biến cục bộ/tham số trong thuật toán chính | Dùng tiếng Việt không dấu, ví dụ `dinhHienTai`, `thoiGianMoi` |

Không đặt `using namespace std;` trong header vì mọi file include header đó đều có thể bị ảnh hưởng bởi toàn bộ tên trong `std`. Khi include header trong `.cpp`, file `.cpp` vẫn có thể dùng directive riêng của nó.

`#pragma once` trong header giúp tránh nội dung cùng header bị include lặp trong một translation unit.

## 3. Build bằng CMake

Mở Terminal ở thư mục gốc dự án:

```bash
cmake -S . -B build -DCMAKE_BUILD_TYPE=Debug
cmake --build build --parallel 2
```
Ý nghĩa:

- `cmake -S .`: thư mục source là thư mục hiện tại.
- `-B build`: tạo cấu hình build trong thư mục `build`.
- `Debug`: giữ thông tin hỗ trợ gỡ lỗi.
- `--parallel 2`: cho phép hai tác vụ biên dịch chạy song song.

Chạy test C++:

```bash
ctest --test-dir build --output-on-failure
```
Nếu muốn build lại từ đầu:

```bash
rm -rf build
cmake -S . -B build -DCMAKE_BUILD_TYPE=Debug
cmake --build build --parallel 2
ctest --test-dir build --output-on-failure
```
Không xóa source; chỉ xóa thư mục sinh ra từ build.

## 4. Build và test bằng Makefile

Dự án có các lệnh ngắn:

```bash
make clean
make test
make demo
```
- `make clean`: xóa các file build do Makefile tạo.
- `make test`: build và chạy các bộ test C++.
- `make demo`: build chương trình CLI và chạy ví dụ.

Khi sửa source C++, nên chạy `make test` trước khi chuyển sang Web.

## 5. Test JavaScript

Cần Node.js. Tại thư mục gốc dự án:

```bash
for file in tests/*.mjs; do
    node "$file" || exit 1
done
```
Lệnh chạy từng bài test. `|| exit 1` làm Terminal dừng ngay tại test đầu tiên bị lỗi.

## 6. Chạy Web tại máy

Không mở `web/index.html` bằng đường dẫn `file://`. Dùng HTTP server tĩnh:

```bash
python3 -m http.server 8080 --directory web
```
Mở trình duyệt tại:

```text
http://127.0.0.1:8080
```
Giữ Terminal chạy server trong lúc sử dụng Web. Dừng bằng `Ctrl+C`.

Nếu màn hình trắng:

1. Mở DevTools bằng `F12`.
2. Chọn tab Console.
3. Kiểm tra lỗi tải `ambulance.js`, `ambulance.wasm`, JSON hoặc lỗi JavaScript.
4. Kiểm tra URL server đúng là `http://127.0.0.1:8080`.

## 7. Cấu hình compiler

Dự án dùng C++17. CMake bật các cảnh báo nghiêm ngặt như `-Wall`, `-Wextra`, `-Wpedantic`, `-Wshadow` và `-Werror`. `-Werror` biến warning thành lỗi build. Điều này giúp phát hiện sớm biến chưa dùng, chuyển kiểu thiếu rõ ràng hoặc khai báo có vấn đề.

Các file `.cpp` dùng `using namespace std;` để viết trực tiếp `vector`, `string`, `map` mà không thêm `std::`. Ngược lại, mọi file `.hpp` trong `include/ambulance/` và header test đều không dùng directive này, nên phải ghi rõ `std::vector`, `std::string`, `std::map`... Dự án cũng không dùng `namespace amb`; các kiểu `DoThi`, `Canh`, `CoreApi` và hàm thuật toán nằm ở phạm vi toàn cục. Đây là quy ước riêng của đồ án để giữ `.cpp` ngắn mà không làm ô nhiễm namespace của các file include header.

## 8. Build WebAssembly

Source C++ được nối vào Web qua `bindings/wasm_bindings.cpp` và Embind. Khi có Emscripten:

```bash
emcmake cmake -S . -B build-wasm -DCMAKE_BUILD_TYPE=Release
cmake --build build-wasm --parallel 2
```
Sau khi build, kiểm tra artifact có được sinh vào `web/wasm/` đúng theo cấu hình trong `CMakeLists.txt` hay không. Không tự chép file `.wasm` từ thư mục khác khi chưa chắc nó được build từ cùng source.

**Trạng thái của ZIP v2.9 đã bàn giao:** môi trường tạo ZIP không có Emscripten nên hai artifact WebAssembly được kế thừa từ baseline trước. Source native đã được build/test; Node.js tests xác nhận hợp đồng gọi hiện có, nhưng không đồng nghĩa đã build lại artifact WASM. Khi tự cài Emscripten, hãy build lại và test trực tiếp trên trình duyệt.

## 9. Quy trình đề nghị mỗi khi sửa code

```text
Sửa một module C++
      ↓
make test
      ↓
Sửa hoặc kiểm tra JS liên quan
      ↓
Chạy tests/*.mjs
      ↓
Chạy Web bằng HTTP server
      ↓
Kiểm tra Console và tình huống demo
      ↓
Git status → git diff --check → commit
```
Không nên sửa nhiều module một lúc rồi mới chạy test, vì khi lỗi xuất hiện sẽ khó xác định thay đổi nào gây ra lỗi.

# Chuẩn code áp dụng

## 1. Mục tiêu phong cách

Source được điều chỉnh để sinh viên mới học C++ có thể đọc từng bước và giải thích được thuật toán. Phong cách dựa trên bài thực hành DFS:

1. Nêu mục đích hàm bằng comment ngắn.
2. Chia xử lý thành các bước theo đúng trình tự thuật toán.
3. Dùng `int` cho ID, chỉ số và biến đếm của bài toán.
4. Dùng vòng lặp `for`, `while` và điều kiện `if` trực tiếp.
5. Ghi kiểu dữ liệu tường minh ở những vị trí quan trọng của thuật toán.
6. Tránh thêm lớp hoặc bí danh kiểu dữ liệu nếu không giúp người đọc hiểu hơn.
7. Giữ kiểm tra dữ liệu ở đúng tầng; không truyền chuỗi lỗi qua mọi hàm con.

Ví dụ DFS trong tài liệu học phần:

```cpp
void DFS_DeQuy(int u) {
    daTham[u] = 1;
    cout << u << " ";

    for (int v = 1; v <= n; v++) {
        if (a[u][v] == 1 && daTham[v] == 0) {
            DFS_DeQuy(v);
        }
    }
}
```
Dự án áp dụng cùng cách chia bước, nhưng không thay DoThi bằng ma trận `a[100][100]`: node có ID riêng, cạnh có thời gian và hình học, người dùng có thể thêm/xóa node khi chỉnh sửa bản đồ mẫu.

## 2. Quy tắc đặt tên

Tên biến cục bộ và tham số trong các module thuật toán chính dùng **tiếng Việt không dấu theo kiểu camelCase**. Cách này giúp người học hiểu vai trò của biến ngay khi đọc.

| Tên trong source | Ý nghĩa |
|---|---|
| `dinhNguon` | Đỉnh bắt đầu chạy Dijkstra |
| `dinhDich` | Đỉnh cần tìm đường tới |
| `dinhHienTai` | Đỉnh đang được xử lý |
| `dinhKeTiep` | Đỉnh ở đầu còn lại của cạnh |
| `danhSachMaDinh` | Danh sách ID của các đỉnh |
| `soLuongDinh` | Số đỉnh trong đồ thị |
| `daXet` | Đánh dấu đỉnh đã được chọn/xử lý |
| `thoiGianMoi` | Thời gian mới tính được qua một cạnh |
| `maTranThoiGian` | Ma trận khoảng cách/thời gian |
| `cacViTriTramDangChon` | Các vị trí trạm đang xét trong K-Center |
| `phuongAnTotNhat` | Tổ hợp trạm tốt nhất đang có |
| `soXeConLai` | Số xe mỗi trạm còn có thể điều |
| `soXeCan` | Số xe cần phân cho từng tai nạn |

Các tên sau **giữ nguyên** theo quy ước dự án hoặc vì là hợp đồng giao tiếp bên ngoài:

- Tên `class` và `struct`: `DoThi`, `Dinh`, `Canh`, `KetQuaDuongDi`, `KeHoachDieuPhoi`.
- Tên hàm: `dijkstra()`, `timDuongDiNganNhatTrenDoThi()`, `tinhViTriDatTramChinhXac()`, `keHoachDieuPhoi()`.
- Tên thuộc tính/trường dữ liệu: `nodeId`, `thoiGianGio`, `dinhCha`, `maDinhTramIds`.
- Khóa JSON và tên hàm được gọi từ JavaScript/WASM.

Không dùng dấu tiếng Việt trong identifier. Viết `dinhHienTai`, không viết `đỉnhHiệnTại`; như vậy dễ gõ, tìm kiếm và tránh lỗi mã hóa.

## 3. Các kiểu dữ liệu cần quen

| Cú pháp | Cách hiểu | Ví dụ trong đồ án |
|---|---|---|
| `int` | Số nguyên | ID node, ID edge, số xe |
| `double` | Số thực | km, km/h, giờ, phút |
| `bool` | Đúng/sai | Hàm thêm cạnh thành công? |
| `string` | Chuỗi văn bản | Nhãn node, mã xe |
| `struct` | Gom các trường liên quan | `Dinh`, `Canh`, `KetQuaDuongDi` |
| `class` | Kiểu dữ liệu có dữ liệu và hàm quản lý | `DoThi`, `quanLyTram`, `CoreApi` |
| `enum class` | Tập giá trị cố định, có tên | `LoaiDuong`, `IncidentStatus` |

## 4. `vector`, `map` và `set`

### 4.1. `vector`

`vector` là danh sách có thể tăng hoặc giảm số phần tử.

```cpp
vector<int> danhSachMaDinh;
danhSachMaDinh.push_back(3);
danhSachMaDinh.push_back(7);
danhSachMaDinh.push_back(12);

int maDinhDauTien = danhSachMaDinh[0];
int soLuongPhanTu = danhSachMaDinh.size();
```
- `push_back(x)`: thêm phần tử cuối.
- `size()`: số phần tử.
- `empty()`: danh sách có rỗng không.
- `clear()`: xóa các phần tử.
- `danhSachMaDinh[i]`: lấy phần tử ở vị trí `i`, bắt đầu từ 0.

Dự án dùng `vector` cho danh sách đường đi, danh sách cạnh, kết quả phân công và ma trận.

### 4.2. `map`

`map` lưu cặp khóa-giá trị. Trong DoThi, khóa là ID, giá trị là dữ liệu node hoặc edge.

```cpp
map<int, Dinh> cacDinh;
Dinh dinhMoi;
dinhMoi.id = 5;
cacDinh[5] = dinhMoi;

if (cacDinh.count(5) > 0) {
    // Dinh ID 5 ton tai.
}
```
- `cacDinh[5]`: truy cập giá trị theo khóa 5.
- `count(5)`: trả 1 nếu có khóa, 0 nếu không.
- `find(5)`: tìm phần tử theo khóa; so với `end()` để biết có tìm thấy không.

Vì ID node không nhất thiết liên tiếp, `map` phù hợp hơn mảng chỉ số 0..n-1 cho dữ liệu DoThi.

### 4.3. `set`

`set` lưu tập giá trị không trùng lặp và tự sắp xếp.

```cpp
set<int> danhSachCanhKe;
danhSachCanhKe.insert(4);
danhSachCanhKe.insert(9);
danhSachCanhKe.insert(4); // Khong them ban sao thu hai.
```
Trong `DoThi`, `adj_[maDinh]` là tập ID cạnh kề của node đó.

## 5. `const`, tham chiếu `&` và con trỏ

### 5.1. `const` và tham chiếu

```cpp
bool dijkstra(const DoThi& doThi, int dinhNguon,
              CayDuongDiNganNhat& ketQua);
```
`const DoThi& doThi` nghĩa là hàm nhận DoThi bằng tham chiếu, không copy cả DoThi và không được sửa DoThi qua tham số đó. `CayDuongDiNganNhat& ketQua` là tham chiếu không const, nên hàm có thể ghi kết quả vào biến bên gọi.

Ví dụ:

```cpp
int maDinhMoi = -1;
doThi.themDinh(10.0, 20.0, maDinhMoi);
```
Hàm có thể gán ID mới vào đúng biến `maDinhMoi` ở bên gọi. Nếu không dùng tham chiếu, tham số chỉ là bản sao và giá trị bên ngoài không đổi.

### 5.2. Con trỏ `*` và `nullptr`

```cpp
const JsonValue* giaTriNode = doiTuong.timGiaTri("node");
if (giaTriNode == nullptr) {
    return false;
}
```
Con trỏ có thể trỏ đến một đối tượng hoặc không trỏ đến đâu. `nullptr` biểu thị con trỏ rỗng. Khi đã kiểm tra khác `nullptr`, có thể truy cập thành viên qua `->`:

```cpp
if (giaTriNode->isObject()) {
    // ...
}
```
Không cần học con trỏ nâng cao để đọc phần lớn thuật toán DoThi; chỉ cần hiểu vì sao parser trả về con trỏ và vì sao phải kiểm tra `nullptr` trước khi dùng.

## 6. `auto`, iterator và vòng lặp

Trong các thuật toán chính như Dijkstra, kiểu dữ liệu được ghi tường minh:

```cpp
vector<Canh> danhSachCanhKe = doThi.layDanhSachCanhLienKe(dinhHienTai);
Canh canh = danhSachCanhKe[chiSoCanh];
```
Ở phần quản lý `map` trong `graph.cpp` hoặc `stations.cpp`, source vẫn có thể dùng `auto` cho iterator vì kiểu iterator rất dài:

```cpp
auto viTriDinh = danhSachDinh_.timGiaTri(maDinh);
if (viTriDinh == danhSachDinh_.end()) {
    return false;
}
```
`viTriDinh` là iterator của `map`; `viTriDinh->first` là khóa, `viTriDinh->second` là giá trị. Đây là chi tiết quản lý cấu trúc dữ liệu, không phải một bí danh tự định nghĩa cho thuật toán Dijkstra.

Vòng lặp range-based vẫn được dùng khi nó rõ hơn:

```cpp
for (const Tram& tram : danhSachTram) {
    // Xu ly tung tram.
}
```
## 7. Phép gán và điều kiện

Các dạng sau được giữ vì ngắn và thông dụng:

```cpp
soLuongXe++;
soLuongXe--;
soXeDaPhanCong += soXeDuocPhanCong;
soXeConLai -= soXeDuocPhanCong;
```
Điều kiện nhiều bước nên có ngoặc để dễ đọc:

```cpp
if (!doThi.hasNode(dinhNguon)) {
    return false;
}
```
Nếu C++17 cho phép khai báo biến ngay trong điều kiện, dự án thường tách thành hai bước ở phần học thuật để người mới dễ nhìn:

```cpp
const JsonValue* giaTri = doiTuong.timGiaTri("speed");
if (giaTri != nullptr && giaTri->isNumber()) {
    tocDo = giaTri->asNumber();
}
```
## 8. Giá trị `THOI_GIAN_VO_CUNG`

Dự án dùng hằng `THOI_GIAN_VO_CUNG` để biểu diễn trường hợp chưa tìm thấy đường đi:

```cpp
const double THOI_GIAN_VO_CUNG = 1e15;
```
Con số lớn chỉ được định nghĩa một lần trong `shortest_path.hpp`. Các module Dijkstra, K-Center, Dispatch và CoreApi dùng tên `THOI_GIAN_VO_CUNG` thay vì rải `1e15` khắp source. Khi tạo JSON, CoreApi chuyển trường hợp không có đường thành `null`.

Đây là một giá trị quy ước của đồ án, không phải từ khóa hay kiểu dữ liệu đặc biệt của C++.

## 9. Hàm trả về `bool` và cách báo lỗi

Các hàm nghiệp vụ như `DoThi::themCanh()`, `dijkstra()` hoặc `tinhViTriDatTramChinhXac()` thường trả `bool`:

- `true`: thao tác thành công.
- `false`: không thể thực hiện với đầu vào/trạng thái đó.

Không có tham số `string& errorMessage` đi qua nhiều tầng. `CoreApi` ở ranh giới Web/WASM dùng `loiTaiViTri(viTri)` để trả vị trí lỗi ngắn nếu cần, ví dụ `shortestPath/source`.

Không xóa mọi kiểm tra. Cần kiểm tra dữ liệu bên ngoài trước khi đưa vào thuật toán, bảo vệ ID và duy trì cấu trúc DoThi. Điều cần tránh là lặp lại cùng một kiểm tra ở nhiều hàm con sau khi bất biến đã được DoThi đảm bảo.

## 10. `int`, `size_t` và `static_cast`

Trong phần thuật toán nghiệp vụ, dự án dùng `int` cho ID, chỉ số, số lượng và vòng lặp để gần với cách viết bài thực hành. Không cần đổi các biến đó sang `size_t`.

Một số `static_cast` vẫn có thể xuất hiện ở phần xử lý JSON/UTF-8 vì phải chuyển một giá trị số thành byte ký tự. Đó là chi tiết mã hóa dữ liệu, không phải kiểu chỉ số thuật toán. Không nên xóa chỉ để source không còn thấy từ khóa này.

## 11. Những thứ không cần học sâu ngay

- Template trong `json_writer.hpp`: hiểu rằng đây là hàm dùng được với nhiều kiểu; chưa cần tự viết template.
- Iterator của `map`: chỉ cần hiểu `find`, `end`, `->first`, `->second`.
- Embind/Emscripten: trước hết hiểu C++ `CoreApi` và adapter JS; sau đó mới tìm hiểu quy trình biên dịch.
- JSON parser: dùng như module tiện ích; không cần tự viết parser lại khi đang học Dijkstra.

# Mô hình dữ liệu và dữ liệu mẫu

## 1. Dinh - một điểm trên mạng đường

Trong `graph.hpp`:

```cpp
struct Dinh {
    int id = -1;
    std::string nhan;
    double x = 0.0;
    double y = 0.0;
    bool laGiaoLo = false;

    Diem layToaDo() const {
        Diem result;
        result.x = x;
        result.y = y;
        return result;
    }
};
```
Giải thích:

- `id`: ID nội bộ của node. ID không nhất thiết liên tục sau khi xóa phần tử.
- `nhan`: tên hiển thị, ví dụ `HCMUE-05` hoặc tên giao lộ tự sinh.
- `x`, `y`: tọa độ trong không gian sơ đồ.
- `laGiaoLo`: đánh dấu đỉnh là giao lộ được thêm để tạo chỗ rẽ. Trong JSON, khóa tương ứng vẫn là `laGiaoLo`.
- `layToaDo()`: tạo một `Diem` từ `x`, `y`.

Dinh không lưu danh sách cạnh bên trong. Các cạnh kề được lưu riêng trong `DoThi::danhSachKe_`.

## 2. Canh - một tuyến đường giữa hai node

```cpp
struct Canh {
    int id = -1;
    int u = -1;
    int v = -1;
    LoaiDuong loai = LoaiDuong::DuongNoiBo;
    double speedKmh = 30.0;
    double lengthKm = 0.0;
    double thoiGianGio = 0.0;
    double thoiGianPhut = 0.0;

    int layDinhConLai(int maDinh) const {
        if (maDinh == u) {
            return v;
        }
        return u;
    }
};
```
- `u`, `v`: hai đầu mút của cạnh.
- Đồ thị vô hướng nên xe đi được từ `u` sang `v` và từ `v` sang `u`.
- `lengthKm`: độ dài tuyến theo dữ liệu hình học/mô hình.
- `speedKmh`: tốc độ gán cho tuyến.
- `thoiGianGio`, `thoiGianPhut`: thời gian tính theo phút. Trong JSON, khóa tương ứng vẫn là `timeMin`.
- `layDinhConLai(maDinh)`: nếu xe đang ở đầu `u`, trả về `v`; ngược lại trả về `u`.

Điểm mấu chốt: thuật toán đường đi sử dụng `thoiGianGio`, không trực tiếp sử dụng `lengthKm`. Hai đại lượng có quan hệ vật lý nhưng được giữ riêng vì một cạnh HCMUE có thể có thời gian gốc đã được chuẩn bị sẵn.

## 3. Cấu trúc lưu DoThi

Trong lớp `DoThi`:

```cpp
map<int, Dinh> danhSachDinh_;
map<int, Canh> danhSachCanh_;
map<int, set<int>> danhSachKe_;
int maDinhTiepTheo_ = 0;
int maCanhTiepTheo_ = 0;
```
Ví dụ mạng:

```text
Dinh 0 ---- Canh 0 ---- Dinh 1
  |                         |
Canh 1                    Canh 2
  |                         |
Dinh 2 ---------------- Dinh 3
           Canh 3
```
Danh sách kề nội bộ lưu ID cạnh. Hàm `layDanhSachCanhLienKe()` trả về một `vector<Canh>` để Dijkstra lấy cạnh và node tiếp theo trực tiếp bằng `canh.other(dinhHienTai)`.

Ví dụ:

```cpp
vector<Canh> danhSachCanhKe = doThi.layDanhSachCanhLienKe(dinhHienTai);

for (int chiSoCanh = 0; chiSoCanh < danhSachCanhKe.size(); chiSoCanh++) {
    Canh canh = danhSachCanhKe[chiSoCanh];
    int dinhKeTiep = canh.layDinhConLai(dinhHienTai);
}
```
Đây là cách duyệt kề đang được dùng trong Dijkstra: kiểu dữ liệu và từng bước đều được thể hiện rõ.

## 4. Vì sao dùng ID thay vì vị trí mảng?

Trong bài DFS, node đánh số 1 đến n, nên dùng `a[100][100]` rất tiện. Trong dự án, người dùng có thể thêm/xóa node; ID cũ không nhất thiết được đánh lại từ 0. Vì vậy, không được giả định ID node là vị trí trong vector.

Ví dụ:

```text
ID node: 0, 1, 4, 7, 12
```
Đồ thị có 5 node, nhưng ID lớn nhất là 12. `soLuongDinh()` trả 5; ID 12 không có nghĩa là có 13 node.

## 5. Dữ liệu cạnh HCMUE

Mỗi cạnh trong JSON có các trường chính:

```json
{
  "id": 101,
  "u": 5,
  "v": 14,
  "roadType": "main",
  "lengthKm": 0.62,
  "timeMin": 0.74,
  "geometry": [
    [210.0, 180.0],
    [226.0, 194.0],
    [245.0, 208.0]
  ]
}
```
Đây là ví dụ minh họa cấu trúc, không phải một cạnh cụ thể cần nhập bằng tay. `u` và `v` xác định kết nối. `geometry` chỉ định dạng đường cong để renderer vẽ. `timeMin` giữ trọng số thời gian.

## 6. Vì sao dữ liệu giữ cả `lengthKm` và `timeMin`?

Khoảng cách và thời gian là hai giá trị khác nhau:

$$
t_{min}=\frac{length_{km}}{speed_{km/h}}\times 60
$$

Với cạnh tạo mới bằng `themCanh`, chương trình có thể tính thời gian từ độ dài và tốc độ. Với cạnh dữ liệu HCMUE đã có `timeMin`, `themCanhCoThoiGian()` giữ đúng thời gian đó và suy ra tốc độ phù hợp để giữ quan hệ nhất quán.

Không nên nạp cạnh HCMUE bằng `themCanh()` nếu mục đích là giữ `timeMin` đã biên tập trong JSON, vì hàm đó tính thời gian theo tốc độ mặc định/được truyền.

## 7. Một polyline duy nhất cho mỗi Canh

Phiên bản hiện tại không còn `routeSegments`. Mỗi cạnh có một `geometry` chứa điểm đầu, điểm trung gian và điểm cuối.

Điều này phù hợp với mô hình hiện tại: một Canh đại diện một tuyến có một loại đường và một tốc độ. Khi người dùng đặt tai nạn giữa đường, JavaScript chia geometry thành hai polyline, đồng thời chia `lengthKm` và `timeMin` theo tỷ lệ vị trí tai nạn trên tuyến.

## 8. Dinh và Canh trong JSON so với C++

JSON dùng ID payload của dữ liệu bản đồ. `CoreApi` đọc payload, tạo DoThi C++ và duy trì ánh xạ ID để Web không phụ thuộc cách C++ tự cấp ID. Khi xuất kết quả, `CoreApi` chuyển ID nội bộ trở lại ID payload.

Do đó, không giả định ID trong `map` nội bộ luôn trùng ID xuất hiện trên Web. Luôn dùng `CoreApi` để chuyển đổi ở ranh giới.

## 9. Trạm và biên chế xe

Một trạm được gắn vào một node của DoThi. `Tram` gồm:

- `maDinh`: đỉnh nơi đặt trạm.
- `soThuTu`: số trạm để hiển thị S1, S2...
- `sucChua`: số xe được bố trí tại trạm.
- `xeSanSang`: số xe đang sẵn sàng.

Các khóa JSON `nodeId`, `number`, `capacity`, `available` vẫn giữ tiếng Anh khi trao đổi dữ liệu.

Mỗi trạm có từ 1 đến 2 xe, mặc định 2. Tổng số xe của mạng là tổng `capacity` của mọi trạm. Số xe sẵn sàng có thể thấp hơn `capacity` khi có xe đang được điều phối.

## 10. Tai nạn và bệnh nhân

`TaiNan` giữ node hiện trường và số bệnh nhân:

- `tongSoBenhNhan`: tổng người bị thương.
- `soBenhNhanDaCuu`: số người đã được xe đưa về trạm.
- `soBenhNhanDaPhanCong`: số người đã có xe nhận nhiệm vụ nhưng xe chưa hoàn thành hành trình.
- `soBenhNhanConLai()`: tổng còn chưa cứu.
- `soBenhNhanDangCho()`: số chưa được phân xe.

Các khóa JSON `totalPatients`, `rescuedCount`, `assignedCount` vẫn giữ tiếng Anh khi trao đổi dữ liệu.

Không nhầm `assignedCount` với `rescuedCount`. Xe vừa nhận bệnh nhân ở hiện trường vẫn chưa làm tăng `rescuedCount`; chỉ khi hoàn tất đường về trạm gốc, Web mới cập nhật số người đã cứu.

## 11. Bộ dữ liệu HCMUE và bản đồ mẫu

- HCMUE là sơ đồ kết nối có dữ liệu 26 node/31 cạnh, chỉ đọc trong Web.
- Bản đồ mẫu dùng để thử thao tác vẽ/thêm/xóa node và cạnh.
- HCMUE có nhà minh họa do renderer tạo dọc theo hai bên đường; footprint nhà không phải node/cạnh và không tham gia thuật toán.
- HCMUE không vẽ các đường bao face nối thẳng giao lộ vì các đường đó không phải đường giao thông.

# Lộ trình gõ lại lõi C++ (Phần A)

Thời gian gợi ý cho người mới:

| Ngày | Việc cần làm | Xong khi |
|--|----------|----------|
| 1 | Bước 1–3: loại đường, hình học, đồ thị, bộ test | `test_phase1_graph` PASS |
| 2 | Bước 4: chèn cạnh phẳng | `test_phase2_intersection` PASS |
| 3 | Bước 5–6: Dijkstra, all-pairs Dijkstra, K-Center Exact | `test_phase3_paths_stations` PASS |
| 4 | Bước 7–8: điều phối, JSON, `CoreApi`, CLI | 5 bộ test PASS, CLI chạy |
| 5–7 | Phần B: Web + build WASM | Chạy hết 8 test Dinh và bộ test tay |

> **Mẹo.** Gõ `CMakeLists.txt` ngay từ đầu nhưng chỉ liệt kê những file `.cpp` đã có. Mỗi bước
> thêm một dòng vào `add_library(...)` và một test vào `AMB_TESTS`. Lỗi biên dịch nhỏ dễ sửa hơn
> nhiều so với 30 lỗi dồn lại ở cuối, nhất là khi `-Werror` biến mọi cảnh báo thành lỗi.

## Bước 1: `road_type` - loại đường, tốc độ và thời gian

### 1. Mục tiêu của module

Module này định nghĩa ba loại đường và chuyển đổi giữa độ dài, tốc độ, thời gian. Đây là module nhỏ, phù hợp để bắt đầu tự gõ lại.

Hai file:

```text
include/ambulance/road_type.hpp
src/road_type.cpp
```
Header khai báo hằng số, enum và hàm. Source chứa phần xử lý.

### 2. `LoaiDuong` và các hằng số

Trong header:

```cpp
const double SO_PIXEL_MOI_KM = 60.0;
const double SO_KM_MOI_PIXEL = 1.0 / SO_PIXEL_MOI_KM;
const double SO_PHUT_MOI_GIO = 60.0;

enum class LoaiDuong {
    DuongNoiBo = 0,
    DuongChinh = 1,
    CaoToc = 2
};
```
`const` là biến có giá trị cố định, không được gán lại sau khi khởi tạo. `enum class` tạo một kiểu dữ liệu gồm ba lựa chọn. Khi sử dụng cần ghi rõ:

```cpp
LoaiDuong type = LoaiDuong::DuongChinh;
```
Các giá trị số 0, 1, 2 được ghi tường minh để mã hóa dữ liệu không bị thay đổi nếu ai đó đổi thứ tự enum.

### 3. Hàm `tocDoMacDinhKmH()`

Trong `road_type.cpp`:

```cpp
double tocDoMacDinhKmH(LoaiDuong type) {
    switch (type) {
        case LoaiDuong::DuongNoiBo:
            return 30.0;
        case LoaiDuong::DuongChinh:
            return 50.0;
        case LoaiDuong::CaoToc:
            return 80.0;
    }
    return 0.0;
}
```
`switch` xét giá trị của `type`:

- DuongNoiBo -> 30 km/h.
- DuongChinh -> 50 km/h.
- CaoToc -> 80 km/h.

`return 0.0` cuối hàm là giá trị dự phòng nếu enum không thuộc ba trường hợp trên. Các dữ liệu thông thường phải đi qua ba trường hợp hợp lệ.

### 4. Hàm `docLoaiDuongTuChuoi()`

```cpp
bool docLoaiDuongTuChuoi(const string& name, LoaiDuong& out) {
    if (name == "local") {
        out = LoaiDuong::DuongNoiBo;
        return true;
    }

    if (name == "main") {
        out = LoaiDuong::DuongChinh;
        return true;
    }

    if (name == "highway") {
        out = LoaiDuong::CaoToc;
        return true;
    }

    return false;
}
```
Hàm nhận chuỗi trong JSON và ghi loại đường vào biến `out`.

- `name == "local"`: so sánh nội dung chuỗi với `local`.
- Nếu trùng, gán enum tương ứng và trả `true`.
- Nếu không thuộc ba chuỗi được hỗ trợ, trả `false`.

Phiên bản này cố ý đơn giản: không hỗ trợ `residential`, `arterial`, không chuyển chữ hoa sang chữ thường. Dữ liệu sơ đồ được chuẩn hóa dùng đúng ba tên chữ thường.

### 5. Đổi pixel thành km

```cpp
double doiPixelSangKm(double distPx) {
    return distPx * SO_KM_MOI_PIXEL;
}
```
Vì 60 pixel tương ứng 1 km, 120 pixel tương ứng 2 km. Công thức nhân với `1/60`.

### 6. Tính thời gian

Công thức cơ bản:

$$
thoiGianGioours = \frac{lengthKm}{speedKmh}
$$

```cpp
double travelTimeHours(double lengthKm, double speedKmh) {
    return lengthKm / speedKmh;
}

double travelTimeMinutes(double lengthKm, double speedKmh) {
    return (lengthKm / speedKmh) * SO_PHUT_MOI_GIO;
}
```
Ví dụ: đường dài 1.5 km, xe chạy 30 km/h:

- Thời gian giờ = 1.5 / 30 = 0.05 giờ.
- Thời gian phút = 0.05 × 60 = 3 phút.

### 7. Vì sao không còn `SpeedRange`, `isValidSpeed()` và `resolveSpeed()`?

Bài toán hiện tại không cần kiểm tra tốc độ tối thiểu/tối đa của từng loại đường. Dữ liệu HCMUE đã có thời gian di chuyển; cạnh tạo mới có thể lấy tốc độ mặc định hoặc tốc độ dương do người dùng cung cấp. Vì vậy bản hiện tại chỉ giữ `tocDoMacDinhKmH()` và các hàm tính đơn vị.

Điều này không có nghĩa mọi giá trị đầu vào đều được chấp nhận. `DoThi::themCanh()` vẫn từ chối tốc độ không hữu hạn như NaN/vô cực và các thông số hình học/độ dài không hợp lệ. Việc kiểm tra nằm ở nơi sở hữu dữ liệu cạnh, không đặt thêm một hệ thống khoảng min/max trong `road_type`.

### 8. Tại sao `themCanhCoThoiGian()` tồn tại?

Dữ liệu HCMUE có `timeMin` chuẩn bị sẵn. Khi nạp sơ đồ, chương trình muốn giữ nguyên thời gian đó để thuật toán cho kết quả nhất quán với dữ liệu.

- `themCanh()`: nhận chiều dài và tốc độ; tính thời gian.
- `themCanhCoThoiGian()`: nhận chiều dài và thời gian; giữ thời gian đã có.

Không thay lời gọi `themCanhCoThoiGian()` thành `themCanh()` khi đọc mạng HCMUE, vì thời gian sẽ bị tính lại theo tốc độ mặc định và kết quả đường đi có thể khác.

### 9. Bài tập nhỏ

1. Nếu `LoaiDuong::Local`, tốc độ mặc định trả về bao nhiêu?
2. Nếu đường dài 2 km và tốc độ 40 km/h, thời gian đi là bao nhiêu phút?
3. `docLoaiDuongTuChuoi("arterial", type)` trả về gì trong phiên bản hiện tại? Vì sao?
4. Tại sao HCMUE cần `themCanhCoThoiGian()`?

**Checkpoint:** tự gõ lại hai file, build dự án và chạy `make test`. Nếu lỗi, kiểm tra tên hàm giữa `.hpp` và `.cpp`, các dòng `#include` và dấu `;` sau khai báo.

## Bước 2: `geometry` — hình học phẳng

**Mục tiêu.** Mọi phép tính hình học mà thuật toán chèn phẳng cần: tích vô hướng, tích có
hướng, khoảng cách có dấu tới đường thẳng, hình chiếu vuông góc và giao của hai đoạn thẳng.
File này thực hiện các công thức hình học 2D. Để code gần với C++ cơ bản, bản hiện tại dùng các hàm `congDiem()`, `truDiem()` và `nhanDiem()` thay vì nạp chồng toán tử.

```cpp
// geometry.hpp — Hình học phẳng 2D: khoảng cách, hình chiếu vuông góc, giao điểm đoạn thẳng
#pragma once


const double EPS = 1e-6;
const double BAN_KINH_GOP = 12.0;   // Bán kính gộp giao điểm & đỉnh gần nhau (px)
const double BAN_KINH_NGA_BA = 10.0;   // Bán kính bắt ngã ba khi bấm gần thân cạnh (px)

struct Diem {
    double x = 0.0;
    double y = 0.0;
};

Diem congDiem(Diem a, Diem b);
Diem truDiem(Diem a, Diem b);
Diem nhanDiem(Diem diem, double ghiGiaTri);

double tichVoHuong(Diem a, Diem b);
double tichCoHuong(Diem a, Diem b);
double tichCoHuong(Diem o, Diem a, Diem b);
double khoangCach(Diem a, Diem b);
bool cungMotDiem(Diem a, Diem b, double eps = EPS);

double khoangCachCoDauToiDuongThang(Diem a, Diem b, Diem p);
double thamSoHinhChieu(Diem a, Diem b, Diem p);

struct KetQuaDiemGanNhat {
    Diem diem;
    double lambda = 0.0;  // kẹp trong [0, 1]
    double dist = 0.0;    // khoảng cách Euclid từ P tới hình chiếu vuông góc trên đoạn AB
};

KetQuaDiemGanNhat diemGanNhatTrenDoan(Diem a, Diem b, Diem p);

bool diemNamTrongLongDoan(Diem a, Diem b, Diem p, double* lambdaRa = nullptr, double saiSoChoPhep = EPS);
bool diemNamTrenDoan(Diem a, Diem b, Diem p, double saiSoChoPhep = EPS);

enum class QuanHeDoanThang {
    KhongGiao,
    CatTrong,            // Cắt chéo thật sự tại phần trong hai đoạn
    ChamDauMut,             // Chạm đầu mút (chữ T / chữ V)
    ChongLan   // Thẳng hàng & chồng lấn
};

struct KetQuaGiaoHaiDoanThang {
    QuanHeDoanThang quanHe = QuanHeDoanThang::KhongGiao;
    Diem diem;
    double lambda = 0.0;
    double mu = 0.0;
};

KetQuaGiaoHaiDoanThang giaoHaiDuongThang(Diem a, Diem b, Diem c, Diem d);
```
`Diem` là `struct` có hai trường `x`, `y`. `Diem{}` tương ứng điểm (0, 0). Ba hàm `congDiem()`, `truDiem()` và `nhanDiem()` lần lượt cộng hai điểm, trừ hai điểm và nhân tọa độ với một số.

```cpp
Diem congDiem(Diem a, Diem b) {
    Diem result;
    result.x = a.x + b.x;
    result.y = a.y + b.y;
    return result;
}

Diem truDiem(Diem a, Diem b) {
    Diem result;
    result.x = a.x - b.x;
    result.y = a.y - b.y;
    return result;
}

Diem nhanDiem(Diem diem, double giaTri) {
    Diem result;
    result.x = diem.x * giaTri;
    result.y = diem.y * giaTri;
    return result;
}

double tichVoHuong(Diem a, Diem b) {
    const double tichX = a.x * b.x;
    const double tichY = a.y * b.y;
    const double result = tichX + tichY;
    return result;
}

double tichCoHuong(Diem a, Diem b) {
    const double tichCheoThuNhat = a.x * b.y;
    const double tichCheoThuHai = a.y * b.x;
    const double result = tichCheoThuNhat - tichCheoThuHai;
    return result;
}

double khoangCach(Diem a, Diem b) {
    const double dx = a.x - b.x;
    const double dy = a.y - b.y;
    const double binhPhuongDx = dx * dx;
    const double binhPhuongDy = dy * dy;
    const double tongBinhPhuong = binhPhuongDx + binhPhuongDy;
    const double result = sqrt(tongBinhPhuong);
    return result;
}

bool cungMotDiem(Diem a, Diem b, double eps) {
    const double dist = khoangCach(a, b);
    const bool result = dist < eps;
    return result;
}
```
- `tichCoHuong(a, b)` $= a_x b_y - a_y b_x$ là **tích có hướng**. Bản ba tham số `tichCoHuong(o, a, b)` tính
  tích có hướng của $\vec{OA}$ và $\vec{OB}$: dương nếu $B$ nằm bên trái $\vec{OA}$, âm nếu bên
  phải, bằng 0 nếu thẳng hàng. (Trên Canvas trục $y$ hướng xuống nên “trái/phải” đảo lại so với
  giấy, nhưng dấu vẫn nhất quán.)
- `khoangCachCoDauToiDuongThang(a, b, p)` $= \dfrac{\vec{AB} \times \vec{AP}}{|AB|}$ là **khoảng cách có
  dấu** từ $P$ tới đường thẳng $AB$ — đơn vị là px, nên so được với `EPS` một cách có nghĩa.
- `thamSoHinhChieu(a, b, p)` $= \dfrac{\vec{AP} \cdot \vec{AB}}{|AB|^2}$ là tham số $\lambda$ của
  hình chiếu vuông góc: $\lambda = 0$ tại $A$, $\lambda = 1$ tại $B$.
- `diemGanNhatTrenDoan` kẹp $\lambda$ vào $[0, 1]$ nên trả điểm gần nhất **trên đoạn**.

Hàm quan trọng nhất của bước này:

```cpp
bool diemNamTrongLongDoan(Diem a, Diem b, Diem p, double* lambdaRa, double saiSoChoPhep) {
    const double chieuDaiAB = khoangCach(a, b);
    if (chieuDaiAB < EPS) {
        return false;
    }

    const double khoangCachCoDau = khoangCachCoDauToiDuongThang(a, b, p);
    const double khoangCachTuyetDoi = fabs(khoangCachCoDau);
    if (khoangCachTuyetDoi > saiSoChoPhep) {
        return false;
    }

    const double lambda = thamSoHinhChieu(a, b, p);
    const double khoangCachTuDauA = lambda * chieuDaiAB;
    const double phanConLaiCuaLambda = 1.0 - lambda;
    const double khoangCachTuDauB = phanConLaiCuaLambda * chieuDaiAB;
    if (khoangCachTuDauA <= saiSoChoPhep || khoangCachTuDauB <= saiSoChoPhep) {
        return false;
    }

    if (lambdaRa != nullptr) {
        *lambdaRa = lambda;
    }

    return true;
}

bool diemNamTrenDoan(Diem a, Diem b, Diem p, double saiSoChoPhep) {
    const bool ganDauA = cungMotDiem(a, p, saiSoChoPhep);
    const bool ganDauB = cungMotDiem(b, p, saiSoChoPhep);
    if (ganDauA || ganDauB) {
        return true;
    }

    return diemNamTrongLongDoan(a, b, p, nullptr, saiSoChoPhep);
}

bool traiDauRoRang(double u, double v) {
    const bool uDuongVDoi = u > EPS && v < -EPS;
    const bool uAmVDuong = u < -EPS && v > EPS;
    return uDuongVDoi || uAmVDuong;
}

KetQuaGiaoHaiDoanThang giaoHaiDuongThang(Diem a, Diem b, Diem c, Diem d) {
    KetQuaGiaoHaiDoanThang res;
    const double lenAB = khoangCach(a, b);
    const double lenCD = khoangCach(c, d);
    if (lenAB < EPS || lenCD < EPS) return res;

    const double d1 = khoangCachCoDauToiDuongThang(a, b, c);
    const double d2 = khoangCachCoDauToiDuongThang(a, b, d);
    const double d3 = khoangCachCoDauToiDuongThang(c, d, a);
    const double d4 = khoangCachCoDauToiDuongThang(c, d, b);

    if (fabs(d1) <= EPS && fabs(d2) <= EPS) {
        const double t1 = thamSoHinhChieu(a, b, c);
        const double t2 = thamSoHinhChieu(a, b, d);
        const double lo = max(0.0, min(t1, t2));
        const double hi = min(1.0, max(t1, t2));
        const double overlapLen = (hi - lo) * lenAB;
        if (overlapLen > EPS) {
            res.quanHe = QuanHeDoanThang::ChongLan;
        } else if (overlapLen >= -EPS) {
            res.quanHe = QuanHeDoanThang::ChamDauMut;
            res.diem = congDiem(a, nhanDiem(truDiem(b, a), lo));
            res.lambda = lo;
        }
        return res;
    }

    if (traiDauRoRang(d1, d2) && traiDauRoRang(d3, d4)) {
        res.quanHe = QuanHeDoanThang::CatTrong;
        res.mu = d1 / (d1 - d2);
        res.lambda = d3 / (d3 - d4);
        res.diem = congDiem(a, nhanDiem(truDiem(b, a), res.lambda));
        return res;
    }

    if (diemNamTrenDoan(a, b, c)) { res.quanHe = QuanHeDoanThang::ChamDauMut; res.diem = c; res.lambda = thamSoHinhChieu(a, b, c); return res; }
    if (diemNamTrenDoan(a, b, d)) { res.quanHe = QuanHeDoanThang::ChamDauMut; res.diem = d; res.lambda = thamSoHinhChieu(a, b, d); return res; }
    if (diemNamTrenDoan(c, d, a)) { res.quanHe = QuanHeDoanThang::ChamDauMut; res.diem = a; res.lambda = 0.0; return res; }
    if (diemNamTrenDoan(c, d, b)) { res.quanHe = QuanHeDoanThang::ChamDauMut; res.diem = b; res.lambda = 1.0; return res; }
    return res;
}
```
`giaoHaiDuongThang` phân loại quan hệ giữa hai đoạn $AB$ và $CD$ thành bốn trường hợp:

| Quan hệ | Điều kiện | Ví dụ |
|---|---|---|
| `ChongLan` | $C$, $D$ đều nằm trên đường $AB$ và phần chung dài hơn `EPS` | đường mới đè lên đường cũ |
| `CatTrong` | $C$, $D$ ở **hai phía thật sự** của $AB$ **và** $A$, $B$ ở hai phía của $CD$ | chữ X |
| `ChamDauMut` | một đầu mút nằm trên đoạn kia | chữ T, chữ V |
| `KhongGiao` | không chạm | hai đoạn rời nhau |

Với chữ X, giao điểm tính bằng $\lambda = \dfrac{d_3}{d_3 - d_4}$ — mục code khó chứng minh công
thức này. `traiDauRoRang(u, v)` yêu cầu cả hai giá trị **vượt** `EPS` với dấu ngược nhau.

**Checkpoint 2.** Với $A(0,0)$, $B(200,200)$, $C(0,200)$, $D(200,0)$: `giaoHaiDuongThang` phải trả
`CatTrong`, $\lambda = 0{,}5$, giao điểm (100, 100). Với $C(100,100)$, $D(200,0)$ phải trả `ChamDauMut`.
Với $A(0,0)$, $B(100,0)$, $C(50,0)$, $D(150,0)$ phải trả `ChongLan`.

## Bước 3: `DoThi` và bộ test tự viết

### 1. Mục tiêu

`DoThi` là cấu trúc trung tâm. Những thuật toán khác không tự quản lý danh sách node/edge mà làm việc thông qua các hàm của lớp này.

Hai file:

```text
include/ambulance/graph.hpp
src/graph.cpp
```
### 2. Vì sao cần `class DoThi`?

Nếu mỗi thuật toán tự tạo một mảng node, một mảng edge và một danh sách kề riêng, dữ liệu rất dễ lệch nhau. `DoThi` gom dữ liệu và thao tác vào một nơi:

- thêm node/cạnh;
- xóa node/cạnh;
- lấy thông tin node/cạnh;
- lấy danh sách cạnh kề;
- tìm cạnh giữa hai node;
- tách cạnh khi cần chèn giao điểm;
- xóa toàn bộ đồ thị.

Thuật toán gọi hàm của DoThi thay vì tự sửa các map nội bộ.

### 3. `Dinh` và `Canh`

`Dinh` gồm ID, label, tọa độ và cờ giao lộ. `Canh` gồm ID, hai node đầu cuối, loại đường, tốc độ, độ dài, giờ và phút.

```cpp
int dinhKeTiep = canh.layDinhConLai(dinhHienTai);
```
Nếu `dinhHienTai` là `canh.u`, hàm trả `canh.v`, ngược lại trả `canh.u`. Cạnh vô hướng nên một cạnh phục vụ cả hai hướng.

### 4. Danh sách kề `adj_`

```cpp
map<int, set<int>> danhSachKe_;
```
- Khóa `int`: ID node.
- Giá trị `set<int>`: những ID cạnh nối với node.

Ví dụ:

```text
danhSachKe_[5] = {12, 14, 20}
```
Nghĩa là node 5 nối với ba cạnh có ID 12, 14 và 20. Muốn biết node kế tiếp, lấy từng cạnh rồi gọi `other(5)`.

Cách lưu cạnh kề thay vì node kề phù hợp vì mỗi cạnh có trọng số/thông tin riêng. Dijkstra cần lấy `thoiGianGio` của cạnh.

### 5. Vì sao `map` thay vì mảng?

ID node có thể không liên tục do người dùng thêm/xóa. Ví dụ node còn ID 0, 2, 8, 11. `soLuongDinh()` bằng 4 chứ không phải 12. `map` tra theo ID mà không yêu cầu ID phải liên tiếp.

### 6. Thêm node

Chữ ký chính:

```cpp
bool themDinh(double x, double y, int& newNodeId);
bool themDinh(double x, double y, const string& nhan,
             bool laGiaoLo, int& newNodeId);
```
Một hàm là phiên bản ngắn, hàm kia cho phép gán nhãn và cờ giao lộ. `newNodeId` truyền bằng tham chiếu để hàm ghi ID mới ra ngoài.

Quy trình ý tưởng:

1. Cấp ID bằng `nextNodeId_`.
2. Tạo `Dinh` với tọa độ và thuộc tính.
3. Đưa node vào `nodes_`.
4. Tạo danh sách kề rỗng trong `adj_`.
5. Ghi ID mới vào `newNodeId`.

### 7. Thêm cạnh

```cpp
bool themCanh(int u, int v, LoaiDuong type, double lengthKm,
             double speedKmh, int& newEdgeId);
```
Quy trình:

1. Kiểm tra hai đầu mút có tồn tại.
2. Kiểm tra cạnh không tự nối một node vào chính nó.
3. Kiểm tra độ dài và tốc độ hợp lệ/hữu hạn.
4. Nếu tốc độ không dương, lấy `tocDoMacDinhKmH(type)`.
5. Tính `thoiGianGio = lengthKm / speedKmh` và đổi ra phút.
6. Tạo Canh, lưu vào `edges_`.
7. Thêm edge ID vào `adj_[u]` và `adj_[v]`.

Vì đồ thị vô hướng, phải thêm ID cạnh vào danh sách kề của cả hai đầu.

### 8. Thêm cạnh có thời gian đã biết

```cpp
bool themCanhCoThoiGian(int u, int v, LoaiDuong type,
                     double lengthKm, double thoiGianPhut,
                     int& newEdgeId);
```
Dùng cho dữ liệu HCMUE. Hàm nhận `timeMin` có sẵn, giữ nó làm trọng số và suy ra tốc độ phù hợp. Cách này giúp thời gian trong thuật toán khớp file JSON.

### 9. Xóa cạnh và xóa node

Xóa cạnh cần thực hiện đồng bộ:

1. Tìm Canh.
2. Xóa edge ID khỏi `adj_[u]`.
3. Xóa edge ID khỏi `adj_[v]`.
4. Xóa Canh khỏi `edges_`.

Xóa node cần xóa tất cả cạnh kề trước, sau đó xóa node và danh sách kề. Nếu chỉ xóa node khỏi `nodes_` mà để lại cạnh, DoThi sẽ có dữ liệu mồ côi.

### 10. Hàm đọc dữ liệu

```cpp
bool layDinh(int maDinh, Dinh& result) const;
bool layCanh(int edgeId, Canh& result) const;
vector<Canh> layDanhSachCanhLienKe(int maDinh) const;
```
Các hàm đọc trả `bool` để báo có tìm thấy phần tử. Kết quả ghi qua tham chiếu `result`.

Mẫu sử dụng:

```cpp
Dinh node;
if (graph.layDinh(maDinh, node)) {
    // Có node để dùng.
}
```
### 11. `nodeIds()` và `edgeIds()`

Hai hàm này tạo vector ID từ các map. Thuật toán dùng danh sách ID thay vì duyệt trực tiếp map nội bộ. `soLuongDinh()` và `edgeCount()` trả số lượng phần tử kiểu `int`.

### 12. Bất biến của đồ thị

Một DoThi hợp lệ phải đảm bảo:

- Mọi edge có hai đầu node tồn tại.
- Mọi edge xuất hiện trong danh sách kề của cả hai đầu.
- Không có edge ID lạ trong adjacency.
- Không có cạnh tự nối.
- ID là duy nhất.

`checkInvariants()` dùng trong kiểm thử để kiểm tra những điều kiện này. Đây là kiểm tra nhất quán cấu trúc, không phải thuật toán đường đi.

### 13. Tại sao ID không tái sử dụng?

`nextNodeId_` và `nextEdgeId_` tăng dần. Khi xóa một node, ID cũ không được dùng lại. Điều này tránh nhầm lẫn khi một phần giao diện còn lưu tham chiếu cũ.

### 14. Các lỗi dễ gặp

- Chỉ thêm cạnh vào adjacency của một đầu -> đồ thị có vẻ đi được một chiều.
- Xóa Canh nhưng quên xóa ID ở hai adjacency -> Dijkstra có thể hỏi một edge không còn.
- Dùng ID làm chỉ số vector -> sai khi ID không liên tục.
- Nhầm số node với ID lớn nhất.
- Sửa `nodes_` hoặc `edges_` trực tiếp bên ngoài DoThi -> mất đồng bộ.

**Checkpoint:** chạy nhóm `test_phase1_graph`. Thử thêm hai node, thêm một cạnh, lấy danh sách cạnh kề từ cả hai đầu, xóa cạnh và kiểm tra invariants.

## Bước 4: `planar_insert` - thêm đường và xử lý giao điểm

### 1. Mục tiêu

`planar_insert` cho phép người dùng vẽ đường giữa hai điểm trong bản đồ mẫu. Nếu đường mới cắt đường cũ, chương trình tìm giao điểm, biến giao điểm thành node dùng chung và chia các cạnh để đồ thị có thể rẽ ở đó.

Hai file:

```text
include/ambulance/planar_insert.hpp
src/planar_insert.cpp
```
Phần Web cũng có module tương tự trong `web/js/core/planar_insert.js`, vì thao tác kéo/thả và vẽ diễn ra trong trình duyệt. C++ vẫn cung cấp phần thuật toán cho các luồng được expose qua CoreApi; không nên mặc định hai file là bản sao từng dòng.

### 2. Đoạn thẳng và polyline

Một đoạn thẳng có hai điểm đầu/cuối. Một polyline là chuỗi nhiều điểm liên tiếp:

```text
A o----o----o----o B
```
Polyline giúp một tuyến có đường cong. Mỗi cặp điểm liên tiếp tạo thành một đoạn để kiểm tra giao cắt.

### 3. Ý tưởng thêm đường

Giả sử người dùng vẽ tuyến từ A đến B:

1. Nhận hai đầu mút và loại đường.
2. Tìm những cạnh hiện có gần/cắt với tuyến mới.
3. Với mỗi giao điểm hợp lệ, lấy tọa độ giao.
4. Nếu giao điểm đủ gần node đã có, dùng node đó; nếu không, tạo node giao lộ.
5. Chia tuyến mới thành các đoạn giữa những node liên tiếp.
6. Chia cạnh cũ nếu giao điểm nằm giữa cạnh.
7. Thêm các cạnh mới vào DoThi.

Kết quả là mọi giao điểm giao thông được biểu diễn thành node.

### 4. Vì sao phải chia cạnh?

Trước khi có giao lộ:

```text
A o----------------o B
        \
         \
          \------ C
```
Nếu hai đường giao nhau ở J nhưng không tạo node J, xe không thể rẽ tại đó. Sau khi chia:

```text
A o------o J------o B
          |
          |
          o C
```
DoThi có những cạnh riêng: A-J, J-B và J-C. Khi Dijkstra đến J, nó có thể chọn mọi cạnh kề.

### 5. Chống tạo node gần trùng

Người dùng có thể click lệch vài pixel so với giao điểm/node hiện có. `findNodeNear()` tìm node trong bán kính cho trước. Nếu có node gần, module có thể dùng lại node đó thay vì tạo node mới nằm gần sát.

Điều này quan trọng vì hai node cách nhau 1 pixel vẫn là hai đỉnh tách biệt trong đồ thị. Nhìn trên Canvas chúng có thể gần như chồng lên nhau nhưng thuật toán không tự kết nối.

### 6. Chia cạnh cũ

Khi giao điểm nằm giữa cạnh cũ, module gọi `tachCanhTaiDinh()`:

- Xóa cạnh cũ.
- Tạo hai cạnh mới cùng nối qua node giao điểm.
- Chia chiều dài và thời gian theo vị trí giao điểm trên geometry nếu không cần tính lại từ tọa độ.

Mục tiêu là bảo toàn tổng chiều dài và thời gian:

$$
L_1 + L_2 = L_{old}, \qquad T_1 + T_2 = T_{old}
$$

### 7. Hàm hình học liên quan

Module dùng các phép toán trong `geometry.cpp`:

- khoảng cách giữa hai điểm;
- khoảng cách từ điểm đến đoạn;
- tìm giao điểm của hai đoạn;
- kiểm tra điểm nằm trên đoạn trong sai số cho phép;
- tính chiều dài polyline.

Khi học, trước hết cần hiểu hình vẽ và đầu vào/đầu ra của hàm. Chưa cần thuộc các biến trung gian trong công thức giao đoạn.

### 8. `AddRoadResult`

Kết quả thêm đường ghi lại các ID đã tạo hoặc xóa:

- `createdEdges`: cạnh mới.
- `createdNodes`: node mới.
- `mergedNodes`: node được gộp/dùng lại.
- `removedEdges`: cạnh cũ bị thay bằng các cạnh mới.

Web có thể dùng kết quả này để cập nhật trạng thái hoặc hiển thị.

### 9. Những gì không được nhầm

- Giao cắt hình học không tự động là giao lộ đồ thị.
- Polyline là hình dạng tuyến, không phải danh sách node giao thông.
- Chia cạnh phải cập nhật cả `edges_` và `adj_`.
- Bản đồ HCMUE là read-only; thao tác chỉnh sửa thường dùng bản đồ mẫu.

**Checkpoint:** chạy `test_phase2_intersection`. Kiểm tra đường mới cắt một cạnh cũ thì node giao lộ được tạo/dùng lại, cạnh cũ được chia và hai phía đều có đường đi.

## Bước 5: `shortest_path` - Dijkstra và ma trận thời gian

### 1. Mục tiêu

`shortest_path` tìm đường có tổng **thời gian di chuyển** nhỏ nhất trên DoThi. Mỗi cạnh lưu `thoiGianGio` (giờ), vì vậy Dijkstra cộng thời gian chứ không cộng chiều dài km.

Hai file:

```text
include/ambulance/shortest_path.hpp
src/shortest_path.cpp
```
Các hàm chính dùng tên tiếng Việt không dấu, ngoại trừ `dijkstra()` theo quy ước giữ nguyên:

```cpp
bool dijkstra(const DoThi& doThi, int dinhNguon,
              CayDuongDiNganNhat& ketQua);
bool truyVetDuongDi(const DoThi& doThi, const CayDuongDiNganNhat& cayDuongDi,
                  int dinhDich, KetQuaDuongDi& ketQua);
KetQuaDuongDi daoNguocDuongDi(const KetQuaDuongDi& duongDi);
bool timDuongDiNganNhatTrenDoThi(const DoThi& doThi, int dinhNguon, int dinhDich,
                      KetQuaDuongDi& ketQua);
bool dijkstraTatCaCapDinh(const DoThi& doThi, MaTranKhoangCach& maTranKetQua);
```
`timDuongDiNganNhatTrenDoThi()` là hàm thuật toán C++. `CoreApi::timDuongDiNganNhat()` là hàm nhận ID từ Web, gọi thuật toán rồi tạo JSON. Hai hàm có tên gần nhau nhưng nhiệm vụ khác nhau.

### 2. Dữ liệu cần lưu

```cpp
struct CayDuongDiNganNhat {
    int maDinhNguon = -1;
    std::map<int, double> dist;
    std::map<int, int> dinhCha;
};
```
- `source`: ID đỉnh bắt đầu.
- `dist[maDinh]`: thời gian ngắn nhất từ nguồn đến đỉnh đó.
- `dinhCha[maDinh]`: ID đỉnh đứng ngay trước đỉnh đó trên đường đi tốt nhất.

`dinhCha` giống mảng `trade[]` trong bài Dijkstra bạn học. Khi tìm được đường tốt hơn đến một đỉnh, thuật toán lưu đỉnh vừa đi từ đó vào `dinhCha`.

### 3. `THOI_GIAN_VO_CUNG` có nghĩa là gì?

Trong bài Dijkstra mẫu, bạn có thể gán `d[i]` bằng một số rất lớn để biểu diễn đỉnh chưa tới được. Bản này gom quy ước đó thành một hằng có tên:

```cpp
const double THOI_GIAN_VO_CUNG = 1e15;
```
Hằng được khai báo một lần trong `shortest_path.hpp`. Các module khác chỉ dùng tên `THOI_GIAN_VO_CUNG`, không cần ghi lại con số dài. Trong `dijkstra()`, mọi đỉnh được gán `THOI_GIAN_VO_CUNG`; riêng đỉnh nguồn được gán `0.0`. Khi trả kết quả JSON, CoreApi đổi trường hợp không có đường thành `null`.

### 4. Thuật toán Dijkstra trong source hiện tại

Bản này dùng cách tìm đỉnh chưa xét có thời gian nhỏ nhất bằng một vòng `for` lồng bên trong. Vì đồ thị HCMUE có 26 đỉnh, cách viết này đủ nhanh và dễ giải thích hơn `priority_queue`.

**Bước 1: Khởi tạo.**

```cpp
ketQua = CayDuongDiNganNhat();

vector<int> danhSachMaDinh = doThi.nodeIds();
int soLuongDinh = doThi.soLuongDinh();
vector<bool> daXet(soLuongDinh, false);

for (int chiSoDinh = 0; chiSoDinh < soLuongDinh; chiSoDinh++) {
    int maDinh = danhSachMaDinh[chiSoDinh];
    ketQua.dist[maDinh] = THOI_GIAN_VO_CUNG;
    ketQua.dinhCha[maDinh] = -1;
}

ketQua.maDinhNguon = dinhNguon;
ketQua.dist[dinhNguon] = 0.0;
```
Giải thích:

- `danhSachMaDinh` lưu các ID thật của DoThi.
- `daXet[i]` cho biết đỉnh ở vị trí `i` đã được chọn chưa.
- `dist` lưu thời gian; lúc đầu mọi đỉnh đều chưa tới được.
- Đỉnh nguồn có thời gian bằng 0.

Khác với bài thực hành dùng mảng `d[100]`, dự án lưu khoảng cách bằng `map<int, double>` vì ID node do DoThi quản lý và có thể không liên tục.

**Bước 2: Chọn đỉnh chưa xét có thời gian nhỏ nhất.**

```cpp
for (int buoc = 0; buoc < soLuongDinh; buoc++) {
    int viTriDinhNhoNhat = -1;
    double thoiGianNhoNhat = THOI_GIAN_VO_CUNG;

    for (int chiSoDinh = 0; chiSoDinh < soLuongDinh; chiSoDinh++) {
        int maDinh = danhSachMaDinh[chiSoDinh];

        if (daXet[chiSoDinh] == false &&
            ketQua.dist[maDinh] < thoiGianNhoNhat) {
            thoiGianNhoNhat = ketQua.dist[maDinh];
            viTriDinhNhoNhat = chiSoDinh;
        }
    }

    if (viTriDinhNhoNhat == -1) {
        break;
    }

    daXet[viTriDinhNhoNhat] = true;
    int dinhHienTai = danhSachMaDinh[viTriDinhNhoNhat];
```
Đọc đoạn này theo thứ tự:

1. Ban đầu chưa chọn được đỉnh nào nên `viTriDinhNhoNhat = -1`.
2. Duyệt tất cả đỉnh bằng `chiSoDinh`.
3. Chỉ xét đỉnh chưa có trong `daXet`.
4. Nếu thời gian đến đỉnh nhỏ hơn giá trị tốt nhất đang giữ, lưu lại vị trí đó.
5. Nếu vẫn không có vị trí hợp lệ, không còn đỉnh nào đi tới được và vòng lặp kết thúc.
6. Đánh dấu đỉnh vừa chọn và lấy ID thật của nó vào `dinhHienTai`.

**Bước 3: Duyệt cạnh kề và cập nhật thời gian.**

```cpp
vector<Canh> danhSachCanhKe = doThi.layDanhSachCanhLienKe(dinhHienTai);
int soLuongCanhKe = danhSachCanhKe.size();

for (int chiSoCanh = 0; chiSoCanh < soLuongCanhKe; chiSoCanh++) {
    Canh canh = danhSachCanhKe[chiSoCanh];
    int dinhKeTiep = canh.layDinhConLai(dinhHienTai);

    double thoiGianMoi = ketQua.dist[dinhHienTai] + canh.thoiGianGio;

    if (thoiGianMoi < ketQua.dist[dinhKeTiep]) {
        ketQua.dist[dinhKeTiep] = thoiGianMoi;
        ketQua.dinhCha[dinhKeTiep] = dinhHienTai;
    }
}
```
Ý nghĩa:

1. `layDanhSachCanhLienKe()` lấy các cạnh nối trực tiếp với đỉnh hiện tại.
2. `canh.other(dinhHienTai)` lấy ID đỉnh ở đầu còn lại của cạnh.
3. `thoiGianMoi` bằng thời gian tới đỉnh hiện tại cộng thời gian đi qua cạnh.
4. Nếu thời gian mới tốt hơn thời gian cũ, cập nhật `dist` và lưu đỉnh cha trong `dinhCha`.

Sau khi duyệt xong các cạnh kề, quay lại bước chọn đỉnh nhỏ nhất. Mỗi đỉnh được chọn tối đa một lần.

### 5. So sánh với bài Dijkstra mẫu

| Bài Dijkstra mẫu | Dự án |
|---|---|
| `g[u]` | `doThi.layDanhSachCanhLienKe(dinhHienTai)` |
| Trọng số cạnh | `canh.thoiGianGio` là thời gian cạnh |
| Đỉnh kế tiếp `v` | `canh.other(dinhHienTai)` |
| `d[u]` - thời gian tới đỉnh đang xét | `ketQua.dist[dinhHienTai]` |
| `d[v]` - thời gian tới đỉnh kế tiếp | `ketQua.dist[dinhKeTiep]` |
| `trade[v]` - đỉnh trước `v` | `ketQua.dinhCha[dinhKeTiep]` |
| Chọn node có `d` nhỏ nhất | Hai vòng `for` tìm `viTriDinhNhoNhat` |

Bài thực hành có thể dùng mảng vì ID node thường là các số liên tiếp. Dự án dùng `DoThi` và `map` vì node có thể thêm/xóa. Ý tưởng Dijkstra vẫn giống bài bạn học.

### 6. Độ phức tạp của phiên bản hiện tại

Mỗi lượt, vòng lặp trong quét tối đa `V` đỉnh để chọn đỉnh nhỏ nhất. Quá trình này lặp tối đa `V` lần, nên phần chọn đỉnh tốn `O(V^2)`. Tổng số cạnh được duyệt qua các đỉnh đã chọn là `O(E)`. Độ phức tạp tổng quát là:

$$O(V^2 + E)$$

Đây là lựa chọn có chủ đích cho mạng HCMUE nhỏ (26 đỉnh). Phiên bản dùng `priority_queue` có thể phù hợp hơn với đồ thị rất lớn, nhưng không cần thiết cho quy mô hiện tại và khó đọc hơn với người mới học.

### 7. Truy vết đường đi bằng `dinhCha`

Sau khi Dijkstra kết thúc, ta lần ngược từ đích về nguồn:

```cpp
int dinhHienTai = dinhDich;
ketQua.nodes.push_back(dinhHienTai);

while (dinhHienTai != cayDuongDi.maDinhNguon) {
    int dinhCha = cayDuongDi.dinhCha.layPhanTu(dinhHienTai);
    int maCanh = doThi.findEdge(dinhHienTai, dinhCha);

    Canh canh;
    if (!doThi.layCanh(maCanh, canh)) {
        return false;
    }

    ketQua.edges.push_back(maCanh);
    ketQua.lengthKm += canh.lengthKm;
    dinhHienTai = dinhCha;
    ketQua.nodes.push_back(dinhHienTai);
}

reverse(ketQua.nodes.begin(), ketQua.nodes.end());
reverse(ketQua.edges.begin(), ketQua.edges.end());
```
Ví dụ khi lần ngược:

```text
Đích <- đỉnh 4 <- đỉnh 2 <- Nguồn
```
Sau khi đảo danh sách:

```text
Nguồn -> đỉnh 2 -> đỉnh 4 -> Đích
```
`dinhCha.at(dinhHienTai)` lấy đỉnh cha đã được Dijkstra lưu trước đó. `.at()` được dùng vì `truyVetDuongDi()` chỉ đọc cây kết quả, không thay đổi nó.

### 8. Đường đi không tồn tại

Nếu `cayDuongDi.dist[dinhDich]` vẫn lớn hơn hoặc bằng `THOI_GIAN_VO_CUNG`, Dijkstra không tìm thấy đường. `truyVetDuongDi()` trả về thành công về mặt xử lý nhưng để `reachable = false`; phía CoreApi chuyển thời gian không hữu hạn thành `null` trong JSON. Đây là trường hợp đồ thị không có đường nối, không phải lỗi cú pháp.

### 9. `daoNguocDuongDi()` - tuyến quay về trạm gốc

Đồ thị của đồ án là vô hướng. Nếu xe đi:

```text
S -> J1 -> J2 -> A
```
thì xe quay về theo đường:

```text
A -> J2 -> J1 -> S
```
`daoNguocDuongDi()` sao chép kết quả rồi đảo danh sách node và cạnh. Không cần chạy Dijkstra lần thứ hai để quay về vì đường là hai chiều.

### 10. `timDuongDiNganNhatTrenDoThi()` và `dijkstraTatCaCapDinh()`

`timDuongDiNganNhatTrenDoThi()` gộp hai bước: chạy Dijkstra từ `dinhNguon`, sau đó dùng `truyVetDuongDi()` để lấy đường đến `dinhDich`.

`dijkstraTatCaCapDinh()` tạo ma trận thời gian giữa mọi cặp node bằng cách chạy Dijkstra từ từng đỉnh:

```cpp
for (int chiSoNguon = 0; chiSoNguon < soLuongDinh; chiSoNguon++) {
    CayDuongDiNganNhat cayDuongDi;
    int maDinhNguon = maTranKetQua.nodeIds[chiSoNguon];
    dijkstra(doThi, maDinhNguon, cayDuongDi);

    for (int chiSoDich = 0; chiSoDich < soLuongDinh; chiSoDich++) {
        int maDinhDich = maTranKetQua.nodeIds[chiSoDich];
        maTranKetQua.time[chiSoNguon][chiSoDich] =
            cayDuongDi.dist[maDinhDich];
    }
}
```
Nếu có `n` node thì chạy Dijkstra `n` lần. Đây không phải Floyd-Warshall; dự án không có hàm Floyd-Warshall. `maTranKetQua.nodeIds[i]` cho biết hàng/cột `i` ứng với ID node nào; không được mặc định chỉ số vector chính là ID node.

### 11. Bài tập tự kiểm tra

1. Vì sao Dijkstra dùng `thoiGianGio`, không dùng `lengthKm` trực tiếp?
2. `daXet[i]` có ý nghĩa gì?
3. Vì sao cần cả `viTriDinhNhoNhat` và `dinhHienTai`?
4. `thoiGianMoi` được tính như thế nào?
5. `dinhCha` lưu thông tin gì?
6. Vì sao phải đảo danh sách node và cạnh sau khi truy vết?
7. Độ phức tạp phiên bản Dijkstra hiện tại là bao nhiêu?
8. `dijkstraTatCaCapDinh()` khác Floyd-Warshall ở điểm nào?

**Checkpoint:** chạy `test_phase3_paths_stations`. Kiểm tra đường ưu tiên, đường không tồn tại, `nodes.size() == edges.size() + 1`, ma trận đối xứng và K-Center Exact từ ma trận này.

## Bước 6: K-Center Exact và quản lý trạm

### 1. K-Center là bài toán gì?

Ta có nhiều node trên mạng đường nhưng chỉ được chọn đúng `k` node làm trạm. Mỗi node được phục vụ bởi trạm có thời gian đi đến nó ngắn nhất. Ta muốn tối thiểu hóa thời gian phục vụ tệ nhất:

$$
\min_{|S|=k}\max_{v\in V}\min_{s\in S} d(s,v)
$$

Đọc công thức từ trong ra ngoài:

1. Với mỗi node `v`, tìm trạm `s` gần nhất.
2. Lấy thời gian lớn nhất trong tất cả node.
3. Chọn nhóm `k` trạm làm giá trị lớn nhất đó nhỏ nhất.

Đây là mục tiêu minimax.

### 2. Vì sao gọi là Exact?

`tinhViTriDatTramChinhXac()` thử tất cả tổ hợp `k` node có thể làm trạm. Khi đã xét hết tổ hợp, phương án có `maxTimeMin` nhỏ nhất là nghiệm tối ưu trong mô hình DoThi hiện tại.

Số tổ hợp là:

$$
C(n,k)=\frac{n!}{k!(n-k)!}
$$

Ví dụ `n=10`, `k=2` thì có 45 tổ hợp. Với 26 node, `k=2` có 325 tổ hợp; vẫn nhỏ. Nhưng nếu `n` lớn và `k` gần `n/2`, số tổ hợp tăng rất nhanh.

### 3. Dữ liệu kết quả

```cpp
struct PhanCongTram {
    int maDinh = -1;
    int maTram = -1;
    double thoiGianPhut = 0.0;
};

struct KetQuaDatTramChinhXac {
    std::vector<int> danhSachMaTram;
    double thoiGianLonNhatPhut = 0.0;
    bool chinhXac = true;
    std::vector<PhanCongTram> danhSachPhanCong;
};
```
Struct, trường dữ liệu và biến nội bộ dùng tiếng Việt không dấu. Các khóa JSON ở ranh giới API vẫn giữ nguyên tiếng Anh.

### 4. Vì sao K-Center cần ma trận khoảng cách?

Nếu mỗi tổ hợp lại chạy Dijkstra nhiều lần, công việc bị lặp lại. `dijkstraTatCaCapDinh()` tính trước thời gian từ mọi node đến mọi node. K-Center chỉ cần tra `maTranThoiGian.time[i][j]`.

`maTranThoiGian.nodeIds[i]` cho biết hàng/cột `i` tương ứng node ID nào. Không được mặc định index `i` chính là node ID.

### 5. Các biến chính trong `timToHopTram()`

`timToHopTram()` dùng đệ quy để thử các tổ hợp. Các tham số có ý nghĩa:

| Tên biến | Ý nghĩa |
|---|---|
| `maTranThoiGian` | Ma trận thời gian giữa mọi cặp đỉnh |
| `soTramCanDat` | Số trạm cần chọn, tức `k` |
| `viTriBatDau` | Vị trí bắt đầu thử trong vector ID đỉnh |
| `cacViTriTramDangChon` | Các chỉ số trạm đang chọn |
| `thoiGianDenTramGanNhat` | Thời gian tốt nhất hiện có từ mỗi đỉnh đến nhóm trạm đã chọn |
| `phuongAnTotNhat` | Tổ hợp trạm tốt nhất đã tìm được |
| `thoiGianXaNhatTotNhat` | Giá trị minimax tốt nhất hiện có |

Lưu ý: `cacViTriTramDangChon` chứa **chỉ số** trong `maTranThoiGian.nodeIds`, chưa phải node ID thật. Sau khi chọn xong mới đổi chỉ số về node ID.

### 6. Trường hợp đã chọn đủ k trạm

```cpp
if (soTramDaChon == soTramCanDat) {
    double thoiGianXaNhatHienTai = 0.0;

    for (int chiSoDinh = 0; chiSoDinh < soLuongDinh; chiSoDinh++) {
        thoiGianXaNhatHienTai = max(
            thoiGianXaNhatHienTai,
            thoiGianDenTramGanNhat[soTramDaChon][chiSoDinh]
        );
    }

    if (phuongAnTotNhat.empty() ||
        thoiGianXaNhatHienTai < thoiGianXaNhatTotNhat - SAI_SO_SO_SANH) {
        thoiGianXaNhatTotNhat = thoiGianXaNhatHienTai;
        phuongAnTotNhat = cacViTriTramDangChon;
    }
    return;
}
```
Khi đã có đủ `k` trạm:

1. Duyệt mọi đỉnh.
2. `thoiGianDenTramGanNhat[soTramDaChon][chiSoDinh]` là thời gian từ đỉnh đang xét đến trạm gần nhất trong nhóm hiện tại.
3. Tìm giá trị lớn nhất.
4. Nếu tốt hơn `thoiGianXaNhatTotNhat`, lưu tổ hợp hiện tại.
5. Kết thúc nhánh đệ quy này.

### 7. Chọn trạm tiếp theo

```cpp
for (int chiSoTram = viTriBatDau;
     chiSoTram <= soLuongDinh - (soTramCanDat - soTramDaChon);
     chiSoTram++) {

    for (int chiSoDinh = 0; chiSoDinh < soLuongDinh; chiSoDinh++) {
        thoiGianDenTramGanNhat[soTramDaChon + 1][chiSoDinh] = min(
            thoiGianDenTramGanNhat[soTramDaChon][chiSoDinh],
            maTranThoiGian.time[chiSoTram][chiSoDinh]
        );
    }

    cacViTriTramDangChon.push_back(chiSoTram);
    timToHopTram(maTranThoiGian, soTramCanDat, chiSoTram + 1,
                   cacViTriTramDangChon, thoiGianDenTramGanNhat,
                   phuongAnTotNhat, thoiGianXaNhatTotNhat);
    cacViTriTramDangChon.pop_back();
}
```
Giải thích:

- Vòng `chiSoTram` thử một vị trí làm trạm tiếp theo.
- Điều kiện cuối vòng tránh chọn thiếu số đỉnh còn lại.
- `min()` chọn thời gian tốt hơn giữa trạm mới và nhóm trạm đã chọn.
- `push_back()` thêm lựa chọn vào tổ hợp.
- Gọi đệ quy để chọn trạm tiếp theo.
- `pop_back()` bỏ lựa chọn khi quay lui để thử đỉnh khác.

Đây là cách viết backtracking dễ nhìn: **thêm lựa chọn -> đi sâu -> bỏ lựa chọn**.

### 8. Hàm `tinhViTriDatTramChinhXac()` trong C++

Lưu ý: hàm thuật toán C++ tên `tinhViTriDatTramChinhXac()`. `CoreApi::placeStationsExact()` là hàm ở tầng giao tiếp Web/WASM gọi hàm thuật toán này rồi trả JSON.

Các bước:

1. Xóa kết quả cũ.
2. Kiểm tra DoThi có node và `soTramCanDat` nằm trong `1..soLuongDinh`.
3. Gọi `dijkstraTatCaCapDinh()`.
4. Tạo `cacViTriTramDangChon`, `phuongAnTotNhat` và bảng `thoiGianDenTramGanNhat`.
5. Gọi `timToHopTram()` bắt đầu từ chỉ số 0.
6. Nếu không tìm được nghiệm hữu hạn (`THOI_GIAN_VO_CUNG`), trả `false`.
7. Chuyển các chỉ số trạm được chọn về node ID thật.
8. Với từng node, tìm trạm gần nhất và tạo `PhanCongTram`.

### 9. Tại sao kiểm tra nghiệm hữu hạn?

Nếu DoThi bị chia thành các thành phần không liên thông và `k` không đủ trạm để phủ tất cả thành phần, một số node có khoảng cách `THOI_GIAN_VO_CUNG` đến mọi trạm. Nghiệm minimax khi đó không hữu hạn. Hàm từ chối thay vì trả về một kết quả không thể phục vụ.

Mạng HCMUE được thiết kế liên thông nên tình huống này không xảy ra với dữ liệu chuẩn.

### 10. `quanLyTram` - quản lý các trạm sau khi đặt

K-Center chỉ chọn node nào làm trạm. `quanLyTram` quản lý biên chế xe thực tế:

```cpp
struct Tram {
    int maDinh = -1;
    int number = 0;
    int capacity = 2;
    int available = 2;
};
```
- `capacity`: tổng xe đặt tại trạm.
- `available`: số xe hiện đang sẵn sàng.

Một trạm có từ 1 đến 2 xe, mặc định 2.

Các thao tác chính:

- `addStation()`: thêm trạm tại node tồn tại.
- `removeStation()`: bỏ trạm.
- `setVehicles()`: đổi số xe.
- `list()`: lấy danh sách trạm đã sắp theo số trạm.
- `totalCapacity()`: tổng xe của mọi trạm.
- `totalAvailable()`: tổng xe đang rảnh.
- `consume()`: đánh dấu xe được sử dụng.
- `resetAvailability()`: đưa số xe sẵn sàng về capacity.
- `dongBoVoiDoThi()`: loại trạm nếu node của nó không còn trong DoThi.

Trong `stations.cpp`, các biến cục bộ cũng dùng tên tiếng Việt như `maDinh`, `soLuongXe`, `tramMoi`, `viTriTram`, `tongSoXe`. Các thuộc tính nội bộ của `Tram` dùng tên tiếng Việt; các khóa JSON chỉ được giữ tiếng Anh ở lớp chuyển đổi dữ liệu.

### 11. Phân biệt đặt trạm tự động và trạm người dùng chỉnh

- Đặt trạm tự động: C++ tính vị trí theo K-Center Exact.
- Người dùng đặt/chỉnh trạm trên Web: JavaScript quản lý thao tác giao diện và đồng bộ node/trạm khi gọi C++ cần lập kế hoạch.

Không nhầm thuật toán K-Center với phần tạo danh sách xe. K-Center trả node trạm; `quanLyTram` mới quản lý bao nhiêu xe có ở từng trạm.

### 12. Bài tập tự kiểm tra

1. Nếu `soTramCanDat = 1` thì thuật toán phải thử bao nhiêu tổ hợp?
2. Vì sao `cacViTriTramDangChon.pop_back()` phải chạy sau lời gọi đệ quy?
3. `thoiGianDenTramGanNhat` khác `maTranThoiGian.time` như thế nào?
4. `capacity` khác `available` như thế nào?
5. Tại sao DoThi không liên thông có thể khiến K-Center không có nghiệm hữu hạn?

**Checkpoint:** chạy `test_phase3_paths_stations`. Với cùng DoThi và `k`, kết quả `maDinhTramIds` phải cố định; mỗi node có đúng một assignment; `maxTimeMin` phải bằng giá trị lớn nhất trong các assignment.

## Bước 7: `dispatch` - điều phối Greedy một lượt

### 1. Mục tiêu

K-Center Exact trả về vị trí trạm; `quanLyTram` chứa số xe mỗi trạm có. `dispatch` nhận danh sách tai nạn và các trạm, rồi quyết định xe nào phục vụ tai nạn nào.

Hai file:

```text
include/ambulance/dispatch.hpp
src/dispatch.cpp
```
### 2. Dữ liệu tai nạn

```cpp
struct TaiNan {
    int maDinh = -1;
    int totalPatients = 1;
    int rescuedCount = 0;
    int assignedCount = 0;

    int soBenhNhanConLai() const;
    int soBenhNhanDangCho() const;
    IncidentStatus status() const;
};
```
Ví dụ có 3 bệnh nhân, 1 người đã được xe đưa về, 1 người đang có xe nhận nhiệm vụ:

- `totalPatients = 3`
- `rescuedCount = 1`
- `assignedCount = 1`
- `remainingPatients = 2`
- `waitingPatients = 1`

`remainingPatients` gồm người đang được phục vụ và người đang chờ. `waitingPatients` chỉ là số chưa được phân xe.

### 3. Quy tắc của Greedy Dispatch

Thuật toán tạo các cặp `(trạm, tai nạn)` có đường đi được. Mỗi cặp có thời gian từ trạm đến hiện trường. Sau đó:

1. Sắp xếp cặp theo thời gian tăng dần.
2. Xét cặp gần nhất trước.
3. Nếu trạm còn xe và tai nạn còn người đang chờ, phân một xe.
4. Cập nhật số xe còn lại và số người chờ trong bản kế hoạch.
5. Tiếp tục cho đến khi hết cặp hoặc không còn khả năng phân xe.

Đây là chiến lược tham lam. Lựa chọn tốt nhất tại bước hiện tại không đảm bảo tổng thể tối ưu toàn cục, nhưng quy tắc ngắn, dễ trình bày và phù hợp mục tiêu mô phỏng của đồ án.

### 4. Thứ tự ưu tiên khi bằng thời gian

Comparator `soSanhCapDieuPhoi()` sắp theo:

1. `arrivalTimeMin` tăng dần.
2. Nếu bằng nhau, `stationIndex` nhỏ hơn trước.
3. Nếu vẫn bằng, `accidentIndex` nhỏ hơn trước.

Các trường dữ liệu nội bộ của cặp điều phối đã được đổi sang tiếng Việt không dấu. Tên hàm, trường và biến trong `dispatch.cpp` dùng tiếng Việt không dấu, ví dụ:

| Tên biến | Ý nghĩa |
|---|---|
| `maTranThoiGian` | Thời gian từ từng trạm đến từng tai nạn |
| `soXeConLai` | Số xe còn lại ở từng trạm |
| `soXeCan` | Số xe còn cần cho từng tai nạn |
| `phanCongXe` | Ma trận số xe được phân công |
| `danhSachTram` | Danh sách trạm sau khi lấy từ `quanLyTram` |
| `danhSachChiSoTaiNanHoatDong` | Các vị trí tai nạn đang hoạt động trong vector đầu vào |
| `thoiGianDenNoi` | Thời gian xe đi từ trạm tới hiện trường |
| `loTrinh` | Kết quả tuyến đường của một xe |

Tie-break giúp kết quả xác định, tránh thay đổi ngẫu nhiên giữa các lần chạy khi thời gian bằng nhau.

### 5. Kết quả `KeHoachDieuPhoi`

```cpp
struct KeHoachDieuPhoi {
    vector<LoTrinhXe> danhSachLoTrinh;
    vector<KetQuaTaiNan> danhSachKetQuaTaiNan;
    bool thieuXe = false;
    int tongSoBenhNhan = 0;
    int tongSoXeDuocDieuPhoi = 0;
    double totalTimeMin = 0.0;
    double thoiGianLonNhatPhut = 0.0;
    vector<string> canhBao;
};
```
- `routes`: danh sách xe được giao nhiệm vụ.
- `accidents`: số người được phân công ở từng hiện trường và số chưa phục vụ.
- `thieuXe`: có bệnh nhân chưa được phân công hay không.
- `tongSoXeDuocDieuPhoi`: số xe được giao nhiệm vụ.
- `totalTimeMin`, `maxTimeMin`: tổng và lớn nhất của thời gian đi đến hiện trường trong kế hoạch.

### 6. Tuyến của một xe

`LoTrinhXe` có `maDinhTram`, `maDinhTaiNan`, `chiSoXe` và `KetQuaDuongDi path`.

Trong C++ phần kế hoạch đường đi chứa tuyến từ trạm tới hiện trường. Web dùng `tramGoc` để biết xe thuộc trạm nào, sau đó mô phỏng các trạng thái:

```text
IDLE -> EN_ROUTE -> ON_SCENE -> RETURNING -> IDLE
```
1. `IDLE`: xe sẵn sàng ở trạm gốc.
2. `EN_ROUTE`: xe đi từ trạm đến hiện trường theo `KetQuaDuongDi`.
3. `ON_SCENE`: xe tới hiện trường và tiếp nhận một bệnh nhân.
4. `RETURNING`: xe đi ngược lại tuyến vừa đi.
5. Trở về trạm gốc: Web mới cộng số bệnh nhân đã cứu và đặt xe về `IDLE`.

Không có giai đoạn điều xe sang bệnh viện khác. Không có chuyến thứ hai tự động trong cùng lượt.

### 7. Vì sao có `daoNguocDuongDi()`?

Mọi cạnh đang được mô hình là hai chiều. Nếu tuyến đi là:

```text
S1 -> J1 -> J2 -> TaiNan
```
thì tuyến về đảo danh sách:

```text
TaiNan -> J2 -> J1 -> S1
```
Đồ án không cần chạy lại Dijkstra để tìm tuyến về. Đây cũng là một giả định giao thông của mô hình, không phải quy tắc áp dụng cho mạng đường một chiều.

### 8. Giới hạn bệnh nhân bằng số xe

Web giới hạn tổng bệnh nhân ACTIVE trong một lượt bằng tổng số xe có trong đội xe. Ví dụ:

- 2 trạm × 2 xe = 4 xe.
- Số bệnh nhân được nhập/tạo trong một lượt tối đa là 4.

Giới hạn được kiểm tra ở giao diện/trạng thái để người dùng không tạo tình huống bất khả thi. C++ `keHoachDieuPhoi()` vẫn kiểm tra tổng bệnh nhân chưa hoàn tất không vượt tổng capacity để bảo vệ API khi được gọi ngoài Web.

Mỗi xe chỉ nhận một bệnh nhân trong một lượt. Vì vậy số người trong lượt không thể lớn hơn tổng số xe.

### 9. `kiemTraDanhSachTaiNan()`

Hàm này kiểm tra dữ liệu tai nạn trước khi lập kế hoạch:

- Dinh hiện trường phải tồn tại.
- Số bệnh nhân phải hợp lý.
- Số đã cứu/đã phân công không vượt tổng.
- Không có tình huống âm hoặc mâu thuẫn.

Đây là kiểm tra đầu vào của nghiệp vụ dispatch, không phải một thuật toán tìm đường. Không lặp cùng việc kiểm tra trong mọi vòng lặp.

### 10. `keHoachDieuPhoi()` và `xacNhanDieuPhoi()`

Tách thành hai bước giúp dễ hiểu:

- `keHoachDieuPhoi()`: tính xe/tuyến cần phân công và tạo `KeHoachDieuPhoi`, chưa sửa registry/tai nạn đầu vào.
- `xacNhanDieuPhoi()`: áp kế hoạch vào số xe và số người đã được phân công.
- `dieuPhoi()`: gọi hai bước trên theo luồng tiện ích.

Điểm này khác việc Web hoạt ảnh hoàn thành chuyến đi: C++ lập kế hoạch và ghi nhận xe được giao; JavaScript điều khiển thời gian mô phỏng và chỉ đánh dấu `rescuedCount` khi xe quay về.

### 11. Vì sao không có Min-Cost Max-Flow?

Đồ án chỉ cần một chiến lược tham lam có thể giải thích. Min-Cost Max-Flow sẽ đưa vào một thuật toán và nhiều cấu trúc bổ sung không cần cho mục tiêu demo. Không trình bày Greedy như tối ưu toàn cục; phải nói rõ đây là heuristic.

### 12. Bài tập tự kiểm tra

1. Nếu hai trạm cùng đến hiện trường trong 2 phút, cặp nào được ưu tiên?
2. Một xe có thể nhận hai bệnh nhân trong một lượt không?
3. Vì sao người đang được xe nhận không được tính là đã cứu?
4. Khi xe về trạm, trạng thái nào được cập nhật?
5. Greedy Dispatch có đảm bảo tối ưu toàn cục không?

**Checkpoint:** chạy `test_phase4_dispatch`. Kiểm tra xe xuất phát đúng trạm, route đến hiện trường có thời gian đúng, số xe khả dụng giảm theo kế hoạch và trạng thái trả kết quả đúng.

## Bước 8: JSON, `CoreApi` và chương trình CLI

### 1. Vì sao cần JSON?

JavaScript và C++ chạy ở hai môi trường khác nhau. Cầu nối dễ dùng nhất ở dự án là gửi dữ liệu dạng chuỗi JSON vào C++ và nhận chuỗi JSON trả ra.

Ví dụ yêu cầu tìm đường:

```json
{
  "source": 5,
  "target": 19
}
```
C++ đọc hai số, chạy Dijkstra và trả kết quả:

```json
{
  "ok": true,
  "reachable": true,
  "timeMin": 2.4,
  "nodes": [5, 8, 19],
  "edges": [11, 20]
}
```
Số liệu ở ví dụ chỉ minh họa cấu trúc JSON.

### 2. `JsonValue`

`json_reader.hpp` định nghĩa kiểu biểu diễn JSON sau khi parse. Các loại thường gặp:

- null;
- bool;
- number;
- string;
- array;
- object.

Các hàm thường dùng:

```cpp
ghiGiaTri.isObject();
ghiGiaTri.isArray();
ghiGiaTri.isString();
ghiGiaTri.isNumber();
ghiGiaTri.asString();
ghiGiaTri.asNumber();
ghiGiaTri.size();
ghiGiaTri.layPhanTu(index);
ghiGiaTri.timGiaTri("ghiTruong");
```
`find()` trả con trỏ đến trường nếu tồn tại hoặc `nullptr` nếu không tìm thấy. Vì vậy mẫu code thường là:

```cpp
const JsonValue* ghiGiaTri = object.timGiaTri("roadType");
if (ghiGiaTri == nullptr || !ghiGiaTri->isString()) {
    return false;
}
```
### 3. `phanTichJson()`

BoPhanPhanTichJson chuyển chuỗi JSON thành cây `JsonValue`. Hàm trả bool:

- `true`: parse thành công.
- `false`: chuỗi không phải JSON hợp lệ hoặc vượt giới hạn parser.

Bộ parser xử lý chuỗi escape, số, object, array, boolean, null và UTF-8. Đây là module nền tảng; khi học thuật toán DoThi, chỉ cần biết cách gọi `phanTichJson()` và lấy trường bằng `timGiaTri()`/`layPhanTu()`.

### 4. Vì sao JSON parser vẫn có kiểm tra?

Dữ liệu từ JavaScript hoặc file JSON là đầu vào bên ngoài. Không thể giả định luôn đúng. BoPhanPhanTichJson phải xác định cú pháp, kiểu trường và số lượng phần tử trước khi tạo DoThi. Nếu dữ liệu sai mà vẫn truy cập `at(index)` hoặc ép kiểu, chương trình có thể lỗi hoặc tạo đồ thị hỏng.

Điểm cần phân biệt:

- Kiểm tra tại ranh giới JSON/CoreApi là cần thiết.
- Lặp lại việc kiểm tra node tồn tại ở mọi vòng lặp của Dijkstra là dư thừa nếu DoThi đã giữ invariant.

### 5. `JsonWriter`

`json_writer.hpp/.cpp` tạo JSON trả về. Các thao tác thường gặp:

```cpp
JsonWriter writer;
writer.batDauDoiTuong();
writer.ghiTruong("ok", true);
writer.ghiTruong("nodeId", 5);
writer.ghiKhoa("nodes").batDauMang();
writer.ghiGiaTri(5);
writer.ghiGiaTri(8);
writer.ketThucMang();
writer.ketThucDoiTuong();
string json = writer.layNoiDung();
```
Tên thao tác thể hiện cấu trúc JSON: object dùng cặp ghiKhoa-ghiGiaTri; array dùng danh sách ghiGiaTri.

### 6. `CoreApi` là mặt giao tiếp duy nhất

`CoreApi` giấu các lớp C++ nội bộ. Web/CLI không cần tự tạo DoThi và gọi từng module theo thứ tự. Các tên export được JavaScript gọi vẫn giữ nguyên trong hợp đồng WASM; phương thức nội bộ của lớp `CoreApi` trong C++ đã được Việt hóa. Các export gồm:

- `loadGraph(json)`: nạp DoThi từ JSON.
- `graphInfo()`: trả thông tin node/cạnh.
- `shortestPath(source, target)`: tìm đường.
- `distanceMatrix()`: trả ma trận thời gian.
- `placeStationsExact(k)`: đặt trạm bằng K-Center Exact.
- `runGreedyDispatch(json)`: lập kế hoạch dispatch.
- `reset()`: xóa trạng thái backend.

### 7. Vì sao dùng `loiTaiViTri(viTri)`?

Các hàm thuật toán trả `bool`, không mang `errorMessage`. Ở ranh giới CoreApi, nếu một yêu cầu không thực hiện được, `loiTaiViTri(viTri)` tạo một kết quả lỗi ngắn có tên bước/vị trí như:

```text
loadGraph/nodes[2]/id
shortestPath/source
runGreedyDispatch/plan
```
Tên này đủ để DevTools cho biết lỗi xảy ra ở yêu cầu nào. Không phải mỗi hàm con đều cần tạo và nối một đoạn văn lỗi.

### 8. Ánh xạ ID payload và ID nội bộ

JSON HCMUE có ID của riêng dataset. DoThi C++ cũng cấp ID nội bộ khi tạo node. `CoreApi` duy trì ánh xạ giữa hai hệ ID.

Vì vậy:

- Web gửi ID payload.
- CoreApi chuyển về ID nội bộ khi gọi DoThi/thuật toán.
- Kết quả được chuyển lại thành ID payload trước khi trả cho Web.

Không được bỏ bảng ánh xạ chỉ vì ví dụ demo nhỏ có thể đang trùng số ID.

### 9. `wasm_bindings.cpp`

Embind expose lớp C++ cho JavaScript:

```cpp
EMSCRIPTEN_BINDINGS(ambulance_core_api) {
    emscripten::class_<CoreApi>("CoreApi")
        .constructor<>()
        .function("loadGraph", &CoreApi::napDoThi)
        .function("graphInfo", &CoreApi::thongTinDoThi)
        .function("shortestPath", &CoreApi::timDuongDiNganNhat)
        .function("distanceMatrix", &CoreApi::maTranKhoangCach)
        .function("placeStationsExact", &CoreApi::datTramChinhXac)
        .function("runGreedyDispatch", &CoreApi::chayDieuPhoiThamLam)
        .function("reset", &CoreApi::datLai);
}
```
Sau khi build, JavaScript có thể tạo `new Module.CoreApi()` rồi gọi phương thức. Không expose toàn bộ DoThi internals; chỉ expose facade.

### 10. Chương trình CLI

`apps/ambulance_cli.cpp` cho phép thử CoreApi mà không mở trình duyệt. CLI có thể nạp DoThi demo hoặc file JSON, xuất graphInfo, đặt trạm, tìm đường khi truyền `--path`, tạo payload điều phối và ghi kết quả JSON.

Ví dụ sau khi build:

```bash
./build/ambulance_cli
```
Nếu Makefile build binary ở vị trí khác, dùng đúng đường dẫn được in ra ở cuối `make demo`.

CLI hữu ích để tách lỗi thuật toán khỏi lỗi UI. Nếu CoreApi trả đúng JSON trong CLI nhưng Web không hiển thị, hãy kiểm tra adapter hoặc phần state/render JS.

### 11. Luồng một yêu cầu từ Web đến C++

```text
UI click
  -> TrangThaiUngDung gọi adapter
  -> adapter tạo JSON payload
  -> Module.CoreApi.method(payload)
  -> CoreApi parse JSON
  -> chuyển ID payload sang ID DoThi
  -> gọi thuật toán C++
  -> JsonWriter tạo JSON kết quả
  -> adapter parse JSON về object JS
  -> state cập nhật và renderer vẽ
```
### 12. Debug lỗi theo tầng

- JSON không parse: xem `json_reader.cpp` và payload adapter gửi.
- `loadGraph` thất bại: xem tên trường, ID, loại đường và endpoint.
- Dijkstra không tìm thấy đường: xem DoThi adjacency và tính liên thông.
- K-Center trả false: xem k, node count và thành phần liên thông.
- Greedy không phân đủ xe: xem số xe khả dụng, số bệnh nhân và thời gian đường.
- C++ đúng nhưng Web sai: xem ID payload, trạng thái JS và renderer.

**Checkpoint:** chạy CLI, nạp file HCMUE, gọi graphInfo, shortestPath, distanceMatrix, placeStationsExact và runGreedyDispatch. Sau đó chạy Node.js tests để kiểm tra adapter.

# Lộ trình gõ lại phần Web (Phần B)

> **Ghi chú trình bày.** Một số chuỗi thông báo trong mã JS có biểu tượng emoji (xe cứu thương,
> dấu tích…). Font của bản PDF không vẽ được emoji, nên trong các đoạn trích bên dưới, emoji được
> thay bằng chữ trong ngoặc vuông, ví dụ `[xe]`, `[v]`, `[!]`. Mã nguồn thật vẫn giữ emoji.

Phần Web gồm ba lớp:

1. **Lớp thuật toán chính** — nằm trong C++ và được gọi qua **một adapter duy nhất**
   `web/js/adapters/ambulance_wasm.js`. Ba thuật toán (Dijkstra, K-Center Exact, Greedy) **không
   có bản JS**.
2. **Lớp hình học và trình bày** (`web/js/core/`) — chỉnh sửa đồ thị phẳng, tìm miền khép kín
   phục vụ bản đồ mẫu, mô hình đội xe và nội suy hoạt ảnh. Các file này chạy được trong Dinh (không cần DOM).
3. **Lớp ứng dụng** (`state.js`, `main.js`, `canvas/`, `ui/`) — quản lý trạng thái, vẽ và xử lý
   thao tác người dùng.

Nên gõ lớp 2 trước và chạy thử bằng Dinh, rồi adapter (cần file WASM có sẵn trong `web/wasm/`),
cuối cùng mới dựng giao diện.

## Bước 9: `geometry.js` và `DoThiPhang`

`geometry.js` là bản chuyển ngữ của `geometry.cpp` + `road_type.cpp`, khác ở chỗ ba loại đường
được gom vào một object có thêm thông tin vẽ, và có thêm các hàm làm việc với **đường gấp khúc**
(polyline) phục vụ tai nạn giữa đường:

```javascript
export const CAC_LOAI_DUONG = {
  highway: {
    code: 2,
    ghiKhoa: 'highway',
    labelVi: 'Cao tốc',
    shortLabel: 'Cao tốc 80',
    speedKmh: 80,
    color: '#E8D69B',
  },
  main: {
    code: 1,
    ghiKhoa: 'main',
    labelVi: 'Đường chính',
    shortLabel: 'Chính 50',
    speedKmh: 50,
    color: '#cbd5e1',
  },
  local: {
    code: 0,
    ghiKhoa: 'local',
    labelVi: 'Đường nhánh',
    shortLabel: 'Nhánh 30',
    speedKmh: 30,
    color: '#64748b',
  },
};

export function getRoadSpec(keyOrCode) {
  if (typeof keyOrCode === 'number') {
    if (keyOrCode === 2) return CAC_LOAI_DUONG.highway;
    if (keyOrCode === 1) return CAC_LOAI_DUONG.main;
    return CAC_LOAI_DUONG.local;
  }
  const ghiKhoa = String(keyOrCode || 'main');
  if (ghiKhoa === 'highway') return CAC_LOAI_DUONG.highway;
  if (ghiKhoa === 'main') return CAC_LOAI_DUONG.main;
  if (ghiKhoa === 'local') return CAC_LOAI_DUONG.local;
  return CAC_LOAI_DUONG.local;
}

export function khoangCach(a, b) {
  return Math.hypot(a.x - b.x, a.y - b.y);
}
```
```javascript
// Chieu diem len polyline; fraction la ti le theo chieu dai hinh hoc tu dau den cuoi.
export function closestPointOnPolyline(points, point) {
  if (!Array.isArray(points) || points.length < 2) return null;
  const totalLength = polylineLength(points);
  if (totalLength < EPS) return null;

  let travelled = 0;
  let best = null;
  for (let i = 1; i < points.length; i += 1) {
    const a = points[i - 1];
    const b = points[i];
    const segmentLength = khoangCach(a, b);
    const projection = diemGanNhatTrenDoan(a, b, point);
    if (!best || projection.dist < best.dist) {
      best = {
        point: projection.point,
        dist: projection.dist,
        fraction: (travelled + segmentLength * projection.lambda) / totalLength,
        segmentIndex: i - 1,
      };
    }
    travelled += segmentLength;
  }
  return best;
}

export function pointAtPolylineFraction(points, fraction) {
  if (!Array.isArray(points) || points.length < 2) return null;
  const totalLength = polylineLength(points);
  if (totalLength < EPS) return { ...points[0] };
  const target = Math.max(0, Math.min(1, Number(fraction))) * totalLength;
  let travelled = 0;
  for (let i = 1; i < points.length; i += 1) {
    const a = points[i - 1];
    const b = points[i];
    const segmentLength = khoangCach(a, b);
    if (travelled + segmentLength >= target || i === points.length - 1) {
      const ratio = segmentLength > EPS ? (target - travelled) / segmentLength : 0;
      return { x: a.x + (b.x - a.x) * ratio, y: a.y + (b.y - a.y) * ratio };
    }
    travelled += segmentLength;
  }
  return { ...points[points.length - 1] };
}
```
`closestPointOnPolyline` chiếu một điểm (vị trí chuột) lên đường gấp khúc của cạnh và trả
`fraction` = tỉ lệ độ dài tính từ đầu polyline. `pointAtPolylineFraction` làm ngược lại: từ tỉ lệ
suy ra tọa độ. Hai hàm này cho phép lưu vị trí tai nạn bằng **(cạnh, tỉ lệ)** thay vì tọa độ —
không bị lệch khi đổi tỉ lệ zoom.

`DoThiPhang` trong `planar_insert.js` tương ứng lớp `DoThi`, dùng `Map` và `Set` của JS:

```javascript
export class DoThiPhang {
  constructor() {
    this.cacDinh = new Map(); // id -> { id, label, x, y, isIntersection }
    this.cacCanh = new Map(); // id -> { id, u, v, type, typeName, speedKmh, lengthKm, thoiGianGio, timeMin }
    this.danhSachKe = new Map();   // nodeId -> Set<edgeId>
    this.nextNodeId = 0;
    this.nextEdgeId = 0;
    this.autoLabelCounter = 0;
    this.intersectionCounter = 0;
  }
```
```javascript
  themDinh(x, y, label = null, isIntersection = false) {
    if (!Number.isFinite(x) || !Number.isFinite(y)) {
      throw new Error('Tọa độ đỉnh không hợp lệ');
    }
    for (const n of this.nodes.values()) {
      if (cungMotDiem(n, { x, y }, 0.5)) {
        throw new Error(`Đã có đỉnh '${n.label}' tại vị trí này`);
      }
    }
    const id = this.nextNodeId++;
    const nodeObj = {
      id,
      label: label || this.nextAutoLabel(),
      x: Math.round(x * 100) / 100,
      y: Math.round(y * 100) / 100,
      isIntersection: Boolean(isIntersection),
    };
    this.nodes.set(id, nodeObj);
    this.adj.set(id, new Set());
    return id;
  }
```
So với bản C++, `DoThiPhang` có một số khác biệt có chủ đích:

| Điểm | C++ `DoThi` | JS `DoThiPhang` |
|---|---|---|
| Báo lỗi | trả `false`; không truyền `errorMessage` | JavaScript có thể `throw new Error(...)` hoặc trả `-1`/`false` |
| Trùng vị trí | cách nhau < `EPS` = $10^{-6}$ px | cách nhau < 0,5 px |
| Làm tròn tọa độ | không | 2 chữ số thập phân (`Math.round(x*100)/100`) |
| Quãng đường tối thiểu | $10^{-4}$ km | 0,01 km |
| Tốc độ tùy chỉnh | C++ yêu cầu tốc độ dương hữu hạn sau khi áp dụng mặc định | JS giữ tốc độ dương; nếu không có thì lấy mặc định từ `CAC_LOAI_DUONG` |
| Tên đường | không có | `edge.name`, `setEdgeName`, `getCorridorEdgeIds` |
| Chia cạnh theo tỉ lệ | không có | `tachCanhTaiDinhFraction` (đỉnh ảo tai nạn) |
| Hoàn tác | không cần | `serialize()` / `restore()` |

### Chia cạnh tại một điểm giữa đường

Đây là hàm mới quan trọng nhất của bản Web: nó tạo **đỉnh ảo** tại vị trí tai nạn trên thân một
cạnh.

```javascript
  tachCanhTaiDinhFraction(edgeId, fraction, label = 'ACC') {
    const edge = this.edges.get(edgeId);
    if (!edge) throw new Error(`Khong ton tai canh ${edgeId}.`);

    const nodeU = this.nodes.get(edge.u);
    const nodeV = this.nodes.get(edge.v);
    if (!nodeU || !nodeV) throw new Error('Canh khong co dinh dau/cuoi hop le.');

    let points = Array.isArray(edge.geometry) && edge.geometry.length >= 2
      ? edge.geometry.map((point) => ({ x: point.x, y: point.y }))
      : [{ x: nodeU.x, y: nodeU.y }, { x: nodeV.x, y: nodeV.y }];

    // Chuan hoa huong geometry tu u den v de truyVetDuongDi co the dao chieu chinh xac.
    if (khoangCach(points[0], nodeU) > khoangCach(points[points.length - 1], nodeU)) {
      points.reverse();
    }

    const safeFraction = Math.max(0.02, Math.min(0.98, Number(fraction)));
    const split = tachDuongGhepTheoTiLe(points, safeFraction);
    const geometryRatio = split.splitLength / split.totalLength;
    const nodeId = this.themDinh(split.point.x, split.point.y, label, true);
    this.nodes.get(nodeId).hideLabel = true;
    this.nodes.get(nodeId).isIncidentWaypoint = true;

    const leftKm = Number(edge.lengthKm || 0) * geometryRatio;
    const rightKm = Number(edge.lengthKm || 0) - leftKm;
    const leftTime = Number(edge.timeMin || 0) * geometryRatio;
    const rightTime = Number(edge.timeMin || 0) - leftTime;

    this.xoaCanh(edgeId);
    const leftId = this.themCanh(edge.u, nodeId, edge.typeName, leftKm, edge.speedKmh, edge.name || '');
    const rightId = this.themCanh(nodeId, edge.v, edge.typeName, rightKm, edge.speedKmh, edge.name || '');

    const leftEdge = this.edges.get(leftId);
    const rightEdge = this.edges.get(rightId);
    Object.assign(leftEdge, {
      ...edge,
      id: leftId,
      u: edge.u,
      v: nodeId,
      lengthKm: leftKm,
      timeMin: leftTime,
      thoiGianGio: leftTime / 60,
      geometry: split.left,
    });
    Object.assign(rightEdge, {
      ...edge,
      id: rightId,
      u: nodeId,
      v: edge.v,
      lengthKm: rightKm,
      timeMin: rightTime,
      thoiGianGio: rightTime / 60,
      geometry: split.right,
    });

    return {
      nodeId,
      point: split.point,
      leftEdgeId: leftId,
      rightEdgeId: rightId,
      leftLengthKm: leftKm,
      rightLengthKm: rightKm,
    };
  }
```
Từng bước:

1. Lấy đường gấp khúc của cạnh (`geometry` nếu là tuyến polyline giản lược, ngược lại là đoạn thẳng $uv$) và
   **chuẩn hóa chiều** từ `u` sang `v`.
2. Kẹp tỉ lệ vào $[0{,}02;\ 0{,}98]$ để đỉnh ảo không trùng đầu mút.
3. Cắt polyline thành hai nửa bằng `splitPolylineAtFraction`.
4. Chia `lengthKm` và `timeMin` theo cùng tỉ lệ chiều dài polyline; nửa phải nhận phần còn lại
   để tổng hai phần bằng cạnh gốc.
5. Xóa cạnh cũ, thêm hai cạnh mới, rồi gán `timeMin`, `geometry` bằng `Object.assign`; tên đường,
   loại đường và tốc độ được giữ từ cạnh ban đầu.

Mỗi cạnh trong mô hình có một loại đường và một tốc độ, nên việc chia theo tỉ lệ polyline là đủ.
`CoreApi` dùng `themCanhCoThoiGian` khi nạp cạnh đã có `timeMin` để giữ nguyên trọng số thời gian.

### Chèn cạnh phẳng bản JS

`chenDuongPhang` của JS đi theo các giai đoạn 1, 2, 3, 5 của bản C++, nhưng có bốn khác biệt
cần biết khi bảo vệ:

```javascript
  // 1) Các đỉnh có sẵn nằm dọc phần trong đoạn AB
  for (const p of graph.nodes.values()) {
    if (p.id === aId || p.id === bId) continue;
    const check = diemNamTrongLongDoan(A, B, p, 2.5);
    if (check.hit && khoangCach(A, p) > mergeR && khoangCach(B, p) > mergeR) {
      points.push({
        lambda: check.lambda,
        nodeId: p.id,
        layToaDo: { x: p.x, y: p.y },
        crossedEdges: [],
      });
    }
  }
```
1. **Sai số rộng hơn**: đỉnh có sẵn được coi là nằm trên $AB$ nếu cách đường thẳng không quá
   2,5 px (C++: $10^{-6}$ px) và phải cách hai đầu mút hơn 12 px; chữ T dùng sai số 1,5 px.
2. **Không có giai đoạn 4** (kiểm tra chồng lấn qua đỉnh trung gian).
3. **Không làm trên bản sao**: JS sửa thẳng `graph`; nếu lỗi giữa chừng, `TrangThaiUngDung` dựa vào
   `pushUndo()` trước thao tác và `undoStack.pop()` khi lỗi — tức là đồ thị **có thể đã bị sửa một
   phần** (mục code khó).
4. **Luôn tính lại độ dài từ tọa độ** khi tách cạnh (`tachCanhTaiDinh(eid, nodeId, true)`), trong khi
   C++ chia theo tỉ lệ khi giao điểm nằm đúng trên đoạn.

Bù lại, bản JS nhận thêm `opts.name` (tên đường) và `opts.lengthKm` (quãng đường nhập tay, chia
cho các mảnh theo tỉ lệ độ dài), và trả `highlightPoints` để vẽ vòng sáng vàng. Ngoài ra
`previewRoadPlanar()` chạy giai đoạn 2–3 **mà không sửa đồ thị**, để khi đang kéo chuột nối đường,
Web vẽ trước các điểm cắt dự kiến kèm km và phút.

**Checkpoint 9.** Chạy bằng Dinh (không cần trình duyệt): tạo `DoThiPhang`, thêm 4 đỉnh chữ X,
gọi `chenDuongPhang` hai lần. Phải có 5 đỉnh, 4 cạnh, `I1` tại (100, 100). Gọi
`tachCanhTaiDinhFraction(e, 0.5, 'ACC-1')` trên một cạnh dài 1 km: hai cạnh mới mỗi cạnh 0,5 km.

## Bước 10: Adapter WASM — `ambulance_wasm.js`

Đây là **cửa duy nhất** giữa Web và C++. Mọi file khác muốn tính đường đi, đặt trạm hay điều phối
đều phải đi qua đây.

### Nạp module một lần

```javascript
let modulePromise = null;
let core = null;
let loadedSignature = '';
let lastMatrix = null;
let lastMatrixSignature = '';

function yeuCauLoiCuuThuong() {
  if (!core) {
    throw new Error('Lõi WASM chưa sẵn sàng. Hãy chờ quá trình nạp hoàn tất.');
  }
  return core;
}

function phanTichPhanHoi(raw, method) {
  let data;
  try {
    data = JSON.parse(raw);
  } catch (_) {
    throw new Error(`WASM trả về JSON không hợp lệ ở ${method}().`);
  }
  if (!data || data.ok !== true) {
    throw new Error(data?.error || `WASM báo lỗi không xác định ở ${method}().`);
  }
  return data;
}

// Nạp module Emscripten đúng một lần. Promise được cache để tránh nạp lặp.
export function khoiTaoLoiCuuThuong() {
  if (!modulePromise) {
    modulePromise = (async () => {
      const imported = await import('../../wasm/ambulance.js');
      const factory = imported.default || imported.createAmbulanceModule;
      if (typeof factory !== 'function') {
        throw new Error('Không tìm thấy hàm khởi tạo module WASM.');
      }
      const module = await factory();
      if (typeof module.CoreApi !== 'function') {
        throw new Error('Module WASM thiếu lớp CoreApi. Hãy build lại web/wasm/ambulance.js.');
      }
      core = new module.CoreApi();
      return core;
    })().catch((error) => {
      modulePromise = null;
      core = null;
      throw error;
    });
  }
  return modulePromise;
}
```
- `import('../../wasm/ambulance.js')` là **import động**: file Emscripten được nạp khi cần, đường
  dẫn tính theo vị trí của chính module adapter (`web/js/adapters/` → `web/wasm/`), nên vẫn đúng
  khi deploy dưới một thư mục con.
- Module được build với `-sMODULARIZE=1 -sEXPORT_ES6=1`, nên `export default` là một **hàm
  factory** trả Promise. Gọi `factory()` mới thực sự tải và biên dịch `ambulance.wasm`.
- `modulePromise` được cache: gọi `initAmbulanceCore()` nhiều lần chỉ nạp một lần. Nếu lỗi,
  `.catch` xóa cache để lần sau thử lại.
- `parseResponse` biến `{"ok":false,"error":...}` của C++ thành `throw new Error(...)` của JS —
  tầng giao diện chỉ cần một `try/catch`.

### Đồng bộ đồ thị sang C++

```javascript
function taoDuLieuDinh(graph) {
  return graph.nodeList().map((node) => ({
    id: node.id,
    x: node.x,
    y: node.y,
    label: node.label || `N${node.id}`,
    isIntersection: Boolean(node.isIntersection),
  }));
}

function taoDuLieuCanh(graph) {
  return graph.edgeList().map((edge) => ({
    id: edge.id,
    u: edge.u,
    v: edge.v,
    lengthKm: Number(edge.lengthKm),
    timeMin: Number(edge.timeMin),
    roadType: edge.typeName || 'local',
  }));
}

function taoChuKyDoThi(graph) {
  const nodes = graph.nodeList().map((n) => `${n.id}:${n.x.toFixed(6)}:${n.y.toFixed(6)}`).join(',');
  const edges = graph.edgeList()
    .map((e) => `${e.id}:${e.u}:${e.v}:${Number(e.timeMin).toFixed(9)}:${Number(e.lengthKm).toFixed(9)}`)
    .join(',');
  return `${nodes}|${edges}`;
}

// Đồng bộ đồ thị hiện tại sang C++. Nếu đồ thị đổi (vẽ, xoá, tách cạnh tai nạn),
// lần gọi kế tiếp sẽ nạp lại để tránh kết quả cũ.
export function damBaoDoThiDaNap(graph) {
  const api = yeuCauLoiCuuThuong();
  const signature = taoChuKyDoThi(graph);
  if (signature === loadedSignature) return api;
  const payload = JSON.stringify({ nodes: taoDuLieuDinh(graph), edges: taoDuLieuCanh(graph) });
  phanTichPhanHoi(api.loadGraph(payload), 'loadGraph');
  loadedSignature = signature;
  lastMatrix = null;
  lastMatrixSignature = '';
  return api;
}
```
`ensureGraphLoaded` tính một **chữ ký** (`graphSignature`) gồm id, tọa độ, thời gian, độ dài của
mọi đỉnh/cạnh. Chữ ký không đổi thì bỏ qua, đổi thì gửi lại toàn bộ đồ thị qua `loadGraph`. Nhờ
vậy người dùng vẽ thêm đường, xóa đỉnh, hay JS tạo đỉnh ảo tai nạn đều tự động được C++ thấy ở
lần gọi kế tiếp, không cần nhớ “gọi nạp lại”. Payload cạnh luôn có `timeMin`, nên C++ dùng
`themCanhCoThoiGian`.

### Dựng tuyến vẽ được từ kết quả C++

```javascript
export function taoDuongDiDeVe(graph, payload) {
  if (!payload.reachable) {
    return { reachable: false, timeMin: null, thoiGianGio: null, lengthKm: 0, nodes: [], edges: [], path: [], legs: [], geometryPath: [] };
  }

  const nodeIds = Array.isArray(payload.nodes) ? payload.nodes : [];
  const edgeIds = Array.isArray(payload.edges) ? payload.edges : [];
  const legs = [];
  const geometryPath = [];
  let cumulativeMin = 0;
  let lengthKm = 0;

  for (let i = 0; i < edgeIds.length; i += 1) {
    const edgeId = edgeIds[i];
    const edge = graph.edge(edgeId);
    const fromNodeId = nodeIds[i];
    const toNodeId = nodeIds[i + 1];
    if (!edge || fromNodeId === undefined || toNodeId === undefined) continue;

    const points = layHinhHocCanh(graph, edge, fromNodeId);
    if (!points) continue;
    const legTime = Number(edge.timeMin);
    cumulativeMin += legTime;
    lengthKm += Number(edge.lengthKm);
    legs.push({
      edgeId,
      timeMin: legTime,
      cumulativeMin,
      geometry: points,
      fromPos: points[0],
      toPos: points[points.length - 1],
    });
    for (let p = 0; p < points.length; p += 1) {
      if (geometryPath.length > 0 && p === 0) continue;
      geometryPath.push(points[p]);
    }
  }

  const path = nodeIds
    .map((id) => graph.node(id))
    .filter(Boolean)
    .map((node) => ({ x: node.x, y: node.y }));

  const timeMin = Number(payload.timeMin);
  return {
    reachable: true,
    timeMin,
    thoiGianGio: timeMin / 60,
    lengthKm: Number(payload.lengthKm ?? lengthKm),
    nodes: nodeIds,
    edges: edgeIds,
    path,
    legs,
    geometryPath,
  };
}
```
C++ chỉ trả **danh sách id** đỉnh và cạnh. Adapter tra lại từng cạnh trong đồ thị JS để lấy hình
học (`edgeGeometry` tự đảo chiều polyline nếu xe đi ngược chiều lưu trữ), cộng dồn `cumulativeMin`
cho từng chặng (`legs`). Cấu trúc `legs` chính là thứ `sampleRoutePosition` dùng để đặt xe đúng vị
trí theo thời gian.

### Ba thuật toán, ba hàm bọc

```javascript
export async function placeStationsExact(graph, k) {
  const api = damBaoDoThiDaNap(graph);
  const response = phanTichPhanHoi(api.placeStationsExact(k), 'placeStationsExact');
  const assignment = new Map(
    response.assignments.map((item) => [item.nodeId, { maDinhTramId: item.maDinhTramId, timeMin: item.timeMin }])
  );
  return {
    exact: true,
    objective: 'k-center',
    k: response.k,
    maDinhTramIds: response.maDinhTramIds,
    maxTimeMin: response.maxTimeMin,
    assignments: response.assignments,
    assignment,
  };
}
```
```javascript
export async function runGreedyDispatch(doThiDieuPhoi, stations, accidents) {
  const api = damBaoDoThiDaNap(doThiDieuPhoi);

  const stationPayload = stations.map((station) => ({
    nodeId: station.nodeId,
    number: station.number,
    capacity: station.capacity,
    available: station.available,
  }));

  const accidentPayload = accidents.map((item) => ({
    nodeId: item.maDinhLoTrinh,
    totalPatients: item.totalPatients,
    rescuedCount: item.rescuedCount,
    assignedCount: item.assignedCount,
  }));

  const response = phanTichPhanHoi(
    api.runGreedyDispatch(JSON.stringify({ stations: stationPayload, accidents: accidentPayload })),
    'runGreedyDispatch'
  );

  const routes = response.routes.map((route) => {
    const input = accidents.timGiaTri((item) => item.maDinhLoTrinh === route.maDinhTaiNanId);
    return {
      vehicleId: route.vehicleId,
      maDinhTramId: route.maDinhTramId,
      maDinhTaiNanId: route.maDinhTaiNanId,
      incident: input?.incident || null,
      path: taoDuongDiDeVe(doThiDieuPhoi, route),
    };
  });

  const accidentsOut = response.accidents.map((outcome, index) => ({
    ...outcome,
    incident: accidents[index]?.incident || null,
    maDinhLoTrinh: accidents[index]?.maDinhLoTrinh ?? outcome.nodeId,
  }));

  return {
    routes,
    accidents: accidentsOut,
    stationUpdates: response.stationUpdates,
    thieuXe: Boolean(response.thieuXe),
    tongSoBenhNhan: response.tongSoBenhNhan,
    tongSoXeDuocDieuPhoi: response.tongSoXeDuocDieuPhoi,
    totalTimeMin: response.totalTimeMin,
    maxTimeMin: response.maxTimeMin,
    canhBao: response.canhBao || [],
  };
}
```
Các hàm được khai báo `async` dù lời gọi WASM là đồng bộ — để giao diện thống nhất dùng `await`,
và sau này có thể chuyển sang Web Worker mà không đổi chỗ gọi. Lưu ý `runGreedyDispatch` gửi
`maDinhLoTrinh` (đỉnh ảo nếu tai nạn trên cạnh) làm `nodeId`, rồi ghép kết quả ngược lại với object
`incident` gốc bằng `maDinhLoTrinh`.

**Checkpoint 10.** Trong Dinh:
`await initAmbulanceCore(); const g = new DoThiPhang(); ... await shortestPath(g, a, b)` phải trả
`reachable: true` và `legs` có đúng số cạnh. Test `tests/test_random_accidents.mjs` làm chính việc
này trên cả bản đồ mẫu lẫn HCMUE.

## Bước 11: `dispatch.js` - mô hình đội xe và hoạt ảnh

### 1. Vai trò của JavaScript trong điều phối

JavaScript **không chọn trạm, không chọn xe và không tìm đường thay C++**. Những việc đó do C++/WASM trả kết quả. File `web/js/core/dispatch.js` chủ yếu:

- Tạo đối tượng xe để renderer có thể vẽ.
- Nhận tuyến đã được C++ tính.
- Nội suy vị trí xe theo thời gian mô phỏng.
- Chuyển trạng thái xe giữa đi, đón bệnh nhân và về trạm.
- Cập nhật số bệnh nhân đã cứu khi xe về đúng trạm gốc.

### 2. Các trạng thái xe

```javascript
export const GIAI_DOAN_XE = {
  IDLE: 'IDLE',
  EN_ROUTE: 'EN_ROUTE',
  ON_SCENE: 'ON_SCENE',
  RETURNING: 'RETURNING',
};
```
Ý nghĩa:

| Trạng thái | Diễn giải |
|---|---|
| `IDLE` | Xe đang sẵn sàng ở trạm |
| `EN_ROUTE` | Xe đang đi đến hiện trường |
| `ON_SCENE` | Xe đã đến, đang tiếp nhận bệnh nhân |
| `RETURNING` | Xe đang quay về trạm gốc |

Vòng đời:

```text
IDLE -> EN_ROUTE -> ON_SCENE -> RETURNING -> IDLE
```
Không có trạng thái quay về bệnh viện khác. Không tự động chạy chuyến thứ hai.

### 3. `createIncident()` và `syncIncidentMetrics()`

`createIncident(nodeId, totalPatients)` tạo đối tượng sự cố. `syncIncidentMetrics()` tính lại các trường phụ:

```javascript
remainingPatients = totalPatients - rescuedCount;
waitingPatients = totalPatients - rescuedCount - assignedCount;
```
Phải giữ ba giá trị tách biệt:

- `remainingPatients`: số người chưa được đưa về trạm, gồm cả người đã có xe nhận.
- `assignedCount`: số người đã được giao xe.
- `rescuedCount`: số người đã hoàn thành chuyến về.

Khi xe vừa đến hiện trường, `assignedCount` có thể tăng nhưng `rescuedCount` chưa tăng.

### 4. `buildFleetFromStations()`

Hàm này tạo danh sách xe dựa trên các trạm và số xe từng trạm. Mỗi xe có các thông tin quan trọng:

- `id`: mã hiển thị như `AMB-01`.
- `tramGoc`: node trạm gốc.
- `tramGocNumber`: số trạm.
- `stage`: trạng thái hiện tại.
- `activeRoute`: tuyến đang chạy.
- `routeElapsedMin`: thời gian đã chạy trên tuyến.

`tramGoc` là thông tin quan trọng vì xe phải quay về đúng nơi xuất phát.

### 5. `applyDispatchPlan()`

Hàm nhận kế hoạch từ C++ và gán mỗi `LoTrinhXe` vào xe phù hợp. Nó không tự tính khoảng cách.

Luồng đơn giản:

1. Đọc `maDinhTram` trong route từ C++.
2. Tìm xe IDLE ở trạm đó.
3. Gắn tuyến render được cho xe.
4. Đặt xe sang `EN_ROUTE`.
5. Lưu index accident mà xe đang phục vụ.

Nếu không tìm thấy xe phù hợp thì kế hoạch đầu vào hoặc trạng thái đội xe không đồng nhất; đây là tình huống cần báo ở lớp điều phối, không tạo lại thuật toán JavaScript.

### 6. Nội suy xe trên polyline

Một tuyến có thể gồm nhiều cạnh; mỗi cạnh có geometry là nhiều điểm. Hàm lấy vị trí xe cần xác định xe đang ở cạnh nào và vị trí nào trên polyline.

Với một đoạn A-B và tỷ lệ `t` từ 0 đến 1:

$$
x = x_A + (x_B-x_A)t, \qquad y = y_A + (y_B-y_A)t
$$

`Math.atan2(dy, dx)` tạo góc để xoay biểu tượng xe theo hướng di chuyển.

Không nên di chuyển xe bằng cách nội suy thẳng từ node đầu đến node cuối của cả tuyến vì như vậy xe sẽ xuyên qua đường cong. Phải lấy geometry từng leg.

### 7. `reverseRoute()`

Đồ thị là vô hướng. `reverseRoute()`:

1. Đảo thứ tự các leg.
2. Đảo danh sách điểm geometry của từng leg.
3. Đảo node IDs, edge IDs và path.
4. Tính lại `cumulativeMin` theo thứ tự mới.

Nhờ đó xe quay về trên đúng tuyến đã đến. Đây là hành vi mô phỏng phù hợp giả định hai chiều và không có cấm rẽ/giải phân cách.

### 8. `tickSingleShotFrame()`

Hàm nhận thời gian mô phỏng tăng thêm và cập nhật xe:

- Xe `EN_ROUTE`: tăng `routeElapsedMin`; khi đến cuối tuyến chuyển sang `ON_SCENE`.
- Xe `ON_SCENE`: ở lại trong thời gian tiếp nhận ngắn; sau đó gọi `reverseRoute()` và chuyển `RETURNING`.
- Xe `RETURNING`: chạy tuyến đảo; khi về node trạm gốc, cập nhật `rescuedCount`, giảm `assignedCount`, đặt xe về `IDLE` và đồng bộ `available`.

**Điểm quan trọng:** chỉ sự kiện xe về trạm mới tăng số người đã cứu. Đó là lý do banner/log mô phỏng nói “đã đưa người về bệnh viện gốc” khi chuyến hoàn thành, không phải lúc xe vừa đến hiện trường.

### 9. Một xe - một bệnh nhân - một lượt

Trong một lượt demo, mỗi xe được giao tối đa một bệnh nhân. Nếu một tai nạn có ba bệnh nhân và ba xe được phân công, mỗi xe nhận một người. Không có cơ chế một xe quay lại lần thứ hai để nhận người tiếp theo.

Giới hạn số người được tạo dựa trên tổng số xe để tình huống demo không có bệnh nhân chờ ngoài sức đội xe.

### 10. Bài tập tự kiểm tra

1. `tramGoc` dùng để làm gì?
2. Vì sao khi đến hiện trường chưa tăng `rescuedCount`?
3. `reverseRoute()` phải đảo những dữ liệu nào?
4. Vì sao không cho một xe nhận hai bệnh nhân trong cùng lượt?

**Checkpoint:** mở `tests/test_vehicle_return.mjs`. Test phải xác nhận xe đi đến hiện trường, quay về `tramGoc`, sau đó mới tăng số người được cứu và đưa xe về IDLE.

## Bước 12: `state.js` - trạng thái ứng dụng và tình huống demo

### 1. Vì sao có `TrangThaiUngDung`?

Giao diện có nhiều trạng thái: đồ thị, trạm, tai nạn, xe, công cụ đang chọn, đường đi đang xem, tốc độ mô phỏng, theme, lịch sử Undo. Nếu mỗi nút HTML tự giữ dữ liệu riêng, các phần dễ không thống nhất.

`TrangThaiUngDung` gom trạng thái dùng chung và các thao tác thay đổi trạng thái vào `web/js/state.js`.

### 2. Những trường chính

Trong constructor:

- `graph`: đồ thị JavaScript hiện tại.
- `mapData`: metadata của bản đồ đang nạp.
- `readOnlyGraph`: khóa thao tác thay node/cạnh ở HCMUE.
- `stations`: danh sách trạm và số xe.
- `accidents`: danh sách tai nạn.
- `fleet`: danh sách xe mô phỏng.
- `doThiDieuPhoi`: bản sao đồ thị phụ để tính đường đến tai nạn trên cạnh.
- `tool`: công cụ người dùng đang chọn.
- `pathQuery`: cặp điểm và kết quả truy vấn đường đi.
- `placementResult`: kết quả K-Center Exact.
- `sim`: trạng thái chạy, pause, hoàn thành và thời gian mô phỏng.
- `undoStack`: lịch sử thao tác chỉnh sửa.

### 3. Khởi động không có tai nạn mẫu

Constructor khởi tạo:

```javascript
this.stations = [];
this.accidents = [];
this.fleet = [];
```
Khi mở Web, không tự tạo bệnh nhân/tai nạn. Trường hợp người dùng nạp bản đồ demo có thể chuẩn bị sẵn một cấu hình trạm để dễ quan sát, nhưng danh sách tai nạn vẫn rỗng cho đến khi người dùng tạo.

Điều này giúp lượt demo bắt đầu với dữ liệu do người dùng chủ động thiết lập.

### 4. Hai loại bản đồ

**Bản đồ mẫu có thể chỉnh sửa**:

- Tạo node, vẽ cạnh, xóa và kéo node.
- Có thể hiển thị face/khối phố trong renderer để người học quan sát vùng khép kín.
- Dùng để thực hành cách thêm/xóa và xử lý giao điểm.

**Sơ đồ HCMUE chỉ đọc**:

- Nạp từ `hcmue_schematic_connected_network.json`.
- 26 node, 31 tuyến.
- Không cho chỉnh sửa node/cạnh gốc.
- Vẫn được đặt trạm, tạo tai nạn và chạy thuật toán.
- Renderer dùng footprint nhà giả lập dọc hai bên đường và không vẽ face chord nối thẳng các nút giao.

### 5. `loadRoadNetworkScenario()`

Hàm nhận JSON dataset và dựng DoThiPhang. Sau khi nạp:

1. Đánh dấu `readOnlyGraph = true`.
2. Gán metadata bản đồ.
3. Xóa các trạm/tai nạn/xe từ scenario trước.
4. Xóa query/placement/result cũ.
5. Vô hiệu cache ma trận và dispatch graph.
6. Chuẩn bị lại camera để fit sơ đồ.

Khi đổi bản đồ, không để tai nạn hoặc xe của bản đồ cũ tiếp tục tồn tại vì ID node có thể khác.

### 6. Đồ thị phụ cho tai nạn nằm giữa cạnh

Người dùng có thể đặt tai nạn tại node hoặc trực tiếp lên polyline cạnh. C++ Dijkstra làm việc trên node/edge DoThi, không có khái niệm một vị trí tùy ý giữa cạnh. Vì vậy JS tạo `doThiDieuPhoi` tạm thời:

1. Sao chép đồ thị hiện tại.
2. Sắp xếp các tai nạn theo edge ID và tỷ lệ dọc cạnh.
3. Chia cạnh tại từng vị trí tai nạn.
4. Tạo node ảo `ACC-...` ở vị trí tai nạn.
5. Chia length/time/geometry tương ứng.
6. Gửi đồ thị phụ cho CoreApi để lập tuyến.

Đồ thị gốc dùng để vẽ không bị thay đổi. Khi tai nạn được xóa hoặc thay đổi, cache `doThiDieuPhoi` được làm mới.

### 7. Giới hạn bệnh nhân theo đội xe

`getPatientLimit()` trả về tổng số xe trong fleet. Những thao tác thêm, random hoặc chỉnh số người đều kiểm tra tổng số bệnh nhân ACTIVE không vượt giới hạn.

Ví dụ:

```text
Trạm S1: 2 xe
Trạm S2: 2 xe
Tổng đội xe: 4
Tối đa bệnh nhân trong một lượt demo: 4
```
Nếu thay đổi biên chế trạm, giới hạn được tính lại theo số xe mới. Khi Demo đang chạy, các thao tác thay đổi tai nạn bị khóa để không làm lệch kế hoạch đã được C++ tính.

### 8. Vì sao giới hạn ở Web nhưng vẫn kiểm tra ở C++?

Web cần giới hạn sớm để người dùng không nhập kịch bản không thể phục vụ. C++ cũng kiểm tra capacity ở `keHoachDieuPhoi()` vì `CoreApi` có thể được gọi từ CLI hoặc một client khác. Đây là hai ranh giới khác nhau:

- Web: trải nghiệm nhập liệu và trạng thái demo.
- C++: bảo vệ nghiệp vụ khi nhận payload.

### 9. `refreshReachability()`

Hàm gọi `ambulanceCore.distanceMatrix(graph)` lấy ma trận thời gian từ C++. JavaScript tìm index của từng trạm trong ma trận và đánh dấu node nào có thể tới từ ít nhất một trạm.

JS chỉ đọc kết quả; không tự chạy Dijkstra để tạo vùng tiếp cận.

### 10. Undo và khóa thao tác

`pushUndo()` lưu snapshot trước khi chỉnh sửa. `undo()` khôi phục snapshot và vô hiệu cache liên quan.

Khi xe đang chạy, chỉnh sửa đồ thị bị khóa để tuyến xe không trỏ đến cạnh/node đã bị xóa. Việc khóa này bảo vệ consistency của animation và kế hoạch C++.

### 11. Những hàm cần đọc tiếp

- `queryShortestPath()`: gọi Dijkstra qua adapter.
- `refreshReachability()`: gọi ma trận khoảng cách.
- `getDispatchGraph()`: tạo đồ thị phụ cho tai nạn giữa cạnh.
- `createAccidentAtNode()` / `createAccidentOnEdge()`: thêm tình huống.
- `randomizeAccidents()`: sinh ngẫu nhiên trong giới hạn.
- `startSimulation()`: khóa cấu hình, tạo payload và gọi Greedy Dispatch.
- `resetSimulation()`: đưa xe về trạng thái sẵn sàng.

**Checkpoint:** chạy `tests/test_demo_accident_lock.mjs`, `tests/test_random_accidents.mjs`, `tests/test_randomize_accidents_race.mjs` và `tests/test_hcmue_dataset.mjs`. Xác nhận startup không tai nạn; giới hạn theo đội xe; HCMUE readonly; tai nạn trên cạnh được tạo node ảo trong dispatch graph.

## Bước 13: `camera.js` và `renderer.js`

### 1. Hai nhiệm vụ khác nhau

`camera.js` quản lý cách nhìn bản đồ: kéo, zoom, fit toàn bộ mạng. `renderer.js` lấy trạng thái và vẽ lên Canvas: lưới, nền, nhà, đường, node, trạm, tai nạn, tuyến đường đi và xe.

Tách hai phần giúp thay đổi cách nhìn mà không phải sửa thuật toán vẽ từng đối tượng.

### 2. Tọa độ thế giới và tọa độ màn hình

Đồ thị lưu tọa độ trong không gian thế giới. Canvas hiển thị theo pixel màn hình. GocNhin có zoom và offset:

```text
screenX = worldX * zoom + offsetX
screenY = worldY * zoom + offsetY
```
Chiều ngược lại:

```text
worldX = (screenX - offsetX) / zoom
worldY = (screenY - offsetY) / zoom
```
Khi người dùng click lên Canvas, cần đổi screen coordinate về world coordinate trước khi tìm node hoặc cạnh gần nhất.

### 3. Zoom quanh vị trí con trỏ

Nếu zoom chỉ tăng mà không điều chỉnh offset, điểm dưới con trỏ sẽ trượt khỏi vị trí cũ. Cách đúng:

1. Lấy world point hiện nằm dưới con trỏ trước zoom.
2. Cập nhật zoom.
3. Tính offset mới sao cho world point đó vẫn nằm dưới con trỏ.

Đây là phép biến đổi camera, không liên quan đến Dijkstra.

### 4. Thứ tự vẽ tổng thể

Renderer cần vẽ theo thứ tự từ nền đến đối tượng nổi phía trên:

1. Nền mặc định và lưới.
2. Hình khối/nhà minh họa (nếu bản đồ hỗ trợ).
3. Đường giao thông.
4. Tuyến đang truy vấn hoặc tuyến cứu hộ.
5. Đỉnh và nhãn.
6. Trạm, tai nạn, xe cứu thương.
7. Vùng nổi bật, hover và công cụ vẽ tạm.

Nếu vẽ đường trước nhà, nhà có thể che mất đường. Nếu vẽ xe trước node, biểu tượng node có thể che xe khi chúng trùng vị trí.

### 5. Vì sao HCMUE không vẽ face?

Face extraction tìm miền khép kín của đồ thị. Ở bản đồ mẫu, các miền có thể dùng để tô vùng và đặt nhà minh họa bên trong block. Tuy nhiên, nếu lấy tọa độ các node biên rồi nối thẳng thành polygon, renderer tạo ra các đường chéo là dây cung nối giao lộ. Chúng không phải tuyến giao thông.

Do đó renderer phân biệt:

- **Bản đồ mẫu editable**: có thể vẽ các face/khối khép kín để minh họa block.
- **HCMUE schematic**: bỏ face chord; vẽ footprint nhà nhỏ dọc hai bên từng polyline đường.

### 6. Nhà giả lập dọc đường HCMUE

Nhà là đối tượng minh họa Canvas, không phải Dinh hoặc Canh. Renderer lấy các đoạn thẳng liên tiếp trong polyline và đặt các footprint nhỏ lệch sang hai bên đường.

Ý tưởng:

1. Với hai điểm A-B, tính vector hướng đường `(dx, dy)`.
2. Chuẩn hóa vector vuông góc để lấy hướng lệch trái/phải.
3. Chọn vị trí dọc đoạn.
4. Đặt footprint nhà lệch khỏi tim đường.
5. Giữ khoảng cách để nhà không chồng lên tuyến đường hoặc giao lộ.

Nhà không tham gia adjacency, không ảnh hưởng Dijkstra, không tạo giao lộ và không thay đổi chiều dài cạnh.

### 7. Renderer không quyết định khả năng đi lại

Một đường được vẽ đẹp không tự động làm hai khu vực kết nối. Khả năng đi lại chỉ đến từ DoThi: các cạnh có endpoint node chung. Nếu hai polyline cắt nhau ở giữa mà chưa được chia thành node, thuật toán vẫn không thể rẽ tại đó.

Đây là lý do phải kiểm tra dataset HCMUE bằng cả hình học lẫn topology.

### 8. Nhãn đường và thông tin cạnh

Renderer có thể đặt tên đường và chiều dài/thời gian dọc theo polyline. Nhãn cần được xoay theo hướng đoạn đường và giữ đủ tương phản trên theme sáng/tối. Đây chỉ là hiển thị; dữ liệu gốc vẫn là `Canh`.

### 9. Dark mode và light mode

Các file CSS định nghĩa biến màu. Renderer cũng có thể dùng màu theo theme từ state. Tránh hard-code màu riêng ở nhiều hàm; nếu thay đổi bảng màu, hãy kiểm tra cả nền, đường, nhà, node, nhãn, trạm và tai nạn.

### 10. Kiểm tra renderer

Các bài Dinh Canvas test có thể mock Canvas context để kiểm tra những hàm vẽ được gọi và thuộc tính được thiết lập. Chúng không thay thế hoàn toàn việc xem thực tế trên browser; sau khi sửa renderer nên mở Web, chọn HCMUE, zoom gần các giao lộ và kiểm tra không còn đường chéo không phải đường.

**Checkpoint:** chạy `tests/test_sample_canvas_dark_theme.mjs`, `tests/test_theme_startup.mjs` và `tests/test_hcmue_dataset.mjs`. Sau đó mở Web và kiểm tra cả light/dark theme.

## Bước 14: `main.js`, giao diện và `index.html`

### 1. `index.html`

Đây là khung giao diện: canvas, thanh công cụ, panel chọn bản đồ, panel trạm, panel tai nạn và các nút mô phỏng. JavaScript lấy các phần tử thông qua `document.getElementById()` hoặc `querySelector()` rồi gắn sự kiện.

Khi đổi ID HTML, phải tìm và cập nhật toàn bộ nơi JS tham chiếu đến ID đó. Nếu HTML đổi nhưng JS không đổi, sự kiện có thể không được gắn.

### 2. `main.js` là bộ điều phối UI

`main.js` khởi tạo các lớp và nối callback:

- `TrangThaiUngDung`: giữ dữ liệu.
- `Renderer`: vẽ Canvas.
- `GocNhin`: đổi tọa độ và zoom.
- `BangDieuKhien`: điều khiển panel trạm/tai nạn/mô phỏng.
- `ToolbarUI`: công cụ chọn, vẽ, xóa và truy vấn.

`main.js` nhận sự kiện từ UI rồi gọi state; state đổi dữ liệu và phát sinh yêu cầu vẽ lại.

### 3. Luồng khởi động

Khởi động cơ bản:

1. Tạo TrangThaiUngDung.
2. Tạo GocNhin và Renderer.
3. Tạo BangDieuKhien và ToolbarUI.
4. Nạp module WASM.
5. Nạp bản đồ mặc định.
6. Fit camera và render.

Nếu WASM chưa sẵn sàng, gọi thuật toán quá sớm sẽ thất bại. Adapter có `initAmbulanceCore()` và `isCoreReady()` để kiểm tra quá trình nạp.

### 4. Không tạo tai nạn khi mở Web

Khi khởi động, `accidents` là mảng rỗng. Người dùng tự tạo tình huống tại node hoặc trên cạnh. Điều này giúp không nhầm dữ liệu demo có sẵn với tình huống do người dùng đặt.

### 5. Cấu hình trạm

Panel trạm cho phép:

- Chọn số trạm `k`.
- Chọn số xe mỗi trạm trong giới hạn 1-2.
- Đặt trạm tự động bằng K-Center Exact.
- Tăng/giảm số xe hoặc gỡ trạm.

K-Center chọn vị trí trạm; số xe mỗi trạm là cấu hình biên chế riêng. Không nhầm `k` (số trạm) với tổng số xe.

### 6. Cấu hình tai nạn

Người dùng có thể đặt sự cố tại node hoặc trên cạnh. Tổng số bệnh nhân trong một lượt không vượt tổng số xe của đội xe. Khi cấu hình có 4 xe, lượt demo tối đa 4 người.

Khi Demo đang chạy, danh sách sự cố bị khóa để không thay đổi dữ liệu giữa khi C++ đã lập kế hoạch và JavaScript đang chạy animation.

### 7. Xuất kích, tạm dừng và reset

- **Xuất kích**: gọi `startSimulation()`, tạo dispatch graph nếu có tai nạn trên cạnh, gọi C++ Greedy Dispatch, nhận route và bắt đầu mô phỏng.
- **Tạm dừng/tiếp tục**: chỉ đổi cờ `paused`.
- **Reset**: đưa xe về IDLE, làm mới số xe sẵn sàng và trạng thái simulation theo logic của state.

Bệnh nhân chỉ được tính là rescued khi xe quay về trạm gốc. Nếu xe đang EN_ROUTE/ON_SCENE/RETURNING thì không được gỡ DoThi hoặc thay đổi cấu hình làm tuyến mất hiệu lực.

### 8. Popup và thông báo

Phiên bản v2.9 không có giao diện toast/banner nổi. Source có thể còn lời gọi helper thông báo cũ để các handler không cần viết lại quá nhiều, nhưng helper không tạo popup. Khi cần hiểu trạng thái, xem panel đang hiển thị, biểu tượng backend và Console của trình duyệt.

### 9. Bản đồ HCMUE và bản đồ mẫu

Panel chọn bản đồ cho phép nạp sơ đồ HCMUE hoặc bản đồ mẫu. HCMUE ở chế độ read-only đối với chỉnh sửa node/cạnh; đặt trạm, tai nạn và chạy mô phỏng vẫn được phép. Bản đồ mẫu phục vụ thao tác tạo node/cạnh và thử chèn giao điểm.

### 10. Sự kiện chuột và bàn phím

Các công cụ phổ biến:

- Select: chọn node/cạnh và xem thông tin.
- Add node: thêm node trên bản đồ mẫu.
- Add road: chọn hai node để nối, chọn loại đường.
- Delete: xóa node/cạnh trên bản đồ mẫu.
- Tram: đặt hoặc bỏ trạm tại node.
- TaiNan: đặt tai nạn tại node hoặc vị trí trên cạnh.
- Path: chọn nguồn/đích để truy vấn Dijkstra.

Vì HCMUE là read-only, các thao tác thay đổi topology bị khóa trên sơ đồ đó.

### 11. Nếu UI không cập nhật

1. Kiểm tra `TrangThaiUngDung` có thay đổi chưa.
2. Kiểm tra handler gọi callback `onStateChanged()` chưa.
3. Kiểm tra renderer có được gọi lại không.
4. Kiểm tra Console có lỗi null element hay không.
5. Kiểm tra HTML ID có đúng với selector trong JS không.

**Checkpoint:** mở Web, không có tai nạn ban đầu; nạp HCMUE; đặt trạm; tạo tai nạn không vượt giới hạn đội xe; xuất kích; quan sát xe về đúng trạm; reset; xác nhận mọi xe sẵn sàng.

## Bước 15: WebAssembly, build và triển khai

### 1. WebAssembly là gì trong dự án này?

WebAssembly (WASM) cho phép chạy lõi C++ trong trình duyệt. Thay vì viết lại Dijkstra/K-Center/Greedy bằng JavaScript, dự án biên dịch các module C++ sang WebAssembly và gọi từ JavaScript qua Embind.

### 2. Các thành phần

```text
src/*.cpp
include/ambulance/*.hpp
        |
        v
bindings/wasm_bindings.cpp
        |
        v
Emscripten + Embind
        |
        v
web/wasm/ambulance.js + ambulance.wasm
        |
        v
web/js/adapters/ambulance_wasm.js
        |
        v
TrangThaiUngDung / BangDieuKhien / main.js
```
- `wasm_bindings.cpp`: chọn API C++ được export.
- `ambulance.js`: glue code do Emscripten sinh.
- `ambulance.wasm`: binary chương trình.
- `ambulance_wasm.js`: adapter của dự án, nạp module, đóng gói JSON và chuyển route thành cấu trúc renderer.

### 3. Các phương thức được expose

`CoreApi` expose `loadGraph`, `graphInfo`, `shortestPath`, `distanceMatrix`, `placeStationsExact`, `runGreedyDispatch` và `reset`. Không export từng class DoThi/Canh cho JS thao tác trực tiếp.

### 4. Adapter làm gì?

`initAmbulanceCore()` import `web/wasm/ambulance.js`, gọi factory, tạo `Module.CoreApi`. Promise được cache để không nạp nhiều lần.

`ensureGraphLoaded(graph)` tạo chữ ký từ node/cạnh. Nếu graph đổi, adapter serialize graph thành JSON và gọi `loadGraph()`. Nếu graph không đổi, có thể dùng lại instance đã nạp.

`shortestPath()` gọi CoreApi, parse JSON trả về và dùng edge IDs cùng graph geometry để tạo `legs`, `geometryPath` cho renderer. C++ trả danh sách node/cạnh/time; JS gắn geometry để vẽ, không tự tìm đường.

### 5. Cache ma trận

Adapter giữ ma trận khoảng cách và chữ ký graph. Khi topology hoặc trọng số thay đổi, cache được xóa. Nếu quên xóa cache, UI có thể hiển thị vùng tiếp cận dựa trên DoThi cũ.

### 6. Không có JS fallback thuật toán

Nếu WASM không nạp được, adapter báo lỗi thay vì âm thầm chạy một phiên bản JavaScript khác. Điều này giúp kết quả thuật toán nhất quán giữa CLI/native C++ và Web.

### 7. Build với Emscripten

Cài Emscripten theo tài liệu chính thức của Emscripten trước. Sau khi `emcc`, `emcmake` chạy được:

```bash
emcmake cmake -S . -B build-wasm -DCMAKE_BUILD_TYPE=Release
cmake --build build-wasm --parallel 2
```
Kiểm tra `CMakeLists.txt` để xem output được ghi vào đúng thư mục `web/wasm/`. Không chỉnh tên output tuỳ tiện vì adapter import file `../../wasm/ambulance.js` theo đường dẫn cố định.

### 8. Build native khác build WASM

- Native build tạo CLI và test chạy trên Ubuntu.
- WASM build tạo JavaScript glue và binary để trình duyệt tải.
- Chạy `make test` không tự chứng minh artifact WASM mới đã được sinh.
- Chạy Node.js tests kiểm tra logic JS/adapter mock/hợp đồng, không thay thế mở trình duyệt với WASM thật.

Trong baseline ZIP v2.9, Emscripten chưa có trong môi trường đóng gói nên WASM artifacts được giữ từ bản trước. Khi tự build bằng Emscripten, chạy lại C++ tests, Node.js tests và mở Web thực tế.

### 9. Triển khai Web

Với Web tĩnh, cần publish thư mục `web/` và bảo đảm các đường dẫn tương đối giữ nguyên:

```text
web/index.html
web/css/...
web/js/...
web/data/...
web/wasm/ambulance.js
web/wasm/ambulance.wasm
```
Khi deploy, đặt base path phù hợp với hosting. Nếu app chạy dưới subpath, kiểm tra `import()` tương đối và đường dẫn JSON/WASM. Server phải trả đúng MIME type cho `.wasm` để trình duyệt tải.

### 10. Kiểm tra sau deploy

1. Mở URL trên trình duyệt.
2. Xác nhận backend hiển thị sẵn sàng.
3. Chọn HCMUE.
4. Chạy Dijkstra từ một node đến node khác.
5. Đặt trạm và chạy K-Center.
6. Tạo tai nạn trong giới hạn đội xe và xuất kích.
7. Quan sát xe về trạm gốc.
8. Mở Console/Network nếu không nạp được WASM.

**Checkpoint:** source native build được; test C++/Dinh đạt; khi có Emscripten, rebuild WASM và kiểm tra browser thực tế. Không khẳng định WASM đã được rebuild nếu chưa chạy lệnh Emscripten.

# Những đoạn code khó và cách giải thích

Chương này dùng để chuẩn bị giải thích với giảng viên. Không cần thuộc lòng từng dòng; hãy giải thích được vì sao đoạn code tồn tại và dữ liệu đi qua nó như thế nào.

## 1. Vì sao Dijkstra dùng hai vòng `for` thay vì `priority_queue`?

Dijkstra luôn muốn xử lý đỉnh chưa xét có tổng thời gian tạm thời nhỏ nhất. Có nhiều cách để tìm đỉnh đó. `priority_queue` phù hợp với đồ thị lớn vì lấy phần tử ưu tiên nhanh, nhưng kiểu khai báo `priority_queue<pair<...>, vector<...>, greater<...>>` khá khó đọc khi mới học C++.

Đồ thị HCMUE trong dự án chỉ có 26 đỉnh. Bản hiện tại dùng một vòng `for` để quét các đỉnh và chọn đỉnh có thời gian nhỏ nhất. Ta lặp việc chọn này tối đa `V` lần:

```cpp
int viTriDinhNhoNhat = -1;
double thoiGianNhoNhat = THOI_GIAN_VO_CUNG;

for (int chiSoDinh = 0; chiSoDinh < soLuongDinh; chiSoDinh++) {
    int maDinh = danhSachMaDinh[chiSoDinh];

    if (daXet[chiSoDinh] == false &&
        ketQua.dist[maDinh] < thoiGianNhoNhat) {
        thoiGianNhoNhat = ketQua.dist[maDinh];
        viTriDinhNhoNhat = chiSoDinh;
    }
}
```
Cách này có độ phức tạp `O(V^2 + E)`. Với 26 đỉnh, sự khác biệt thời gian không đáng kể trong mô hình; đổi lại, từng bước thuật toán nhìn thấy rõ và dễ trình bày.

## 2. Vì sao Dijkstra không cần stale entry?

Ở phiên bản dùng `priority_queue`, một đỉnh có thể được đưa vào hàng đợi nhiều lần nếu tìm được nhiều đường đi tốt dần. Khi lấy trạng thái cũ ra, phải so sánh để bỏ qua nếu nó không còn là thời gian tốt nhất.

Phiên bản hiện tại không đưa các cặp trạng thái vào hàng đợi. Mỗi lượt quét `daXet`, chọn đúng một đỉnh chưa xét có thời gian nhỏ nhất, đánh dấu nó rồi duyệt các cạnh kề. Vì vậy không có stale entry cần loại bỏ.

## 3. Vì sao `dinhCha` lưu đỉnh cha thay vì lưu cạnh cha?

`dinhCha` lưu ID đỉnh đứng ngay trước đỉnh hiện tại. Khi truy vết, DoThi có thể tìm cạnh nối hai đỉnh bằng `findEdge(dinhHienTai, dinhCha)`, sau đó lấy `lengthKm` và thông tin cạnh. Như vậy cấu trúc kết quả chỉ cần lưu ID đỉnh cha.

## 4. Vì sao truy vết đi từ đích về nguồn rồi mới reverse?

Dijkstra cập nhật cha khi một đường đến node được cải thiện. Khi kết thúc, ta biết cạnh cuối cùng dẫn tới target. Đi ngược dinhCha sẽ lần lượt về source. Vì đang thu thập theo thứ tự ngược nên cần `reverse()` hai vector.

## 5. Vì sao `dijkstraTatCaCapDinh()` không phải Floyd-Warshall?

`dijkstraTatCaCapDinh()` chạy Dijkstra từ từng node. Nếu graph có n node, hàm chạy Dijkstra n lần và chép khoảng cách vào ma trận. Floyd-Warshall dùng ba vòng lặp trung gian i/j/k và cập nhật ma trận trực tiếp. Dự án không có Floyd-Warshall.

## 6. K-Center Exact và quay lui

`timToHopTram()` thử tổ hợp. Mỗi lần chọn một node làm trạm, hàm cập nhật `thoiGianDenTramGanNhat` để lưu thời gian nhỏ nhất từ từng node đến các trạm đã chọn. Khi đủ `k` trạm, lấy giá trị lớn nhất rồi so với `thoiGianXaNhatTotNhat`.

Câu giải thích ngắn:

> Em dùng vét cạn tất cả tổ hợp k node. Với mỗi tổ hợp, mỗi node được gán vào trạm gần nhất; em tính thời gian lớn nhất trong các node. Tổ hợp có thời gian lớn nhất nhỏ nhất được chọn.

## 7. Vì sao Greedy không được gọi là tối ưu toàn cục?

Greedy sắp cặp trạm-hiện trường theo thời gian gần nhất và phân lần lượt. Một lựa chọn gần nhất ở bước đầu có thể làm mất một xe phù hợp cho tình huống khác. Thuật toán phù hợp demo và dễ giải thích, nhưng không chứng minh nghiệm tối ưu tổng thể.

Khi bảo vệ, nói đúng tên: **Greedy Dispatch một lượt theo cặp trạm-hiện trường có thời gian nhỏ nhất trước**.

## 8. Vì sao tách `keHoachDieuPhoi()` và `xacNhanDieuPhoi()`?

`keHoachDieuPhoi()` tính kế hoạch nhưng chưa thay đổi registry/tai nạn ban đầu. `xacNhanDieuPhoi()` mới cập nhật số xe đã dùng và số người đã được phân công. Tách hai bước giúp phân biệt “tính phương án” và “áp dụng phương án”.

## 9. Vì sao xe về đúng bệnh viện gốc?

Mỗi route giữ `maDinhTram`/`tramGoc`. Khi xe tới hiện trường, Web đảo route C++ đã trả và chuyển xe về đúng node trạm ban đầu. Mạng là vô hướng nên có thể dùng cùng tuyến với thứ tự ngược. Chỉ khi kết thúc chặng RETURNING, state mới tăng số người đã cứu và khôi phục xe sẵn sàng.

## 10. Vì sao tai nạn giữa đường cần node ảo?

C++ DoThi và Dijkstra làm việc với node. Vị trí click nằm giữa cạnh chưa phải node. JavaScript tạo một bản sao DoThi, chia cạnh tại tỷ lệ click và thêm node `ACC-*`. Khi đó Dijkstra có thể tìm đường đến node ảo như node bình thường. DoThi gốc vẫn được giữ để vẽ và không bị sửa.

## 11. Vì sao HCMUE cần 26 node/31 cạnh?

Mười node HCMUE là điểm mốc. Mười sáu node còn lại biểu diễn giao lộ bổ sung. Nếu chỉ nối các điểm mốc bằng những polyline cong nhưng không tạo node tại các ngã rẽ, xe không thể rẽ ở giao điểm giữa các tuyến. 26 node/31 cạnh tạo mạng liên thông và mọi ngã rẽ mô hình hóa đều là node dùng chung.

## 12. Vì sao bỏ `routeSegments`?

Mỗi Canh hiện có một loại đường, một tốc độ và một geometry polyline. Trường `routeSegments` trước đây lặp lại phần hình học và dữ liệu đoạn. Giữ một `geometry` giảm dữ liệu trùng, dễ chia cạnh tại tai nạn. Khi chia cạnh, hai geometry mới được tạo và length/time được phân theo tỷ lệ.

## 13. Vì sao nhà không nằm trong DoThi?

Nhà chỉ là footprint trang trí. Nếu thêm nhà thành node/edge, thuật toán sẽ nhầm nhà với mạng đường. Nhà không ảnh hưởng khả năng đi lại, khoảng cách, thời gian hoặc điều phối.

## 14. Vì sao không kiểm tra mọi thứ bên trong Dijkstra?

DoThi sở hữu quy tắc cấu trúc: cạnh phải nối hai node có thật và adjacency phải đồng bộ. `layDanhSachCanhLienKe()` trả thẳng danh sách `Canh`, vì vậy Dijkstra chỉ cần duyệt cạnh và gọi `edge.other(currentNode)`. Không cần lấy ID cạnh rồi gọi `getEdge()` lần nữa trong mỗi vòng lặp.

Tuy vậy, vẫn phải kiểm tra source tồn tại; dữ liệu JSON sai; thời gian không hữu hạn; tai nạn nằm ở node hợp lệ; số người không vượt biên chế xe. Đơn giản hóa có nghĩa là đặt kiểm tra ở đúng tầng, không phải bỏ mọi kiểm tra.

## 15. `int` thay vì `size_t`

Trong mô hình bài toán, ID node/cạnh và số lượng đều nằm trong giới hạn nhỏ. Dùng `int` giúp code gần với bài thực hành và tránh phải chuyển qua lại giữa kiểu không dấu và có dấu. Đây là quyết định phạm vi đồ án, không phải khẳng định mọi chương trình C++ đều nên dùng int cho kích thước container.

## 16. Mã hóa UTF-8 trong JSON

Một số `static_cast` còn lại trong `json_reader.cpp`/`json_writer.cpp` dùng để chuyển số byte và ký tự. Đây là phần xử lý biểu diễn văn bản, không phải chỉ số thuật toán. Không nên bỏ các cast đó mà không hiểu quy tắc byte.

## 17. Luồng từ click đến xe chạy

```text
Click hiện trường
  -> state tạo TaiNan
  -> nếu ở cạnh: tạo doThiDieuPhoi với node ảo
  -> startSimulation tạo payload
  -> adapter gọi CoreApi::runGreedyDispatch
  -> C++ keHoachDieuPhoi/dispatch trả các LoTrinhXe
  -> JS gán route cho xe IDLE ở đúng trạm
  -> EN_ROUTE -> ON_SCENE -> RETURNING -> IDLE
  -> chỉ lúc về trạm mới tăng rescuedCount
```
Hãy học luồng này trước khi tìm hiểu chi tiết từng callback UI.

# Bộ test và kết quả mong đợi

## 1. Vì sao cần test?

Đồ án có nhiều tầng. Một test nhỏ giúp biết lỗi nằm ở DoThi, giao điểm, đường đi, đặt trạm, điều phối hay giao diện. Không nên chỉ mở Web và thử ngẫu nhiên vì khó lặp lại đúng tình huống khi có lỗi.

## 2. Các bộ test C++

| File | Phần được kiểm tra |
|---|---|
| `test_phase1_graph.cpp` | Dinh/Canh, adjacency, thêm/xóa, invariants |
| `test_phase2_intersection.cpp` | Geometry, giao đoạn, chia cạnh và addRoad |
| `test_phase3_paths_stations.cpp` | Dijkstra, truy vết, ma trận, K-Center Exact, quanLyTram |
| `test_phase4_dispatch.cpp` | Validate accident, Greedy, commit và số xe |
| `test_core_api.cpp` | Nạp JSON, graphInfo, shortestPath, matrix, placement, dispatch, lỗi tại API |

Chạy nhanh:

```bash
make test
```
Hoặc CMake:

```bash
cmake -S . -B build -DCMAKE_BUILD_TYPE=Debug
cmake --build build --parallel 2
ctest --test-dir build --output-on-failure
```
Nếu một test fail, đọc tên test case và dòng báo lỗi. Sửa đúng module trước khi chạy lại.

## 3. Các test JavaScript

| File | Mục tiêu |
|---|---|
| `test_demo_accident_lock.mjs` | Không chỉnh tình huống khi demo đã chạy |
| `test_hcmue_dataset.mjs` | Dataset HCMUE, kết nối và metadata |
| `test_random_accidents.mjs` | Sinh tai nạn ngẫu nhiên theo giới hạn |
| `test_randomize_accidents_race.mjs` | Chống kết quả cũ ghi đè khi thao tác random liên tiếp |
| `test_sample_canvas_dark_theme.mjs` | Renderer bản đồ mẫu và dark theme |
| `test_theme_startup.mjs` | Theme lúc khởi động |
| `test_ui_features.mjs` | Các thành phần giao diện và luồng tương tác |
| `test_vehicle_return.mjs` | Xe về đúng trạm và chỉ tính cứu khi hoàn tất |

Chạy tất cả:

```bash
for file in tests/*.mjs; do
    node "$file" || exit 1
done
```
## 4. Test tay cho DoThi

1. Mở bản đồ mẫu.
2. Chọn Add Dinh và tạo hai node.
3. Chọn Add Road, nối hai node.
4. Chọn cạnh và xem thông tin loại đường, chiều dài, thời gian.
5. Thêm một tuyến cắt cạnh cũ, xác nhận giao điểm trở thành node.
6. Xóa một cạnh và quan sát adjacency/đường hiển thị cập nhật.

Không thử chỉnh HCMUE vì dataset đó ở chế độ read-only.

## 5. Test tay cho Dijkstra

1. Chọn công cụ Path.
2. Chọn node nguồn và node đích.
3. Xem đường đi, thời gian và chiều dài.
4. Thử cặp node không liên thông trên bản đồ mẫu (nếu tạo thành hai thành phần).
5. Thử source bằng target; đường phải có thời gian 0 và chỉ một node.

Kết quả Dijkstra trong Web phải đến từ WASM; nếu adapter không sẵn sàng, không có JS fallback.

## 6. Test tay cho K-Center

1. Chọn số trạm `k`.
2. Nhấn Đặt trạm tự động.
3. Kiểm tra node trạm được chọn và thời gian xa nhất.
4. Thay đổi k rồi chạy lại.
5. So sánh kết quả cùng một DoThi phải ổn định.

Với mạng liên thông, nghiệm phải hữu hạn. Nếu DoThi không liên thông và k không thể phủ mọi thành phần, hàm từ chối.

## 7. Test tay cho Dispatch

1. Cấu hình trạm và số xe.
2. Tạo tai nạn tại node.
3. Tạo tai nạn trên cạnh.
4. Đảm bảo tổng số bệnh nhân không vượt số xe.
5. Nhấn Xuất kích.
6. Quan sát xe đi đến hiện trường, dừng tiếp nhận và quay về đúng trạm gốc.
7. Xác nhận rescuedCount chỉ tăng khi xe về.
8. Reset, kiểm tra xe về IDLE và available trở lại capacity.

Ví dụ: hai trạm, mỗi trạm hai xe, tổng đội xe 4; không cho tạo tổng 5 bệnh nhân trong một lượt.

## 8. Test tay cho HCMUE

1. Nạp HCMUE.
2. Xác nhận hiển thị 26 node và 31 tuyến.
3. Chọn một số nút giao bổ sung và các tuyến đi qua đó.
4. Xác nhận có thể rẽ qua node dùng chung.
5. Quan sát không có đường chéo nối thẳng node chỉ để tô mặt phố.
6. Quan sát nhà minh họa nằm dọc hai bên đường.
7. Thử công cụ thêm/xóa node/cạnh; thao tác topology phải bị khóa.
8. Đặt trạm và tai nạn; các thao tác này vẫn được phép.

## 9. Test CLI

```bash
make demo
```
CLI giúp thử CoreApi ở native mà không cần mở Web. Nếu CLI chạy đúng còn Web sai, tập trung kiểm tra adapter, state, payload và renderer.

## 10. Kết quả kiểm thử của baseline v2.9

Tại thời điểm tạo ZIP v2.9:

- 42 C++ test cases.
- 17.014 phép kiểm tra/assertions.
- CTest: 5/5 test executable.
- Node.js: 8/8 test scripts.

Kết quả có thể thay đổi nếu bạn chỉnh source. Khi nộp, hãy chạy test lại trên commit cuối và ghi lại kết quả thật của máy bạn.

# Lỗi thường gặp và cách sửa

## 1. C++ không tìm thấy header

Ví dụ lỗi `ambulance/graph.hpp: No such file or directory`.

Nguyên nhân thường là build từ sai thư mục hoặc cấu hình include path sai. Đảm bảo Terminal đang ở thư mục chứa `CMakeLists.txt`:

```bash
pwd
ls CMakeLists.txt
cmake -S . -B build
```
## 2. Undefined reference khi link

Có thể bạn khai báo hàm trong `.hpp` nhưng quên định nghĩa trong `.cpp`, hoặc `.cpp` chưa được thêm vào `CMakeLists.txt`. Kiểm tra tên hàm, phạm vi toàn cục của dự án (không có `namespace amb`), kiểu tham số và target.

## 3. C++17 syntax error

Kiểm tra CMake có bật `CXX_STANDARD 17` không và compiler đủ mới không. Không dùng cấu hình compile C++14 nếu source yêu cầu C++17.

## 4. `size()` gây cảnh báo signed/unsigned

Thư viện container trả `size()` bằng kiểu không dấu, trong khi dự án dùng `int` cho chỉ số. Với quy mô đồ án nhỏ, code lưu vào int. Nếu compiler bật warning nghiêm ngặt, kiểm tra nơi chuyển đổi và giữ cast tại chỗ cần thiết thay vì thay toàn bộ kiểu thuật toán.

## 5. Dijkstra trả không có đường

Kiểm tra:

1. Source và target có trong DoThi không?
2. Cạnh đã được thêm vào adjacency của cả hai đầu chưa?
3. Có dùng đúng `edge.other(currentNode)` không?
4. `thoiGianGio` có hữu hạn và không âm không?
5. Các tuyến giao nhau có node chung thật không?

Đừng chỉ nhìn hình trên Canvas để kết luận hai node đã kết nối.

## 6. Đường HCMUE nhìn giao nhau nhưng xe không rẽ được

Đây là lỗi topology. Polyline có thể cắt nhau về hình học nhưng nếu không có node chung và cạnh chưa được chia, DoThi không có kết nối.

Sửa trong dataset: thêm node giao lộ và chia các cạnh tương ứng. Sau đó cập nhật ID endpoint và geometry sao cho đầu/cuối mỗi polyline khớp node.

## 7. K-Center không trả kết quả

Kiểm tra k trong khoảng 1..nodeCount. Nếu DoThi có thành phần không liên thông và không đủ trạm để phủ mọi node, thời gian minimax là vô cực nên Exact Placement từ chối.

## 8. Greedy không phân đủ xe

Kiểm tra:

- `stations.totalAvailable()` còn xe không?
- Có bệnh nhân đang chờ không?
- Tai nạn có node hợp lệ không?
- DoThi có đường từ trạm đến hiện trường không?
- Có bệnh nhân vượt tổng capacity không?

Greedy không tìm phương án tối ưu toàn cục, nên kết quả phụ thuộc thứ tự cặp thời gian.

## 9. Người dùng tạo nhiều bệnh nhân hơn xe

Web giới hạn tổng bệnh nhân ACTIVE theo `getPatientLimit()`. Giới hạn được cập nhật theo tổng đội xe hiện có. Nếu thay đổi số xe khi đã tạo tai nạn, hãy kiểm tra lại tổng bệnh nhân đang active và số xe.

## 10. Xe tới hiện trường nhưng không về

Kiểm tra `reverseRoute()` và trạng thái `RETURNING`. Đường đi gốc phải có `legs`, geometry của mỗi leg phải đúng chiều. Chỉ khi `tickSingleShotFrame()` nhận biết xe đã hoàn thành tuyến về, xe mới được trả về `IDLE` và rescuedCount tăng.

## 11. Bệnh nhân đã tăng rescuedCount khi xe chưa về

Đây là lỗi luồng trạng thái. Không tăng rescuedCount lúc chuyển từ EN_ROUTE sang ON_SCENE; chỉ tăng khi RETURNING kết thúc tại tramGoc. Chạy `test_vehicle_return.mjs`.

## 12. Mở Web bị trắng

- Không mở bằng `file://`.
- Dùng `python3 -m http.server 8080 --directory web`.
- Xem Console và Network.
- Kiểm tra `ambulance.js`, `ambulance.wasm`, JSON và đường dẫn import.

## 13. WASM không nạp

Lỗi có thể do artifact không khớp `CoreApi`, sai đường dẫn hoặc MIME type. Build lại với Emscripten rồi kiểm tra `web/wasm/ambulance.js` và `.wasm`. Không giả định `make test` đã build WASM.

## 14. JS nhận `ok:false`

Xem trường error/location trả về từ CoreApi. Các mã thường có dạng:

```text
loadGraph/nodes[2]/id
shortestPath/source
runGreedyDispatch/plan
```
Dùng vị trí này để tìm payload sai, sau đó kiểm tra JSON và ID mapping.

## 15. Giao diện không phản hồi sau click

Kiểm tra:

- Element ID trong HTML có tồn tại không?
- Event listener có được gắn không?
- Handler có gọi `onStateChanged()` không?
- State có bị khóa do simulation đang chạy không?
- Công cụ có bị disabled do HCMUE read-only không?

## 16. Git không nhận repository sau khi thay source

Không xóa thư mục `.git` khi copy ZIP. Nếu mất `.git`, có thể khôi phục lịch sử đã push bằng `git init`, `git remote add`, `git fetch`, rồi reset mềm về `origin/main` để giữ source hiện tại và commit khác biệt. Trước lệnh reset, phải bảo đảm working tree đã được sao lưu.

# Rà soát: các giả định và giới hạn phải trình bày đúng

## 1. Mô hình đường hai chiều

Tất cả cạnh là vô hướng. Xe có thể đi cả hai chiều và được rẽ tại mọi node giao lộ mà dataset đã biểu diễn. Không có dải phân cách, đường một chiều, cấm rẽ, quay đầu hoặc tín hiệu giao thông.

Đây là giả định mô hình, không phải khẳng định hệ thống đường thực tế HCMUE có các điều kiện đó.

## 2. HCMUE schematic không phải bản đồ dẫn đường đầy đủ

Dữ liệu là sơ đồ giản lược có 26 node và 31 tuyến. Hình dạng các tuyến được mô tả bằng polyline. Một số footprint nhà do renderer tạo chỉ phục vụ trực quan, không phải dữ liệu GIS công trình.

Dataset được giản lược từ dữ liệu OpenStreetMap; nếu phân phối, giữ attribution và ODbL theo phần README/dataset.

## 3. Dijkstra chỉ đúng với trọng số không âm

Cạnh dùng thời gian di chuyển không âm. Nếu thêm trọng số âm, Dijkstra không còn bảo đảm đường ngắn nhất. Source không mô phỏng đường có “thời gian âm”.

## 4. `dijkstraTatCaCapDinh()` là cách tạo ma trận, không phải Floyd

Hàm chạy Dijkstra từ từng node. Không được nói đồ án dùng Floyd-Warshall. Nếu giảng viên hỏi vì sao không dùng Floyd, có thể trả lời: phiên bản hiện tại tái sử dụng Dijkstra vì trọng số là thời gian không âm và kích thước mạng nhỏ; all-pairs chỉ là nhiều lần chạy Dijkstra.

## 5. K-Center Exact có giới hạn mở rộng

Với 26 node, vét cạn tổ hợp đủ nhỏ để trình diễn nghiệm chính xác. Nếu tăng mạng lên hàng trăm/hàng nghìn node, số tổ hợp có thể quá lớn. Khi đó cần heuristic hoặc thuật toán khác, nhưng chúng không nằm trong source hiện tại.

## 6. Greedy Dispatch không tối ưu toàn cục

Greedy chọn cặp gần nhất trước. Đây là heuristic. Không được tuyên bố nó luôn tối ưu số người cứu, tổng thời gian hoặc mọi cách ghép xe-tai nạn.

## 7. Một xe nhận một bệnh nhân trong lượt

Mỗi xe được dùng tối đa một lần trong một lượt. Mô hình không có chuyến thứ hai. Giới hạn bệnh nhân demo bằng tổng số xe giúp mỗi người có thể được giao một xe trong lượt đó.

## 8. Thời gian mô phỏng là mô hình đơn giản

Mỗi edge dùng `timeMin` hoặc thời gian tính từ length/speed. Không có mô hình ùn tắc theo giờ, đèn đỏ, thời gian lên/xuống xe theo thực tế hay ưu tiên giao thông ngoài đời. `THOI_GIAN_TAI_HIEN_TRUONG_PHUT` là thời lượng mô phỏng để tạo khoảng dừng hình ảnh, không phải số liệu y tế.

## 9. C++ và JS chia việc

- C++: tính đường, placement, greedy dispatch.
- JS: trạng thái UI, tạo dispatch graph tạm cho tai nạn giữa cạnh, render và hoạt ảnh.
- Adapter: chuyển JSON và geometry.

JS có thể biến tuyến C++ thành leg vẽ được; việc đó không phải tính lại đường đi.

## 10. Lỗi và kiểm tra dữ liệu

Phiên bản mới không truyền `errorMessage` xuyên qua mọi hàm. Nhưng JSON, DoThi invariant, hình học và dispatch vẫn có kiểm tra. Lý do: đó là điểm biên nhận dữ liệu hoặc nơi dữ liệu được tạo. Bỏ mọi kiểm tra sẽ khiến lỗi đầu vào trở thành lỗi truy cập bộ nhớ hoặc đồ thị sai cấu trúc.

## 11. Build WASM

Native tests không chứng minh artifact WASM được build mới. Nếu môi trường thiếu Emscripten, phải nói rõ artifact kế thừa từ bản trước; build thực sự cần `emcmake`/`emcc` và kiểm tra trên browser.

## 12. Sơ đồ minh họa nhà

Footprint nhà được tạo theo geometry đường, không phải từ bản đồ tòa nhà thực. Chúng không được dùng để tính routing hoặc tối ưu vị trí trạm.

# Câu hỏi vấn đáp và gợi ý trả lời

## 1. Đồ án giải quyết bài toán gì?

Mô hình mạng đường quanh HCMUE thành đồ thị vô hướng có trọng số thời gian; chọn vị trí trạm bằng K-Center Exact; tìm tuyến bằng Dijkstra; phân công xe bằng Greedy Dispatch; mô phỏng hành trình đi đến hiện trường và quay về trạm gốc.

## 2. Vì sao dùng đồ thị vô hướng?

Đề tài giản lược giả định mọi tuyến đều đi được hai chiều. Không mô phỏng một chiều, giải phân cách hay cấm rẽ. Vì vậy một cạnh `(u,v)` biểu diễn hai chiều.

## 3. Đỉnh và cạnh trong đồ án là gì?

Đỉnh là giao lộ/điểm mốc trên mạng đường. Cạnh là tuyến nối hai đỉnh. Cạnh lưu loại đường, tốc độ, chiều dài, thời gian và polyline để vẽ.

## 4. Vì sao dùng adjacency list thay ma trận kề?

Bài DFS dùng ma trận vì số đỉnh nhỏ và cố định. Đồ án cho phép thêm/xóa node/cạnh, ID không liên tục và cạnh có nhiều thuộc tính. `map` + adjacency set quản lý theo ID linh hoạt hơn.

## 5. Vì sao có cả node ID và vị trí vector?

ID không nhất thiết liên tục sau khi xóa. Vì thế không thể dùng ID như index. `matrix.nodeIds[i]` cho biết hàng i tương ứng node ID nào.

## 6. Trọng số Dijkstra là gì?

Trọng số là thời gian đi trên cạnh (`thoiGianGio`), không phải khoảng cách km. Mục tiêu là đến nhanh nhất.

## 7. Dijkstra hoạt động thế nào?

Khởi tạo thời gian nguồn bằng 0; đưa nguồn vào min-priority queue; lấy node có thời gian tạm nhỏ nhất; duyệt cạnh kề; nếu qua cạnh mới cho thời gian tốt hơn thì cập nhật dist, dinhCha và đưa trạng thái mới vào queue. Lặp đến khi queue rỗng.

## 8. Vì sao Dijkstra dùng priority queue?

Để lấy trạng thái có thời gian nhỏ nhất nhanh. Đây là cấu trúc heap ưu tiên, không phải stack hoặc queue FIFO.

## 9. `dinhCha` dùng làm gì?

Lưu cạnh dẫn tới node trên đường tốt nhất hiện tại. Sau khi Dijkstra kết thúc, có thể đi ngược từ đích về nguồn để dựng lại tuyến.

## 10. `dijkstraTatCaCapDinh()` là gì?

Chạy Dijkstra từ từng node và lưu khoảng cách đến mọi node còn lại thành ma trận. Đây không phải Floyd-Warshall.

## 11. K-Center Exact tối ưu điều gì?

Chọn đúng k node làm trạm sao cho thời gian từ node xa nhất đến trạm gần nhất nhỏ nhất. Thuật toán thử tất cả tổ hợp k node.

## 12. Vì sao gọi Exact?

Vì trong phạm vi DoThi hiện tại, thuật toán vét cạn tất cả tổ hợp chứ không chỉ tìm một phương án xấp xỉ. Nếu có nghiệm hữu hạn, nó chọn tổ hợp có objective nhỏ nhất.

## 13. Hạn chế K-Center Exact?

Số tổ hợp tăng nhanh theo n và k. Phù hợp mạng nhỏ 26 node; không phù hợp trực tiếp với mạng quá lớn.

## 14. Greedy Dispatch hoạt động như thế nào?

Tạo các cặp trạm-tai nạn có thể đi tới, sắp theo thời gian tăng dần, rồi cấp xe cho cặp gần nhất nếu trạm còn xe và tai nạn còn người chờ.

## 15. Greedy có tối ưu toàn cục không?

Không. Đây là heuristic theo lựa chọn gần nhất trước. Đồ án dùng vì dễ giải thích và phù hợp demo.

## 16. Vì sao mỗi xe chỉ nhận một bệnh nhân?

Mô hình demo dùng một lượt dispatch: mỗi xe nhận tối đa một bệnh nhân. Không mô phỏng xe quay lại nhận người thứ hai. Tổng bệnh nhân được giới hạn bằng tổng số xe.

## 17. Vì sao xe quay về bệnh viện gốc?

Mỗi route biết trạm gốc. Vì mạng vô hướng, Web đảo tuyến đã đi để quay về chính node đó. Chỉ khi về nơi xuất phát mới tăng rescuedCount và xe trở lại IDLE.

## 18. Tai nạn ở giữa cạnh được xử lý thế nào?

JavaScript sao chép DoThi dùng riêng cho dispatch, chia cạnh tại vị trí tai nạn, tạo node ảo và gửi DoThi phụ qua WASM. DoThi gốc không bị thay đổi.

## 19. Vì sao cần 26 node/31 tuyến cho HCMUE?

10 node mốc giữ các vị trí nhận biết, 16 node thêm vào để thể hiện giao lộ thật. Chúng cho phép xe rẽ ở mọi ngã rẽ trong giả định mô hình.

## 20. Vì sao polyline không tự tạo giao lộ?

Polyline chỉ chứa điểm để vẽ đường cong. Kết nối thuật toán do endpoint node và adjacency quyết định. Hai đường cắt nhau trên hình nhưng không chia thành node chung thì không thể rẽ.

## 21. Nhà trên bản đồ có tham gia thuật toán không?

Không. Footprint nhà chỉ là hình minh họa dọc đường, không phải node hoặc edge.

## 22. Vì sao chia `.hpp` và `.cpp`?

`.hpp` khai báo kiểu và chữ ký hàm để file khác sử dụng. `.cpp` chứa phần triển khai. Điều này giảm phụ thuộc và tổ chức module rõ hơn.

## 23. Vai trò của CoreApi?

Là facade duy nhất giữa JS/CLI và các module C++. Nhận JSON, kiểm tra/đổi ID, gọi thuật toán và trả JSON.

## 24. Vai trò của WASM adapter?

Nạp module, tạo `CoreApi`, đóng gói JSON, gọi phương thức và chuyển danh sách node/edge C++ thành legs có geometry để renderer vẽ.

## 25. Vì sao không fallback sang JavaScript?

Để thuật toán chỉ có một nguồn tính toán là C++/WASM, tránh kết quả giữa hai implementation khác nhau.

## 26. Vì sao không bỏ hết kiểm tra dữ liệu?

Kiểm tra ở JSON/CoreApi và DoThi bảo vệ ranh giới dữ liệu, ID và adjacency. Điều có thể bỏ là kiểm tra lặp trong vòng lặp thuật toán sau khi invariant đã được bảo đảm.

## 27. Vì sao không dùng Floyd-Warshall?

Source hiện tại không có Floyd-Warshall. Ma trận mọi cặp được tạo bằng cách chạy Dijkstra từ mỗi node, dùng lại thuật toán đường đi ngắn nhất hiện có.

## 28. Tại sao không dùng Min-Cost Max-Flow?

Phạm vi đồ án chọn Greedy Dispatch một lượt để giữ thuật toán ngắn, dễ trình bày và mô phỏng. Vì vậy không tuyên bố tối ưu toàn cục.

## 29. Dữ liệu nào là dữ liệu gốc, dữ liệu nào chỉ để hiển thị?

Dinh/Canh, length/time và adjacency là dữ liệu thuật toán. Geometry polyline là hình dạng tuyến. Footprint nhà, nhãn và hoạt ảnh chỉ để hiển thị.

## 30. Nếu tăng số node lên 1.000 thì K-Center Exact thế nào?

Số tổ hợp sẽ lớn và vét cạn có thể không khả thi. Khi đó cần heuristic hoặc cách tối ưu khác. Nhưng đó là hướng mở rộng, không phải chức năng hiện tại.

# Phụ lục: chạy trên Windows

## Những chỗ khác nhau giữa hai hệ điều hành

| Việc | Ubuntu | Windows |
|---|---|---|
| Biên dịch C++ | `cmake -S . -B build` | Thêm `-G "MinGW Makefiles"` hoặc dùng Visual Studio |
| Cờ cảnh báo | `-Wall -Wextra -Wpedantic -Wshadow -Werror` | MSVC: `/W4 /WX /utf-8 /permissive-` (tự chọn trong `CMakeLists.txt`) |
| Chạy CLI | `./build/ambulance_cli` | `build\ambulance_cli.exe` |
| Emscripten | `source ~/emsdk/emsdk_env.sh` | `emsdk_env.bat` (CMD) hoặc `emsdk_env.ps1` (PowerShell) |
| Web server | `python3 -m http.server 8080 --directory web` | `python -m http.server 8080 --directory web` hoặc `powershell -ExecutionPolicy Bypass -File .\serve_web.ps1` |
| Test Dinh | `node tests/...mjs` | như Ubuntu |

## Lỗi thường gặp trên Windows

- **Tiếng Việt bị lỗi trong terminal** khi chạy test: chạy `chcp 65001` trước.
- **MSVC báo cảnh báo thành lỗi** khác với g++: `/W4` bắt một số cảnh báo g++ không bắt. Sửa theo
  thông báo, không tắt `/WX`.
- **`serve_web.ps1` bị chặn**: dùng đúng lệnh có `-ExecutionPolicy Bypass`.
- **`.wasm` bị phục vụ sai MIME** (một số server cũ trả `application/octet-stream`): Emscripten vẫn
  tự rơi về cách nạp không streaming, nhưng nên dùng `python -m http.server` (đã trả
  `application/wasm`).

# Checklist trước khi nộp

## 1. Mã nguồn C++

- [ ] C++17 build sạch.
- [ ] `make test` chạy thành công.
- [ ] CMake/CTest chạy thành công.
- [ ] `git diff --check` không báo whitespace lỗi.
- [ ] Không còn file/header bị thiếu hoặc file test lỗi thời.
- [ ] Không để thư mục build, binary tạm hoặc file log không cần thiết trong source nộp.

## 2. Thuật toán

- [ ] Giải thích được DoThi và danh sách kề.
- [ ] Giải thích được Dijkstra, cách chọn đỉnh nhỏ nhất bằng vòng `for`, `dist`, `daXet`, `dinhCha` và `THOI_GIAN_VO_CUNG`.
- [ ] Giải thích được `dijkstraTatCaCapDinh()` và khẳng định đây không phải Floyd-Warshall.
- [ ] Giải thích được công thức K-Center Exact và vì sao dùng vét cạn.
- [ ] Giải thích được Greedy Dispatch và giới hạn không tối ưu toàn cục.
- [ ] Giải thích được mỗi xe phục vụ một bệnh nhân trong một lượt.

## 3. Mạng HCMUE

- [ ] Dataset đúng `hcmue_schematic_connected_network.json`.
- [ ] 26 node và 31 tuyến.
- [ ] 10 điểm mốc và 16 nút giao bổ sung.
- [ ] Các ngã rẽ được biểu diễn bằng node chung.
- [ ] Mọi cạnh vô hướng, đi được hai chiều.
- [ ] Không còn đường chéo face chord giả làm đường giao thông.
- [ ] Nhà chỉ là footprint minh họa dọc hai bên đường.
- [ ] Giữ attribution OpenStreetMap/ODbL khi phân phối dataset.

## 4. Điều phối

- [ ] Mở Web không có tai nạn mẫu.
- [ ] Tổng số bệnh nhân không vượt tổng số xe.
- [ ] Tai nạn ở node chạy được.
- [ ] Tai nạn trên cạnh tạo node ảo trong dispatch graph.
- [ ] Xe xuất phát từ trạm gốc.
- [ ] Xe đến hiện trường, nhận một bệnh nhân và quay về đúng trạm gốc.
- [ ] Chỉ khi về trạm mới tăng rescuedCount.
- [ ] Reset đưa xe về IDLE và available trở lại capacity.

## 5. Web UI

- [ ] HCMUE ở chế độ read-only đối với node/cạnh.
- [ ] Có thể đặt trạm và tai nạn.
- [ ] Không có toast/banner nổi.
- [ ] Bảng trạm không tràn nút ở kích thước màn hình dùng demo.
- [ ] Dark/light theme dễ đọc.
- [ ] Không có lỗi Console khi nạp JSON/WASM.

## 6. Tài liệu và báo cáo

- [ ] PDF và MD cùng phiên bản source cuối.
- [ ] Các số node/cạnh, test và tên file chính xác.
- [ ] Không mô tả Floyd-Warshall, Euler, K-Median hoặc Min-Cost Max-Flow như chức năng đang có.
- [ ] Không mô tả lỗi/thông báo đã bị loại bỏ.
- [ ] Ghi đúng giới hạn: demo một lượt, mỗi xe một bệnh nhân, mô hình đường hai chiều.
- [ ] Nếu WASM chưa build mới bằng Emscripten, ghi rõ thay vì khẳng định đã build.

## 7. Kịch bản demo 5 phút

1. **Giới thiệu bản đồ:** nạp HCMUE, giải thích 10 mốc và 16 node giao lộ, giả định hai chiều/rẽ tự do.
2. **Giới thiệu đặt trạm:** chọn k hoặc đặt trạm, giải thích K-Center Exact và `maxTimeMin`.
3. **Tạo tai nạn:** đặt một tai nạn tại node hoặc giữa cạnh; không vượt tổng số xe.
4. **Xuất kích:** giải thích Greedy chọn các cặp trạm-hiện trường gần nhất trước.
5. **Theo dõi xe:** chỉ rõ xe về bệnh viện gốc; rescuedCount tăng khi xe hoàn tất chặng về.
6. **Nêu giới hạn:** Greedy heuristic, một xe một người một lượt; mạng giả định hai chiều và không có traffic/đèn đỏ.

## 8. Câu kết khi bảo vệ

> Đồ án mô hình hóa mạng đường HCMUE thành đồ thị vô hướng có trọng số thời gian. Em sử dụng Dijkstra để tìm đường, K-Center Exact để chọn vị trí trạm và Greedy Dispatch để phân công xe trong một lượt mô phỏng. C++ đảm nhiệm thuật toán; JavaScript hiển thị mạng đường, quản lý thao tác và mô phỏng xe đi đến hiện trường rồi quay về trạm ban đầu. Mô hình giả định xe cứu thương được ưu tiên và có thể di chuyển hai chiều, rẽ tự do tại các nút giao đã biểu diễn.
