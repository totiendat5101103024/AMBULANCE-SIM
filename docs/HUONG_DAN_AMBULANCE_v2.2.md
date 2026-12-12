---
title: "Hướng dẫn tự code lại: Quy hoạch vị trí trạm cấp cứu"
subtitle: "Đồ án Lý thuyết đồ thị và ứng dụng — C++17, WebAssembly & JavaScript (AMBULANCE-SIM LITE · WASM)"
date: "Bản 2.2 — ngày 12/12/2026 (C++ dùng int cho ID/chỉ số; xe đưa bệnh nhân về bệnh viện gốc; bỏ ngăn thiết lập nâng cao)"
toc-title: "Mục lục"
---

\newpage

# Giới thiệu và cách dùng tài liệu

> **Phạm vi cập nhật v2.2.** Giữ nguyên lộ trình học và cấu trúc chương của v2.1, chỉ cập nhật
> source C++ theo quy ước `int`, cập nhật vòng đời xe quay về đúng trạm/bệnh viện gốc, thêm test
> `test_vehicle_return.mjs` và loại bỏ ngăn “Tùy chọn nâng cao” khỏi giao diện Web.

Trong bản v2.2, mỗi xe có `homeStationNodeId` và luôn quay về đúng bệnh viện/trạm đó sau khi
nhận bệnh nhân. Vì đồ thị là vô hướng, tuyến về được tạo bằng cách đảo tuyến đi (đảo thứ tự đỉnh,
cạnh, hình học và các chặng). UI bỏ hẳn khung “Tùy chọn nâng cao”; các chức năng cốt lõi vẫn nằm
trong ba bước chính và nút nạp dữ liệu mẫu trên thanh công cụ nổi.

> **Đọc trước khi gõ.** Bản này thay thế hoàn toàn bản 1.0. Mã nguồn đã được refactor thành
> bản **Lite · WASM**: lõi C++17 (`include/ambulance/`, `src/`) chỉ giữ **ba thuật toán chính**
> — Dijkstra, K-Center Exact (vét cạn) và Greedy Dispatch một lượt — và được **biên dịch sang
> WebAssembly**. Trang Web gọi đúng ba thuật toán đó qua một adapter duy nhất
> (`web/js/adapters/ambulance_wasm.js`), **không có bản JavaScript dự phòng**. Phần JavaScript còn
> lại chỉ làm việc “trình bày”: vẽ, chỉnh sửa đồ thị phẳng, tạo đỉnh ảo cho tai nạn giữa đường và
> chạy hoạt ảnh. Mọi đoạn mã trong tài liệu được **trích nguyên văn tự động** từ mã nguồn (trừ
> emoji, xem ghi chú ở Phần B).

Tài liệu này hướng dẫn tự gõ lại toàn bộ đồ án **“Ứng dụng lý thuyết đồ thị trong quy hoạch
vị trí trạm cấp cứu”**: từ đề bài, các quyết định thiết kế, từng file mã nguồn, đến những
đoạn code khó, bộ test và câu hỏi vấn đáp. Mục tiêu không phải chép cho xong, mà là hiểu
đủ sâu để tự sửa, tự mở rộng và bảo vệ được trước giảng viên — nhất là những câu hỏi về
**lý thuyết đồ thị** nằm phía sau mỗi dòng code.

## Những gì đã thay đổi so với bản 1.0 (cập nhật hướng dẫn 2.2)

Nếu bạn đã đọc bản cũ, đây là danh sách phải nhớ trước tiên:

| Chủ đề | Bản 1.0 (code cũ) | Bản 2.2 (code hiện tại) |
|---|---|---|
| Xử lý lỗi C++ | `throw GraphError` | Hàm trả `bool`, lỗi ghi vào `std::string& errorMessage` |
| Facade | `Engine` (23 hàm, trả JSON) | `CoreApi` (7 hàm, nhận/trả chuỗi JSON) |
| Đọc JSON | Không có | `json_reader.hpp/.cpp` — parser tự viết, kiểm tra cú pháp đầy đủ |
| Web chạy thuật toán | Bản JS riêng (`shortest_path.js`, `station_placement.js`…) | Gọi **C++ qua WASM**; các file JS thuật toán đã bị xóa |
| Đặt trạm | K-Center/K-Median, vét cạn hoặc Gonzalez + swap | **Chỉ K-Center Exact** (vét cạn), không heuristic, không K-Median |
| Điều phối | Greedy, Min-Cost Max-Flow, nhiều đợt, hồi trạm hai chặng | **Greedy một lượt**; xe đi từ trạm gốc tới hiện trường, tiếp nhận bệnh nhân rồi quay về đúng bệnh viện/trạm gốc; không tự tạo đợt 2 |
| Tai nạn | Chỉ tại đỉnh | Tại đỉnh **hoặc giữa thân đường** (đỉnh ảo `ACC-k` trên đồ thị phụ) |
| Test C++ | 5 bộ, 16 test case | 5 bộ, **40 test case, 303 phép kiểm tra** |
| Test Node | 2 file | 8 file `.mjs` |
| Cách viết C++ để dễ tự học | Nhiều cách viết ngắn/gọn hơn | `tuple` đổi thành `DispatchPair`; lambda đơn giản đổi thành hàm/vòng lặp; bỏ `std::move`; tách biến khỏi `if` initializer; dùng `int` cho ID/chỉ số/đếm; bỏ cast chỉ dùng để đổi chỉ số |

## Lộ trình gõ lại

Chương trình hoàn chỉnh nằm trong thư mục `Đồ_án_cuối_kì_FINAL/`. Tài liệu đi theo đúng thứ
tự bạn nên gõ:

| Bước | Nội dung | File |
|--|-----------|----------|
| 1 | Ba cấp đường, tỉ lệ bản đồ, công thức $t = s/v$ | `road_type.hpp/.cpp` |
| 2 | Hình học phẳng: tích có hướng, giao điểm đoạn thẳng | `geometry.hpp/.cpp` |
| 3 | Đồ thị vô hướng bằng danh sách kề, API `bool` + bộ test tự viết | `graph.hpp/.cpp`, `tests/test_framework.hpp`, `tests/graph_test_helpers.hpp` |
| 4 | Chèn cạnh phẳng: tự tách giao lộ, gộp 12 px, ngã ba 10 px | `planar_insert.hpp/.cpp` |
| 5 | Dijkstra, Floyd–Warshall, liên thông, công thức Euler | `shortest_path.hpp/.cpp` |
| 6 | K-Center Exact, quản lý trạm | `station_placement.*`, `stations.*` |
| 7 | Greedy Dispatch một lượt, commit nguyên tử | `dispatch.hpp/.cpp` |
| 8 | JSON (ghi + đọc), facade `CoreApi`, CLI, cầu WASM | `json_writer.*`, `json_reader.*`, `core_api.*`, `apps/`, `bindings/` |
| 9 | Bản JS: hình học và đồ thị phẳng để chỉnh sửa | `web/js/core/geometry.js`, `planar_insert.js` |
| 10 | Adapter WASM: gọi C++ và dựng tuyến vẽ được | `web/js/adapters/ambulance_wasm.js` |
| 11 | Thống kê đồ thị, tìm miền, đội xe và hoạt ảnh | `graph_stats.js`, `planar_faces.js`, `dispatch.js` |
| 12 | Trạng thái ứng dụng, đỉnh ảo tai nạn, hoàn tác | `web/js/state.js` |
| 13 | Camera và vẽ Canvas | `web/js/canvas/camera.js`, `renderer.js` |
| 14 | Khởi động, chuột, phím tắt, giao diện | `web/js/main.js`, `web/js/ui/*`, `web/index.html` |
| 15 | Build WebAssembly bằng Emscripten và deploy | `CMakeLists.txt` (khối `if(EMSCRIPTEN)`), `web/wasm/` |

> **Cách dùng hiệu quả.** Đừng đọc hết rồi mới gõ. Mỗi bước đọc xong thì mở một file trống,
> gõ lại, biên dịch ngay và làm đúng phần *Checkpoint* ở cuối bước. Khi checkpoint chưa đạt,
> đừng đi tiếp. Lõi C++ có test cho từng giai đoạn, nên sau bước 3, 4, 6, 7 và 8 bạn đều có
> một bộ test để biết mình gõ đúng hay sai.

## Bạn cần biết trước những gì?

- **C++17:** `struct`, `class`, `enum class`, `std::vector`, `std::map`, `std::set`, `std::queue`,
  `std::priority_queue`, `std::sort`, `template` và tham chiếu `T&` làm tham số ra. Trong bản code dễ học,
  các biến cần kiểm tra được khai báo trước `if` thông thường; bạn không cần học lambda hoặc `std::move`
  để đọc phần mã nguồn C++ hiện tại.
- **JavaScript hiện đại:** `class`, ES module (`import`/`export`, `import()` động), `Map`, `Set`,
  `async`/`await`, toán tử `??` và `?.`.
- **Lý thuyết đồ thị:** đồ thị vô hướng có trọng số, danh sách kề, bậc của đỉnh, thành phần
  liên thông, đường đi ngắn nhất, tâm đồ thị và bài toán K-Center, đồ thị phẳng và công thức Euler.
- **Công cụ:** `g++`/CMake trong terminal Ubuntu, Node.js để chạy test JS, một web server tĩnh;
  Emscripten nếu muốn tự build lại WASM (không bắt buộc vì artifact đã có sẵn trong `web/wasm/`).

Nếu còn yếu phần nào, cứ gõ theo tài liệu rồi quay lại mục “Những đoạn code khó” sẽ bù lại. Quy ước đầy đủ về các chỉnh sửa C++ dễ học nằm trong `docs/huong_dan/PHU_LUC_CODE_DE_HOC.md` của dự án.

## Kiến thức Lý thuyết đồ thị nằm ở đâu trong code?

Đây là bảng nên học thuộc trước khi bảo vệ: mỗi khái niệm của môn học ứng với một hàm cụ thể.

| Khái niệm | Lõi C++ | Web (JS) | Web có dùng C++ không? |
|--------------------|----------------------|----------------------|---------------------|
| Đồ thị vô hướng $G = (V, E)$, danh sách kề | `Graph` (`nodes_`, `edges_`, `adj_`) | `PlanarGraph` (`nodes`, `edges`, `adj`) | Có — `CoreApi::loadGraph` dựng lại `Graph` |
| Bậc đỉnh, đỉnh bậc lẻ | `getIncidentEdges(id, ...)` | `degree(id)` | Không |
| Đồ thị phẳng, phép nhúng phẳng | `insertRoadPlanar()` | `insertRoadPlanar()` | Không — Web chỉnh sửa bằng JS |
| Thành phần liên thông (BFS) | `analyzeGraph()` | `analyzeGraph()` (`graph_stats.js`) | Không |
| Công thức Euler $F = E - V + C + 1$ | `analyzeGraph()` | `analyzeGraph()` | Không |
| Bất đẳng thức phẳng $E \le 3V - 6$ | `satisfiesPlanarBound` | `satisfiesPlanarBound` | Không |
| Miền (face) của đồ thị phẳng | — | `extractClosedFaces()` (nửa cạnh) | Không |
| Đường đi ngắn nhất một nguồn (Dijkstra) | `dijkstra()` | — | **Có** — `CoreApi::shortestPath` |
| Ma trận khoảng cách mọi cặp | `allPairsDijkstra()`, `floydWarshall()` | — | **Có** — `CoreApi::distanceMatrix` |
| Tâm đồ thị, độ lệch tâm | `placeStationsExact(g, 1, ...)` | — | **Có** |
| Bài toán K-Center (minimax) | `placeStationsExact()` | — | **Có** — `CoreApi::placeStationsExact` |
| Phân vùng phục vụ (Voronoi trên đồ thị) | `ExactPlacementResult::assignments` | `_drawVoronoiHalos()` | **Có** (C++ tính, JS tô màu) |
| Phân công xe – nạn nhân (tham lam) | `planDispatch()` | `applyDispatchPlan()` chỉ áp kết quả | **Có** — `CoreApi::runGreedyDispatch` |
| Chia cạnh tại một điểm (đỉnh ảo) | `Graph::splitEdgeAt()` | `PlanarGraph.splitEdgeAtFraction()` | Không — JS tạo đồ thị phụ rồi gửi cho C++ |

## Trạng thái thật của dự án

Khi bảo vệ, nói đúng hiện trạng quan trọng hơn nói cho hay. Đây là năm điểm cần nhớ (mục
“Rà soát” có danh sách đầy đủ):

1. **Lõi C++ biên dịch sạch** với `-Wall -Wextra -Wpedantic -Wshadow -Werror`, 5 bộ test cho
   **40/40 test case PASS, 303 phép kiểm tra**. 8 test Node (`tests/*.mjs`) đều PASS; các test
   tương thích WASM dùng artifact `web/wasm/ambulance.wasm` đang được đóng gói. Môi trường tạo ZIP
   không có Emscripten nên artifact WASM được giữ nguyên từ bản trước; cần build lại WASM bằng
   Emscripten sau khi có môi trường phù hợp.
2. **Web gọi C++ qua WebAssembly** cho Dijkstra, ma trận khoảng cách, K-Center Exact và Greedy
   Dispatch. Không có fallback JS: WASM nạp lỗi thì các nút đặt trạm/điều phối báo lỗi rõ. Source
   C++ đã đổi kiểu chỉ số nội bộ sang `int`, nhưng JSON contract/entry points không đổi.
3. **Một số phần lõi C++ có test nhưng Web không dùng**: `insertRoadPlanar`, `analyzeGraph`,
   `floydWarshall` không được `CoreApi` xuất ra; Web chỉnh sửa đồ thị phẳng và tính Euler bằng
   bản JS. Hai bản chèn phẳng **không giống nhau 1–1** (sai số, chia quãng đường, kiểm tra chồng
   lấn).
4. **Bản Lite cố ý bỏ** K-Median, Gonzalez, Min-Cost Max-Flow và tự động điều phối nhiều đợt.
   Mỗi xe được C++ phân công một bệnh nhân trong một lượt: đi từ bệnh viện/trạm gốc tới hiện trường;
   sau khi tiếp nhận bệnh nhân, Web cho xe quay về đúng bệnh viện/trạm gốc đó. Chỉ khi xe về tới nơi
   mới tăng số bệnh nhân đã cứu và đưa xe về trạng thái `IDLE`. Nếu còn người chờ, người dùng có thể
   chạy một lượt điều phối mới sau khi xe trở về; hệ thống không tự tạo đợt tiếp theo.
5. **Tài liệu cũ đã được tách khỏi hướng dẫn hiện hành**: `README.md` hiện chỉ liên kết tới các
   tài liệu đang có; `Makefile` đã đổi target API thành `test_core_api`; đầu file
   `HUONG_DAN_SU_DUNG.md` có ghi chú dẫn tới hướng dẫn v2.2 vì phần thân của nó vẫn là tài liệu
   tham khảo từ phiên bản cũ. Đề gốc đặt vận tốc 47,5 / 67,5 / 90 km/h; code hiện tại dùng
   30 / 50 / 80 km/h.

# Đề bài, ràng buộc và quyết định thiết kế

## Tóm tắt đề bài

Xây dựng ứng dụng mô phỏng mạng lưới giao thông trên mặt phẳng, dùng lý thuyết đồ thị để
**quy hoạch vị trí trạm cấp cứu** và **điều phối xe cứu thương**. Đề chia thành bốn nhóm chức
năng và năm giai đoạn (phase), mỗi giai đoạn phải có test chạy qua trước khi sang giai đoạn sau.

- **Đỉnh và giao cắt hình học.** Bấm lên bản đồ để thêm điểm, nhãn tự sinh A, B, C…; xóa điểm
  thì xóa luôn các cạnh liên thuộc. Khi nối đoạn $AB$ cắt một đoạn $CD$ có sẵn tại điểm $I$
  (không trùng đầu mút, sai số $\varepsilon = 10^{-6}$), phải tự tạo đỉnh giao lộ $I$ và tách
  thành 4 cạnh $AI, IB, CI, ID$, giữ loại đường, chia lại quãng đường theo tỉ lệ độ dài.
- **Cạnh, loại đường và trọng số thời gian.** Mỗi cạnh thuộc một trong ba loại đường; người
  dùng nhập quãng đường $s$ (km), chương trình tính thời gian $t = s / v_{tb}$ và mọi thuật toán
  đường đi chạy trên trọng số $t$.
- **Đặt trạm và đội xe.** Tìm vị trí đặt $k$ trạm tối ưu theo *tâm đồ thị / K-Center* (cực tiểu
  hóa thời gian phản ứng xa nhất); mỗi trạm có từ 1 đến 2 xe.
- **Tai nạn và điều phối đa trạm.** Mỗi điểm tai nạn có $N$ nạn nhân; **1 xe chở đúng 1 nạn
  nhân**; huy động $N$ xe gần nhất theo Dijkstra, trạm gần nhất hết xe thì lấy thêm ở trạm
  gần thứ hai, thứ ba…; thiếu xe thì báo cờ cảnh báo. Web phải có hoạt ảnh xe chạy và bảng log.

Năm giai đoạn: (1) đồ thị lõi, (2) giao cắt hình học, (3) Dijkstra và đặt trạm, (4) điều phối
đa trạm, (5) đóng gói thành Web.

## Bảng đối chiếu yêu cầu và nơi cài đặt

| Yêu cầu | Lõi C++ | Web | Cách kiểm tra |
|------------------|--------------------|--------------------|---------------------------|
| Thêm điểm, nhãn A, B… bỏ chữ I | `Graph::addNode()`, `nextAutoLabel()` | `PlanarGraph.addNode()` | Test `auto_label_A_to_Z_then_AA` |
| Xóa điểm không để cạnh mồ côi | `Graph::removeNode()` | `AppState.deleteNodeById()` | Test `remove_node_removes_all_incident_edges` |
| Lỗi nhập liệu không làm hỏng đồ thị | API `bool` + bản sao làm việc | `pushUndo()` + `undoStack.pop()` | Test `move_node_returns_false_and_keeps_old_position_when_invalid` |
| $t = s / v$ cho 3 loại đường | `travelTimeHours()`, `travelTimeMinutes()` | `travelTimeMinutes()` | Test `time_formula_three_road_types` |
| Tự tách giao điểm chữ X | `insertRoadPlanar()` | `insertRoadPlanar()` (JS) | Test `x_crossing_creates_one_intersection_and_four_edges` |
| Gộp giao điểm gần nhau (12 px) | `insertRoadPlanar()` | `insertRoadPlanar()` (JS) | Test `merge_radius_12px_clusters_nearby_intersections` |
| Bấm gần cạnh tạo ngã ba (10 px) | `addNodeWithSnap()` | `addNodeWithSnap()` (JS) | Test `t_junction_snap_within_10px_splits_edge` |
| Dijkstra theo thời gian | `dijkstra()` | qua WASM | Test so với Floyd–Warshall trên 100 đồ thị |
| Công thức Euler | `analyzeGraph()` | `graph_stats.js` | Test `euler_formula_checks_planar_components_and_faces` |
| Đặt $k$ trạm K-Center tối ưu | `placeStationsExact()` | qua WASM | Test `k_center_exact_matches_bruteforce_objective` |
| 1–2 xe mỗi trạm | `StationRegistry::validateVehicles` | `setStationCapacity()` kẹp về $[1, 2]$ | Payload `capacity: 9` → lỗi |
| 1 xe = 1 nạn nhân, chi viện liên trạm | `allocateGreedy()` | `applyDispatchPlan()` | Test `greedy_single_shot_assigns_nearest_pairs_then_shortage` |
| Cờ thiếu xe | `DispatchPlan::shortage` | Log “còn N người chưa có xe” | 4 xe, 5 nạn nhân |
| Tối đa 5 nạn nhân đang chờ | `MAX_VICTIMS_PER_ACCIDENT` (mỗi điểm) | `MAX_ACTIVE_PATIENTS_PER_BATCH` (toàn bản đồ) | Bấm công cụ Tai nạn 6 lần |
| Hoạt ảnh xe chạy, bảng log | — | `sampleRoutePosition()`, `renderer.js` | Quan sát trên Web |

## Các quyết định thiết kế quan trọng

**Đồ thị vô hướng.** Mọi cạnh là đường hai chiều: xe cứu thương được ưu tiên, và bản đồ OSM
cũng được giả định hai chiều (`directionModel` trong dữ liệu HCMUE). Đồ thị vô hướng giúp khoảng
cách đối xứng $d(u, v) = d(v, u)$ — nhờ đó điều phối chỉ cần chạy Dijkstra **từ điểm tai nạn**
một lần rồi đọc khoảng cách tới mọi trạm.

**Ba cấp đường 30 / 50 / 80 km/h — lệch so với đề gốc.** Đề gốc đặt dải vận tốc
$[40, 55]$, $[60, 75]$, $[80, 100]$ km/h với giá trị mặc định 47,5 / 67,5 / 90. Code dùng
**Đường nhánh 30 km/h** (dải 20–40), **Đường chính 50 km/h** (dải 40–65), **Cao tốc 80 km/h**
(dải 70–100), gần với tốc độ đô thị Việt Nam hơn. Mã số 0 / 1 / 2 giống nhau ở C++ và JS; trong
JSON gửi qua WASM, loại đường được gửi bằng **chuỗi** (`"local"`, `"main"`, `"highway"`).

**Tỉ lệ bản đồ và đơn vị thời gian.** Trên Canvas, **60 px = 1 km** (`PX_PER_KM = 60`). Khi
người dùng không nhập quãng đường, $s$ được tính từ độ dài hình học của đoạn thẳng. Bên trong
lõi C++, Dijkstra cộng `timeH` (giờ); **mọi số trả qua `CoreApi` đều đã đổi sang phút**
(`timeMin`, `maxTimeMin`, `unit: "min"`). Bản JS lưu cả `timeH` lẫn `timeMin`.

**Lỗi được trả bằng `bool`, không dùng ngoại lệ.** Mọi hàm có thể thất bại có dạng
`bool f(..., Result& result, std::string& errorMessage)`. Lý do: biên dịch WebAssembly không cần
bật hỗ trợ exception (nhỏ và nhanh hơn), test viết thẳng `CHECK(!f(...))`, và người đọc thấy
ngay hàm nào có thể thất bại chỉ nhờ chữ ký. Đổi lại, code dài hơn vì phải kiểm tra từng lời gọi.

**Thao tác nhiều bước làm trên bản sao.** `removeNode`, `addNodeWithSnap`, `insertRoadPlanar`
và `commitDispatch` đều sao chép đối tượng (`Graph workingGraph = graph;`), sửa bản sao, chỉ khi
mọi bước thành công mới gán ngược lại. Kết quả: thao tác **nguyên tử** — hoặc thành công trọn
vẹn, hoặc đồ thị không đổi.

**Đồ thị phẳng được giữ bằng cách tự tách giao điểm.** Mỗi lần nối đường mới, chương trình dò
mọi cạnh cũ; chỗ nào cắt nhau thì tạo đỉnh giao lộ `I1`, `I2`… và tách cạnh. Hai giao điểm
cách nhau không quá **12 px** (`MERGE_RADIUS`) được gộp làm một. Bấm cách thân một cạnh không
quá **10 px** (`TJUNC_RADIUS`) thì tạo ngã ba ngay trên cạnh. Nhãn tự động bỏ qua chữ `I`.

**Đặt trạm: chỉ K-Center Exact.** K-Center (minimax) trả lời đúng câu hỏi của bài toán cấp
cứu: *nơi xa nhất phải chờ bao lâu?* Với $k = 1$ nó chính là **tâm đồ thị**. Bản Lite luôn
**vét cạn** mọi tổ hợp $\binom{n}{k}$ nên kết quả luôn là tối ưu (`exact: true`); không còn
ngưỡng chuyển sang heuristic. Đồ thị không liên thông mà $k$ không đủ phủ mọi thành phần thì
**từ chối** thay vì trả vô cực.

**Điều phối: Greedy một lượt.** Sắp mọi cặp (trạm, điểm tai nạn) theo thời gian tăng dần rồi
phân xe; mỗi xe dùng tối đa một lần. Với một điểm tai nạn, cách này lấy đúng $N$ xe gần nhất —
tối ưu. Với nhiều điểm thì không chắc tối ưu tổng thời gian (phản ví dụ ở mục code khó). Code
cố ý không tuyên bố tối ưu toàn cục.

**Tai nạn giữa đường bằng đỉnh ảo.** Người dùng (hoặc nút Random) có thể đặt tai nạn trên thân
một cạnh. JS **không sửa đồ thị gốc** mà dựng một **đồ thị phụ** (`dispatchGraph`), chia cạnh
tại vị trí tai nạn thành hai cạnh mới quanh một đỉnh ảo `ACC-k`, rồi gửi đồ thị phụ cho C++. Nhờ
vậy Dijkstra và Greedy không cần biết gì về “điểm giữa cạnh”.

**Lõi C++ không biết gì về Web.** `CoreApi` là một *facade*: mỗi hàm public nhận số nguyên hoặc
chuỗi JSON và trả một chuỗi JSON. Lõi không include thư viện giao diện nào, nên test được bằng
CTest và biên dịch sang WebAssembly mà không sửa.

**Bản đồ nền khác đồ thị thuật toán.** Bộ dữ liệu HCMUE có 1.146 đoạn đường OSM để vẽ nền, nhưng
chỉ **10 giao lộ và 18 cạnh** tham gia thuật toán. Mạng OSM được nạp ở chế độ **chỉ xem**: vẫn
đặt trạm, đặt tai nạn, chạy điều phối được, nhưng không thêm/xóa đỉnh.

## Kiến trúc module

```text
        LÕI C++ (namespace amb)                     WEB (ES module, chạy trong trình duyệt)
 +----------------------------------+       +------------------------------------------+
 | CoreApi (facade, JSON in/out)    |       | main.js  AmbulanceSimApp                 |
 |   |-- JsonReader / JsonWriter    |       |   |-- state.js  AppState (undo, đỉnh ảo) |
 |   |-- Graph (+ planar_insert)    |       |   |-- canvas/camera.js, renderer.js      |
 |   |-- shortest_path              |       |   |-- ui/toolbar.js, ui/panels.js        |
 |   |-- station_placement (exact)  |       |   |-- core/ geometry, planar_insert,     |
 |   |-- StationRegistry            |       |   |         planar_faces, graph_stats,   |
 |   '-- dispatch (greedy)          |       |   |         dispatch (chỉ trình bày)     |
 +----------------+-----------------+       |   '-- adapters/ambulance_wasm.js ---+    |
                  |                         +-------------------------------------|----+
   bindings/wasm_bindings.cpp (Embind)                                            |
                  |                                                               |
       emcmake + cmake --build  ----->  web/wasm/ambulance.js + ambulance.wasm <--+
                  |
   apps/ambulance_cli.cpp (demo, xuất JSON)      tests/test_*.cpp (CTest)
                                                 tests/*.mjs (Node, gọi WASM thật)
```

Chiều phụ thuộc giữa các file C++ đi một chiều, từ dưới lên:

```text
road_type  <-  geometry  <-  graph  <-  planar_insert
                               ^
                               +--  shortest_path  <-  station_placement
                               +--  stations  <-  dispatch (dùng cả shortest_path)
json_writer + json_reader + tất cả ở trên  <-  core_api  <-  cli / tests / wasm_bindings
```

## Trách nhiệm từng module

| Module | Trách nhiệm | Không nên làm |
|---|---|---|
| `road_type` | Ba cấp đường, dải vận tốc, đổi px → km, $t = s/v$ | Không biết đồ thị |
| `geometry` | Điểm, tích vô hướng/có hướng, chiếu vuông góc, giao đoạn thẳng | Không biết cạnh, đỉnh |
| `graph` | Lưu đỉnh/cạnh/danh sách kề, thêm/xóa, kiểm tra bất biến | Không tự dò giao cắt |
| `planar_insert` | Chèn cạnh giữ đồ thị phẳng, bắt dính, tách cạnh | Không tìm đường |
| `shortest_path` | Dijkstra, ma trận khoảng cách, Floyd–Warshall, Euler | Không biết trạm, xe |
| `station_placement` | Chọn $k$ đỉnh làm trạm theo K-Center Exact, gán vùng phục vụ | Không lưu trạng thái trạm |
| `stations` | Danh sách trạm, số xe biên chế/sẵn sàng | Không tìm vị trí trạm |
| `dispatch` | Phân xe cho nạn nhân (greedy), commit nguyên tử | Không vẽ, không ghi JSON |
| `json_writer` / `json_reader` | Ghi/đọc JSON hợp lệ | Không biết nghiệp vụ |
| `core_api` | Facade: đọc payload, đổi id, gọi đúng module, trả JSON | Không tự cài thuật toán |
| `ambulance_wasm.js` | Nạp WASM, gửi đồ thị, đổi kết quả C++ sang cấu trúc vẽ | Không tự tính đường đi |
| `state.js` | Trạng thái Web, undo, đỉnh ảo, ràng buộc nghiệp vụ | Không vẽ, không chạy Dijkstra |
| `dispatch.js` | Đội xe, nội suy vị trí, đếm nạn nhân đã cứu | Không phân công lại |
| `renderer.js` | Vẽ mọi lớp lên Canvas | Không sửa trạng thái |
| `main.js` | Vòng lặp khung hình, chuột, bàn phím, khởi động WASM | Không chứa thuật toán |

Cách chia này giúp mỗi module chỉ có một lý do để thay đổi. Muốn đổi vận tốc đường, chỉ sửa
`speedRange()` (C++) và `ROAD_TYPES` (JS); muốn đổi luật phân xe, chỉ sửa `allocateGreedy()`.

## Vì sao biểu diễn bằng danh sách kề?

Đồ thị giao thông là **đồ thị thưa**: đồ thị phẳng có $E \le 3V - 6$, nên $E = O(V)$. Ma trận
kề tốn $O(V^2)$ bộ nhớ, phần lớn là ô trống; danh sách kề chỉ tốn $O(V + E)$ và Dijkstra duyệt
láng giềng đúng bằng bậc của đỉnh.

Lõi C++ dùng ba bảng:

- `std::map<int, Node> nodes_` — tra đỉnh theo id, duyệt theo id tăng dần (ổn định khi in).
- `std::map<int, Edge> edges_` — mỗi cạnh lưu `u`, `v`, loại đường, `lengthKm`, `timeH`, `timeMin`.
- `std::map<int, std::set<int>> adj_` — với mỗi đỉnh, **tập id cạnh** liên thuộc.

Danh sách kề lưu **id cạnh**, không lưu id đỉnh kề. Nhờ vậy khi duyệt từ đỉnh $u$ ta lấy được
ngay trọng số của cạnh, và `Edge::other(u)` cho đỉnh ở đầu kia. Id đỉnh và id cạnh **không bao
giờ dùng lại** sau khi xóa (`nextNodeId_`, `nextEdgeId_` chỉ tăng). Vì id do lõi tự cấp, khi Web
gửi đồ thị có id riêng, `CoreApi` phải giữ hai bảng ánh xạ id payload ↔ id nội bộ (mục 8.4).

# Cấu trúc thư mục và biên dịch

## Cây thư mục

```text
Đồ_án_cuối_kì_FINAL/
├── CMakeLists.txt            (build chính: thư viện lõi + CLI + 5 test; khối WASM riêng)
├── Makefile                  (build dự phòng: make test, make demo, make clean)
├── README.md, HUONG_DAN_SU_DUNG.md, serve_web.ps1
├── include/ambulance/        (11 header của lõi C++)
│   ├── road_type.hpp  geometry.hpp  graph.hpp  planar_insert.hpp
│   ├── shortest_path.hpp  station_placement.hpp  stations.hpp  dispatch.hpp
│   └── json_writer.hpp  json_reader.hpp  core_api.hpp
├── src/                      (11 file cài đặt tương ứng)
├── apps/ambulance_cli.cpp    (chương trình dòng lệnh, gọi CoreApi)
├── bindings/wasm_bindings.cpp (Embind: CoreApi -> JavaScript)
├── tests/
│   ├── test_framework.hpp, graph_test_helpers.hpp
│   ├── test_phase1_graph.cpp ... test_phase4_dispatch.cpp, test_core_api.cpp
│   └── test_*.mjs            (8 test Node: tai nạn ngẫu nhiên, khóa Demo, race, HCMUE, giao diện)
├── docs/
│   ├── audit/VERCEL_WASM_ROOT_CAUSE_AUDIT.md
│   └── huong_dan/            (tài liệu này + bản cũ trong ban_cu/)
└── web/
    ├── index.html            (nạp js/main.js)
    ├── css/styles.css, light-map-theme.css, dark-theme.css
    ├── style.css             (không được index.html nạp)
    ├── data/hcmue_500m_10nodes.json
    ├── wasm/ambulance.js, ambulance.wasm   (artifact Emscripten — ĐANG ĐƯỢC DÙNG)
    └── js/
        ├── main.js  state.js
        ├── adapters/ambulance_wasm.js
        ├── core/  geometry.js  planar_insert.js  planar_faces.js  graph_stats.js  dispatch.js
        ├── canvas/  camera.js  renderer.js  bg_image.js
        └── ui/  toolbar.js  panels.js
```

Quy mô: lõi C++ khoảng 3.300 dòng `.cpp` (riêng `core_api.cpp` và `json_reader.cpp` chiếm gần
1.000 dòng) và 650 dòng header; test C++ khoảng 1.100 dòng; phần `core/` + adapter JS khoảng
2.000 dòng; phần giao diện JS (main, state, canvas, ui) khoảng 5.200 dòng.

## Biên dịch lõi C++ bằng CMake

```cmake
cmake_minimum_required(VERSION 3.16)
project(AmbulanceDispatchSim LANGUAGES CXX)

set(CMAKE_CXX_STANDARD 17)
set(CMAKE_CXX_STANDARD_REQUIRED ON)
set(CMAKE_CXX_EXTENSIONS OFF)
set(CMAKE_EXPORT_COMPILE_COMMANDS ON)  # cho IntelliSense / clangd

if(NOT CMAKE_BUILD_TYPE AND NOT CMAKE_CONFIGURATION_TYPES)
  set(CMAKE_BUILD_TYPE Debug CACHE STRING "Build type" FORCE)
endif()

# ---------------- Lõi C++ (không phụ thuộc Web) ----------------
add_library(ambulance_core STATIC
  src/road_type.cpp
  src/geometry.cpp
  src/graph.cpp
  src/planar_insert.cpp
  src/shortest_path.cpp
  src/station_placement.cpp
  src/stations.cpp
  src/dispatch.cpp
  src/json_writer.cpp
  src/json_reader.cpp
  src/core_api.cpp
)
target_include_directories(ambulance_core PUBLIC ${CMAKE_CURRENT_SOURCE_DIR}/include)

# Luật dự án: 0 warning (cảnh báo = lỗi)
if(MSVC)
  target_compile_options(ambulance_core PUBLIC /W4 /WX /utf-8 /permissive-)
else()
  target_compile_options(ambulance_core PUBLIC -Wall -Wextra -Wpedantic -Wshadow -Werror)
endif()
```

Phần còn lại của file:

```cmake
# ---------------- Bản WebAssembly (chỉ khi build bằng emcmake) ----------------
if(EMSCRIPTEN)
  add_executable(ambulance_wasm bindings/wasm_bindings.cpp)
  target_link_libraries(ambulance_wasm PRIVATE ambulance_core)
  target_link_options(ambulance_wasm PRIVATE
    -lembind
    -sMODULARIZE=1
    -sEXPORT_ES6=1
    -sEXPORT_NAME=createAmbulanceModule
    -sALLOW_MEMORY_GROWTH=1
    -sENVIRONMENT=web,worker,node)
  set_target_properties(ambulance_wasm PROPERTIES
    OUTPUT_NAME "ambulance"
    SUFFIX ".js"
    RUNTIME_OUTPUT_DIRECTORY ${CMAKE_CURRENT_SOURCE_DIR}/web/wasm)
  return()  # không build test/CLI khi dùng Emscripten
endif()

# ---------------- Chương trình dòng lệnh ----------------
add_executable(ambulance_cli apps/ambulance_cli.cpp)
target_link_libraries(ambulance_cli PRIVATE ambulance_core)

# ---------------- Test gate từng phase ----------------
enable_testing()
set(AMB_TESTS
  test_phase1_graph
  test_phase2_intersection
  test_phase3_paths_stations
  test_phase4_dispatch
  test_core_api
)
foreach(t IN LISTS AMB_TESTS)
  add_executable(${t} tests/${t}.cpp)
  target_link_libraries(${t} PRIVATE ambulance_core)
  add_test(NAME ${t} COMMAND ${t})
endforeach()
```

Năm điểm cần hiểu:

1. `add_library(ambulance_core STATIC ...)` gom 11 file `.cpp` thành **một thư viện tĩnh**.
   CLI, 5 test và bản WASM chỉ liên kết với thư viện này.
2. `target_compile_options(... PUBLIC -Werror ...)`: **cảnh báo là lỗi**. Chữ `PUBLIC` làm cờ
   này lan sang mọi target liên kết với `ambulance_core`, kể cả test.
3. `-Wshadow` bắt lỗi biến cục bộ trùng tên biến bên ngoài — lý do code đặt tên kiểu `tf_a`,
   `tf_e` trong macro test.
4. Khối `if(EMSCRIPTEN)` chỉ chạy khi cấu hình bằng `emcmake`: dựng `ambulance_wasm` từ
   `bindings/wasm_bindings.cpp`, ghi thẳng ra `web/wasm/ambulance.js` (+ `.wasm`), rồi `return()`
   để **không** build CLI và test (chúng cần `main` native).
5. `foreach(t IN LISTS AMB_TESTS)` tạo 5 file chạy test và đăng ký với CTest.

Lệnh sử dụng (Ubuntu):

```bash
cmake -S . -B build                        # cấu hình (một lần)
cmake --build build -j4                    # biên dịch
ctest --test-dir build --output-on-failure # chạy 5 bộ test
./build/ambulance_cli                      # demo dòng lệnh trên đồ thị 6 đỉnh
./build/ambulance_cli --graph web/data/hcmue_500m_10nodes.json --k 2 --path 0 9
./build/ambulance_cli --json-dir /tmp/js   # ghi 01_loadGraph.json ... 06_runGreedyDispatch.json
```

Nếu máy chưa có CMake (`sudo apt install cmake`), có thể biên dịch tay — đây chính là cách tài
liệu này đã kiểm chứng toàn bộ test:

```bash
B=build-manual; mkdir -p $B
F="-std=c++17 -O1 -g -Wall -Wextra -Wpedantic -Wshadow -Werror -Iinclude"
for s in src/*.cpp; do g++ $F -c "$s" -o $B/$(basename "$s" .cpp).o; done
ar rcs $B/libambulance_core.a $B/*.o
for t in test_phase1_graph test_phase2_intersection test_phase3_paths_stations \
         test_phase4_dispatch test_core_api; do
  g++ $F tests/$t.cpp -L$B -lambulance_core -o $B/$t && ./$B/$t
done
```

## Makefile dự phòng

```makefile
# Makefile dự phòng (khi máy chưa cài CMake). Dùng: make test | make demo | make clean
CXX      ?= g++
CXXFLAGS ?= -std=c++17 -O1 -g -Wall -Wextra -Wpedantic -Wshadow -Werror -Iinclude
BUILD    := build-make

SRCS  := $(wildcard src/*.cpp)
OBJS  := $(patsubst src/%.cpp,$(BUILD)/%.o,$(SRCS))
TESTS := test_phase1_graph test_phase2_intersection test_phase3_paths_stations test_phase4_dispatch test_core_api
TEST_BINS := $(addprefix $(BUILD)/,$(TESTS))

.PHONY: all test demo clean

all: $(BUILD)/ambulance_cli $(TEST_BINS)

$(BUILD):
	mkdir -p $(BUILD)
```

Target cuối là `test_core_api`, tương ứng với file `tests/test_core_api.cpp`. Có thể chạy
`make test` để biên dịch thư viện native và lần lượt chạy cả 5 bộ test C++. Các dòng lệnh bên
trong recipe của Makefile phải bắt đầu bằng ký tự TAB.

## Chạy phần Web

Trang Web dùng `<script type="module">` và `import()` động để nạp WASM, nên trình duyệt **không
cho mở bằng `file://`**. Phải chạy qua một web server tĩnh:

```bash
cd "Đồ_án_cuối_kì_FINAL"
python3 -m http.server 8080 --directory web
# mở http://127.0.0.1:8080
```

Web không cần biên dịch JS: sửa file `.js` rồi tải lại trang là xong. Nhưng nếu sửa **C++** thì
phải build lại WASM (bước 15) mới thấy thay đổi trên Web. Khi mở, trang hiển thị dải trạng thái
“Đang nạp lõi WASM…”, nạp xong thì nạp bản đồ mẫu, đặt trạm bằng C++, rồi thử nạp
`web/data/hcmue_500m_10nodes.json`; nạp được thì hiển thị bản đồ HCMUE.

## Thư viện sử dụng và mục đích

| Thư viện | Dùng ở | Mục đích |
|---|---|---|
| `<map>`, `<set>` | `graph`, `stations`, `core_api` | Danh sách kề có thứ tự, ánh xạ id payload ↔ nội bộ |
| `<unordered_map>`, `<unordered_set>` | `shortest_path` | Bảng `dist`, `parentEdge` của Dijkstra; tập đã thăm của BFS |
| `<queue>` | `shortest_path` | `std::priority_queue` (Dijkstra), `std::queue` (BFS) |
| `<vector>`, `<algorithm>` | khắp nơi | Mảng động, `sort`, `reverse`, `min`, `max` |
| `<cmath>`, `<limits>` | `geometry`, `graph`, `core_api` | `hypot`, `fabs`, `isfinite`, `floor`, `numeric_limits` |
| `<cstdio>`, `<sstream>` | `dispatch`, `json_*`, `road_type` | `snprintf` định dạng `AMB-01`, số thực; thông báo lỗi |
| `<cstdlib>` | `json_reader` | `strtod` đọc số JSON |
| `<random>` | test | `std::mt19937` sinh đồ thị ngẫu nhiên có hạt giống cố định |
| `<emscripten/bind.h>` | `bindings/` | Xuất lớp `CoreApi` sang JavaScript |
| (không thư viện ngoài) | `web/js/` | Canvas 2D, `Map`, `Set`, `fetch`, `import()` có sẵn trong trình duyệt |

Không dùng `<bits/stdc++.h>`, không dùng thư viện JSON ngoài: mỗi file chỉ include đúng thứ mình
dùng.

## Ghi chú về VS Code trên Ubuntu

1. Mở **cả thư mục** dự án, không mở lẻ từng file. `CMAKE_EXPORT_COMPILE_COMMANDS ON` sinh
   `build/compile_commands.json` cho IntelliSense/clangd.
2. Nút Run (▷) của extension C/C++ chỉ biên dịch file đang mở, sẽ báo thiếu `main` hoặc thiếu
   định nghĩa hàm. Luôn dùng CMake hoặc lệnh biên dịch tay ở trên.
3. `bindings/wasm_bindings.cpp` báo đỏ `emscripten/bind.h` not found là bình thường khi chưa cài
   Emscripten; file này không nằm trong build native.
4. Để sửa Web, cài extension **Live Server**, chuột phải `web/index.html` → *Open with Live Server*.

# Chuẩn code áp dụng

Phần này là căn cứ để bạn tự kiểm tra trước khi nộp. Mỗi quy tắc đều có ví dụ lấy từ chính mã
nguồn.

## Quy tắc đặt tên

| Thành phần | C++ | JavaScript | Ví dụ |
|---|---|---|---|
| Tên file | `snake_case` | `snake_case` | `planar_insert.cpp`, `ambulance_wasm.js` |
| Lớp, struct, enum | `PascalCase` | `PascalCase` | `Graph`, `StationRegistry`, `CoreApi`, `PlanarGraph` |
| Hàm, phương thức | `camelCase` | `camelCase` | `insertRoadPlanar`, `placeStationsExact` |
| Thuộc tính private | `camelCase_` (gạch dưới **cuối**) | không gạch | `nodes_`, `nodePayloadToInternal_` |
| Phương thức “nội bộ” JS | — | `_camelCase` | `_hitTestNode`, `_drawFleet` |
| Hằng số | `UPPER_SNAKE_CASE` | `UPPER_SNAKE_CASE` | `MERGE_RADIUS`, `MAX_ACTIVE_PATIENTS_PER_BATCH` |
| Giá trị `enum class` | `PascalCase` | chuỗi trong object | `RoadType::Highway`, `VEHICLE_STAGE.EN_ROUTE` |
| Không gian tên | `amb` | ES module | `namespace amb { ... }` |
| Biến cục bộ | tên đầy đủ | tên đầy đủ | `currentEdge`, `resolvedSpeed`, `workingGraph` |

Code mới ưu tiên **tên đầy đủ** (`firstLengthPx`, `connectedEdges`) thay cho tên một chữ cái
(`s1`, `inc`) của bản cũ; giữ thói quen này khi gõ lại.

## Bố cục một file

Mỗi header theo đúng thứ tự:

```cpp
// stations.hpp - Quan ly tram va so xe cuu thuong.
#pragma once

#include <map>
#include <string>
#include <vector>

#include "ambulance/graph.hpp"

namespace amb {

struct Station {
    int nodeId = -1;
    int number = 0;
    int capacity = 2;
    int available = 2;

    std::string code() const { return "S" + std::to_string(number); }
    std::string name() const { return "Trạm " + std::to_string(number); }
};
```

1. Dòng đầu là comment một câu mô tả file.
2. `#pragma once` thay cho include guard `#ifndef/#define/#endif`.
3. Include thư viện chuẩn trước, include của dự án sau, mỗi nhóm theo thứ tự chữ cái.
4. Mọi thứ nằm trong `namespace amb`, đóng bằng comment `}  // namespace amb`.

File `.cpp` include header của chính nó **đầu tiên** — mẹo để phát hiện header thiếu include.
Hàm phụ trợ chỉ dùng trong một file được bọc trong **namespace vô danh** `namespace { ... }`,
ví dụ `strictlyOpposite()` trong `geometry.cpp`, `allocateGreedy()` trong `dispatch.cpp`,
`readInt()` trong `core_api.cpp`, lớp `Parser` trong `json_reader.cpp`.

## Quy tắc viết hàm: hợp đồng `bool` + `errorMessage`

Đây là quy tắc quan trọng nhất của bản mới. Mọi hàm có thể thất bại tuân theo năm luật:

1. **Kiểu trả về `bool`**: `true` = thành công, `false` = thất bại.
2. **Tham số cuối là `std::string& errorMessage`**; dòng đầu thân hàm là `errorMessage.clear();`,
   và mỗi nhánh `return false` phải gán một thông báo tiếng Việt cụ thể.
3. **Kết quả trả qua tham số ra** (`int& newNodeId`, `PathResult& result`) và được **đặt lại
   giá trị mặc định ngay đầu hàm** (`result = PathResult();`, `newNodeId = -1;`). Nhờ vậy khi hàm
   thất bại, người gọi không đọc phải dữ liệu rác của lần gọi trước.
4. **“Không có đường đi” không phải lỗi**: `pathFromTree` trả `true` với `result.reachable = false`.
   Phân biệt rõ *lỗi chương trình* (đỉnh không tồn tại) và *kết quả hợp lệ* (hai đỉnh không liên thông).
5. **Hàm đọc** (`getNode`, `getEdge`, `getIncidentEdges`) cũng trả `bool` thay vì trả tham chiếu,
   để không bao giờ truy cập phần tử không tồn tại.

Ví dụ chữ ký điển hình:

```cpp
    // Cac ham thay doi do thi tra ve true neu thanh cong, false neu that bai.
    bool addNode(double x, double y, int& newNodeId, std::string& errorMessage);
    bool addNode(double x, double y, const std::string& label, bool isIntersection,
                 int& newNodeId, std::string& errorMessage);
    bool moveNode(int nodeId, double x, double y, bool recalcEdges, std::string& errorMessage);
    bool removeNode(int nodeId, std::string& errorMessage);
```

Các quy tắc khác giữ nguyên từ bản cũ:

- Kết quả nhiều thành phần dùng `struct` (`AddRoadResult`, `PathResult`, `ExactPlacementResult`,
  `DispatchPlan`).
- Hàm không sửa đối tượng có `const` ở cuối; tham số lớn truyền `const T&`; kiểu nhỏ (`Point`,
  `int`, `double`) truyền theo giá trị.
- Trong source của dự án, ID đỉnh/cạnh, chỉ số, số lượng và biến đếm dùng `int` để thống nhất
  và dễ học. `vector::size()` theo chuẩn thư viện vẫn trả về kiểu không dấu, nhưng dự án gán
  kết quả đó vào `int` ở những nơi số lượng được giới hạn nhỏ. Không so sánh trực tiếp `int` với
  `vector.size()`; hãy lưu số lượng vào biến `int` trước rồi kiểm tra chỉ số âm/vượt giới hạn.
- Không viết số “trần” lặp lại: `MERGE_RADIUS`, `TJUNC_RADIUS`, `PX_PER_KM`, `EPS`, `INF`,
  `MAX_ACCIDENTS`, `MAX_VICTIMS_PER_ACCIDENT` đều là hằng `constexpr`.
- Hàm thuật toán có comment nêu **ý tưởng + độ phức tạp** (ví dụ đầu `allocateGreedy`,
  `ExactSearch`).

## Comment

- Mỗi header mở đầu bằng một dòng nêu trách nhiệm của file.
- Comment giải thích **vì sao**, không giải thích **làm gì**. Ví dụ tốt trong
  `station_placement.cpp`: `// Chính sách đã chốt: từ chối nếu không tồn tại nghiệm hữu hạn phủ mọi node.`
- Lưu ý không nhất quán: một số file viết comment **không dấu** (`graph.hpp`, `graph.cpp`,
  `planar_insert.cpp`, phần đỉnh ảo trong `state.js`), số còn lại viết có dấu. Cả hai đều hợp lệ
  vì mọi file là UTF-8 và MSVC được bật `/utf-8`; nếu còn thời gian nên thống nhất một kiểu.

## Những điều tuyệt đối tránh

| Không nên | Nên |
|---|---|
| So sánh số thực bằng `==` | So với sai số `EPS = 1e-6` (`samePoint`, `strictlyOpposite`) |
| Dùng lại id đã xóa | `nextNodeId_`, `nextEdgeId_` chỉ tăng |
| Sửa đồ thị rồi mới phát hiện lỗi | Làm trên `workingGraph`, thành công mới gán lại |
| Bỏ qua giá trị trả về của hàm `bool` | `if (!f(..., errorMessage)) return false;` |
| Dùng tham số ra khi hàm đã trả `false` | Hàm đã đặt lại mặc định; người gọi chỉ đọc khi `true` |
| Ném ngoại lệ trong lõi C++ | Trả `false` + `errorMessage` |
| Ghi `Infinity`/`NaN` ra JSON | `JsonWriter::value(double)` ghi `null` |
| Viết lại thuật toán bằng JS “cho nhanh” | Gọi WASM qua adapter; JS không có fallback |
| Hard-code `60` rải rác cho px/km | `PX_PER_KM`, `pixelsToKm()` |
| Sửa test cho “xanh” | Nghi test sai thì dừng lại phân tích |

# Mô hình dữ liệu và dữ liệu mẫu

## Đỉnh, cạnh và đơn vị

| Trường | Kiểu | Ý nghĩa |
|---|---|---|
| `Node.id` | `int` | Định danh, không dùng lại |
| `Node.label` | `string` | `A`, `B`, …, `Z`, `AA`… (bỏ `I`); giao lộ tự tạo `I1`, `I2`…; đỉnh ảo tai nạn `ACC-1`… |
| `Node.x`, `Node.y` | `double` | Tọa độ thế giới (px), trục $y$ hướng **xuống** như Canvas |
| `Node.isIntersection` | `bool` | Đỉnh do thuật toán chèn phẳng tạo ra (hoặc đỉnh ảo) |
| `Edge.u`, `Edge.v` | `int` | Hai đầu mút (vô hướng) |
| `Edge.type` | `RoadType` | 0 = nhánh, 1 = chính, 2 = cao tốc |
| `Edge.speedKmh` | `double` | Vận tốc (đã kiểm tra dải, trừ khi cạnh được nạp kèm `timeMin`) |
| `Edge.lengthKm` | `double` | Quãng đường $s$ (km) |
| `Edge.timeH`, `Edge.timeMin` | `double` | $t = s/v$ (giờ) và $60 \cdot t$ (phút) |

Bản JS có thêm: `edge.typeName` (`'local' | 'main' | 'highway'`), `edge.name` (tên đường),
`edge.geometry` (đường gấp khúc OSM), `edge.routeSegments` (từng đoạn OSM gốc),
`edge.customLength`; `node.hideLabel`, `node.osmNodeId`, `node.isIncidentWaypoint` (đỉnh ảo).

Mỗi **tai nạn** phía Web là một object:

| Trường | Ý nghĩa |
|---|---|
| `id` | `node-<id>` (tai nạn tại đỉnh) hoặc `edge-<k>` (tai nạn trên cạnh) |
| `locationType` | `'node'` hoặc `'edge'` |
| `nodeId` / `edgeId`, `edgeFraction` | Vị trí: đỉnh, hoặc cạnh + tỉ lệ độ dài từ `u` (0,04–0,96 khi đặt tay; 0,15–0,85 khi random) |
| `routeNodeId` | Id đỉnh ảo `ACC-k` trong đồ thị phụ (chỉ với tai nạn trên cạnh) |
| `totalPatients`, `rescuedCount`, `assignedCount` | Tổng số người, đã cứu xong, đã có xe đang tới |
| `remainingPatients`, `waitingPatients`, `status` | Suy ra bởi `syncIncidentMetrics()` |

## Hợp đồng JSON của `CoreApi`

Mọi hàm của `CoreApi` trả một object JSON có `"ok"`:

```text
{"ok":true, ...các trường kết quả...}
{"ok":false,"error":"Không tồn tại node đích 999"}
```

Khác với `Engine` cũ, **không còn** `action`, `result`, `state` lồng nhau: các trường kết quả nằm
ngay ở mức ngoài, và `CoreApi` **không giữ** trạm hay tai nạn (chúng được gửi kèm mỗi lần điều
phối). Năm loại payload/kết quả:

| Hàm | Đầu vào | Kết quả (ngoài `ok`) |
|-----------------|-----------------------------|---------------------------|
| `loadGraph(json)` | `{nodes:[{id,x,y,label?,isIntersection?}], edges:[{id,u,v,lengthKm,timeMin?,speedKmh?,roadType?}]}` | `nodeCount`, `edgeCount`, `nodeIds`, `edgeIds` |
| `shortestPath(s, t)` | id payload | `reachable`, `source`, `target`, và nếu tới được: `timeMin`, `lengthKm`, `nodes`, `edges` |
| `distanceMatrix()` | — | `unit: "min"`, `nodeIds`, `timeMin` (ma trận, `null` = không tới được) |
| `placeStationsExact(k)` | số nguyên | `exact`, `k`, `maxTimeMin`, `stationNodeIds`, `assignments` |
| `runGreedyDispatch(json)` | `{stations:[{nodeId,capacity?,available?}], accidents:[{nodeId,totalPatients,rescuedCount?,assignedCount?}]}` | `shortage`, `totalVictims`, `totalDispatched`, `totalTimeMin`, `maxTimeMin`, `routes`, `accidents`, `stationUpdates`, `warnings` |

Ví dụ thật — chạy `./ambulance_cli` (đồ thị 6 đỉnh dựng sẵn trong CLI), dòng điều phối:

```text
{"ok":true,"shortage":false,"totalVictims":3,"totalDispatched":3,"totalTimeMin":8,
 "maxTimeMin":4,"routes":[{"vehicleId":"AMB-01","stationNodeId":0,"accidentNodeId":1,
 "reachable":true,"timeMin":2,"lengthKm":1,"nodes":[0,1],"edges":[10]}, ...],
 "accidents":[{"nodeId":1,"assigned":3,"assignedTotal":3,"unserved":0,"status":"ACTIVE"}],
 "stationUpdates":[{"nodeId":0,"available":0},{"nodeId":5,"available":1}],"warnings":[]}
```

`status` vẫn là `"ACTIVE"` vì `CoreApi` chỉ **lập kế hoạch**: nạn nhân mới “đã có xe”, chưa
“được cứu”. Web tự tăng `rescuedCount` khi xe tới nơi và sơ cứu xong.

## Dữ liệu mẫu của CLI (`kDemoGraph`)

Lưới 2 × 3 gồm 6 đỉnh A–F, 7 cạnh có sẵn `timeMin` (hàng trên và ba cạnh dọc là đường chính 2
phút, hàng dưới là đường nhánh 2,5 phút). Kết quả khi chạy `./ambulance_cli`:

- `placeStationsExact(2)` → trạm tại đỉnh 0 (A) và 5 (F), thời gian xa nhất **2,5 phút**.
- Tai nạn 3 người tại đỉnh 1 (B): `AMB-01`, `AMB-02` từ A (2 phút), `AMB-03` từ F qua C (4 phút).

## Dữ liệu mẫu của Web (`AppState.loadDemoScenario`)

11 điểm, 18 đường có tên (Đ. Lê Lợi, Cao tốc CT-01, Vành đai Đông…), được chèn bằng
`insertRoadPlanar` **của JS**. Sau khi chèn phẳng: **$|V| = 13$, $|E| = 23$**, 2 giao lộ
`I1 (291.21, 321.69)` và `I2 (338.84, 388.37)`, $C = 1$, $F = 12$, 6 đỉnh bậc lẻ. Ở chế độ có sẵn
kịch bản, chương trình gọi **C++ qua WASM** đặt 2 trạm K-Center (**S1 = C, S2 = I1**, xa nhất
7,01 phút), mỗi trạm 2 xe, và đặt **5 nạn nhân tại A**.

## Bộ dữ liệu HCMUE (`web/data/hcmue_500m_10nodes.json`, schema 4)

| Khóa | Nội dung |
|---|---|
| `schemaVersion` | 4 (Web từ chối file có schema nhỏ hơn 4) |
| `metadata` | Tâm 280 An Dương Vương, bán kính 0,5 km, CRS `EPSG:32648`, `unitsPerKm = 600`, nguồn và giấy phép ODbL… |
| `boundary` | Đường tròn biên vùng 500 m (tọa độ thế giới) |
| `nodes` | **10** giao lộ OSM thật, nhãn `HCMUE-01` … `HCMUE-10` |
| `edges` | **18** “siêu cạnh”: mỗi cạnh có `roadType`, `name`, `lengthKm`, `speedKmh`, `timeMin`, `geometry`, `routeSegments`, `osmWayId`… |
| `basemapRoads` | 1.146 đoạn đường nền (674 đoạn có tên) — chỉ để vẽ |
| `buildings` | 217 footprint công trình — chỉ để vẽ |

Lưu ý tỉ lệ: dữ liệu HCMUE dùng **600 đơn vị = 1 km**, khác 60 px = 1 km của bản đồ tự vẽ. Điều
này không làm sai thời gian, vì adapter luôn gửi `lengthKm` và `timeMin` có sẵn cho C++
(`addEdgeWithTime`), không tính lại từ tọa độ. Script tiền xử lý OSM dùng để tạo file này không được đóng gói trong source hiện tại — file JSON
là sản phẩm đã sinh sẵn và được đặt trong `web/data/`.


# Lộ trình gõ lại lõi C++ (Phần A)

Thời gian gợi ý cho người mới:

| Ngày | Việc cần làm | Xong khi |
|--|----------|----------|
| 1 | Bước 1–3: loại đường, hình học, đồ thị, bộ test | `test_phase1_graph` PASS 8/8 |
| 2 | Bước 4: chèn cạnh phẳng | `test_phase2_intersection` PASS 4/4 |
| 3 | Bước 5–6: Dijkstra, Euler, K-Center Exact | `test_phase3_paths_stations` PASS 10/10 |
| 4 | Bước 7–8: điều phối, JSON, `CoreApi`, CLI | 5 bộ test PASS, CLI chạy |
| 5–7 | Phần B: Web + build WASM | Chạy hết 8 test Node và bộ test tay |

> **Mẹo.** Gõ `CMakeLists.txt` ngay từ đầu nhưng chỉ liệt kê những file `.cpp` đã có. Mỗi bước
> thêm một dòng vào `add_library(...)` và một test vào `AMB_TESTS`. Lỗi biên dịch nhỏ dễ sửa hơn
> nhiều so với 30 lỗi dồn lại ở cuối, nhất là khi `-Werror` biến mọi cảnh báo thành lỗi.

## Bước 1: `road_type` — ba cấp đường và công thức $t = s/v$

**Mục tiêu.** Gom mọi hằng số về đường đi vào một chỗ: tỉ lệ bản đồ, ba loại đường, dải vận
tốc, và hai công thức đổi đơn vị.

```cpp
// road_type.hpp - Phan loai duong va tinh thoi gian di chuyen.
#pragma once

#include <string>

namespace amb {

constexpr double PX_PER_KM = 60.0;
constexpr double KM_PER_PX = 1.0 / PX_PER_KM;
constexpr double MINUTES_PER_HOUR = 60.0;

enum class RoadType {
    Local = 0,
    Main = 1,
    Highway = 2
};

struct SpeedRange {
    double minKmh;
    double maxKmh;
    double defaultKmh;
};

SpeedRange speedRange(RoadType type);
std::string roadTypeName(RoadType type);
std::string roadTypeLabelVi(RoadType type);

bool roadTypeFromInt(int code, RoadType& out);
bool roadTypeFromString(const std::string& name, RoadType& out);
bool isValidSpeed(RoadType type, double speedKmh);
bool resolveSpeed(RoadType type, double speedKmh, double& resolvedSpeed,
                  std::string& errorMessage);

double pixelsToKm(double distPx);
double travelTimeHours(double lengthKm, double speedKmh);
double travelTimeMinutes(double lengthKm, double speedKmh);

}  // namespace amb
```

Đặt `constexpr` trong header là an toàn: biến `constexpr` ở phạm vi namespace có **liên kết
trong** (*internal linkage*), mỗi file `.cpp` có một bản riêng, nên include ở nhiều file không gây
lỗi *multiple definition*.

`enum class RoadType` gán **giá trị số tường minh** (`Local = 0`, `Main = 1`, `Highway = 2`) vì
`roadTypeFromInt` dùng `switch` để ánh xạ rõ từng mã số. Đổi thứ tự/giá trị khai báo sẽ làm sai
quy ước JSON, nên phải giữ `Local = 0`, `Main = 1`, `Highway = 2`.

Phần cài đặt — dải vận tốc và hàm đọc loại đường từ chuỗi (dùng khi `CoreApi` đọc JSON):

```cpp
SpeedRange speedRange(RoadType type) {
    switch (type) {
        case RoadType::Local:
            return {20.0, 40.0, 30.0};
        case RoadType::Main:
            return {40.0, 65.0, 50.0};
        case RoadType::Highway:
            return {70.0, 100.0, 80.0};
    }
    return {0.0, 0.0, 0.0};
}
```

```cpp
bool roadTypeFromString(const std::string& name, RoadType& out) {
    std::string lower = name;
    for (char& character : lower) {
        if (character >= 'A' && character <= 'Z') {
            character = character - 'A' + 'a';
        }
    }

    if (lower == "local" || lower == "residential") {
        out = RoadType::Local;
        return true;
    }
    if (lower == "main" || lower == "arterial") {
        out = RoadType::Main;
        return true;
    }
    if (lower == "highway") {
        out = RoadType::Highway;
        return true;
    }

    return false;
}
```

Hàm quan trọng nhất — **lần đầu tiên bạn gặp hợp đồng `bool` + `errorMessage`**:

```cpp
bool isValidSpeed(RoadType type, double speedKmh) {
    const SpeedRange range = speedRange(type);
    const double tolerance = 1e-9;
    return range.minKmh > 0.0 && std::isfinite(speedKmh) &&
           speedKmh >= range.minKmh - tolerance && speedKmh <= range.maxKmh + tolerance;
}

bool resolveSpeed(RoadType type, double speedKmh, double& resolvedSpeed,
                  std::string& errorMessage) {
    errorMessage.clear();
    resolvedSpeed = 0.0;

    const SpeedRange range = speedRange(type);
    if (range.minKmh <= 0.0) {
        errorMessage = "Loại đường không hợp lệ";
        return false;
    }

    if (speedKmh <= 0.0) {
        resolvedSpeed = range.defaultKmh;
        return true;
    }

    if (!isValidSpeed(type, speedKmh)) {
        std::ostringstream message;
        message << "Vận tốc " << speedKmh << " km/h nằm ngoài dải ["
                << range.minKmh << ", " << range.maxKmh
                << "] của loại đường '" << roadTypeLabelVi(type) << "'";
        errorMessage = message.str();
        return false;
    }

    resolvedSpeed = speedKmh;
    return true;
}
```

```cpp
double pixelsToKm(double distPx) {
    return distPx * KM_PER_PX;
}

double travelTimeHours(double lengthKm, double speedKmh) {
    return lengthKm / speedKmh;
}

double travelTimeMinutes(double lengthKm, double speedKmh) {
    return (lengthKm / speedKmh) * MINUTES_PER_HOUR;
}
```

Bốn điều cần hiểu để trả lời vấn đáp:

1. **`resolveSpeed()` có ba nhánh.** Loại đường không hợp lệ → `false`. Truyền 0 (hoặc số âm)
   nghĩa là “dùng vận tốc mặc định” → `true`. Truyền số dương thì phải nằm trong dải, nếu không
   trả `false` kèm thông báo tiếng Việt dựng bằng `std::ostringstream`.
2. **`NaN` bị bắt ở đâu?** `NaN <= 0.0` là `false` nên `NaN` không rơi vào nhánh mặc định, mà
   sang `isValidSpeed`, nơi `std::isfinite(NaN)` là `false` → hàm trả `false`. Test
   `invalid_speed_returns_false` kiểm tra đúng trường hợp này.
3. **Sai số `tolerance = 1e-9`** trong `isValidSpeed` để 40,0000000001 km/h vẫn được coi là 40.
4. **`roadTypeFromString` chấp nhận cả từ đồng nghĩa** (`residential` → nhánh, `arterial` →
   chính) và không phân biệt hoa thường. Chuỗi lạ như `"teleport"` → `false`; `CoreApi` biến nó
   thành lỗi `roadType không hợp lệ`.

So với bản cũ, `road_type.cpp` **không còn include `graph.hpp`** — vì không còn `GraphError` để
ném, vòng phụ thuộc cũ biến mất.

**Checkpoint 1.** Gõ một `main` tạm in `travelTimeMinutes(1.0, 80)`, `(1.0, 50)`, `(1.0, 30)`:
phải ra 0,75; 1,2; 2,0 phút. `resolveSpeed(RoadType::Local, 90, s, err)` phải trả `false` và
`err` chứa “nằm ngoài dải [20, 40]”.

## Bước 2: `geometry` — hình học phẳng

**Mục tiêu.** Mọi phép tính hình học mà thuật toán chèn phẳng cần: tích vô hướng, tích có
hướng, khoảng cách có dấu tới đường thẳng, hình chiếu vuông góc và giao của hai đoạn thẳng.
File này **không đổi** so với bản 1.0 (vốn không ném ngoại lệ).

```cpp
// geometry.hpp — Hình học phẳng 2D: khoảng cách, hình chiếu vuông góc, giao điểm đoạn thẳng
#pragma once

namespace amb {

constexpr double EPS = 1e-6;
constexpr double MERGE_RADIUS = 12.0;   // Bán kính gộp giao điểm & đỉnh gần nhau (px)
constexpr double TJUNC_RADIUS = 10.0;   // Bán kính bắt ngã ba khi bấm gần thân cạnh (px)

struct Point {
    double x = 0.0;
    double y = 0.0;
};

Point operator+(Point a, Point b);
Point operator-(Point a, Point b);
Point operator*(Point a, double k);

double dot(Point a, Point b);
double cross(Point a, Point b);
double cross(Point o, Point a, Point b);
double distance(Point a, Point b);
bool samePoint(Point a, Point b, double eps = EPS);

double signedDistanceToLine(Point a, Point b, Point p);
double projectParam(Point a, Point b, Point p);

struct ClosestPointResult {
    Point point;
    double lambda = 0.0;  // kẹp trong [0, 1]
    double dist = 0.0;    // khoảng cách Euclid từ P tới hình chiếu vuông góc trên đoạn AB
};

ClosestPointResult closestPointOnSegment(Point a, Point b, Point p);

bool pointOnSegmentInterior(Point a, Point b, Point p, double* lambdaOut = nullptr, double tol = EPS);
bool pointOnSegment(Point a, Point b, Point p, double tol = EPS);

enum class SegmentRelation {
    None,
    Proper,            // Cắt chéo thật sự tại phần trong hai đoạn
    Touch,             // Chạm đầu mút (chữ T / chữ V)
    CollinearOverlap   // Thẳng hàng & chồng lấn
};

struct SegmentIntersection {
    SegmentRelation relation = SegmentRelation::None;
    Point point;
    double lambda = 0.0;
    double mu = 0.0;
};

SegmentIntersection intersectSegments(Point a, Point b, Point c, Point d);

}  // namespace amb
```

`Point` là `struct` có giá trị mặc định cho từng trường, nên `Point{}` luôn là (0, 0). Ba toán
tử `+`, `-`, `*` cho phép viết công thức gần với toán: `a + (b - a) * lambda` là điểm trên đoạn
$AB$ ứng với tham số $\lambda$.

```cpp
Point operator+(Point a, Point b) { return {a.x + b.x, a.y + b.y}; }
Point operator-(Point a, Point b) { return {a.x - b.x, a.y - b.y}; }
Point operator*(Point a, double k) { return {a.x * k, a.y * k}; }

double dot(Point a, Point b) { return a.x * b.x + a.y * b.y; }
double cross(Point a, Point b) { return a.x * b.y - a.y * b.x; }
double cross(Point o, Point a, Point b) { return cross(a - o, b - o); }
double distance(Point a, Point b) { return std::hypot(a.x - b.x, a.y - b.y); }
bool samePoint(Point a, Point b, double eps) { return distance(a, b) < eps; }

double signedDistanceToLine(Point a, Point b, Point p) {
    const double len = distance(a, b);
    if (len < EPS) return distance(a, p);
    return cross(a, b, p) / len;
}

double projectParam(Point a, Point b, Point p) {
    const Point ab = b - a;
    const double len2 = dot(ab, ab);
    if (len2 < EPS * EPS) return 0.0;
    return dot(p - a, ab) / len2;
}

ClosestPointResult closestPointOnSegment(Point a, Point b, Point p) {
    ClosestPointResult res;
    const double rawT = projectParam(a, b, p);
    res.lambda = std::max(0.0, std::min(1.0, rawT));
    res.point = a + (b - a) * res.lambda;
    res.dist = distance(p, res.point);
    return res;
}
```

- `cross(a, b)` $= a_x b_y - a_y b_x$ là **tích có hướng**. Bản ba tham số `cross(o, a, b)` tính
  tích có hướng của $\vec{OA}$ và $\vec{OB}$: dương nếu $B$ nằm bên trái $\vec{OA}$, âm nếu bên
  phải, bằng 0 nếu thẳng hàng. (Trên Canvas trục $y$ hướng xuống nên “trái/phải” đảo lại so với
  giấy, nhưng dấu vẫn nhất quán.)
- `signedDistanceToLine(a, b, p)` $= \dfrac{\vec{AB} \times \vec{AP}}{|AB|}$ là **khoảng cách có
  dấu** từ $P$ tới đường thẳng $AB$ — đơn vị là px, nên so được với `EPS` một cách có nghĩa.
- `projectParam(a, b, p)` $= \dfrac{\vec{AP} \cdot \vec{AB}}{|AB|^2}$ là tham số $\lambda$ của
  hình chiếu vuông góc: $\lambda = 0$ tại $A$, $\lambda = 1$ tại $B$.
- `closestPointOnSegment` kẹp $\lambda$ vào $[0, 1]$ nên trả điểm gần nhất **trên đoạn**.

Hàm quan trọng nhất của bước này:

```cpp
bool pointOnSegmentInterior(Point a, Point b, Point p, double* lambdaOut, double tol) {
    const double len = distance(a, b);
    if (len < EPS) return false;
    if (std::fabs(signedDistanceToLine(a, b, p)) > tol) return false;
    const double lambda = projectParam(a, b, p);
    if (lambda * len <= tol || (1.0 - lambda) * len <= tol) return false;
    if (lambdaOut != nullptr) *lambdaOut = lambda;
    return true;
}

bool pointOnSegment(Point a, Point b, Point p, double tol) {
    if (samePoint(a, p, tol) || samePoint(b, p, tol)) return true;
    return pointOnSegmentInterior(a, b, p, nullptr, tol);
}

namespace {
bool strictlyOpposite(double u, double v) {
    return (u > EPS && v < -EPS) || (u < -EPS && v > EPS);
}
}  // namespace

SegmentIntersection intersectSegments(Point a, Point b, Point c, Point d) {
    SegmentIntersection res;
    const double lenAB = distance(a, b);
    const double lenCD = distance(c, d);
    if (lenAB < EPS || lenCD < EPS) return res;

    const double d1 = signedDistanceToLine(a, b, c);
    const double d2 = signedDistanceToLine(a, b, d);
    const double d3 = signedDistanceToLine(c, d, a);
    const double d4 = signedDistanceToLine(c, d, b);

    if (std::fabs(d1) <= EPS && std::fabs(d2) <= EPS) {
        const double t1 = projectParam(a, b, c);
        const double t2 = projectParam(a, b, d);
        const double lo = std::max(0.0, std::min(t1, t2));
        const double hi = std::min(1.0, std::max(t1, t2));
        const double overlapLen = (hi - lo) * lenAB;
        if (overlapLen > EPS) {
            res.relation = SegmentRelation::CollinearOverlap;
        } else if (overlapLen >= -EPS) {
            res.relation = SegmentRelation::Touch;
            res.point = a + (b - a) * lo;
            res.lambda = lo;
        }
        return res;
    }

    if (strictlyOpposite(d1, d2) && strictlyOpposite(d3, d4)) {
        res.relation = SegmentRelation::Proper;
        res.mu = d1 / (d1 - d2);
        res.lambda = d3 / (d3 - d4);
        res.point = a + (b - a) * res.lambda;
        return res;
    }

    if (pointOnSegment(a, b, c)) { res.relation = SegmentRelation::Touch; res.point = c; res.lambda = projectParam(a, b, c); return res; }
    if (pointOnSegment(a, b, d)) { res.relation = SegmentRelation::Touch; res.point = d; res.lambda = projectParam(a, b, d); return res; }
    if (pointOnSegment(c, d, a)) { res.relation = SegmentRelation::Touch; res.point = a; res.lambda = 0.0; return res; }
    if (pointOnSegment(c, d, b)) { res.relation = SegmentRelation::Touch; res.point = b; res.lambda = 1.0; return res; }
    return res;
}
```

`intersectSegments` phân loại quan hệ giữa hai đoạn $AB$ và $CD$ thành bốn trường hợp:

| Quan hệ | Điều kiện | Ví dụ |
|---|---|---|
| `CollinearOverlap` | $C$, $D$ đều nằm trên đường $AB$ và phần chung dài hơn `EPS` | đường mới đè lên đường cũ |
| `Proper` | $C$, $D$ ở **hai phía thật sự** của $AB$ **và** $A$, $B$ ở hai phía của $CD$ | chữ X |
| `Touch` | một đầu mút nằm trên đoạn kia | chữ T, chữ V |
| `None` | không chạm | hai đoạn rời nhau |

Với chữ X, giao điểm tính bằng $\lambda = \dfrac{d_3}{d_3 - d_4}$ — mục code khó chứng minh công
thức này. `strictlyOpposite(u, v)` yêu cầu cả hai giá trị **vượt** `EPS` với dấu ngược nhau.

**Checkpoint 2.** Với $A(0,0)$, $B(200,200)$, $C(0,200)$, $D(200,0)$: `intersectSegments` phải trả
`Proper`, $\lambda = 0{,}5$, giao điểm (100, 100). Với $C(100,100)$, $D(200,0)$ phải trả `Touch`.
Với $A(0,0)$, $B(100,0)$, $C(50,0)$, $D(150,0)$ phải trả `CollinearOverlap`.

## Bước 3: `Graph` và bộ test tự viết

### Khai báo

```cpp
struct Node {
    int id = -1;
    std::string label;
    double x = 0.0;
    double y = 0.0;
    bool isIntersection = false;

    Point pos() const { return {x, y}; }
};

struct Edge {
    int id = -1;
    int u = -1;
    int v = -1;
    RoadType type = RoadType::Local;
    double speedKmh = 30.0;
    double lengthKm = 0.0;
    double timeH = 0.0;
    double timeMin = 0.0;

    int other(int nodeId) const { return nodeId == u ? v : u; }
};

struct AddRoadResult {
    std::vector<int> createdEdges;
    std::vector<int> createdNodes;
    std::vector<int> mergedNodes;
    std::vector<int> removedEdges;
};

class Graph {
public:
    // Cac ham thay doi do thi tra ve true neu thanh cong, false neu that bai.
    bool addNode(double x, double y, int& newNodeId, std::string& errorMessage);
    bool addNode(double x, double y, const std::string& label, bool isIntersection,
                 int& newNodeId, std::string& errorMessage);
    bool moveNode(int nodeId, double x, double y, bool recalcEdges, std::string& errorMessage);
    bool removeNode(int nodeId, std::string& errorMessage);

    bool addEdge(int u, int v, RoadType type, double lengthKm, double speedKmh,
                 int& newEdgeId, std::string& errorMessage);

    // Dùng cho dữ liệu đã có timeMin (ví dụ HCMUE). Không kiểm tra dải vận tốc
    // của loại đường; speedKmh được suy ra từ length/timeMin để giữ invariant
    // t = s/v và trọng số thuật toán đúng bằng timeMin được cung cấp.
    bool addEdgeWithTime(int u, int v, RoadType type, double lengthKm, double timeMin,
                         int& newEdgeId, std::string& errorMessage);
    bool removeEdge(int edgeId, std::string& errorMessage);

    bool addRoad(int a, int b, RoadType type, double lengthKm, double speedKmh,
                 double mergeRadius, AddRoadResult& result, std::string& errorMessage);

    // Cac ham doc du lieu cung tra ve bool de tranh truy cap phan tu khong ton tai.
    bool getNode(int nodeId, Node& result) const;
    bool getEdge(int edgeId, Edge& result) const;
    bool getIncidentEdges(int nodeId, std::vector<int>& result) const;

    bool hasNode(int nodeId) const;
    bool hasEdge(int edgeId) const;
    int findEdge(int u, int v) const;

    std::vector<int> nodeIds() const;
    std::vector<int> edgeIds() const;
    int nodeCount() const { return nodes_.size(); }
    int edgeCount() const { return edges_.size(); }

    int findNodeNear(Point p, double radius) const;
    bool splitEdgeAt(int edgeId, int nodeId, std::pair<int, int>& newEdges,
                     bool recalcFromCoords, std::string& errorMessage);
    std::string nextIntersectionLabel();

    bool checkInvariants(std::string* why = nullptr) const;
    void clear();

private:
    std::string nextAutoLabel();

    std::map<int, Node> nodes_;
    std::map<int, Edge> edges_;
    std::map<int, std::set<int>> adj_;
    int nextNodeId_ = 0;
    int nextEdgeId_ = 0;
    int autoLabelCounter_ = 0;
    int intersectionCounter_ = 0;
};

std::string excelStyleLabel(int index);
```

Năm điểm thiết kế:

1. **Không còn `GraphError`.** Mọi hàm sửa đồ thị trả `bool`; id mới trả qua `int& newNodeId`
   hoặc `int& newEdgeId`.
2. **Hàm đọc trả bản sao qua tham số ra**: `getNode(id, Node& result)` thay cho
   `const Node& node(id)` của bản cũ. Không còn khả năng giữ tham chiếu treo tới phần tử đã xóa.
3. **`Edge::other(nodeId)`** trả đầu mút còn lại — cách duyệt đồ thị vô hướng gọn nhất.
4. **`addEdgeWithTime()`** là hàm mới, dùng khi dữ liệu đã có sẵn thời gian (HCMUE, hoặc mọi
   cạnh do Web gửi qua WASM). Nó **không** kiểm tra dải vận tốc mà suy ra `speedKmh = s / t`.
5. **`addRoad()` và `splitEdgeAt()` khai báo ở đây nhưng cài đặt trong `planar_insert.cpp`**.
   Nếu bạn gõ `graph.cpp` trước rồi biên dịch test có gọi `addRoad`, sẽ gặp
   `undefined reference to amb::Graph::addRoad` — sang bước 4 sẽ hết.

### Đặt nhãn A, B, …, Z, AA

```cpp
std::string excelStyleLabel(int index) {
    std::string label;
    int number = index + 1;

    while (number > 0) {
        const int remainder = (number - 1) % 26;
        label.push_back('A' + remainder);
        number = (number - 1) / 26;
    }

    std::reverse(label.begin(), label.end());
    return label;
}

std::string Graph::nextAutoLabel() {
    while (true) {
        const std::string label = excelStyleLabel(autoLabelCounter_++);
        if (label == "I") {
            continue;
        }

        bool labelIsUsed = false;
        for (const auto& item : nodes_) {
            if (item.second.label == label) {
                labelIsUsed = true;
                break;
            }
        }

        if (!labelIsUsed) {
            return label;
        }
    }
}

std::string Graph::nextIntersectionLabel() {
    ++intersectionCounter_;
    return "I" + std::to_string(intersectionCounter_);
}
```

`excelStyleLabel` là **hệ cơ số 26 không có chữ số 0** (giống tên cột Excel): 0 → A, 25 → Z,
26 → AA, 27 → AB. Mẹo `number = index + 1` rồi `(number - 1) % 26` xử lý đúng chỗ “không có số 0”.
Hàm `nextAutoLabel` bỏ qua `I` và mọi nhãn đã có người dùng.

### Thêm đỉnh

```cpp
bool Graph::addNode(double x, double y, int& newNodeId, std::string& errorMessage) {
    return addNode(x, y, nextAutoLabel(), false, newNodeId, errorMessage);
}

bool Graph::addNode(double x, double y, const std::string& label, bool isIntersection,
                    int& newNodeId, std::string& errorMessage) {
    errorMessage.clear();
    newNodeId = -1;

    if (!std::isfinite(x) || !std::isfinite(y)) {
        errorMessage = "Tọa độ không hợp lệ";
        return false;
    }

    const Point newPosition{x, y};
    for (const auto& item : nodes_) {
        if (samePoint(item.second.pos(), newPosition)) {
            errorMessage = "Đã có điểm '" + item.second.label + "' tại vị trí này";
            return false;
        }
    }

    Node newNode;
    newNode.id = nextNodeId_;
    newNode.label = label;
    newNode.x = x;
    newNode.y = y;
    newNode.isIntersection = isIntersection;

    nodes_[newNode.id] = newNode;
    adj_[newNode.id] = std::set<int>();

    newNodeId = nextNodeId_;
    ++nextNodeId_;
    return true;
}
```

- Bản ngắn gọi bản đầy đủ với nhãn tự sinh. Lưu ý thứ tự: `nextAutoLabel()` được gọi **trước**
  khi kiểm tra trùng vị trí, nên một lần thêm thất bại vẫn “tiêu” mất một nhãn — vô hại, vì nhãn
  không bắt buộc liên tục.
- Mẫu chuẩn của mọi hàm `bool`: `errorMessage.clear()`, đặt `newNodeId = -1`, kiểm tra đầu vào,
  rồi mới ghi dữ liệu và trả `true`.
- `adj_[newNode.id] = std::set<int>();` giữ bất biến “mỗi đỉnh có một mục trong `adj_`”.

### Di chuyển và xóa đỉnh — kiểm tra trước, sửa sau

```cpp
bool Graph::moveNode(int nodeId, double x, double y, bool recalcEdges, std::string& errorMessage) {
    errorMessage.clear();

    if (!std::isfinite(x) || !std::isfinite(y)) {
        errorMessage = "Tọa độ không hợp lệ";
        return false;
    }

    auto nodeIt = nodes_.find(nodeId);
    if (nodeIt == nodes_.end()) {
        errorMessage = "Không tồn tại điểm có id " + std::to_string(nodeId);
        return false;
    }

    const Point newPosition{x, y};
    for (const auto& item : nodes_) {
        if (item.first != nodeId && samePoint(item.second.pos(), newPosition)) {
            errorMessage = "Vị trí mới trùng với điểm '" + item.second.label + "'";
            return false;
        }
    }

    // Kiem tra het canh lien thuoc truoc khi thay doi toa do.
    // Neu cau truc do thi khong hop le, ham tra false va giu nguyen du lieu.
    auto adjacentIt = adj_.find(nodeId);
    if (adjacentIt == adj_.end()) {
        errorMessage = "Không tìm thấy danh sách kề của điểm";
        return false;
    }

    for (int edgeId : adjacentIt->second) {
        auto edgeIt = edges_.find(edgeId);
        if (edgeIt == edges_.end()) {
            errorMessage = "Danh sách kề chứa cạnh không tồn tại";
            return false;
        }

        if (nodes_.find(edgeIt->second.u) == nodes_.end() ||
            nodes_.find(edgeIt->second.v) == nodes_.end()) {
            errorMessage = "Cạnh đang tham chiếu đến điểm không tồn tại";
            return false;
        }
    }

    nodeIt->second.x = x;
    nodeIt->second.y = y;

    if (recalcEdges) {
        for (int edgeId : adjacentIt->second) {
            Edge& currentEdge = edges_.find(edgeId)->second;
            const Node& fromNode = nodes_.find(currentEdge.u)->second;
            const Node& toNode = nodes_.find(currentEdge.v)->second;
            const double distancePx = distance(fromNode.pos(), toNode.pos());

            currentEdge.lengthKm = std::max(1e-4, pixelsToKm(distancePx));
            currentEdge.timeH = travelTimeHours(currentEdge.lengthKm, currentEdge.speedKmh);
            currentEdge.timeMin = travelTimeMinutes(currentEdge.lengthKm, currentEdge.speedKmh);
        }
    }

    return true;
}

bool Graph::removeNode(int nodeId, std::string& errorMessage) {
    errorMessage.clear();

    Graph updatedGraph = *this;
    auto nodeIt = updatedGraph.nodes_.find(nodeId);
    if (nodeIt == updatedGraph.nodes_.end()) {
        errorMessage = "Không tồn tại điểm có id " + std::to_string(nodeId);
        return false;
    }

    auto adjacentIt = updatedGraph.adj_.find(nodeId);
    if (adjacentIt == updatedGraph.adj_.end()) {
        errorMessage = "Không tìm thấy danh sách kề của điểm";
        return false;
    }

    const std::set<int> connectedEdges = adjacentIt->second;
    for (int edgeId : connectedEdges) {
        if (!updatedGraph.removeEdge(edgeId, errorMessage)) {
            return false;
        }
    }

    updatedGraph.adj_.erase(nodeId);
    updatedGraph.nodes_.erase(nodeId);

    // Chi thay do thi goc sau khi tat ca thao tac xoa deu thanh cong.
    *this = updatedGraph;
    return true;
}
```

`moveNode` dùng chiến lược **kiểm tra hết rồi mới sửa**: vị trí mới không trùng đỉnh khác, danh
sách kề hợp lệ, mọi cạnh liên thuộc trỏ tới đỉnh tồn tại. Chỉ sau đó mới gán tọa độ và tính lại
độ dài, thời gian của các cạnh. Test
`move_node_returns_false_and_keeps_old_position_when_invalid` dời A đè lên B và kiểm tra A vẫn ở
(0, 0).

`removeNode` dùng chiến lược thứ hai — **sửa trên bản sao**: `Graph updatedGraph = *this;` xóa
từng cạnh trên bản sao, chỉ khi tất cả thành công mới `*this = updatedGraph;`. Tập
`connectedEdges` được **chép** ra trước khi lặp vì `removeEdge` sửa chính tập đó trong
`adj_`. Đổi lại, xóa một đỉnh tốn $O(V + E)$ để sao chép đồ thị — chấp nhận được với vài trăm
đỉnh.

### Thêm và xóa cạnh

```cpp
bool Graph::addEdge(int u, int v, RoadType type, double lengthKm, double speedKmh,
                    int& newEdgeId, std::string& errorMessage) {
    errorMessage.clear();
    newEdgeId = -1;

    if (!hasNode(u) || !hasNode(v)) {
        errorMessage = "Điểm đầu/cuối của cạnh không tồn tại";
        return false;
    }

    if (u == v) {
        errorMessage = "Không thể nối một điểm với chính nó";
        return false;
    }

    double resolvedSpeed = 0.0;
    if (!resolveSpeed(type, speedKmh, resolvedSpeed, errorMessage)) {
        return false;
    }

    Node fromNode;
    Node toNode;
    if (!getNode(u, fromNode) || !getNode(v, toNode)) {
        errorMessage = "Không thể đọc thông tin điểm đầu/cuối";
        return false;
    }

    if (lengthKm <= 0.0) {
        const double distancePx = distance(fromNode.pos(), toNode.pos());
        lengthKm = pixelsToKm(distancePx);
    }

    if (!std::isfinite(lengthKm) || lengthKm <= 0.0) {
        errorMessage = "Quãng đường phải là số dương (km)";
        return false;
    }

    if (findEdge(u, v) != -1) {
        errorMessage = "Đã có đường nối " + fromNode.label + " - " + toNode.label;
        return false;
    }

    Edge newEdge;
    newEdge.id = nextEdgeId_;
    newEdge.u = u;
    newEdge.v = v;
    newEdge.type = type;
    newEdge.speedKmh = resolvedSpeed;
    newEdge.lengthKm = lengthKm;
    newEdge.timeH = travelTimeHours(lengthKm, resolvedSpeed);
    newEdge.timeMin = travelTimeMinutes(lengthKm, resolvedSpeed);

    edges_[newEdge.id] = newEdge;
    adj_[u].insert(newEdge.id);
    adj_[v].insert(newEdge.id);

    newEdgeId = nextEdgeId_;
    ++nextEdgeId_;
    return true;
}
```

`addEdge` kiểm tra theo thứ tự: hai đỉnh tồn tại → không phải khuyên ($u \ne v$) → vận tốc hợp
lệ → quãng đường dương → không trùng cạnh. Đồ thị vì vậy luôn là **đồ thị đơn**. Cạnh có
`lengthKm <= 0` thì tự lấy độ dài hình học đổi sang km.

Phần lõi của `addEdgeWithTime` (bỏ qua các kiểm tra giống hệt `addEdge`):

```cpp
    const double timeH = timeMin / MINUTES_PER_HOUR;
    const double speedKmh = lengthKm / timeH;
    if (!std::isfinite(speedKmh) || speedKmh <= 0.0) {
        errorMessage = "Thời gian di chuyển không hợp lệ";
        return false;
    }

    Edge newEdge;
    newEdge.id = nextEdgeId_;
    newEdge.u = u;
    newEdge.v = v;
    newEdge.type = type;
    newEdge.speedKmh = speedKmh;
    newEdge.lengthKm = lengthKm;
    newEdge.timeH = timeH;
    newEdge.timeMin = timeMin;

    edges_[newEdge.id] = newEdge;
    adj_[u].insert(newEdge.id);
    adj_[v].insert(newEdge.id);

    newEdgeId = nextEdgeId_;
    ++nextEdgeId_;
    return true;
}
```

Vì sao cần hàm này? Cạnh HCMUE có thời gian đo từ nhiều đoạn OSM khác loại; còn cạnh sau khi JS
cắt đỉnh ảo có thời gian tỉ lệ theo độ dài. Nếu ép qua `addEdge`, vận tốc suy ra có thể lệch khỏi
dải của loại đường và bị từ chối. `addEdgeWithTime` giữ nguyên trọng số $t$ được cung cấp, đồng
thời vẫn giữ bất biến $t = s/v$ (vì $v$ được suy ra từ chính $s$ và $t$).

```cpp
bool Graph::removeEdge(int edgeId, std::string& errorMessage) {
    errorMessage.clear();

    auto edgeIt = edges_.find(edgeId);
    if (edgeIt == edges_.end()) {
        errorMessage = "Không tồn tại cạnh có id " + std::to_string(edgeId);
        return false;
    }

    auto fromIt = adj_.find(edgeIt->second.u);
    auto toIt = adj_.find(edgeIt->second.v);
    if (fromIt == adj_.end() || toIt == adj_.end()) {
        errorMessage = "Không tìm thấy danh sách kề của cạnh";
        return false;
    }

    fromIt->second.erase(edgeId);
    toIt->second.erase(edgeId);
    edges_.erase(edgeIt);
    return true;
}
```

### Đọc dữ liệu, tìm cạnh và kiểm tra bất biến

```cpp
bool Graph::getIncidentEdges(int nodeId, std::vector<int>& result) const {
    auto it = adj_.find(nodeId);
    if (it == adj_.end()) {
        result.clear();
        return false;
    }

    result.assign(it->second.begin(), it->second.end());
    return true;
}
```

```cpp
int Graph::findEdge(int u, int v) const {
    auto adjacentIt = adj_.find(u);
    if (adjacentIt == adj_.end()) {
        return -1;
    }

    for (int edgeId : adjacentIt->second) {
        auto edgeIt = edges_.find(edgeId);
        if (edgeIt != edges_.end() && edgeIt->second.other(u) == v) {
            return edgeId;
        }
    }

    return -1;
}
```

```cpp
namespace {

bool failInvariant(std::string* why, const std::string& message) {
    if (why != nullptr) {
        *why = message;
    }
    return false;
}

}  // namespace
```

`checkInvariants()` gọi hàm `failInvariant()` chung thay vì tạo một lambda có capture ngay bên trong hàm.
Cách này giúp phần kiểm tra tập trung vào các điều kiện của đồ thị.

```cpp
bool Graph::checkInvariants(std::string* why) const {
    if (adj_.size() != nodes_.size()) {
        return failInvariant(why, "adj_ và nodes_ lệch kích thước");
    }

    std::set<std::pair<int, int>> seenPairs;
    for (const auto& item : edges_) {
        const Edge& currentEdge = item.second;
        if (currentEdge.id != item.first) {
            return failInvariant(why, "id cạnh không khớp khóa");
        }
        if (!hasNode(currentEdge.u) || !hasNode(currentEdge.v)) {
            return failInvariant(
                why, "cạnh mồ côi " + std::to_string(currentEdge.id));
        }
        if (currentEdge.u == currentEdge.v) {
            return failInvariant(
                why, "khuyên tại cạnh " + std::to_string(currentEdge.id));
        }

        auto fromIt = adj_.find(currentEdge.u);
        auto toIt = adj_.find(currentEdge.v);
        if (fromIt == adj_.end() || toIt == adj_.end() ||
            !fromIt->second.count(currentEdge.id) ||
            !toIt->second.count(currentEdge.id)) {
            return failInvariant(
                why, "cạnh " + std::to_string(currentEdge.id) +
                         " thiếu trong danh sách kề");
        }

        const auto key = std::make_pair(std::min(currentEdge.u, currentEdge.v),
                                        std::max(currentEdge.u, currentEdge.v));
        if (!seenPairs.insert(key).second) {
            return failInvariant(
                why, "cạnh song song " + std::to_string(currentEdge.id));
        }
        if (!(currentEdge.lengthKm > 0.0) || !(currentEdge.timeH > 0.0)) {
            return failInvariant(why, "trọng số không dương");
        }
        if (std::fabs(currentEdge.timeH -
                      currentEdge.lengthKm / currentEdge.speedKmh) > 1e-12) {
            return failInvariant(why, "t != s/v");
        }
    }

    for (const auto& item : adj_) {
        if (!hasNode(item.first)) {
            return failInvariant(why, "adj_ chứa đỉnh không tồn tại");
        }
        for (int edgeId : item.second) {
            auto edgeIt = edges_.find(edgeId);
            if (edgeIt == edges_.end()) {
                return failInvariant(why, "adj_ trỏ tới cạnh đã xóa");
            }
            if (edgeIt->second.u != item.first && edgeIt->second.v != item.first) {
                return failInvariant(why, "adj_ chứa cạnh không kề");
            }
        }
    }

    return true;
}
```

`findEdge(u, v)` chỉ duyệt các cạnh liên thuộc của `u`: $O(\deg(u))$. `checkInvariants` kiểm tra
đúng những gì đề yêu cầu ở Test Gate 1: không cạnh mồ côi, không khuyên, không cạnh song song,
danh sách kề khớp hai chiều, trọng số dương và $t = s/v$ chính xác tới $10^{-12}$. `CoreApi` cũng
gọi hàm này sau khi nạp đồ thị từ Web.

### Bộ test tự viết

Dự án không dùng GoogleTest hay Catch2 mà tự viết một framework khoảng 100 dòng:

```cpp
struct TestCase {
    std::string name;
    std::function<void()> fn;
};

inline std::vector<TestCase>& registry() {
    static std::vector<TestCase> tests;
    return tests;
}

inline int& currentFailures() {
    static int failures = 0;
    return failures;
}

inline long long& totalChecks() {
    static long long checks = 0;
    return checks;
}

struct Registrar {
    Registrar(const char* name, std::function<void()> fn) {
        registry().push_back({name, fn});
    }
};

inline void reportFailure(const char* file, int line, const std::string& what) {
    ++currentFailures();
    std::printf("    [FAIL] %s:%d  %s\n", file, line, what.c_str());
}

inline int runAll(const char* suiteName) {
    std::printf("=== %s ===\n", suiteName);
    int failedCases = 0;
    for (const auto& tc : registry()) {
        currentFailures() = 0;
        tc.fn();
        if (currentFailures() == 0) {
            std::printf("  [PASS] %s\n", tc.name.c_str());
        } else {
            std::printf("  [FAIL] %s (%d lỗi)\n", tc.name.c_str(), currentFailures());
            ++failedCases;
        }
    }
    const int total = registry().size();
    std::printf("--- %s: %d/%d test case PASS, %lld phép kiểm tra ---\n", suiteName,
                total - failedCases, total, totalChecks());
    return failedCases == 0 ? 0 : 1;
}

}  // namespace testfw

#define TF_CONCAT_INNER(a, b) a##b
#define TF_CONCAT(a, b) TF_CONCAT_INNER(a, b)

#define TEST_CASE(name)                                                       \
    static void name();                                                       \
    static testfw::Registrar TF_CONCAT(registrar_, name)(#name, &name);       \
    static void name()

#define CHECK(cond)                                                           \
    do {                                                                      \
        ++testfw::totalChecks();                                              \
        if (!(cond)) testfw::reportFailure(__FILE__, __LINE__, "CHECK(" #cond ")"); \
    } while (0)

#define CHECK_NEAR(actual, expected, eps)                                     \
    do {                                                                      \
        ++testfw::totalChecks();                                              \
        const double tf_a = static_cast<double>(actual);                      \
        const double tf_e = static_cast<double>(expected);                    \
        if (!(std::fabs(tf_a - tf_e) <= (eps))) {                             \
            testfw::reportFailure(__FILE__, __LINE__,                         \
                std::string("CHECK_NEAR(" #actual ", " #expected "): ") +     \
                std::to_string(tf_a) + " != " + std::to_string(tf_e));        \
        }                                                                     \
    } while (0)

#define TEST_MAIN(suite)                                                      \
```

Macro `TEST_CASE(name)` sinh ra ba thứ: khai báo hàm `name`, một biến `static` kiểu `Registrar`
(constructor của nó đẩy hàm vào `registry()` **trước khi `main` chạy**), và phần đầu định nghĩa
hàm để thân `{ ... }` bạn viết nối vào. Bản mới **bỏ `CHECK_THROWS`** vì không còn ngoại lệ:
thất bại được kiểm tra bằng `CHECK(!f(...))`.

Vì mọi hàm giờ cần biến `errorMessage` và tham số ra, test sẽ rất dài nếu viết thẳng. File
`graph_test_helpers.hpp` gói lại thành các hàm ngắn **dừng chương trình ngay** khi bước dựng dữ
liệu thất bại (vì đó là lỗi của chính bài test, không phải thứ đang được kiểm):

```cpp
inline int addTestNode(amb::Graph& graph, double x, double y) {
    int nodeId = -1;
    std::string errorMessage;
    if (!graph.addNode(x, y, nodeId, errorMessage)) {
        std::cerr << "Test setup failed while adding node: " << errorMessage << std::endl;
        std::abort();
    }
    return nodeId;
}

inline int addTestEdge(amb::Graph& graph, int from, int to, amb::RoadType type,
                       double lengthKm = 0.0, double speedKmh = 0.0) {
    int edgeId = -1;
    std::string errorMessage;
    if (!graph.addEdge(from, to, type, lengthKm, speedKmh, edgeId, errorMessage)) {
        std::cerr << "Test setup failed while adding edge: " << errorMessage << std::endl;
        std::abort();
    }
    return edgeId;
}
```

Ba test tiêu biểu của Phase 1:

```cpp
TEST_CASE(time_formula_three_road_types) {
    Graph graph;
    const int a = addTestNode(graph, 0, 0);
    const int b = addTestNode(graph, 60, 0);
    const int c = addTestNode(graph, 120, 0);
    const int d = addTestNode(graph, 180, 0);

    const int e1 = addTestEdge(graph, a, b, RoadType::Highway);
    const int e2 = addTestEdge(graph, b, c, RoadType::Main);
    const int e3 = addTestEdge(graph, c, d, RoadType::Local);

    CHECK_NEAR(testEdge(graph, e1).lengthKm, 1.0, 1e-12);
    CHECK_NEAR(testEdge(graph, e1).timeMin, 0.75, 1e-12);
    CHECK_NEAR(testEdge(graph, e2).timeMin, 1.20, 1e-12);
    CHECK_NEAR(testEdge(graph, e3).timeMin, 2.00, 1e-12);
}

TEST_CASE(invalid_graph_inputs_return_false) {
    Graph graph;
    std::string errorMessage;
    int nodeId = -1;
    int edgeId = -1;

    CHECK(graph.addNode(0.0, 0.0, nodeId, errorMessage));
    CHECK(!graph.addNode(0.0, 0.0, nodeId, errorMessage));
    CHECK(!graph.addEdge(nodeId, nodeId, RoadType::Main, 1.0, 0.0,
                         edgeId, errorMessage));
    CHECK(!errorMessage.empty());
    CHECK(!graph.removeNode(999, errorMessage));
    CHECK(!graph.removeEdge(999, errorMessage));
}

TEST_CASE(move_node_returns_false_and_keeps_old_position_when_invalid) {
    Graph graph;
    const int firstNode = addTestNode(graph, 0.0, 0.0);
    const int secondNode = addTestNode(graph, 60.0, 0.0);
    addTestEdge(graph, firstNode, secondNode, RoadType::Main, 1.0);

    std::string errorMessage;
    const bool moved = graph.moveNode(firstNode, 60.0, 0.0, true, errorMessage);

    CHECK(!moved);
    CHECK(!errorMessage.empty());
    CHECK_NEAR(testNode(graph, firstNode).x, 0.0, 1e-12);
    CHECK_NEAR(testNode(graph, firstNode).y, 0.0, 1e-12);
    CHECK(graph.checkInvariants());
}
```

Đoạn đường 1 km: cao tốc 80 km/h mất 0,75 phút; đường chính 50 km/h mất 1,2 phút; đường nhánh
30 km/h mất 2 phút. Test `stress_random_add_remove_keeps_invariants` chạy 3.000 thao tác thêm/xóa
ngẫu nhiên (hạt giống `20261130`), gọi `checkInvariants()` sau **mỗi** thao tác và yêu cầu hơn
1.000 thao tác thành công.

**Checkpoint 3.** Thêm `src/road_type.cpp`, `src/geometry.cpp`, `src/graph.cpp` vào
`add_library`, chỉ để `test_phase1_graph` trong `AMB_TESTS`, chạy `ctest`:
`Phase 1 - Core Graph: 8/8 test case PASS, 35 phép kiểm tra`.

## Bước 4: `planar_insert` — giữ đồ thị luôn phẳng

**Mục tiêu.** Khi người dùng nối hai điểm, đoạn mới có thể cắt nhiều đoạn cũ. Thuật toán phải
tạo đỉnh giao lộ ở mọi chỗ cắt, tách các cạnh bị cắt, gộp các giao điểm quá gần nhau, rồi nối
một chuỗi cạnh mới từ $A$ tới $B$ đi qua các giao lộ đó. Kết quả: hình vẽ luôn là một **phép
nhúng phẳng** — hai cạnh chỉ gặp nhau tại đỉnh chung.

```cpp
struct PlanarInsertOptions {
    double mergeRadius = MERGE_RADIUS;
    double tJunctionRadius = TJUNC_RADIUS;
    bool autoSplit = true;
};

struct EdgeSnapResult {
    bool hit = false;
    int edgeId = -1;
    Point point;
    double lambda = 0.0;
    double distPx = 0.0;
};

struct AddNodeSnapResult {
    int nodeId = -1;
    bool created = false;
    bool snappedToEdge = false;
    int splitEdgeId = -1;
    std::vector<int> createdEdges;
};

EdgeSnapResult findEdgeSnap(const Graph& graph, Point point, double maxRadius = TJUNC_RADIUS,
                            double endpointExcludeRadius = MERGE_RADIUS);
bool addNodeWithSnap(Graph& graph, double x, double y, AddNodeSnapResult& result,
                     std::string& errorMessage, const PlanarInsertOptions& options = {});
bool insertRoadPlanar(Graph& graph, int a, int b, RoadType type, double lengthKm, double speedKmh,
                      AddRoadResult& result, std::string& errorMessage,
                      const PlanarInsertOptions& options = {});
```

> Lưu ý quan trọng khi bảo vệ: **Web không gọi bước này**. `CoreApi` không xuất
> `insertRoadPlanar`; trang Web chỉnh sửa đồ thị bằng bản JS (`web/js/core/planar_insert.js`,
> bước 9). Bản C++ vẫn được giữ, có 4 test riêng, và là “bản chuẩn” để so sánh.

### Tách một cạnh tại một đỉnh

```cpp
bool Graph::splitEdgeAt(int edgeId, int nodeId, std::pair<int, int>& newEdges,
                        bool recalcFromCoords, std::string& errorMessage) {
    errorMessage.clear();
    newEdges = {-1, -1};

    Edge oldEdge;
    if (!getEdge(edgeId, oldEdge)) {
        errorMessage = "Không tồn tại cạnh có id " + std::to_string(edgeId);
        return false;
    }

    Node fromNode;
    Node toNode;
    Node splitNode;
    if (!readNode(*this, oldEdge.u, fromNode, errorMessage) ||
        !readNode(*this, oldEdge.v, toNode, errorMessage) ||
        !readNode(*this, nodeId, splitNode, errorMessage)) {
        return false;
    }

    if (nodeId == oldEdge.u || nodeId == oldEdge.v) {
        newEdges = {edgeId, -1};
        return true;
    }

    const double firstLengthPx = distance(fromNode.pos(), splitNode.pos());
    const double secondLengthPx = distance(splitNode.pos(), toNode.pos());
    double firstLengthKm = 0.0;
    double secondLengthKm = 0.0;

    if (recalcFromCoords || firstLengthPx + secondLengthPx < EPS) {
        firstLengthKm = std::max(1e-4, pixelsToKm(firstLengthPx));
        secondLengthKm = std::max(1e-4, pixelsToKm(secondLengthPx));
    } else {
        firstLengthKm = oldEdge.lengthKm * firstLengthPx / (firstLengthPx + secondLengthPx);
        secondLengthKm = std::max(1e-6, oldEdge.lengthKm - firstLengthKm);
    }

    if (!removeEdge(edgeId, errorMessage)) {
        return false;
    }

    int firstEdgeId = findEdge(oldEdge.u, nodeId);
    if (firstEdgeId == -1 &&
        !addEdge(oldEdge.u, nodeId, oldEdge.type, firstLengthKm, oldEdge.speedKmh,
                 firstEdgeId, errorMessage)) {
        return false;
    }

    int secondEdgeId = findEdge(nodeId, oldEdge.v);
    if (secondEdgeId == -1 &&
        !addEdge(nodeId, oldEdge.v, oldEdge.type, secondLengthKm, oldEdge.speedKmh,
                 secondEdgeId, errorMessage)) {
        return false;
    }

    newEdges = {firstEdgeId, secondEdgeId};
    return true;
}
```

Cạnh $CD$ có quãng đường $s$ bị tách tại $X$. Nếu $X$ nằm đúng trên đoạn (`recalcFromCoords` =
`false`), quãng đường chia theo tỉ lệ độ dài: $s_1 = s \cdot \dfrac{|CX|}{|CX| + |XD|}$ và
$s_2 = s - s_1$ — tổng được bảo toàn. Nếu $X$ là một đỉnh có sẵn hơi lệch khỏi đoạn (do bắt dính
trong bán kính 12 px), quãng đường hai mảnh được tính lại từ tọa độ. Hai mảnh giữ nguyên loại
đường và vận tốc. Hàm này **không** tự làm trên bản sao: nó luôn được gọi bên trong một
`workingGraph` của hàm cha.

### Bấm gần cạnh thì tạo ngã ba

```cpp
EdgeSnapResult findEdgeSnap(const Graph& graph, Point point, double maxRadius,
                            double endpointExcludeRadius) {
    EdgeSnapResult best;
    best.distPx = maxRadius + 1.0;

    for (int edgeId : graph.edgeIds()) {
        Edge currentEdge;
        Node fromNode;
        Node toNode;
        if (!graph.getEdge(edgeId, currentEdge) ||
            !graph.getNode(currentEdge.u, fromNode) ||
            !graph.getNode(currentEdge.v, toNode)) {
            continue;
        }

        const ClosestPointResult closest = closestPointOnSegment(
            fromNode.pos(), toNode.pos(), point);
        if (closest.dist > maxRadius) {
            continue;
        }

        const bool nearEndpoint = distance(closest.point, fromNode.pos()) <= endpointExcludeRadius ||
                                  distance(closest.point, toNode.pos()) <= endpointExcludeRadius;
        if (nearEndpoint) {
            continue;
        }

        if (closest.dist < best.distPx) {
            best.hit = true;
            best.edgeId = edgeId;
            best.point = closest.point;
            best.lambda = closest.lambda;
            best.distPx = closest.dist;
        }
    }

    return best;
}
```

```cpp
bool addNodeWithSnap(Graph& graph, double x, double y, AddNodeSnapResult& result,
                     std::string& errorMessage, const PlanarInsertOptions& options) {
    errorMessage.clear();
    result = AddNodeSnapResult();

    Graph workingGraph = graph;
    const Point point{x, y};
    const int existingNodeId = workingGraph.findNodeNear(point, options.mergeRadius);

    if (existingNodeId != -1) {
        result.nodeId = existingNodeId;
        result.created = false;
        return true;
    }

    if (options.autoSplit) {
        const EdgeSnapResult snap = findEdgeSnap(workingGraph, point,
                                                 options.tJunctionRadius,
                                                 options.mergeRadius);
        if (snap.hit) {
            int newNodeId = -1;
            if (!workingGraph.addNode(snap.point.x, snap.point.y, newNodeId, errorMessage)) {
                return false;
            }

            std::pair<int, int> pieces;
            if (!workingGraph.splitEdgeAt(snap.edgeId, newNodeId, pieces, false, errorMessage)) {
                return false;
            }

            result.nodeId = newNodeId;
            result.created = true;
            result.snappedToEdge = true;
            result.splitEdgeId = snap.edgeId;
            if (pieces.first != -1) {
                result.createdEdges.push_back(pieces.first);
            }
            if (pieces.second != -1) {
                result.createdEdges.push_back(pieces.second);
            }

            graph = workingGraph;
            return true;
        }
    }

    if (!workingGraph.addNode(x, y, result.nodeId, errorMessage)) {
        return false;
    }

    result.created = true;
    graph = workingGraph;
    return true;
}
```

`addNodeWithSnap` theo thứ tự ưu tiên: (1) có đỉnh trong vòng 12 px thì **dùng lại** đỉnh đó;
(2) cách thân một cạnh không quá 10 px thì đặt đỉnh mới **đúng tại hình chiếu vuông góc** rồi tách
cạnh; (3) còn lại thì tạo đỉnh tự do. Mọi thay đổi diễn ra trên `workingGraph`; chỉ khi thành
công mới `graph = workingGraph;`.

### Thuật toán chèn cạnh phẳng — năm giai đoạn

**Giai đoạn 1: kiểm tra đầu vào, tạo bản sao, gom các đỉnh nằm sẵn trên đoạn $AB$.**

```cpp
bool insertRoadPlanar(Graph& graph, int a, int b, RoadType type, double lengthKm,
                      double speedKmh, AddRoadResult& result, std::string& errorMessage,
                      const PlanarInsertOptions& options) {
    errorMessage.clear();
    result = AddRoadResult();

    if (!graph.hasNode(a) || !graph.hasNode(b)) {
        errorMessage = "Điểm đầu/cuối của đường không tồn tại";
        return false;
    }
    if (a == b) {
        errorMessage = "Không thể nối một điểm với chính nó";
        return false;
    }

    double resolvedSpeed = 0.0;
    if (!resolveSpeed(type, speedKmh, resolvedSpeed, errorMessage)) {
        return false;
    }

    Node firstNode;
    Node secondNode;
    if (!readNode(graph, a, firstNode, errorMessage) ||
        !readNode(graph, b, secondNode, errorMessage)) {
        return false;
    }

    const Point firstPoint = firstNode.pos();
    const Point secondPoint = secondNode.pos();
    const double lineLengthPx = distance(firstPoint, secondPoint);
    if (lengthKm <= 0.0) {
        lengthKm = pixelsToKm(lineLengthPx);
    }
    if (!std::isfinite(lengthKm) || lengthKm <= 0.0) {
        errorMessage = "Quãng đường phải lớn hơn 0 km";
        return false;
    }
    if (graph.findEdge(a, b) != -1) {
        errorMessage = "Đã có đường nối " + firstNode.label + " - " + secondNode.label;
        return false;
    }

    // Lam tren ban sao de neu co loi thi do thi goc khong bi thay doi nua chung.
    Graph workingGraph = graph;

    if (!options.autoSplit) {
        int newEdgeId = -1;
        if (!workingGraph.addEdge(a, b, type, lengthKm, resolvedSpeed, newEdgeId, errorMessage)) {
            return false;
        }
        result.createdEdges.push_back(newEdgeId);
        graph = workingGraph;
        return true;
    }

    const double mergeRadius = std::max(EPS, options.mergeRadius);
    std::vector<SplitPoint> points;
    std::vector<std::pair<int, int>> endpointSplits;

    for (int nodeId : workingGraph.nodeIds()) {
        if (nodeId == a || nodeId == b) {
            continue;
        }

        Node currentNode;
        if (!readNode(workingGraph, nodeId, currentNode, errorMessage)) {
            return false;
        }

        double lambda = 0.0;
        if (pointOnSegmentInterior(firstPoint, secondPoint, currentNode.pos(), &lambda, EPS)) {
            SplitPoint splitPoint;
            splitPoint.lambda = lambda;
            splitPoint.nodeId = nodeId;
            splitPoint.pos = currentNode.pos();
            points.push_back(splitPoint);
        }
    }
```

Dòng `Graph workingGraph = graph;` là thay đổi lớn nhất so với bản cũ: **mọi** giai đoạn sau làm
trên bản sao. Nhờ vậy, dù lỗi xảy ra ở bất cứ đâu (kể cả khi đã tạo đỉnh, đã tách cạnh), đồ thị
gốc vẫn nguyên vẹn.

**Giai đoạn 2: dò giao với mọi cạnh có sẵn.**

```cpp
    for (int edgeId : workingGraph.edgeIds()) {
        Edge currentEdge;
        Node fromNode;
        Node toNode;
        if (!readEdge(workingGraph, edgeId, currentEdge, errorMessage) ||
            !readNode(workingGraph, currentEdge.u, fromNode, errorMessage) ||
            !readNode(workingGraph, currentEdge.v, toNode, errorMessage)) {
            return false;
        }

        const Point pointC = fromNode.pos();
        const Point pointD = toNode.pos();
        const SegmentIntersection intersection =
            intersectSegments(firstPoint, secondPoint, pointC, pointD);

        if (intersection.relation == SegmentRelation::CollinearOverlap) {
            errorMessage = "Đường mới chồng lấn lên đường " + fromNode.label +
                           " - " + toNode.label;
            return false;
        }

        const bool sharesEndpoint = currentEdge.u == a || currentEdge.u == b ||
                                    currentEdge.v == a || currentEdge.v == b;
        if (sharesEndpoint) {
            continue;
        }

        if (intersection.relation == SegmentRelation::Proper) {
            if (distance(intersection.point, firstPoint) <= mergeRadius) {
                endpointSplits.push_back({edgeId, a});
                continue;
            }
            if (distance(intersection.point, secondPoint) <= mergeRadius) {
                endpointSplits.push_back({edgeId, b});
                continue;
            }

            const int nearNodeId = workingGraph.findNodeNear(
                intersection.point, mergeRadius);
            SplitPoint splitPoint;
            if (nearNodeId != -1) {
                Node nearNode;
                if (!readNode(workingGraph, nearNodeId, nearNode, errorMessage)) {
                    return false;
                }
                splitPoint.nodeId = nearNodeId;
                splitPoint.pos = nearNode.pos();
                splitPoint.lambda = std::max(0.0, std::min(1.0,
                    projectParam(firstPoint, secondPoint, splitPoint.pos)));
            } else {
                splitPoint.nodeId = -1;
                splitPoint.pos = intersection.point;
                splitPoint.lambda = intersection.lambda;
            }
            splitPoint.crossedEdges.push_back(edgeId);
            points.push_back(splitPoint);
        } else if (intersection.relation == SegmentRelation::Touch) {
            if (pointOnSegmentInterior(pointC, pointD, firstPoint, nullptr, EPS)) {
                endpointSplits.push_back({edgeId, a});
            }
            if (pointOnSegmentInterior(pointC, pointD, secondPoint, nullptr, EPS)) {
                endpointSplits.push_back({edgeId, b});
            }
        }
    }
```

Mỗi cạnh $CD$ cho một trong các kết quả: chồng lấn thẳng hàng → **trả `false` ngay**; chung đầu
mút với $AB$ → bỏ qua; cắt chéo gần $A$ hoặc $B$ (trong 12 px) → ghi vào `endpointSplits` để tách
$CD$ tại chính $A$ hoặc $B$; cắt chéo ở giữa → một `SplitPoint`, gắn với đỉnh có sẵn nếu có đỉnh
trong 12 px; chữ T (một đầu mút của $AB$ nằm trên thân $CD$) → cũng vào `endpointSplits`.

**Giai đoạn 3: sắp theo $\lambda$ và gộp các điểm gần nhau.**

Hàm so sánh được đặt tên trong anonymous namespace ở đầu `planar_insert.cpp`:

```cpp
bool compareSplitPointByPosition(const SplitPoint& left, const SplitPoint& right) {
    return left.lambda < right.lambda;
}
```

Nhờ vậy, cả hai lần sắp xếp đều gọi cùng một hàm:

```cpp
    std::sort(points.begin(), points.end(), compareSplitPointByPosition);

    std::vector<SplitPoint> mergedPoints;
    for (const SplitPoint& currentPoint : points) {
        bool wasMerged = false;

        for (SplitPoint& existingPoint : mergedPoints) {
            if (distance(existingPoint.pos, currentPoint.pos) > mergeRadius) {
                continue;
            }

            if (existingPoint.nodeId == -1 && currentPoint.nodeId != -1) {
                existingPoint.nodeId = currentPoint.nodeId;
                existingPoint.pos = currentPoint.pos;
                existingPoint.lambda = currentPoint.lambda;
            } else if (existingPoint.nodeId == -1 && currentPoint.nodeId == -1) {
                existingPoint.pos = (existingPoint.pos + currentPoint.pos) * 0.5;
                existingPoint.lambda = std::max(0.0, std::min(1.0,
                    projectParam(firstPoint, secondPoint, existingPoint.pos)));
            }

            existingPoint.crossedEdges.insert(existingPoint.crossedEdges.end(),
                                              currentPoint.crossedEdges.begin(),
                                              currentPoint.crossedEdges.end());
            wasMerged = true;
            break;
        }

        if (!wasMerged) {
            mergedPoints.push_back(currentPoint);
        }
    }

    for (SplitPoint& splitPoint : mergedPoints) {
        if (splitPoint.nodeId != -1) {
            continue;
        }

        const int nearNodeId = workingGraph.findNodeNear(splitPoint.pos, mergeRadius);
        if (nearNodeId != -1 && nearNodeId != a && nearNodeId != b) {
            Node nearNode;
            if (!readNode(workingGraph, nearNodeId, nearNode, errorMessage)) {
                return false;
            }
            splitPoint.nodeId = nearNodeId;
            splitPoint.pos = nearNode.pos();
            splitPoint.lambda = std::max(0.0, std::min(1.0,
                projectParam(firstPoint, secondPoint, splitPoint.pos)));
        }
    }

    std::sort(mergedPoints.begin(), mergedPoints.end(), compareSplitPointByPosition);
```

Quy tắc gộp: điểm “thật” (đã là đỉnh có sẵn) thắng điểm “ảo” (giao điểm chưa có đỉnh); hai điểm
ảo thì lấy **trung điểm**. Danh sách `crossedEdges` của hai điểm được nối lại, vì đỉnh gộp phải
tách cả hai cạnh. Sau khi gộp, trung điểm có thể rơi gần một đỉnh cũ, nên vòng `for` thứ hai
kiểm tra lại. Cuối cùng sắp lại theo $\lambda$ để chuỗi cạnh mới đi đúng thứ tự từ $A$ tới $B$.

**Giai đoạn 4: kiểm tra chồng lấn qua đỉnh trung gian.**

```cpp
    std::set<int> edgesToRemove;
    for (const SplitPoint& splitPoint : mergedPoints) {
        for (int edgeId : splitPoint.crossedEdges) {
            edgesToRemove.insert(edgeId);
        }
    }
    for (const auto& endpointSplit : endpointSplits) {
        edgesToRemove.insert(endpointSplit.first);
    }

    int previousNode = a;
    for (const SplitPoint& splitPoint : mergedPoints) {
        if (splitPoint.nodeId == -1 || splitPoint.nodeId == previousNode) {
            continue;
        }

        const int existingEdgeId = workingGraph.findEdge(previousNode, splitPoint.nodeId);
        if (existingEdgeId != -1 && edgesToRemove.count(existingEdgeId) == 0) {
            Node overlapNode;
            if (!readNode(workingGraph, splitPoint.nodeId, overlapNode, errorMessage)) {
                return false;
            }
            errorMessage = "Đường mới chồng lên đường có sẵn tại " + overlapNode.label;
            return false;
        }
        previousNode = splitPoint.nodeId;
    }

    if (previousNode != -1 && previousNode != b) {
        const int existingEdgeId = workingGraph.findEdge(previousNode, b);
        if (existingEdgeId != -1 && edgesToRemove.count(existingEdgeId) == 0) {
            errorMessage = "Đường mới chồng lên đường có sẵn tại " + secondNode.label;
            return false;
        }
    }
```

Nếu chuỗi $A \to sp_1 \to \dots \to B$ có một bước trùng với cạnh **đã có và sẽ không bị tách**,
nghĩa là đường mới chạy đè lên đường cũ qua một đỉnh trung gian → từ chối.

**Giai đoạn 5: thực thi trên bản sao rồi gán lại.**

```cpp
    std::set<int> alreadySplitEdges;
    for (SplitPoint& splitPoint : mergedPoints) {
        if (splitPoint.nodeId == -1) {
            if (!workingGraph.addNode(splitPoint.pos.x, splitPoint.pos.y,
                                      workingGraph.nextIntersectionLabel(), true,
                                      splitPoint.nodeId, errorMessage)) {
                return false;
            }
            result.createdNodes.push_back(splitPoint.nodeId);
        } else if (!splitPoint.crossedEdges.empty()) {
            result.mergedNodes.push_back(splitPoint.nodeId);
        }

        for (int crossedEdgeId : splitPoint.crossedEdges) {
            if (alreadySplitEdges.count(crossedEdgeId) > 0 ||
            !workingGraph.hasEdge(crossedEdgeId)) {
                continue;
            }

            Edge crossedEdge;
            Node crossedFrom;
            Node crossedTo;
            if (!readEdge(workingGraph, crossedEdgeId, crossedEdge, errorMessage) ||
                !readNode(workingGraph, crossedEdge.u, crossedFrom, errorMessage) ||
                !readNode(workingGraph, crossedEdge.v, crossedTo, errorMessage)) {
                return false;
            }

            if (splitPoint.nodeId == crossedEdge.u || splitPoint.nodeId == crossedEdge.v) {
                continue;
            }

            const bool recalcFromCoords = !pointOnSegmentInterior(
                crossedFrom.pos(), crossedTo.pos(), splitPoint.pos, nullptr, 0.5);
            std::pair<int, int> pieces;
            if (!workingGraph.splitEdgeAt(crossedEdgeId, splitPoint.nodeId,
                                          pieces, recalcFromCoords, errorMessage)) {
                return false;
            }

            alreadySplitEdges.insert(crossedEdgeId);
            result.removedEdges.push_back(crossedEdgeId);
            if (pieces.first != -1) result.createdEdges.push_back(pieces.first);
            if (pieces.second != -1) result.createdEdges.push_back(pieces.second);
        }
    }

    for (const auto& endpointSplit : endpointSplits) {
        const int crossedEdgeId = endpointSplit.first;
        const int endpointNodeId = endpointSplit.second;
        if (alreadySplitEdges.count(crossedEdgeId) > 0 ||
            !workingGraph.hasEdge(crossedEdgeId)) {
            continue;
        }

        Edge crossedEdge;
        if (!readEdge(workingGraph, crossedEdgeId, crossedEdge, errorMessage)) {
            return false;
        }
        if (endpointNodeId == crossedEdge.u || endpointNodeId == crossedEdge.v) {
            continue;
        }

        std::pair<int, int> pieces;
        if (!workingGraph.splitEdgeAt(crossedEdgeId, endpointNodeId,
                                      pieces, true, errorMessage)) {
            return false;
        }

        alreadySplitEdges.insert(crossedEdgeId);
        result.removedEdges.push_back(crossedEdgeId);
        result.mergedNodes.push_back(endpointNodeId);
        if (pieces.first != -1) result.createdEdges.push_back(pieces.first);
        if (pieces.second != -1) result.createdEdges.push_back(pieces.second);
    }

    int previousSegmentNode = a;
    double previousLambda = 0.0;
    double usedLengthKm = 0.0;

    for (const SplitPoint& splitPoint : mergedPoints) {
        if (splitPoint.nodeId == previousSegmentNode || splitPoint.nodeId == b) {
            continue;
        }

        const double portion = std::max(1e-6, lengthKm *
            std::max(0.0, splitPoint.lambda - previousLambda));
        if (workingGraph.findEdge(previousSegmentNode, splitPoint.nodeId) == -1) {
            int newEdgeId = -1;
            if (!workingGraph.addEdge(previousSegmentNode, splitPoint.nodeId, type,
                                      portion, resolvedSpeed, newEdgeId, errorMessage)) {
                return false;
            }
            result.createdEdges.push_back(newEdgeId);
        }

        usedLengthKm += portion;
        previousSegmentNode = splitPoint.nodeId;
        previousLambda = splitPoint.lambda;
    }

    if (previousSegmentNode != b && workingGraph.findEdge(previousSegmentNode, b) == -1) {
        const double remainingLengthKm = std::max(1e-6, lengthKm - usedLengthKm);
        int newEdgeId = -1;
        if (!workingGraph.addEdge(previousSegmentNode, b, type, remainingLengthKm,
                                  resolvedSpeed, newEdgeId, errorMessage)) {
            return false;
        }
        result.createdEdges.push_back(newEdgeId);
    }

    graph = workingGraph;
    return true;
}
```

Ba vòng lặp: (a) tạo đỉnh giao lộ `I1, I2…` cho điểm ảo, tách các cạnh bị cắt; (b) tách các cạnh
bị chạm ở đầu mút $A$/$B$; (c) nối chuỗi cạnh mới, mỗi mảnh nhận quãng đường
$s \cdot (\lambda_{i} - \lambda_{i-1})$, mảnh cuối nhận **phần còn lại** để tổng bằng đúng $s$.
Tập `alreadySplitEdges` chặn việc tách một cạnh hai lần. Dòng `graph = workingGraph;` ở cuối là
điểm “commit” duy nhất.

Độ phức tạp: $O(V + E)$ để dò, cộng $O(k \log k + k^2)$ để sắp và gộp $k$ giao điểm dọc $AB$,
cộng $O(V + E)$ cho việc sao chép đồ thị. Với vài trăm cạnh trên Canvas là đủ nhanh.

**Checkpoint 4.** Thêm `src/planar_insert.cpp` và `test_phase2_intersection`. Kịch bản chữ X:
nối $A(0,0)$–$B(200,200)$ loại đường chính 10 km, rồi $C(0,200)$–$D(200,0)$ cao tốc 4 km. Kết
quả phải là 5 đỉnh, 4 cạnh, giao lộ `I1` tại (100, 100), tổng quãng đường vẫn đúng 14 km.
CTest: `Phase 2 - Planar Intersection: 4/4 test case PASS, 24 phép kiểm tra`.

## Bước 5: `shortest_path` — Dijkstra, Floyd–Warshall và công thức Euler

### Khai báo

```cpp
constexpr double INF = std::numeric_limits<double>::infinity();

struct ShortestPathTree {
    int source = -1;
    std::unordered_map<int, double> dist;
    std::unordered_map<int, int> parentEdge;

    double distanceTo(int nodeId) const;
    bool reachable(int nodeId) const { return dist.count(nodeId) > 0; }
};

struct PathResult {
    bool reachable = false;
    double timeH = INF;
    double timeMin = INF;
    double lengthKm = 0.0;
    std::vector<int> nodes;
    std::vector<int> edges;
};

struct DistanceMatrix {
    std::vector<int> nodeIds;
    std::unordered_map<int, int> indexOf;
    std::vector<std::vector<double>> time;

    int size() const { return nodeIds.size(); }
    bool getDistance(int fromNodeId, int toNodeId, double& result) const;
};

struct GraphEulerAnalysis {
    int vertices = 0;
    int edges = 0;
    int components = 0;
    int faces = 0;
    int oddDegreeCount = 0;
    double totalLengthKm = 0.0;
    double avgDegree = 0.0;
    bool isConnected = false;
    bool hasEulerCircuit = false;
    bool hasEulerPath = false;
    bool satisfiesPlanarBound = true;
};

bool dijkstra(const Graph& g, int source, ShortestPathTree& result, std::string& errorMessage);
bool pathFromTree(const Graph& g, const ShortestPathTree& tree, int target,
                  PathResult& result, std::string& errorMessage);
PathResult reversePath(const PathResult& path);
bool shortestPath(const Graph& g, int source, int target,
                  PathResult& result, std::string& errorMessage);

bool allPairsDijkstra(const Graph& g, DistanceMatrix& result, std::string& errorMessage);
DistanceMatrix floydWarshall(const Graph& g);
GraphEulerAnalysis analyzeGraph(const Graph& g);
```

`ShortestPathTree` là **cây đường đi ngắn nhất** gốc `source`: `dist[v]` là thời gian ngắn nhất
(giờ) tới `v`, `parentEdge[v]` là cạnh cuối cùng trên đường đi đó. Đỉnh không tới được thì
**không có mặt** trong `dist` — `reachable()` dựa vào đó. Một cây đủ để truy ra đường đi tới
**mọi** đỉnh, nên điều phối chỉ cần chạy Dijkstra một lần từ mỗi điểm tai nạn.

`DistanceMatrix::at()` cũ (dùng `.at()` có thể ném) được thay bằng `getDistance(..., double&)`
trả `bool`. `floydWarshall` và `analyzeGraph` không thể thất bại nên vẫn trả giá trị trực tiếp.

### Dijkstra với hàng đợi ưu tiên

```cpp
bool dijkstra(const Graph& graph, int source, ShortestPathTree& result,
              std::string& errorMessage) {
    errorMessage.clear();
    result = ShortestPathTree();

    if (!graph.hasNode(source)) {
        errorMessage = "Không tồn tại điểm nguồn " + std::to_string(source);
        return false;
    }

    result.source = source;
    result.dist[source] = 0.0;

    using QueueItem = std::pair<double, int>;
    std::priority_queue<QueueItem, std::vector<QueueItem>, std::greater<QueueItem>> queue;
    queue.push({0.0, source});

    while (!queue.empty()) {
        const double currentDistance = queue.top().first;
        const int currentNodeId = queue.top().second;
        queue.pop();

        if (currentDistance > result.dist[currentNodeId]) {
            continue;
        }

        std::vector<int> connectedEdges;
        if (!graph.getIncidentEdges(currentNodeId, connectedEdges)) {
            errorMessage = "Không tìm thấy danh sách cạnh kề của điểm " +
                           std::to_string(currentNodeId);
            return false;
        }

        for (int edgeId : connectedEdges) {
            Edge currentEdge;
            if (!graph.getEdge(edgeId, currentEdge)) {
                errorMessage = "Không tìm thấy cạnh " + std::to_string(edgeId);
                return false;
            }

            const int nextNodeId = currentEdge.other(currentNodeId);
            const double newDistance = currentDistance + currentEdge.timeH;
            auto distanceIt = result.dist.find(nextNodeId);

            if (distanceIt == result.dist.end() || newDistance < distanceIt->second) {
                result.dist[nextNodeId] = newDistance;
                result.parentEdge[nextNodeId] = edgeId;
                queue.push({newDistance, nextNodeId});
            }
        }
    }

    return true;
}
```

```cpp
bool pathFromTree(const Graph& graph, const ShortestPathTree& tree, int target,
                  PathResult& result, std::string& errorMessage) {
    errorMessage.clear();
    result = PathResult();

    if (!graph.hasNode(target)) {
        errorMessage = "Không tồn tại điểm đích " + std::to_string(target);
        return false;
    }

    if (!tree.reachable(target)) {
        // Khong co duong di la ket qua hop le, khong phai loi chuong trinh.
        result.reachable = false;
        return true;
    }

    result.reachable = true;
    result.timeH = tree.distanceTo(target);
    result.timeMin = result.timeH * MINUTES_PER_HOUR;

    int currentNodeId = target;
    result.nodes.push_back(currentNodeId);

    while (currentNodeId != tree.source) {
        auto parentIt = tree.parentEdge.find(currentNodeId);
        if (parentIt == tree.parentEdge.end()) {
            errorMessage = "Không thể truy vết đường đi ngắn nhất";
            result = PathResult();
            return false;
        }

        const int edgeId = parentIt->second;
        Edge currentEdge;
        if (!graph.getEdge(edgeId, currentEdge)) {
            errorMessage = "Không tìm thấy cạnh khi truy vết đường đi";
            result = PathResult();
            return false;
        }

        result.edges.push_back(edgeId);
        result.lengthKm += currentEdge.lengthKm;
        currentNodeId = currentEdge.other(currentNodeId);
        result.nodes.push_back(currentNodeId);
    }

    std::reverse(result.nodes.begin(), result.nodes.end());
    std::reverse(result.edges.begin(), result.edges.end());
    return true;
}
```

- `std::priority_queue<QueueItem, std::vector<QueueItem>, std::greater<QueueItem>>` là
  **min-heap** theo cặp `(khoảng cách, đỉnh)`; mặc định `priority_queue` là max-heap, nên phải
  truyền `std::greater`.
- Dòng `if (currentDistance > result.dist[currentNodeId]) continue;` là kỹ thuật **xóa lười**
  (*lazy deletion*). Mục code khó giải thích vì sao vẫn đúng.
- Trọng số là `currentEdge.timeH` — **thời gian**, không phải quãng đường. Đây là cốt lõi của đề:
  xe đi đường cao tốc dài hơn nhưng nhanh hơn vẫn được chọn.
- `pathFromTree` trả `true` với `reachable = false` khi không có đường — một **kết quả**, không
  phải lỗi. Nó đi ngược `parentEdge` từ đích về nguồn, cộng dồn `lengthKm`, rồi đảo ngược hai mảng.
- `reversePath` dùng cho điều phối: Dijkstra chạy **từ điểm tai nạn**, còn xe đi **từ trạm**, nên
  phải đảo đường đi lại (đồ thị vô hướng nên đường ngược vẫn hợp lệ và cùng thời gian).

Độ phức tạp: $O((V + E) \log V)$.

### Ma trận khoảng cách: hai cách tính để đối chiếu

```cpp
bool allPairsDijkstra(const Graph& graph, DistanceMatrix& result,
                      std::string& errorMessage) {
    errorMessage.clear();
    result = createEmptyMatrix(graph);

    for (int i = 0; i < result.size(); ++i) {
        ShortestPathTree tree;
        if (!dijkstra(graph, result.nodeIds[i], tree, errorMessage)) {
            result = DistanceMatrix();
            return false;
        }

        for (const auto& item : tree.dist) {
            auto indexIt = result.indexOf.find(item.first);
            if (indexIt == result.indexOf.end()) {
                errorMessage = "Không tìm thấy chỉ số đỉnh trong ma trận khoảng cách";
                result = DistanceMatrix();
                return false;
            }

            const int column = indexIt->second;
            result.time[i][column] = item.second;
        }
    }

    return true;
}
```

`allPairsDijkstra` chạy Dijkstra từ mỗi đỉnh: $O(V (V + E) \log V)$ — với đồ thị thưa nhanh hơn
Floyd–Warshall $O(V^3)$. Floyd–Warshall được giữ lại **chỉ để kiểm thử**: test
`stress_dijkstra_matches_floyd_warshall` sinh 100 cây ngẫu nhiên (3–20 đỉnh) và đòi hai ma trận
khớp nhau tới $10^{-9}$ ở mọi ô. Hai thuật toán khác hẳn nhau mà cho cùng kết quả là bằng chứng
mạnh rằng Dijkstra cài đúng.

### Liên thông, bậc lẻ và công thức Euler

```cpp
    std::unordered_set<int> visited;
    for (int startNodeId : nodeIds) {
        if (visited.count(startNodeId) > 0) {
            continue;
        }

        ++analysis.components;
        std::queue<int> queue;
        queue.push(startNodeId);
        visited.insert(startNodeId);

        while (!queue.empty()) {
            const int currentNodeId = queue.front();
            queue.pop();

            std::vector<int> connectedEdges;
            if (!graph.getIncidentEdges(currentNodeId, connectedEdges)) {
                continue;
            }

            for (int edgeId : connectedEdges) {
                Edge currentEdge;
                if (!graph.getEdge(edgeId, currentEdge)) {
                    continue;
                }

                const int nextNodeId = currentEdge.other(currentNodeId);
                if (visited.insert(nextNodeId).second) {
                    queue.push(nextNodeId);
                }
            }
        }
    }

    for (int nodeId : nodeIds) {
        std::vector<int> connectedEdges;
        if (!graph.getIncidentEdges(nodeId, connectedEdges)) {
            continue;
        }
        if (connectedEdges.size() % 2 != 0) {
            ++analysis.oddDegreeCount;
        }
    }

    analysis.faces = analysis.edges - analysis.vertices + analysis.components + 1;
    analysis.avgDegree = (2.0 * analysis.edges) / analysis.vertices;
    analysis.isConnected = analysis.components == 1;
    analysis.hasEulerCircuit = analysis.isConnected && analysis.edges > 0 && analysis.oddDegreeCount == 0;
    analysis.hasEulerPath = analysis.isConnected && analysis.edges > 0 &&
                            (analysis.oddDegreeCount == 0 || analysis.oddDegreeCount == 2);
    analysis.satisfiesPlanarBound = analysis.vertices < 3 || analysis.edges <= 3 * analysis.vertices - 6;
    return analysis;
}
```

- Số thành phần liên thông $C$ đếm bằng **BFS** lặp: mỗi lần gặp đỉnh chưa thăm là một thành
  phần mới.
- **Công thức Euler** cho đồ thị phẳng có $C$ thành phần: $V - E + F = C + 1$, suy ra
  $F = E - V + C + 1$ (tính cả miền ngoài vô hạn). Với $C = 1$ là công thức quen thuộc
  $V - E + F = 2$.
- **Đường đi Euler** tồn tại khi đồ thị liên thông và có 0 hoặc 2 đỉnh bậc lẻ; **chu trình
  Euler** khi có 0 đỉnh bậc lẻ.
- **Bất đẳng thức phẳng** $E \le 3V - 6$ (với $V \ge 3$) là điều kiện **cần** để đồ thị đơn là
  phẳng.

> **Lưu ý khi vấn đáp.** Hàm C++ này chỉ được dùng trong test; Web tính Euler bằng
> `graph_stats.js`. Bản C++ coi đồ thị có đỉnh cô lập là “không liên thông” nên trả
> `hasEulerPath = false`; bản JS chỉ xét thành phần có cạnh, đúng định nghĩa sách giáo khoa hơn.

**Checkpoint 5.** Ba đỉnh $A(0,0)$, $B(60,0)$, $C(30,30)$: $A$–$B$ đường nhánh 3 km (6 phút),
$A$–$C$ và $C$–$B$ cao tốc 3,2 km mỗi đoạn. Dijkstra phải chọn $A \to C \to B$: 6,4 km nhưng
chỉ 4,8 phút. `dijkstra(g, 999, ...)` phải trả `false`. Hình vuông 4 đỉnh 4 cạnh: $C = 1$,
$F = 2$, có chu trình Euler.

## Bước 6: K-Center Exact và quản lý trạm

### Mô hình bài toán

Cho ma trận thời gian $d(i, j)$ giữa mọi cặp đỉnh. Chọn tập $S$ gồm $k$ đỉnh làm trạm. Mỗi đỉnh
$i$ được phục vụ bởi trạm gần nhất: $d(i, S) = \min_{s \in S} d(s, i)$. **K-Center (minimax)**
tìm

$$S^* = \arg\min_{|S| = k} \; \max_{i \in V} d(i, S).$$

Với $k = 1$, nghiệm là **tâm đồ thị** (đỉnh có độ lệch tâm nhỏ nhất). K-Center là NP-khó khi $k$
là tham số tự do, nhưng với $n$ nhỏ (bản đồ mẫu $n = 13$, HCMUE $n = 10$) thì vét cạn
$\binom{n}{k}$ tổ hợp là hoàn toàn khả thi. Bản Lite **chỉ giữ vét cạn** — kết quả luôn tối ưu.

```cpp
struct StationAssignment {
    int nodeId = -1;         // đỉnh được gán
    int stationNodeId = -1;  // trạm gần nhất
    double timeMin = 0.0;    // thời gian đi ngắn nhất tới trạm
};

struct ExactPlacementResult {
    std::vector<int> stationNodeIds;  // đúng k ID, tăng dần (lexicographic)
    double maxTimeMin = 0.0;          // objective minimax (phút)
    bool exact = true;
    std::vector<StationAssignment> assignments;  // mỗi node đúng một assignment
};

// Trả false + errorMessage nếu: k ngoài [1, |V|], đồ thị rỗng, hoặc không tồn
// tại nghiệm hữu hạn (đồ thị không liên thông và k không đủ phủ mọi component).
bool placeStationsExact(const Graph& graph, int k, ExactPlacementResult& result,
                        std::string& errorMessage);

// Số tổ hợp C(n,k) dạng double để tài liệu/kiểm thử mô tả độ phức tạp.
double exactCombinationCount(int n, int k);
```

### Vét cạn với mảng tầng `nearest`

```cpp
constexpr double TIE = 1e-12;

// nearest[depth][i] = khoảng cách (giờ) từ node i tới trạm gần nhất trong
// depth trạm đã chọn. Nhờ mảng này, mỗi tổ hợp chỉ tốn O(n) thay vì O(n*k).
// Tổng: O(C(n,k) * n).
struct ExactSearch {
    const DistanceMatrix& matrix;
    int k = 0;
    std::vector<std::vector<double>> nearest;
    std::vector<int> current;
    std::vector<int> best;
    double bestMax = INF;

    ExactSearch(const DistanceMatrix& m, int kValue)
        : matrix(m), k(kValue),
          nearest(kValue + 1,
                  std::vector<double>(m.size(), INF)) {}

    void run() { search(0, 0); }

    void search(int start, int depth) {
        const int count = matrix.size();
        const int currentDepth = depth;

        if (depth == k) {
            double currentMax = 0.0;
            for (int i = 0; i < count; ++i) {
                currentMax = std::max(currentMax, nearest[currentDepth][i]);
            }
            // Enumeration theo index tăng dần nên "chỉ cập nhật khi tốt hơn
            // thật sự" cho tie-break lexicographic ổn định.
            if (best.empty() || currentMax < bestMax - TIE) {
                bestMax = currentMax;
                best = current;
            }
            return;
        }

        for (int center = start; center <= count - (k - depth); ++center) {
            const auto& row = matrix.time[center];
            for (int i = 0; i < count; ++i) {
                nearest[currentDepth + 1][i] =
                    std::min(nearest[currentDepth][i], row[i]);
            }
            current.push_back(center);
            search(center + 1, depth + 1);
            current.pop_back();
        }
    }
};
```

Đệ quy sinh mọi tổ hợp $k$ phần tử theo thứ tự tăng (`center` từ `start` tới `count - (k - depth)`,
để còn đủ chỗ cho các phần tử sau). Mẹo nằm ở **`nearest[depth][i]`** = khoảng cách từ đỉnh $i$
tới trạm gần nhất trong `depth` trạm đã chọn. Thêm trạm thứ `depth + 1` chỉ cần $O(n)$:
`nearest[d+1][i] = min(nearest[d][i], row[i])`. Tổng chi phí $O\big(\binom{n}{k} \cdot n\big)$.

So với bản cũ: bỏ `std::function` đệ quy, thay bằng một `struct` có phương thức `search` — rõ
ràng hơn và không tốn chi phí gọi gián tiếp. Chỉ còn một mục tiêu (minimax) nên tiêu chí phụ
“tổng thời gian” cũng bị bỏ; khi hai tổ hợp bằng nhau, **tổ hợp xuất hiện trước** (chỉ số nhỏ
hơn theo thứ tự từ điển) được giữ, vì chỉ cập nhật khi tốt hơn thật sự quá `TIE = 1e-12`.

### Hàm chính

```cpp
double exactCombinationCount(int n, int k) {
    if (k < 0 || k > n) return 0.0;
    double result = 1.0;
    for (int i = 1; i <= k; ++i) {
        result = result * (n - k + i) / i;
    }
    return result;
}

bool placeStationsExact(const Graph& graph, int k, ExactPlacementResult& result,
                        std::string& errorMessage) {
    errorMessage.clear();
    result = ExactPlacementResult();

    const int nodeCount = graph.nodeCount();
    if (nodeCount == 0) {
        errorMessage = "Bản đồ chưa có đỉnh nào để đặt trạm";
        return false;
    }
    if (k < 1 || k > nodeCount) {
        errorMessage = "Số trạm k phải nằm trong [1, " + std::to_string(nodeCount) + "]";
        return false;
    }

    DistanceMatrix matrix;
    if (!allPairsDijkstra(graph, matrix, errorMessage)) {
        return false;
    }

    ExactSearch search(matrix, k);
    search.run();

    if (search.best.empty()) {
        errorMessage = "Không thể chọn đủ số trạm yêu cầu";
        return false;
    }
    if (!std::isfinite(search.bestMax)) {
        // Chính sách đã chốt: từ chối nếu không tồn tại nghiệm hữu hạn phủ mọi
        // node. Không bỏ qua node bị cô lập và không coi INF là nghiệm hợp lệ.
        errorMessage =
            "Đồ thị không liên thông: không tồn tại nghiệm hữu hạn với k=" +
            std::to_string(k) + ". Hãy tăng k hoặc nối các thành phần rời rạc.";
        return false;
    }

    result.exact = true;
    result.maxTimeMin = search.bestMax * MINUTES_PER_HOUR;

    for (int centerIndex : search.best) {
        result.stationNodeIds.push_back(
            matrix.nodeIds[centerIndex]);
    }

    for (int i = 0; i < matrix.size(); ++i) {
        int bestStationNodeId = -1;
        double bestHours = INF;
        // centers đã theo thứ tự tăng dần; dùng '<' để tie-break node ID nhỏ hơn.
        for (int centerIndex : search.best) {
            const double hours = matrix.time[centerIndex][i];
            if (hours < bestHours) {
                bestHours = hours;
                bestStationNodeId = matrix.nodeIds[centerIndex];
            }
        }

        StationAssignment assignment;
        assignment.nodeId = matrix.nodeIds[i];
        assignment.stationNodeId = bestStationNodeId;
        assignment.timeMin = bestHours * MINUTES_PER_HOUR;
        result.assignments.push_back(assignment);
    }

    return true;
}
```

Ba điểm phải nắm:

1. **Kiểm tra $k$**: ngoài $[1, n]$ → `false` (bản JS cũ tự kẹp; giờ C++ từ chối, và Web hiển
   thị đúng thông báo đó).
2. **Đồ thị không liên thông**: nếu mọi tổ hợp đều có đỉnh không tới được, `bestMax` là vô cực →
   từ chối với gợi ý “tăng k hoặc nối các thành phần rời rạc”. Test
   `place_stations_exact_rejects_disconnected_graph` kiểm tra đồ thị 3 đỉnh có 1 đỉnh cô lập.
3. **Phân vùng phục vụ** `assignments`: đỉnh $i$ thuộc trạm có $d$ nhỏ nhất — chính là **sơ đồ
   Voronoi trên đồ thị**. Web tô màu quầng sáng theo phân vùng này.

### Quản lý trạm

`StationRegistry` (`stations.hpp/.cpp`) giữ `std::map<int, Station>` theo id đỉnh. Mỗi trạm có
`capacity` (số xe biên chế, 1–2) và `available` (số xe đang ở trạm). Các thao tác quan trọng:

```cpp
bool StationRegistry::validateVehicles(int vehicles, std::string& errorMessage) const {
    if (vehicles < MIN_VEHICLES || vehicles > MAX_VEHICLES) {
        errorMessage = "Số xe mỗi trạm phải từ " + std::to_string(MIN_VEHICLES) +
                       " đến " + std::to_string(MAX_VEHICLES);
        return false;
    }

    return true;
}

bool StationRegistry::addStation(const Graph& graph, int nodeId, int vehicles,
                                 std::string& errorMessage) {
    errorMessage.clear();

    if (!graph.hasNode(nodeId)) {
        errorMessage = "Không tồn tại điểm có id " + std::to_string(nodeId);
        return false;
    }

    if (has(nodeId)) {
        Node node;
        if (graph.getNode(nodeId, node)) {
            errorMessage = "Điểm " + node.label + " đã là trạm";
        } else {
            errorMessage = "Điểm này đã là trạm";
        }
        return false;
    }

    if (!validateVehicles(vehicles, errorMessage)) {
        return false;
    }

    Station newStation;
    newStation.nodeId = nodeId;
    newStation.number = nextNumber_;
    newStation.capacity = vehicles;
    newStation.available = vehicles;

    stations_[nodeId] = newStation;
    ++nextNumber_;
    return true;
}
```

```cpp
bool StationRegistry::consume(int nodeId, int count, std::string& errorMessage) {
    errorMessage.clear();

    auto stationIt = stations_.find(nodeId);
    if (stationIt == stations_.end()) {
        errorMessage = "Điểm " + std::to_string(nodeId) + " không phải trạm";
        return false;
    }

    if (count < 0 || count > stationIt->second.available) {
        errorMessage = stationIt->second.name() + " không đủ xe";
        return false;
    }

    stationIt->second.available -= count;
    return true;
}

bool StationRegistry::release(int nodeId, int count, std::string& errorMessage) {
    errorMessage.clear();

    auto stationIt = stations_.find(nodeId);
    if (stationIt == stations_.end()) {
        errorMessage = "Điểm " + std::to_string(nodeId) + " không phải trạm";
        return false;
    }

    if (count < 0) {
        errorMessage = "Số xe trả về không hợp lệ";
        return false;
    }

    stationIt->second.available = std::min(stationIt->second.capacity,
                                           stationIt->second.available + count);
    return true;
}
```

`consume` từ chối lấy quá số xe đang có; `release` không cho số xe vượt biên chế. Trong bản Lite,
`StationRegistry` chủ yếu được dùng **tạm thời** bên trong `CoreApi::runGreedyDispatch`: mỗi lần
điều phối, `CoreApi` dựng một registry mới từ payload, lập kế hoạch rồi bỏ đi.

**Checkpoint 6.** Đồ thị đường thẳng 7 đỉnh, mỗi cạnh đường nhánh 3 km (6 phút). Đặt 1 trạm phải
chọn **đỉnh giữa** (`nodeIds[3]`), thời gian xa nhất 18 phút. Đường 4 đỉnh: hai đỉnh giữa cùng
cho 12 phút, kết quả phải là `nodeIds[1]`. CTest:
`Phase 3 - Dijkstra & Station Placement: 10/10 test case PASS, 135 phép kiểm tra`.

## Bước 7: `dispatch` — Greedy Dispatch một lượt

### Dữ liệu

```cpp
constexpr int MAX_ACCIDENTS = 10;
constexpr int MAX_ACTIVE_VICTIMS_PER_BATCH = 5;
constexpr int MAX_VICTIMS_PER_ACCIDENT = MAX_ACTIVE_VICTIMS_PER_BATCH;

enum class IncidentStatus {
    Active = 0,
    Resolved = 1
};

struct Accident {
    int nodeId = -1;
    int totalPatients = 1;
    int rescuedCount = 0;
    int assignedCount = 0;

    Accident() = default;
    Accident(int node, int total, int rescued = 0, int assigned = 0)
        : nodeId(node), totalPatients(total), rescuedCount(rescued), assignedCount(assigned) {}

    int remainingPatients() const { return std::max(0, totalPatients - rescuedCount); }
    int waitingPatients() const { return std::max(0, totalPatients - rescuedCount - assignedCount); }
    IncidentStatus status() const {
        return remainingPatients() == 0 ? IncidentStatus::Resolved : IncidentStatus::Active;
    }
};

struct VehicleRoute {
    std::string vehicleId;
    int stationNode = -1;
    int stationNumber = 0;
    int vehicleIndex = 0;  // 1-based trong biên chế trạm
    int accidentNode = -1;
    int accidentIndex = -1;  // index trong vector accidents đầu vào
    PathResult path;         // station -> accident, timeMin theo phút
};

struct AccidentOutcome {
    int nodeId = -1;
    int totalPatients = 0;
    int rescuedBefore = 0;
    int assigned = 0;
    int unserved = 0;
    IncidentStatus status = IncidentStatus::Active;
};

struct DispatchPlan {
    std::vector<VehicleRoute> routes;
    std::vector<AccidentOutcome> accidents;
    bool shortage = false;
    int totalVictims = 0;
    int totalDispatched = 0;
    double totalTimeMin = 0.0;
    double maxTimeMin = 0.0;
    std::vector<std::string> warnings;
};

// Validate accident list trước khi lập kế hoạch.
bool validateAccidents(const Graph& graph, const std::vector<Accident>& accidents,
                       std::string& errorMessage);

// Lập kế hoạch phân công, KHÔNG thay đổi stations/accidents.
bool planDispatch(const Graph& graph, const StationRegistry& stations,
                  const std::vector<Accident>& accidents, DispatchPlan& result,
                  std::string& errorMessage);

// Ghi kế hoạch vào registry/accident list theo kiểu nguyên tử (rollback nếu lỗi).
bool commitDispatch(StationRegistry& stations, std::vector<Accident>& accidents,
                    const DispatchPlan& plan, std::string& errorMessage);

// Lập kế hoạch + commit.
bool dispatch(const Graph& graph, StationRegistry& stations, std::vector<Accident>& accidents,
              DispatchPlan& result, std::string& errorMessage);

std::string incidentStatusName(IncidentStatus status);
```

Một điểm tai nạn có ba bộ đếm: `totalPatients` (tổng số người), `rescuedCount` (đã cứu xong),
`assignedCount` (đã có xe đang tới). Từ đó suy ra `remainingPatients = total − rescued` và
`waitingPatients = total − rescued − assigned`. Điểm chuyển sang `Resolved` khi
`remainingPatients == 0`. Ràng buộc 1 xe = 1 nạn nhân thể hiện ở chỗ: mỗi `VehicleRoute` ứng với
**đúng một** nạn nhân, nên số xe cần = `waitingPatients`.

So với bản cũ, `dispatch.hpp` đã bỏ `DispatchStrategy`, `ReturnStrategy`, `VehicleStage`,
`MultiWaveTrip`, `simulateMultiWaveDispatch` và lớp `MinCostFlow`. Thời gian giờ tính bằng
**phút** (`totalTimeMin`, `maxTimeMin`).

### Kiểm tra đầu vào

```cpp
bool validateAccidents(const Graph& graph, const std::vector<Accident>& accidents,
                       std::string& errorMessage) {
    errorMessage.clear();

    if (accidents.empty()) {
        errorMessage = "Chưa có điểm bị thương nào để điều phối";
        return false;
    }

    if (accidents.size() > MAX_ACCIDENTS) {
        errorMessage = "Chỉ hỗ trợ tối đa " + std::to_string(MAX_ACCIDENTS) + " điểm sự cố";
        return false;
    }

    std::set<int> seenNodes;
    int activeWaitingCount = 0;

    for (const Accident& accident : accidents) {
        Node accidentNode;
        if (!graph.getNode(accident.nodeId, accidentNode)) {
            errorMessage = "Điểm bị thương không tồn tại: " +
                           std::to_string(accident.nodeId);
            return false;
        }

        if (!seenNodes.insert(accident.nodeId).second) {
            errorMessage = "Trùng điểm bị thương " + accidentNode.label;
            return false;
        }

        if (accident.totalPatients < 1 ||
            accident.totalPatients > MAX_VICTIMS_PER_ACCIDENT) {
            errorMessage = "Số người bị thương mỗi điểm phải từ 1 đến " +
                           std::to_string(MAX_VICTIMS_PER_ACCIDENT);
            return false;
        }

        if (accident.rescuedCount < 0 ||
            accident.rescuedCount > accident.totalPatients ||
            accident.assignedCount < 0 ||
            accident.assignedCount > accident.totalPatients - accident.rescuedCount) {
            errorMessage = "Số nạn nhân đã cứu/đang được phân công không hợp lệ "
                           "tại điểm " + accidentNode.label;
            return false;
        }

        if (accident.status() == IncidentStatus::Active) {
            activeWaitingCount += accident.waitingPatients();
        }
    }

    if (activeWaitingCount <= 0) {
        errorMessage = "Không còn nạn nhân đang chờ xe cứu thương";
        return false;
    }

    return true;
}
```

Năm luật: danh sách không rỗng; tối đa `MAX_ACCIDENTS = 10` điểm; không trùng đỉnh; mỗi điểm
**1–5 người** (`MAX_VICTIMS_PER_ACCIDENT`); số đã cứu/đang đón hợp lệ; và **phải còn ít nhất một
người đang chờ**. Luật cuối cùng là thứ chặn việc điều phối lại khi mọi điểm đã có xe hoặc đã
`Resolved` (test `commit_dispatch_is_atomic_and_repeat_returns_false` và
`resolved_accident_is_ignored_by_plan`). Giới hạn **tổng** 5 người trên toàn bản đồ do Web kiểm
tra, lõi C++ chỉ kiểm tra **từng điểm**.

### Phân bổ tham lam

```cpp
struct DispatchPair {
    double arrivalTimeMin;
    int stationIndex;
    int accidentIndex;
};

bool compareDispatchPair(const DispatchPair& left, const DispatchPair& right) {
    if (left.arrivalTimeMin != right.arrivalTimeMin) {
        return left.arrivalTimeMin < right.arrivalTimeMin;
    }
    if (left.stationIndex != right.stationIndex) {
        return left.stationIndex < right.stationIndex;
    }
    return left.accidentIndex < right.accidentIndex;
}

// Greedy toàn cục: sắp mọi cặp (trạm, tai nạn) theo thời gian tăng dần, sau đó
// lấy tối đa số xe còn lại của trạm cho nhu cầu còn lại của tai nạn.
// Giữ đúng ngữ nghĩa allocateGreedy() của bản gốc.
// Độ phức tạp: O(S*A log(S*A)).
Allocation allocateGreedy(const Matrix& time, std::vector<int> available,
                          std::vector<int> needed) {
    const int stationCount = time.size();
    const int accidentCount = needed.size();
    Allocation allocation(stationCount, std::vector<int>(accidentCount, 0));
    std::vector<DispatchPair> pairs;

    for (int station = 0; station < stationCount; ++station) {
        for (int accident = 0; accident < accidentCount; ++accident) {
            if (needed[accident] > 0 && time[station][accident] < INF) {
                pairs.push_back({time[station][accident], station, accident});
            }
        }
    }

    std::sort(pairs.begin(), pairs.end(), compareDispatchPair);

    for (const auto& item : pairs) {
        const int station = item.stationIndex;
        const int accident = item.accidentIndex;
        const int assignedCount = std::min(needed[accident], available[station]);
        if (assignedCount <= 0) continue;

        allocation[station][accident] += assignedCount;
        needed[accident] -= assignedCount;
        available[station] -= assignedCount;
    }

    return allocation;
}
```

Ma trận `time[s][a]` = thời gian từ trạm `s` tới điểm tai nạn `a`. Sắp mọi cặp theo thời gian
tăng dần, mỗi cặp lấy `min(needed[a], available[s])` xe. Với **một** điểm tai nạn, cách này lấy
đúng $N$ xe gần nhất — tối ưu. Kịch bản của đề “Trạm 1 có 2 xe, cần 3 xe” cho ra: 2 xe Trạm 1, rồi
1 xe Trạm 2 — đúng cơ chế chi viện liên trạm.

### Lập kế hoạch

```cpp
bool planDispatch(const Graph& graph, const StationRegistry& stations,
                  const std::vector<Accident>& accidents, DispatchPlan& result,
                  std::string& errorMessage) {
    errorMessage.clear();
    result = DispatchPlan();

    if (!validateAccidents(graph, accidents, errorMessage)) {
        return false;
    }

    std::vector<int> activeIndices;
    for (int i = 0; i < accidents.size(); ++i) {
        if (accidents[i].status() == IncidentStatus::Active &&
            accidents[i].waitingPatients() > 0) {
            activeIndices.push_back(i);
        }
    }

    const std::vector<Station> stationList = stations.list();
    const int stationCount = stationList.size();
    const int accidentCount = activeIndices.size();
    if (stationCount == 0) {
        result.warnings.push_back("Chưa có trạm cứu thương nào trên bản đồ");
    }

    std::vector<ShortestPathTree> trees;
    trees.reserve(activeIndices.size());
    for (int index : activeIndices) {
        ShortestPathTree tree;
        if (!dijkstra(graph, accidents[index].nodeId, tree, errorMessage)) {
            result = DispatchPlan();
            return false;
        }
        trees.push_back(tree);
    }

    Matrix time(stationCount, std::vector<double>(accidentCount, INF));
    std::vector<int> available(stationCount, 0);
    std::vector<int> needed(accidentCount, 0);

    for (int station = 0; station < stationCount; ++station) {
        available[station] = stationList[station].available;
        bool canReachAnyAccident = false;
        for (int accident = 0; accident < accidentCount; ++accident) {
            const double hours = trees[accident].distanceTo(stationList[station].nodeId);
            time[station][accident] = hours * MINUTES_PER_HOUR;
            if (std::isfinite(time[station][accident])) canReachAnyAccident = true;
        }

        if (!canReachAnyAccident && stationList[station].available > 0) {
            std::string stationLabel;
            if (!getNodeLabel(graph, stationList[station].nodeId, stationLabel, errorMessage)) {
                result = DispatchPlan();
                return false;
            }
            result.warnings.push_back(stationList[station].name() + " (" + stationLabel +
                                      ") không có đường tới điểm tai nạn đang hoạt động nào");
        }
    }

    for (int accident = 0; accident < accidentCount; ++accident) {
        needed[accident] = accidents[activeIndices[accident]].waitingPatients();
        result.totalVictims += needed[accident];
    }

    const Allocation allocation = allocateGreedy(time, available, needed);
```

Chỉ xét các điểm **`Active` còn người chờ**. Mỗi điểm tai nạn chạy Dijkstra **một lần** (từ điểm
tai nạn), rồi đọc `distanceTo(trạm)` cho mọi trạm — nhờ đồ thị vô hướng nên
$d(\text{trạm}, \text{tai nạn}) = d(\text{tai nạn}, \text{trạm})$. Khoảng cách đổi sang phút
ngay ở đây (`hours * MINUTES_PER_HOUR`). Trạm còn xe mà không tới được điểm nào thì có cảnh báo.

```cpp
    for (const Accident& accident : accidents) {
        AccidentOutcome outcome;
        outcome.nodeId = accident.nodeId;
        outcome.totalPatients = accident.totalPatients;
        outcome.rescuedBefore = accident.rescuedCount;
        outcome.status = accident.status();
        result.accidents.push_back(outcome);
    }

    std::vector<int> stationBaseSequence(stationCount, 1);
    int nextVehicleSequence = 1;
    for (int station = 0; station < stationCount; ++station) {
        stationBaseSequence[station] = nextVehicleSequence;
        nextVehicleSequence += stationList[station].capacity;
    }

    std::vector<int> usedAtStation(stationCount, 0);
    std::vector<DispatchPair> assignmentOrder;
    for (int station = 0; station < stationCount; ++station) {
        for (int accident = 0; accident < accidentCount; ++accident) {
            if (allocation[station][accident] > 0) {
                assignmentOrder.push_back({time[station][accident], station, accident});
            }
        }
    }
    std::sort(assignmentOrder.begin(), assignmentOrder.end(), compareDispatchPair);

    for (const auto& item : assignmentOrder) {
        const double arrivalTimeMin = item.arrivalTimeMin;
        const int stationIndex = item.stationIndex;
        const int accidentIndex = item.accidentIndex;
        const int originalAccidentIndex = activeIndices[accidentIndex];

        PathResult pathFromAccident;
        if (!pathFromTree(graph, trees[accidentIndex], stationList[stationIndex].nodeId,
                          pathFromAccident, errorMessage)) {
            result = DispatchPlan();
            return false;
        }
        if (!pathFromAccident.reachable) {
            errorMessage = "Không tìm thấy đường đi tới điểm được phân công";
            result = DispatchPlan();
            return false;
        }
        const PathResult pathToAccident = reversePath(pathFromAccident);


        for (int vehicle = 0;
             vehicle < allocation[stationIndex][accidentIndex]; ++vehicle) {
            const int localVehicleIndex =
                (stationList[stationIndex].capacity - stationList[stationIndex].available) +
                (++usedAtStation[stationIndex]);

            VehicleRoute route;
            route.stationNode = stationList[stationIndex].nodeId;
            route.stationNumber = stationList[stationIndex].number;
            route.vehicleIndex = localVehicleIndex;
            route.vehicleId = formatVehicleCode(
                stationBaseSequence[stationIndex] + localVehicleIndex - 1);
            route.accidentNode = accidents[originalAccidentIndex].nodeId;
            route.accidentIndex = originalAccidentIndex;
            route.path = pathToAccident;

            result.routes.push_back(route);
            result.accidents[originalAccidentIndex].assigned += 1;
            result.totalDispatched += 1;
            result.totalTimeMin += arrivalTimeMin;
            result.maxTimeMin = std::max(result.maxTimeMin, arrivalTimeMin);
        }
    }

    for (int accident = 0; accident < accidentCount; ++accident) {
        const int originalIndex = activeIndices[accident];
        AccidentOutcome& outcome = result.accidents[originalIndex];
        outcome.unserved = needed[accident] - outcome.assigned;

        if (outcome.unserved > 0) {
            result.shortage = true;
            std::string accidentLabel;
            if (!getNodeLabel(graph, outcome.nodeId, accidentLabel, errorMessage)) {
                result = DispatchPlan();
                return false;
            }
            result.warnings.push_back("Còn " + std::to_string(outcome.unserved) +
                                      " nạn nhân chưa có xe tại điểm " + accidentLabel);
        }
    }

    return true;
}
```

Mã xe `AMB-xx` được đánh số liên tục theo trạm (trạm số 1 có `AMB-01`, `AMB-02`; trạm số 2 có
`AMB-03`, `AMB-04`…); `localVehicleIndex` cộng thêm số xe đã đi vắng để không trùng mã với xe đang
làm nhiệm vụ. Các tuyến được sinh **theo thứ tự thời gian tăng dần**. Điểm nào còn `unserved > 0`
thì bật cờ `shortage` và thêm cảnh báo “Còn N nạn nhân chưa có xe tại điểm X”.

### Commit nguyên tử

```cpp
bool commitDispatch(StationRegistry& stations, std::vector<Accident>& accidents,
                    const DispatchPlan& plan, std::string& errorMessage) {
    errorMessage.clear();

    if (plan.routes.empty() && plan.totalDispatched == 0) {
        // Không có gì để commit không phải lỗi; giữ nguyên trạng thái.
        return true;
    }

    // Thao tác trên bản sao trước để tránh trạng thái dở dang.
    StationRegistry updatedStations = stations;
    std::vector<Accident> updatedAccidents = accidents;

    for (const VehicleRoute& route : plan.routes) {
        if (route.accidentIndex < 0 ||
            route.accidentIndex >= updatedAccidents.size()) {
            errorMessage = "Kế hoạch có accidentIndex không hợp lệ";
            return false;
        }
        if (!updatedStations.consume(route.stationNode, 1, errorMessage)) {
            return false;
        }
        updatedAccidents[route.accidentIndex].assignedCount += 1;
    }

    stations = updatedStations;
    accidents = updatedAccidents;
    return true;
}
```

`planDispatch` **không sửa** dữ liệu (tham số `const`); `commitDispatch` mới trừ xe ở trạm và tăng
`assignedCount` — trên **bản sao** (`updatedStations`, `updatedAccidents`). Khi mọi thao tác thành công,
hai bản sao được gán trở lại dữ liệu gốc bằng phép gán thông thường. Test
`commit_dispatch_rolls_back_when_station_is_exhausted` cố tình đưa một
kế hoạch đòi 2 xe từ trạm chỉ có 1 xe: `commitDispatch` phải trả `false` và trạm vẫn còn 1 xe,
tai nạn vẫn `assignedCount == 0`.

> **Web có gọi `commitDispatch` không?** Không. `CoreApi::runGreedyDispatch` chỉ gọi
> `planDispatch` rồi trả `stationUpdates` (số xe còn lại) và `assignedTotal` để JS tự áp dụng.
> `commitDispatch`/`dispatch` được dùng trong test C++.

**Checkpoint 7.** Thêm `stations.cpp`, `dispatch.cpp` và `test_phase4_dispatch`. Kịch bản test:
S1 cách X 1 km, S2 cách X 3 km (đường chính), mỗi trạm 2 xe, X có 5 nạn nhân → điều 4 xe,
`shortage`, còn 1 người; tuyến đầu tiên đi từ S1 mất 1,2 phút; `planDispatch` không làm đổi số xe
của registry. CTest: `Phase 4 - Greedy Single-shot Dispatch: 6/6 test case PASS, 35 phép kiểm tra`.

## Bước 8: JSON, `CoreApi`, chương trình dòng lệnh và cầu WASM

### Bộ ghi JSON tối giản

```cpp
void JsonWriter::beforeValue() {
    if (afterKey_) {
        afterKey_ = false;
        return;
    }
    if (!first_.empty()) {
        if (!first_.back()) out_ += ",";
        first_.back() = false;
    }
}

JsonWriter& JsonWriter::beginObject() {
    beforeValue();
    out_ += "{";
    first_.push_back(true);
    return *this;
}

JsonWriter& JsonWriter::endObject() {
    out_ += "}";
    first_.pop_back();
    return *this;
}

JsonWriter& JsonWriter::beginArray() {
    beforeValue();
    out_ += "[";
    first_.push_back(true);
    return *this;
}

JsonWriter& JsonWriter::endArray() {
    out_ += "]";
    first_.pop_back();
    return *this;
}

JsonWriter& JsonWriter::key(const std::string& k) {
    beforeValue();
    out_ += escape(k);
    out_ += ":";
    afterKey_ = true;
    return *this;
}
```

`JsonWriter` tự chèn dấu phẩy đúng chỗ bằng một **ngăn xếp** `first_`: mỗi lần mở `{` hoặc `[`
đẩy `true` (chưa có phần tử nào); trước mỗi giá trị, nếu đỉnh ngăn xếp là `false` thì in `,`.
Cờ `afterKey_` báo “vừa in khóa”, nên giá trị ngay sau khóa không bị chèn dấu phẩy. Hàm
`field(k, v)` là template gọi `key(k)` rồi `value(v)`.

```cpp
JsonWriter& JsonWriter::value(double v) {
    beforeValue();
    if (!std::isfinite(v)) {
        out_ += "null";
    } else {
        char buf[32];
        std::snprintf(buf, sizeof(buf), "%.12g", v);
        out_ += buf;
    }
    return *this;
}
```

Số thực không hữu hạn (vô cực) ghi thành `null` vì JSON không có `Infinity`. Đây chính là cách
`distanceMatrix()` biểu diễn cặp đỉnh không tới được (test
`distance_matrix_writes_null_for_unreachable_pairs`). Định dạng `%.12g` giữ 12 chữ số có nghĩa,
nên 4.0 in ra `4` và test viết được `has(s, "\"timeMin\":4")`.

### Bộ đọc JSON tự viết

Để nhận đồ thị và payload điều phối từ JavaScript, lõi cần **đọc** JSON. Dự án tự viết một
**parser đệ quy xuống** (*recursive descent*) khoảng 300 dòng, không dùng thư viện ngoài.

```cpp
class JsonValue {
public:
    enum class Type { Null, Bool, Number, String, Array, Object };

    JsonValue() = default;

    Type type() const { return type_; }
    bool isNull() const { return type_ == Type::Null; }
    bool isBool() const { return type_ == Type::Bool; }
    bool isNumber() const { return type_ == Type::Number; }
    bool isString() const { return type_ == Type::String; }
    bool isArray() const { return type_ == Type::Array; }
    bool isObject() const { return type_ == Type::Object; }

    bool asBool(bool fallback = false) const { return type_ == Type::Bool ? bool_ : fallback; }
    double asNumber(double fallback = 0.0) const { return type_ == Type::Number ? number_ : fallback; }
    const std::string& asString() const { return string_; }
    const std::vector<JsonValue>& asArray() const { return array_; }
    const std::map<std::string, JsonValue>& asObject() const { return object_; }

    int size() const;
    bool empty() const { return size() == 0; }

    bool has(const std::string& key) const;
    const JsonValue* find(const std::string& key) const;
    const JsonValue* at(int index) const;

    // Chỉ dùng bên trong parser.
    static JsonValue makeBool(bool value);
    static JsonValue makeNumber(double value);
    static JsonValue makeString(std::string value);
    static JsonValue makeArray(std::vector<JsonValue> value);
    static JsonValue makeObject(std::map<std::string, JsonValue> value);

private:
    Type type_ = Type::Null;
    bool bool_ = false;
    double number_ = 0.0;
    std::string string_;
    std::vector<JsonValue> array_;
    std::map<std::string, JsonValue> object_;
};

// Trả false và ghi errorMessage nếu JSON sai cú pháp hoặc vượt giới hạn nesting.
bool parseJson(const std::string& text, JsonValue& result, std::string& errorMessage);
```

`JsonValue::size()` và `JsonValue::at()` của dự án nhận/trả `int` để chỉ số dễ đọc và thống nhất với
các thuật toán. Bên trong, `std::vector::size()` vẫn trả về kiểu không dấu theo chuẩn thư viện;
source chỉ chuyển ngầm kết quả sang `int` tại các chỗ dữ liệu đã được giới hạn nhỏ.

`JsonValue` là một “kiểu tổng” (*tagged union* đơn giản): trường `type_` cho biết giá trị đang là
loại nào, các trường còn lại chứa dữ liệu. `find(key)` trả **con trỏ** (`nullptr` nếu không có
khóa) thay vì ném lỗi — hợp với hợp đồng không-ngoại-lệ.

Trái tim của parser là hàm chọn nhánh theo ký tự đầu:

```cpp
    bool parseValue(JsonValue& result, int depth) {
        if (depth > MAX_DEPTH) return fail("JSON lồng quá sâu");
        skipWhitespace();
        if (atEnd()) return fail("JSON kết thúc đột ngột");

        const char c = peek();
        switch (c) {
            case '{': return parseObject(result, depth);
            case '[': return parseArray(result, depth);
            case '"': {
                std::string value;
                if (!parseString(value)) return false;
                result = JsonValue::makeString(value);
                return true;
            }
            case 't':
                if (matchLiteral("true")) {
                    result = JsonValue::makeBool(true);
                    return true;
                }
                return fail("Giá trị 'true' không hợp lệ");
            case 'f':
                if (matchLiteral("false")) {
                    result = JsonValue::makeBool(false);
                    return true;
                }
                return fail("Giá trị 'false' không hợp lệ");
            case 'n':
                if (matchLiteral("null")) {
                    result = JsonValue();
                    return true;
                }
                return fail("Giá trị 'null' không hợp lệ");
            default:
                if (c == '-' || (c >= '0' && c <= '9')) return parseNumber(result);
                return fail("Ký tự không hợp lệ trong JSON");
        }
    }
```

```cpp
    bool parseObject(JsonValue& result, int depth) {
        ++position_;  // '{'
        std::map<std::string, JsonValue> object;
        skipWhitespace();
        if (peek() == '}') {
            ++position_;
            result = JsonValue::makeObject(object);
            return true;
        }

        while (true) {
            skipWhitespace();
            if (peek() != '"') return fail("Tên trường JSON phải là chuỗi");
            std::string key;
            if (!parseString(key)) return false;
            skipWhitespace();
            if (peek() != ':') return fail("Thiếu dấu ':' sau tên trường");
            ++position_;

            JsonValue value;
            if (!parseValue(value, depth + 1)) return false;
            if (object.count(key) != 0) return fail("Trùng tên trường JSON: " + key);
            object.emplace(key, value);

            skipWhitespace();
            if (peek() == ',') {
                ++position_;
                continue;
            }
            if (peek() == '}') {
                ++position_;
                break;
            }
            return fail("Thiếu dấu ',' hoặc '}' trong object");
        }

        result = JsonValue::makeObject(object);
        return true;
    }
```

- Mỗi hàm `parseX` đọc đúng một cú pháp con và **tự gọi lại `parseValue`** cho phần tử bên trong —
  đó là “đệ quy xuống”. Ngữ pháp JSON là phi ngữ cảnh nhưng đủ đơn giản để mỗi nhánh chỉ cần nhìn
  **một ký tự** phía trước.
- `MAX_DEPTH = 128` chặn JSON lồng quá sâu làm tràn ngăn xếp.
- **Từ chối khóa trùng** (`"Trùng tên trường JSON"`) — nhiều parser khác âm thầm lấy giá trị cuối.
- `fail()` chỉ ghi **lỗi đầu tiên** kèm vị trí `(offset N)`, giúp gỡ lỗi payload.
- `parseString` xử lý đủ escape `\" \\ \/ \b \f \n \r \t \uXXXX` và cặp *surrogate* UTF-16, rồi
  mã hóa lại thành UTF-8 bằng `appendUtf8`. Nhờ vậy nhãn tiếng Việt từ JS đi qua nguyên vẹn.
- `parseNumber` kiểm tra đúng ngữ pháp số JSON (không cho `01`, `1.`, `.5`), rồi dùng `strtod`;
  số tràn như `1e999` bị từ chối vì không hữu hạn.

### Facade `CoreApi`

```cpp
class CoreApi {
public:
    CoreApi() = default;

    // payload: { "nodes":[{id,x,y,label?,isIntersection?}],
    //            "edges":[{id,u,v,lengthKm,speedKmh?,timeMin?,roadType?}] }
    // Giữ nguyên node/edge ID của payload trong mọi kết quả trả về.
    std::string loadGraph(const std::string& payloadJson);

    std::string graphInfo() const;

    std::string shortestPath(int sourceId, int targetId) const;
    std::string distanceMatrix() const;

    std::string placeStationsExact(int k) const;

    // payload: { "stations":[{nodeId,number?,capacity,available}],
    //            "accidents":[{nodeId,totalPatients,rescuedCount?,assignedCount?}] }
    // Plan-only: không mutate graph; trả stationUpdates/accident assignments để
    // tầng trình bày áp dụng đúng kết quả C++ (không tự phân công lại).
    std::string runGreedyDispatch(const std::string& payloadJson) const;

    std::string reset();

    // Nhãn kiểm chứng backend; Web hiển thị/log giá trị này.
    static std::string backend();

private:
    std::string error(const std::string& message) const;
    bool requireLoaded(std::string& errorMessage) const;

    bool toInternalNode(int payloadId, int& internalId) const;
    int toPayloadNode(int internalId) const;
    int toPayloadEdge(int internalId) const;

    Graph graph_;
    bool loaded_ = false;

    std::map<int, int> nodePayloadToInternal_;
    std::map<int, int> nodeInternalToPayload_;
    std::map<int, int> edgeInternalToPayload_;
    std::vector<int> nodeIdsPayloadOrder_;
    std::vector<int> edgeIdsPayloadOrder_;
};
```

`CoreApi` giữ **một** đồ thị và các bảng ánh xạ id. Mọi phương thức trả chuỗi JSON; lỗi trả
`{"ok":false,"error":"..."}` qua hàm `error()`. Hai hàm phụ đọc số an toàn:

```cpp
bool readInt(const JsonValue& value, int& result) {
    if (!value.isNumber()) return false;
    const double number = value.asNumber();
    if (!std::isfinite(number) || std::floor(number) != number) return false;
    if (number < static_cast<double>(std::numeric_limits<int>::min()) ||
        number > static_cast<double>(std::numeric_limits<int>::max())) {
        return false;
    }
    result = number;
    return true;
}
```

`readInt` từ chối số không nguyên (`1.5`), không hữu hạn, hoặc vượt phạm vi `int` — JSON chỉ có
một kiểu số `double`, nên phải tự kiểm tra.

Các `static_cast` còn lại trong source không dùng cho chỉ số. Chúng phục vụ việc chuyển số JSON
`double` sang `int` sau khi đã kiểm tra giới hạn, chuyển byte/ký tự khi mã hóa hoặc giải mã UTF-8,
và chuyển số nguyên sang `double` khi cần phép chia số thực. Không xóa các cast này chỉ để làm
cho tìm kiếm `static_cast` trả về rỗng; mỗi chỗ đều có mục đích về kiểu dữ liệu.

**Nạp đồ thị — giữ nguyên id của Web.** `loadGraph` reset sạch trạng thái, rồi thêm từng đỉnh:

```cpp
    // Bắt đầu trạng thái mới; nếu lỗi giữa chừng thì reset sạch.
    graph_.clear();
    loaded_ = false;
    nodePayloadToInternal_.clear();
    nodeInternalToPayload_.clear();
    edgeInternalToPayload_.clear();
    nodeIdsPayloadOrder_.clear();
    edgeIdsPayloadOrder_.clear();

    std::string errorMessage;

    for (int i = 0; i < nodes->size(); ++i) {
        const JsonValue* node = nodes->at(i);
        if (node == nullptr || !node->isObject()) {
            graph_.clear();
            return error(describeIndex("node", i) + " phải là object");
        }

        const JsonValue* idValue = node->find("id");
        int payloadId = 0;
        if (idValue == nullptr || !readInt(*idValue, payloadId)) {
            graph_.clear();
            return error(describeIndex("node", i) + " có 'id' không phải số nguyên");
        }
        if (nodePayloadToInternal_.count(payloadId) != 0) {
            graph_.clear();
            return error("Trùng node id " + std::to_string(payloadId));
        }

        const JsonValue* xValue = node->find("x");
        const JsonValue* yValue = node->find("y");
        double x = 0.0;
        double y = 0.0;
        if (xValue == nullptr || !readNumber(*xValue, x) ||
            yValue == nullptr || !readNumber(*yValue, y)) {
            graph_.clear();
            return error(describeIndex("node", i) + " thiếu tọa độ x/y hữu hạn");
        }

        std::string label = "N" + std::to_string(payloadId);
        const JsonValue* labelValue = node->find("label");
        if (labelValue != nullptr && labelValue->isString()) {
            label = labelValue->asString();
        }
        bool isIntersection = false;
        const JsonValue* intersectionValue = node->find("isIntersection");
        if (intersectionValue != nullptr && intersectionValue->isBool()) {
            isIntersection = intersectionValue->asBool();
        }

        int internalId = -1;
        if (!graph_.addNode(x, y, label, isIntersection, internalId, errorMessage)) {
            graph_.clear();
            return error("Không thêm được node " + std::to_string(payloadId) + ": " + errorMessage);
        }
        nodePayloadToInternal_[payloadId] = internalId;
        nodeInternalToPayload_[internalId] = payloadId;
        nodeIdsPayloadOrder_.push_back(payloadId);
    }
```

Id do `Graph` tự cấp (0, 1, 2…) có thể khác id của Web (Web có thể đã xóa đỉnh 3, nên id nhảy từ
2 lên 4). `CoreApi` giữ `nodePayloadToInternal_` và `nodeInternalToPayload_` để mọi kết quả trả
về **dùng lại đúng id của Web**. Test `load_graph_keeps_payload_ids` dùng cạnh có id 10–13 để
chứng minh điều này.

Phần chọn cách thêm cạnh:

```cpp
        const JsonValue* timeValue = edge->find("timeMin");
        if (timeValue != nullptr) {
            double timeMin = 0.0;
            if (!readNumber(*timeValue, timeMin) || timeMin <= 0.0) {
                graph_.clear();
                return error(describeIndex("edge", i) + " có timeMin không dương/hữu hạn");
            }
            added = graph_.addEdgeWithTime(internalU, internalV, type, lengthKm, timeMin,
                                           internalEdge, errorMessage);
        } else {
            double speedKmh = 0.0;
            const JsonValue* speedValue = edge->find("speedKmh");
            if (speedValue != nullptr) {
                if (!readNumber(*speedValue, speedKmh) || speedKmh <= 0.0) {
                    graph_.clear();
                    return error(describeIndex("edge", i) + " có speedKmh không dương/hữu hạn");
                }
            }
            added = graph_.addEdge(internalU, internalV, type, lengthKm, speedKmh,
                                   internalEdge, errorMessage);
        }

        if (!added) {
            graph_.clear();
            return error("Không thêm được edge " + std::to_string(payloadId) + ": " +
                         errorMessage);
        }
        edgeInternalToPayload_[internalEdge] = payloadId;
        edgeIdsPayloadOrder_.push_back(payloadId);
    }

    std::string invariantError;
    if (!graph_.checkInvariants(&invariantError)) {
        graph_.clear();
        return error("Graph không hợp lệ sau khi nạp: " + invariantError);
    }

    loaded_ = true;

    JsonWriter writer;
    writer.beginObject();
    writer.field("ok", true);
    writer.field("nodeCount", graph_.nodeCount());
    writer.field("edgeCount", graph_.edgeCount());
    writer.key("nodeIds").beginArray();
    for (int id : nodeIdsPayloadOrder_) writer.value(id);
    writer.endArray();
    writer.key("edgeIds").beginArray();
    for (int id : edgeIdsPayloadOrder_) writer.value(id);
    writer.endArray();
    writer.endObject();
    return writer.str();
}
```

Cạnh có `timeMin` → `addEdgeWithTime` (trọng số giữ nguyên); không có → `addEdge` với vận tốc
mặc định hoặc `speedKmh` (phải nằm trong dải). Adapter Web **luôn gửi `timeMin`**, nên mọi cạnh
từ Web đi nhánh thứ nhất. Cuối cùng `checkInvariants` được gọi lần nữa trước khi `loaded_ = true`.
Bất kỳ lỗi nào giữa chừng đều `graph_.clear()` để không để lại đồ thị dở dang.

**Đặt trạm** chỉ là “bọc JSON” quanh `placeStationsExact`:

```cpp
std::string CoreApi::placeStationsExact(int k) const {
    std::string errorMessage;
    if (!requireLoaded(errorMessage)) return error(errorMessage);

    ExactPlacementResult placement;
    if (!amb::placeStationsExact(graph_, k, placement, errorMessage)) {
        return error(errorMessage);
    }

    JsonWriter writer;
    writer.beginObject();
    writer.field("ok", true);
    writer.field("exact", true);
    writer.field("k", k);
    writer.field("maxTimeMin", placement.maxTimeMin);
    writer.key("stationNodeIds").beginArray();
    for (int nodeId : placement.stationNodeIds) writer.value(toPayloadNode(nodeId));
    writer.endArray();
    writer.key("assignments").beginArray();
    for (const StationAssignment& assignment : placement.assignments) {
        writer.beginObject();
        writer.field("nodeId", toPayloadNode(assignment.nodeId));
        writer.field("stationNodeId", toPayloadNode(assignment.stationNodeId));
        writer.field("timeMin", assignment.timeMin);
        writer.endObject();
    }
    writer.endArray();
    writer.endObject();
    return writer.str();
}
```

**Điều phối.** `runGreedyDispatch` đọc `stations` và `accidents`, dựng một `StationRegistry`
tạm, gọi `planDispatch` rồi trả kế hoạch. Hàm so sánh trạm theo ID payload được đặt tên trong
anonymous namespace ở đầu `core_api.cpp`:

```cpp
bool compareStationInputByPayloadNodeId(const StationInput& left,
                                        const StationInput& right) {
    return left.payloadNodeId < right.payloadNodeId;
}
```

Đoạn dựng registry dùng lại hàm này:

```cpp
    StationRegistry stations;
    // Sắp xếp theo node ID để việc cấp số trạm/vehicle ID deterministic.
    std::sort(stationInputs.begin(), stationInputs.end(),
              compareStationInputByPayloadNodeId);

    for (const StationInput& input : stationInputs) {
        int internalNode = -1;
        if (!toInternalNode(input.payloadNodeId, internalNode)) {
            return error("Trạm tham chiếu node không tồn tại " +
                         std::to_string(input.payloadNodeId));
        }
        if (!stations.addStation(graph_, internalNode, input.capacity, errorMessage)) {
            return error(errorMessage);
        }
        const int used = input.capacity - input.available;
        if (used > 0 && !stations.consume(internalNode, used, errorMessage)) {
            return error(errorMessage);
        }
    }

    DispatchPlan plan;
    if (!planDispatch(graph_, stations, accidents, plan, errorMessage)) {
        return error(errorMessage);
    }
```

Hai chi tiết đáng nói:

1. Trong `stations.cpp`, hàm `compareStationByNumber()` được đặt tên riêng và truyền vào `std::sort`;
`core_api.cpp` cũng dùng comparator có tên tương tự để sắp `StationInput`. Nhờ vậy, không còn
lambda so sánh ngắn trong các file C++ này.

**Trạm được sắp theo id đỉnh** trước khi đánh số, để số trạm và mã xe `AMB-xx` **xác định**
   (cùng input luôn ra cùng output). Hệ quả: mã xe C++ đánh theo thứ tự id đỉnh, có thể khác
   thứ tự `S1, S2` của Web nếu người dùng đặt trạm bằng tay theo thứ tự khác. Web không dùng
   `vehicleId` của C++ (xem bước 11), nên không gây lỗi hiển thị.
2. **Xe đang vắng** được mô phỏng bằng `consume(capacity − available)` ngay sau khi thêm trạm.

Phần trả kết quả cho mỗi điểm tai nạn và mỗi trạm:

```cpp
    writer.key("accidents").beginArray();
    for (int i = 0; i < plan.accidents.size(); ++i) {
        const AccidentOutcome& outcome = plan.accidents[i];
        const int assignedBefore = accidentInputs[i].accident.assignedCount;
        writer.beginObject();
        writer.field("nodeId", accidentInputs[i].payloadNodeId);
        writer.field("assigned", outcome.assigned);
        writer.field("assignedTotal", assignedBefore + outcome.assigned);
        writer.field("unserved", outcome.unserved);
        writer.field("status", incidentStatusName(outcome.status));
        writer.endObject();
    }
    writer.endArray();

    writer.key("stationUpdates").beginArray();
    for (const StationInput& input : stationInputs) {
        int internalNode = -1;
        toInternalNode(input.payloadNodeId, internalNode);
        const auto usedIt = usedByStation.find(internalNode);
        const int used = usedIt == usedByStation.end() ? 0 : usedIt->second;
        writer.beginObject();
        writer.field("nodeId", input.payloadNodeId);
        writer.field("available", std::max(0, input.available - used));
        writer.endObject();
    }
    writer.endArray();

    writer.key("warnings").beginArray();
    for (const std::string& warning : plan.warnings) writer.value(warning);
    writer.endArray();
    writer.endObject();
    return writer.str();
}
```

`assignedTotal = assignedBefore + assigned` để JS gán thẳng vào `incident.assignedCount`;
`stationUpdates[].available` để JS gán thẳng vào `station.available`. JS **không tự trừ** xe —
mọi con số đều đến từ C++.

### Chương trình dòng lệnh

```cpp
int main(int argc, char** argv) {
    std::string jsonDir;
    std::string graphPath;
    int k = 2;
    int pathSource = -1;
    int pathTarget = -1;

    for (int i = 1; i < argc; ++i) {
        const std::string arg = argv[i];
        if (arg == "--json-dir" && i + 1 < argc) {
            jsonDir = argv[++i];
        } else if (arg == "--graph" && i + 1 < argc) {
            graphPath = argv[++i];
        } else if (arg == "--k" && i + 1 < argc) {
            k = std::atoi(argv[++i]);
        } else if (arg == "--path" && i + 2 < argc) {
            pathSource = std::atoi(argv[++i]);
            pathTarget = std::atoi(argv[++i]);
        }
    }

    std::string graphPayload = kDemoGraph;
    if (!graphPath.empty() && !readWholeFile(graphPath, graphPayload)) {
        std::fprintf(stderr, "Không đọc được graph: %s\n", graphPath.c_str());
        return 1;
    }

    CoreApi api;
    const std::string loaded = api.loadGraph(graphPayload);
    std::printf("%s\n", loaded.c_str());
    writeFile(jsonDir, "01_loadGraph.json", loaded);
    if (loaded.find("\"ok\":true") == std::string::npos) return 1;

    const std::string info = api.graphInfo();
    std::printf("%s\n", info.c_str());
    writeFile(jsonDir, "02_graphInfo.json", info);

    const std::string placement = api.placeStationsExact(k);
    std::printf("%s\n", placement.c_str());
    writeFile(jsonDir, "03_placeStationsExact.json", placement);

    if (pathSource >= 0 && pathTarget >= 0) {
        const std::string path = api.shortestPath(pathSource, pathTarget);
        std::printf("%s\n", path.c_str());
        writeFile(jsonDir, "04_shortestPath.json", path);
    }

    const std::string matrix = api.distanceMatrix();
    writeFile(jsonDir, "05_distanceMatrix.json", matrix);

    if (placement.find("\"ok\":true") != std::string::npos) {
        // Chọn node không phải trạm để đặt tai nạn mẫu.
        JsonValue parsed;
        std::string parseError;
        int accidentNode = 2;
        if (parseJson(placement, parsed, parseError)) {
            std::vector<int> stations;
            const JsonValue* parsedStationNodeIds = parsed.find("stationNodeIds");
            if (parsedStationNodeIds != nullptr && parsedStationNodeIds->isArray()) {
                for (int i = 0; i < parsedStationNodeIds->size(); ++i) {
                    const JsonValue* stationValue = parsedStationNodeIds->at(i);
                    int stationNodeId = 0;
                    if (stationValue != nullptr && readInt(*stationValue, stationNodeId)) {
                        stations.push_back(stationNodeId);
                    }
                }
            }
            for (int candidate = 0; candidate < 100; ++candidate) {
                bool isStation = false;
                for (int station : stations) {
                    if (station == candidate) isStation = true;
                }
                if (!isStation) {
                    accidentNode = candidate;
                    break;
                }
            }
        }

        const std::string dispatchPayload =
            buildDispatchPayload(placement, accidentNode, 3);
        const std::string dispatchResult =
            api.runGreedyDispatch(dispatchPayload);
        std::printf("%s\n", dispatchResult.c_str());
        writeFile(jsonDir, "06_runGreedyDispatch.json", dispatchResult);
    }

    std::printf("Backend: %s\n", CoreApi::backend().c_str());
    return 0;
}
```

CLI dựng `CoreApi`, nạp đồ thị (mặc định là `kDemoGraph` 6 đỉnh, hoặc file `--graph`), in lần lượt
kết quả `loadGraph`, `graphInfo`, `placeStationsExact(k)`, `shortestPath` (nếu có `--path`), rồi
đặt một tai nạn 3 người tại đỉnh đầu tiên không phải trạm và chạy `runGreedyDispatch`. Với
`--json-dir`, mỗi kết quả còn được ghi ra file `01_loadGraph.json` … `06_runGreedyDispatch.json`.
`buildDispatchPayload` dùng **chính kết quả K-Center của C++** để tạo danh sách trạm — đúng tinh
thần “JS không tự tính”.

### Cầu WebAssembly

```cpp
// wasm_bindings.cpp — Cổng WebAssembly cho AMBULANCE-SIM-LITE-WASM.
//
// Chỉ bind facade CoreApi (JSON string in/out). Không expose Engine cũ,
// không expose planar editing / Euler / multi-wave / Min-Cost Max-Flow.
#include <emscripten/bind.h>

#include "ambulance/core_api.hpp"

EMSCRIPTEN_BINDINGS(ambulance_core_api) {
    emscripten::class_<amb::CoreApi>("CoreApi")
        .constructor<>()
        .function("loadGraph", &amb::CoreApi::loadGraph)
        .function("graphInfo", &amb::CoreApi::graphInfo)
        .function("shortestPath", &amb::CoreApi::shortestPath)
        .function("distanceMatrix", &amb::CoreApi::distanceMatrix)
        .function("placeStationsExact", &amb::CoreApi::placeStationsExact)
        .function("runGreedyDispatch", &amb::CoreApi::runGreedyDispatch)
        .function("reset", &amb::CoreApi::reset);

    emscripten::function("backend", &amb::CoreApi::backend);
}
```

`EMSCRIPTEN_BINDINGS` xuất lớp `CoreApi` với 7 phương thức và hàm tự do `backend`. Vì mọi phương
thức nhận/trả kiểu đơn giản (`int`, `std::string`), Embind tự chuyển kiểu: chuỗi C++ thành chuỗi
JS và ngược lại. Phía JS dùng y như một lớp bình thường:
`const api = new Module.CoreApi(); api.shortestPath(0, 9);`.

**Checkpoint 8.** Đủ 11 file `.cpp`, đủ 5 test. `ctest --test-dir build` phải in
`100% tests passed, 0 tests failed out of 5`. `./build/ambulance_cli` in dòng `placeStationsExact`
có `"stationNodeIds":[0,5]`, `"maxTimeMin":2.5` và dòng cuối `Backend: {"ok":true,"backend":"wasm-cpp"}`.


# Lộ trình gõ lại phần Web (Phần B)

> **Ghi chú trình bày.** Một số chuỗi thông báo trong mã JS có biểu tượng emoji (xe cứu thương,
> dấu tích…). Font của bản PDF không vẽ được emoji, nên trong các đoạn trích bên dưới, emoji được
> thay bằng chữ trong ngoặc vuông, ví dụ `[xe]`, `[v]`, `[!]`. Mã nguồn thật vẫn giữ emoji.

Phần Web gồm ba lớp:

1. **Lớp thuật toán chính** — nằm trong C++ và được gọi qua **một adapter duy nhất**
   `web/js/adapters/ambulance_wasm.js`. Ba thuật toán (Dijkstra, K-Center Exact, Greedy) **không
   có bản JS**.
2. **Lớp hình học và trình bày** (`web/js/core/`) — chỉnh sửa đồ thị phẳng, thống kê Euler, tìm
   miền, mô hình đội xe và nội suy hoạt ảnh. Các file này chạy được trong Node (không cần DOM).
3. **Lớp ứng dụng** (`state.js`, `main.js`, `canvas/`, `ui/`) — quản lý trạng thái, vẽ và xử lý
   thao tác người dùng.

Nên gõ lớp 2 trước và chạy thử bằng Node, rồi adapter (cần file WASM có sẵn trong `web/wasm/`),
cuối cùng mới dựng giao diện.

## Bước 9: `geometry.js` và `PlanarGraph`

`geometry.js` là bản chuyển ngữ của `geometry.cpp` + `road_type.cpp`, khác ở chỗ ba loại đường
được gom vào một object có thêm thông tin vẽ, và có thêm các hàm làm việc với **đường gấp khúc**
(polyline) phục vụ tai nạn giữa đường:

```javascript
export const ROAD_TYPES = {
  highway: {
    code: 2,
    key: 'highway',
    labelVi: 'Cao tốc',
    shortLabel: 'Cao tốc 80',
    speedKmh: 80,
    minKmh: 70,
    maxKmh: 100,
    color: '#E8D69B',       // Vàng kem ấm (Warm Cream/Sand Yellow)
    casingColor: '#B8A369', // Viền tối mảnh / đổ bóng nhẹ tách nền
    glow: 'rgba(232, 214, 155, 0.22)',
    width: 5.4,             // ~1.5x độ rộng đường chính
  },
  main: {
    code: 1,
    key: 'main',
    labelVi: 'Đường chính',
    shortLabel: 'Chính 50',
    speedKmh: 50,
    minKmh: 40,
    maxKmh: 65,
    color: '#cbd5e1',
    casingColor: '#334155',
    glow: 'rgba(203, 213, 225, 0.12)',
    width: 3.4,
  },
  local: {
    code: 0,
    key: 'local',
    labelVi: 'Đường nhánh',
    shortLabel: 'Nhánh 30',
    speedKmh: 30,
    minKmh: 20,
    maxKmh: 40,
    color: '#64748b',
    casingColor: '#1e293b',
    glow: 'transparent',
    width: 2.2,
  },
};

export function getRoadSpec(keyOrCode) {
  if (typeof keyOrCode === 'number') {
    if (keyOrCode === 2) return ROAD_TYPES.highway;
    if (keyOrCode === 1) return ROAD_TYPES.main;
    return ROAD_TYPES.local;
  }
  const k = String(keyOrCode || 'main').toLowerCase();
  if (k === 'highway') return ROAD_TYPES.highway;
  if (k === 'main' || k === 'arterial') return ROAD_TYPES.main;
  return ROAD_TYPES.local;
}

export function distance(a, b) {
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
    const segmentLength = distance(a, b);
    const projection = closestPointOnSegment(a, b, point);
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
    const segmentLength = distance(a, b);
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

`PlanarGraph` trong `planar_insert.js` tương ứng lớp `Graph`, dùng `Map` và `Set` của JS:

```javascript
export class PlanarGraph {
  constructor() {
    this.nodes = new Map(); // id -> { id, label, x, y, isIntersection }
    this.edges = new Map(); // id -> { id, u, v, type, typeName, speedKmh, lengthKm, timeH, timeMin }
    this.adj = new Map();   // nodeId -> Set<edgeId>
    this.nextNodeId = 0;
    this.nextEdgeId = 0;
    this.autoLabelCounter = 0;
    this.intersectionCounter = 0;
  }
```

```javascript
  addNode(x, y, label = null, isIntersection = false) {
    if (!Number.isFinite(x) || !Number.isFinite(y)) {
      throw new Error('Tọa độ đỉnh không hợp lệ');
    }
    for (const n of this.nodes.values()) {
      if (samePoint(n, { x, y }, 0.5)) {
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

So với bản C++, `PlanarGraph` có một số khác biệt có chủ đích:

| Điểm | C++ `Graph` | JS `PlanarGraph` |
|---|---|---|
| Báo lỗi | trả `false` + `errorMessage` | `throw new Error(...)` hoặc trả `-1`/`false` |
| Trùng vị trí | cách nhau < `EPS` = $10^{-6}$ px | cách nhau < 0,5 px |
| Làm tròn tọa độ | không | 2 chữ số thập phân (`Math.round(x*100)/100`) |
| Quãng đường tối thiểu | $10^{-4}$ km | 0,01 km |
| Vận tốc ngoài dải | từ chối | không kiểm tra |
| Tên đường | không có | `edge.name`, `setEdgeName`, `getCorridorEdgeIds` |
| Chia cạnh theo tỉ lệ | không có | `splitEdgeAtFraction` (đỉnh ảo tai nạn) |
| Hoàn tác | không cần | `serialize()` / `restore()` |

### Chia cạnh tại một điểm giữa đường

Đây là hàm mới quan trọng nhất của bản Web: nó tạo **đỉnh ảo** tại vị trí tai nạn trên thân một
cạnh.

```javascript
  splitEdgeAtFraction(edgeId, fraction, label = 'ACC') {
    const edge = this.edges.get(edgeId);
    if (!edge) throw new Error(`Khong ton tai canh ${edgeId}.`);

    const nodeU = this.nodes.get(edge.u);
    const nodeV = this.nodes.get(edge.v);
    if (!nodeU || !nodeV) throw new Error('Canh khong co dinh dau/cuoi hop le.');

    let points = Array.isArray(edge.geometry) && edge.geometry.length >= 2
      ? edge.geometry.map((point) => ({ x: point.x, y: point.y }))
      : [{ x: nodeU.x, y: nodeU.y }, { x: nodeV.x, y: nodeV.y }];

    // Chuan hoa huong geometry tu u den v de pathFromTree co the dao chieu chinh xac.
    if (distance(points[0], nodeU) > distance(points[points.length - 1], nodeU)) {
      points.reverse();
    }

    const safeFraction = Math.max(0.02, Math.min(0.98, Number(fraction)));
    const split = splitPolylineAtFraction(points, safeFraction);
    const geometryRatio = split.splitLength / split.totalLength;
    const nodeId = this.addNode(split.point.x, split.point.y, label, true);
    this.nodes.get(nodeId).hideLabel = true;
    this.nodes.get(nodeId).isIncidentWaypoint = true;

    let sourceSegments = Array.isArray(edge.routeSegments) ? edge.routeSegments : [];
    if (sourceSegments.length > 0) {
      const first = sourceSegments[0]?.geometry?.[0];
      const last = sourceSegments[sourceSegments.length - 1]?.geometry?.slice(-1)[0];
      if (first && last && distance(first, nodeU) > distance(last, nodeU)) {
        sourceSegments = [...sourceSegments].reverse().map((segment) => ({
          ...segment,
          geometry: [...(segment.geometry || [])].reverse().map((point) => ({ ...point })),
        }));
      }
    }

    const segmentSplit = splitRouteSegmentsAtDistance(sourceSegments, split.splitLength);
    const leftKm = segmentSplit.left.length > 0
      ? segmentSplit.left.reduce((sum, segment) => sum + Number(segment.lengthKm || 0), 0)
      : Number(edge.lengthKm || 0) * geometryRatio;
    const rightKm = segmentSplit.right.length > 0
      ? segmentSplit.right.reduce((sum, segment) => sum + Number(segment.lengthKm || 0), 0)
      : Math.max(0, Number(edge.lengthKm || 0) - leftKm);
    const leftTime = segmentSplit.left.length > 0
      ? segmentSplit.left.reduce((sum, segment) => sum + Number(segment.timeMin || 0), 0)
      : Number(edge.timeMin || 0) * geometryRatio;
    const rightTime = segmentSplit.right.length > 0
      ? segmentSplit.right.reduce((sum, segment) => sum + Number(segment.timeMin || 0), 0)
      : Math.max(0, Number(edge.timeMin || 0) - leftTime);

    this.removeEdge(edgeId);
    const leftId = this.addEdge(edge.u, nodeId, edge.typeName, leftKm, edge.speedKmh, edge.name || '');
    const rightId = this.addEdge(nodeId, edge.v, edge.typeName, rightKm, edge.speedKmh, edge.name || '');

    const leftEdge = this.edges.get(leftId);
    const rightEdge = this.edges.get(rightId);
    Object.assign(leftEdge, {
      ...edge,
      id: leftId,
      u: edge.u,
      v: nodeId,
      lengthKm: leftKm,
      timeMin: leftTime,
      timeH: leftTime / 60,
      geometry: split.left,
      routeSegments: segmentSplit.left,
    });
    Object.assign(rightEdge, {
      ...edge,
      id: rightId,
      u: nodeId,
      v: edge.v,
      lengthKm: rightKm,
      timeMin: rightTime,
      timeH: rightTime / 60,
      geometry: split.right,
      routeSegments: segmentSplit.right,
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

1. Lấy đường gấp khúc của cạnh (`geometry` nếu là tuyến OSM, ngược lại là đoạn thẳng $uv$) và
   **chuẩn hóa chiều** từ `u` sang `v`.
2. Kẹp tỉ lệ vào $[0{,}02;\ 0{,}98]$ để đỉnh ảo không trùng đầu mút.
3. Cắt polyline thành hai nửa (`splitPolylineAtFraction`) và cắt cả danh sách đoạn OSM gốc
   (`splitRouteSegmentsAtDistance`).
4. Tính quãng đường và thời gian hai nửa: ưu tiên cộng từ các đoạn OSM (chính xác cho tuyến có
   nhiều loại đường), nếu không có thì chia theo tỉ lệ độ dài; nửa phải lấy **phần còn lại**.
5. Xóa cạnh cũ, thêm hai cạnh mới, rồi **ghi đè** `timeMin`, `geometry`, `routeSegments` bằng
   `Object.assign` — giữ nguyên tên đường và loại đường.

Vì thời gian của hai nửa được tính độc lập với vận tốc, cạnh ảo có thể có $s/t$ lệch khỏi dải của
loại đường. Đó là lý do C++ cần `addEdgeWithTime` (bước 3).

### Chèn cạnh phẳng bản JS

`insertRoadPlanar` của JS đi theo các giai đoạn 1, 2, 3, 5 của bản C++, nhưng có bốn khác biệt
cần biết khi bảo vệ:

```javascript
  // 1) Các đỉnh có sẵn nằm dọc phần trong đoạn AB
  for (const p of graph.nodes.values()) {
    if (p.id === aId || p.id === bId) continue;
    const check = pointOnSegmentInterior(A, B, p, 2.5);
    if (check.hit && distance(A, p) > mergeR && distance(B, p) > mergeR) {
      points.push({
        lambda: check.lambda,
        nodeId: p.id,
        pos: { x: p.x, y: p.y },
        crossedEdges: [],
      });
    }
  }
```

1. **Sai số rộng hơn**: đỉnh có sẵn được coi là nằm trên $AB$ nếu cách đường thẳng không quá
   2,5 px (C++: $10^{-6}$ px) và phải cách hai đầu mút hơn 12 px; chữ T dùng sai số 1,5 px.
2. **Không có giai đoạn 4** (kiểm tra chồng lấn qua đỉnh trung gian).
3. **Không làm trên bản sao**: JS sửa thẳng `graph`; nếu lỗi giữa chừng, `AppState` dựa vào
   `pushUndo()` trước thao tác và `undoStack.pop()` khi lỗi — tức là đồ thị **có thể đã bị sửa một
   phần** (mục code khó).
4. **Luôn tính lại độ dài từ tọa độ** khi tách cạnh (`splitEdgeAt(eid, nodeId, true)`), trong khi
   C++ chia theo tỉ lệ khi giao điểm nằm đúng trên đoạn.

Bù lại, bản JS nhận thêm `opts.name` (tên đường) và `opts.lengthKm` (quãng đường nhập tay, chia
cho các mảnh theo tỉ lệ độ dài), và trả `highlightPoints` để vẽ vòng sáng vàng. Ngoài ra
`previewRoadPlanar()` chạy giai đoạn 2–3 **mà không sửa đồ thị**, để khi đang kéo chuột nối đường,
Web vẽ trước các điểm cắt dự kiến kèm km và phút.

**Checkpoint 9.** Chạy bằng Node (không cần trình duyệt): tạo `PlanarGraph`, thêm 4 đỉnh chữ X,
gọi `insertRoadPlanar` hai lần. Phải có 5 đỉnh, 4 cạnh, `I1` tại (100, 100). Gọi
`splitEdgeAtFraction(e, 0.5, 'ACC-1')` trên một cạnh dài 1 km: hai cạnh mới mỗi cạnh 0,5 km.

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

function requireCore() {
  if (!core) {
    throw new Error('Lõi WASM chưa sẵn sàng. Hãy chờ quá trình nạp hoàn tất.');
  }
  return core;
}

function parseResponse(raw, method) {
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
export function initAmbulanceCore() {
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
function nodePayload(graph) {
  return graph.nodeList().map((node) => ({
    id: node.id,
    x: node.x,
    y: node.y,
    label: node.label || `N${node.id}`,
    isIntersection: Boolean(node.isIntersection),
  }));
}

function edgePayload(graph) {
  return graph.edgeList().map((edge) => ({
    id: edge.id,
    u: edge.u,
    v: edge.v,
    lengthKm: Number(edge.lengthKm),
    timeMin: Number(edge.timeMin),
    roadType: edge.typeName || 'local',
  }));
}

function graphSignature(graph) {
  const nodes = graph.nodeList().map((n) => `${n.id}:${n.x.toFixed(6)}:${n.y.toFixed(6)}`).join(',');
  const edges = graph.edgeList()
    .map((e) => `${e.id}:${e.u}:${e.v}:${Number(e.timeMin).toFixed(9)}:${Number(e.lengthKm).toFixed(9)}`)
    .join(',');
  return `${nodes}|${edges}`;
}

// Đồng bộ đồ thị hiện tại sang C++. Nếu đồ thị đổi (vẽ, xoá, tách cạnh tai nạn),
// lần gọi kế tiếp sẽ nạp lại để tránh kết quả cũ.
export function ensureGraphLoaded(graph) {
  const api = requireCore();
  const signature = graphSignature(graph);
  if (signature === loadedSignature) return api;
  const payload = JSON.stringify({ nodes: nodePayload(graph), edges: edgePayload(graph) });
  parseResponse(api.loadGraph(payload), 'loadGraph');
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
`addEdgeWithTime`.

### Dựng tuyến vẽ được từ kết quả C++

```javascript
export function buildRenderablePath(graph, payload) {
  if (!payload.reachable) {
    return { reachable: false, timeMin: null, timeH: null, lengthKm: 0, nodes: [], edges: [], path: [], legs: [], geometryPath: [] };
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

    const points = edgeGeometry(graph, edge, fromNodeId);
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
    timeH: timeMin / 60,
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
  const api = ensureGraphLoaded(graph);
  const response = parseResponse(api.placeStationsExact(k), 'placeStationsExact');
  const assignment = new Map(
    response.assignments.map((item) => [item.nodeId, { stationNodeId: item.stationNodeId, timeMin: item.timeMin }])
  );
  return {
    exact: true,
    objective: 'k-center',
    k: response.k,
    stationNodeIds: response.stationNodeIds,
    maxTimeMin: response.maxTimeMin,
    assignments: response.assignments,
    assignment,
  };
}
```

```javascript
export async function runGreedyDispatch(dispatchGraph, stations, accidents) {
  const api = ensureGraphLoaded(dispatchGraph);

  const stationPayload = stations.map((station) => ({
    nodeId: station.nodeId,
    number: station.number,
    capacity: station.capacity,
    available: station.available,
  }));

  const accidentPayload = accidents.map((item) => ({
    nodeId: item.routeNodeId,
    totalPatients: item.totalPatients,
    rescuedCount: item.rescuedCount,
    assignedCount: item.assignedCount,
  }));

  const response = parseResponse(
    api.runGreedyDispatch(JSON.stringify({ stations: stationPayload, accidents: accidentPayload })),
    'runGreedyDispatch'
  );

  const routes = response.routes.map((route) => {
    const input = accidents.find((item) => item.routeNodeId === route.accidentNodeId);
    return {
      vehicleId: route.vehicleId,
      stationNodeId: route.stationNodeId,
      accidentNodeId: route.accidentNodeId,
      incident: input?.incident || null,
      path: buildRenderablePath(dispatchGraph, route),
    };
  });

  const accidentsOut = response.accidents.map((outcome, index) => ({
    ...outcome,
    incident: accidents[index]?.incident || null,
    routeNodeId: accidents[index]?.routeNodeId ?? outcome.nodeId,
  }));

  return {
    routes,
    accidents: accidentsOut,
    stationUpdates: response.stationUpdates,
    shortage: Boolean(response.shortage),
    totalVictims: response.totalVictims,
    totalDispatched: response.totalDispatched,
    totalTimeMin: response.totalTimeMin,
    maxTimeMin: response.maxTimeMin,
    warnings: response.warnings || [],
  };
}
```

Các hàm được khai báo `async` dù lời gọi WASM là đồng bộ — để giao diện thống nhất dùng `await`,
và sau này có thể chuyển sang Web Worker mà không đổi chỗ gọi. Lưu ý `runGreedyDispatch` gửi
`routeNodeId` (đỉnh ảo nếu tai nạn trên cạnh) làm `nodeId`, rồi ghép kết quả ngược lại với object
`incident` gốc bằng `routeNodeId`.

**Checkpoint 10.** Trong Node:
`await initAmbulanceCore(); const g = new PlanarGraph(); ... await shortestPath(g, a, b)` phải trả
`reachable: true` và `legs` có đúng số cạnh. Test `tests/test_random_accidents.mjs` làm chính việc
này trên cả bản đồ mẫu lẫn HCMUE.

## Bước 11: Thống kê, tìm miền, đội xe và hoạt ảnh

### Thống kê đồ thị (`graph_stats.js`)

`analyzeGraph` của JS đếm thành phần liên thông bằng BFS, đếm đỉnh bậc lẻ, dựng danh sách kề và
áp dụng công thức Euler — giống bản C++, nhưng xử lý đỉnh cô lập đúng sách giáo khoa hơn:

```javascript
  // Công thức Euler tổng quát trên mặt phẳng: V - E + F = C + 1
  const faces = E - V + components + 1;
  const avgDegree = (2 * E) / V;
  const isConnected = components === 1;
  const nonIsolatedComponents = components - isolatedCount;
  const activeConnected = E > 0 && nonIsolatedComponents <= 1;
  const hasEulerCircuit = activeConnected && oddDegreeCount === 0;
  const hasEulerPath = activeConnected && (oddDegreeCount === 0 || oddDegreeCount === 2);

  let eulerStatusVi = 'Không có đường đi Euler';
  if (E === 0) eulerStatusVi = 'Chưa có cạnh nào';
  else if (!activeConnected) eulerStatusVi = 'Đồ thị không liên thông';
  else if (hasEulerCircuit) eulerStatusVi = 'Có chu trình Euler (mọi đỉnh bậc chẵn)';
  else if (hasEulerPath) eulerStatusVi = 'Có đường đi Euler (đúng 2 đỉnh bậc lẻ)';
  else eulerStatusVi = `Không Euler (${oddDegreeCount} đỉnh bậc lẻ)`;

  const satisfiesPlanarBound = V < 3 || E <= 3 * V - 6;
```

Hàm này **không phải thuật toán điều phối** và hiện chỉ được dùng trong `exportStateJSON()` (không
có nút nào gọi) — giao diện Lite đã bỏ thẻ Euler. Nếu muốn trình bày công thức Euler khi bảo vệ,
dùng test C++ hoặc gọi `state.getAnalysis()` trong Console trình duyệt.

### Tìm các miền của đồ thị phẳng (`planar_faces.js`)

`extractClosedFaces` tìm mọi **miền hữu hạn** để tô màu nền như các khối nhà — một ứng dụng trực
quan của khái niệm *face* trong công thức Euler.

```javascript
export function extractClosedFaces(graph) {
  if (!graph || graph.edges.size < 3 || graph.nodes.size < 3) return [];

  // 1) Xây dựng danh sách nửa cạnh (half-edges) đi ra từ mỗi đỉnh, sắp theo góc atan2 tăng dần
  const outgoing = new Map(); // nodeId -> Array<{ key, u, v, angle }>
  for (const n of graph.nodes.values()) {
    outgoing.set(n.id, []);
  }

  for (const e of graph.edges.values()) {
    const nu = graph.node(e.u);
    const nv = graph.node(e.v);
    if (!nu || !nv || e.u === e.v) continue;

    const angUV = Math.atan2(nv.y - nu.y, nv.x - nu.x);
    const angVU = Math.atan2(nu.y - nv.y, nu.x - nv.x);
    outgoing.get(e.u).push({ key: `${e.u}->${e.v}`, u: e.u, v: e.v, angle: angUV });
    outgoing.get(e.v).push({ key: `${e.v}->${e.u}`, u: e.v, v: e.u, angle: angVU });
  }

  // Sắp xếp theo góc tăng dần và lập chỉ mục tra cứu nhanh
  const indexMap = new Map(); // "u->v" -> index trong outgoing.get(u)
  for (const [nid, list] of outgoing.entries()) {
    list.sort((a, b) => a.angle - b.angle);
    list.forEach((he, idx) => {
      indexMap.set(he.key, idx);
    });
  }

  // 2) Duyệt mọi nửa cạnh chưa thăm để tìm các chu trình miền (face cycles)
  const visited = new Set();
  const rawFaces = [];

  for (const list of outgoing.values()) {
    for (const startHe of list) {
      if (visited.has(startHe.key)) continue;

      const cycleNodeIds = [];
      let cur = startHe;
      let guard = 0;
      const maxSteps = graph.edges.size * 2 + 4;
      let closed = false;

      while (cur && guard++ < maxSteps) {
        if (visited.has(cur.key)) {
          if (cur.key === startHe.key) closed = true;
          break;
        }
        visited.add(cur.key);
        cycleNodeIds.push(cur.u);

        // Tại đỉnh đích cur.v, tìm cạnh ngược (cur.v -> cur.u) rồi rẽ sang cạnh kế tiếp theo chiều âm
        // (trong hệ tọa độ Canvas Y-hướng-xuống, bước (idx - 1 + deg) % deg bao quanh miền trong với diện tích dương)
        const vList = outgoing.get(cur.v);
        if (!vList || vList.length === 0) break;
        const twinKey = `${cur.v}->${cur.u}`;
        const twinIdx = indexMap.get(twinKey);
        if (twinIdx === undefined) break;

        const nextIdx = (twinIdx - 1 + vList.length) % vList.length;
        cur = vList[nextIdx];
      }

```

Mỗi cạnh vô hướng sinh hai **nửa cạnh** (half-edge) ngược chiều. Tại mỗi đỉnh, các nửa cạnh đi
ra được sắp theo góc `atan2`. Đi dọc nửa cạnh $u \to v$, tới $v$ thì tìm nửa cạnh ngược
$v \to u$ trong danh sách của $v$ rồi rẽ sang nửa cạnh **liền trước** nó theo góc. Lặp đến khi
quay về nửa cạnh xuất phát: các đỉnh đi qua tạo thành biên của một miền.

```javascript

      // Tính diện tích có dấu theo công thức Shoelace
      const pts = [];
      for (const nid of cycleNodeIds) {
        const n = graph.node(nid);
        if (n) pts.push({ x: n.x, y: n.y, id: nid });
      }
      if (pts.length < 3) continue;

      let twiceSignedArea = 0;
      let cx = 0;
      let cy = 0;
      for (let i = 0; i < pts.length; i++) {
        const p1 = pts[i];
        const p2 = pts[(i + 1) % pts.length];
        const cross = p1.x * p2.y - p2.x * p1.y;
        twiceSignedArea += cross;
        cx += (p1.x + p2.x) * cross;
        cy += (p1.y + p2.y) * cross;
      }

      const signedArea = twiceSignedArea * 0.5;
      // Loại miền ngoài vô hạn (signedArea <= 0) và các vòng suy biến quá nhỏ
      if (signedArea <= 120) continue;
```

Diện tích có dấu tính bằng **công thức shoelace** $\frac{1}{2}\sum (x_i y_{i+1} - x_{i+1} y_i)$.
Miền ngoài vô hạn được duyệt theo chiều ngược nên có diện tích âm và bị loại; các vòng quá nhỏ
($\le 120$ px²) cũng bị loại.

### Đội xe (`dispatch.js`) — chỉ trình bày

File này đã được viết lại hoàn toàn. Comment đầu file nói rõ: **không tính toán thuật toán**.

```javascript
export const MAX_VEHICLES_PER_STATION = 2;
export const MAX_ACTIVE_PATIENTS_PER_BATCH = 5;
export const MAX_PATIENTS_PER_INCIDENT = MAX_ACTIVE_PATIENTS_PER_BATCH; // Alias tương thích ngược

export const INCIDENT_STATUS = {
  ACTIVE: 'ACTIVE',
  RESOLVED: 'RESOLVED',
};

export const VEHICLE_STAGE = {
  IDLE: 'IDLE',
  EN_ROUTE: 'EN_ROUTE',
  ON_SCENE: 'ON_SCENE',
  RETURNING: 'RETURNING',
};

export const ON_SCENE_DURATION_MIN = 0.35;

export function createIncident(nodeId, totalPatients = 1) {
  const total = Math.max(1, Math.round(totalPatients));
  return syncIncidentMetrics({
    nodeId,
    totalPatients: total,
    rescuedCount: 0,
    assignedCount: 0,
    remainingPatients: total,
    waitingPatients: total,
    status: INCIDENT_STATUS.ACTIVE,
  });
}

export function syncIncidentMetrics(inc) {
  inc.totalPatients = Math.max(1, Math.round(inc.totalPatients || 1));
  inc.rescuedCount = Math.max(0, Math.min(inc.totalPatients, Math.round(inc.rescuedCount || 0)));
  inc.assignedCount = Math.max(
    0,
    Math.min(inc.totalPatients - inc.rescuedCount, Math.round(inc.assignedCount || 0))
  );
  inc.remainingPatients = Math.max(0, inc.totalPatients - inc.rescuedCount);
  inc.waitingPatients = Math.max(0, inc.totalPatients - inc.rescuedCount - inc.assignedCount);
  inc.status = inc.remainingPatients === 0 ? INCIDENT_STATUS.RESOLVED : INCIDENT_STATUS.ACTIVE;
  return inc;
}
```

Vòng đời một chiếc xe có bốn trạng thái:

```text
IDLE -> EN_ROUTE -> ON_SCENE -> RETURNING -> IDLE
  ^         |           |           |
  |         |           |           +-- về đúng bệnh viện/trạm gốc của xe
  |         |           +-- tiếp nhận bệnh nhân trong 0,35 phút mô phỏng
  |         +-- đi từ bệnh viện/trạm gốc tới hiện trường theo tuyến C++ trả về
  +-- xe đã về tới trạm, sẵn sàng nhận nhiệm vụ tiếp theo
```

`homeStationNodeId`, `homeStationNumber` và `homeStationCode` được lưu riêng trên từng xe. Vì
đồ thị hiện tại là vô hướng, `reverseRoute()` đảo thứ tự đỉnh, cạnh, điểm hình học và các chặng
đường của tuyến đi để tạo tuyến về. Xe **không** chọn bệnh viện gần nhất; nó luôn quay về đúng
trạm/bệnh viện ban đầu của mình. Bệnh nhân chỉ được tính là đã cứu khi xe hoàn tất chặng `RETURNING`
và về tới trạm gốc. Khi đó xe trở lại `IDLE` và số xe sẵn sàng tại trạm được cập nhật.

`buildFleetFromStations` tạo đội xe từ danh sách trạm, đánh mã `AMB-01`, `AMB-02`… theo **số
hiệu trạm** (`S1`, `S2`…). Kế hoạch C++ được áp dụng thế này:

```javascript
export function applyDispatchPlan({ fleet, routes }) {
  const assigned = [];

  for (const route of routes) {
    const vehicle = fleet.find((item) =>
      item.stage === VEHICLE_STAGE.IDLE && item.homeStationNodeId === route.stationNodeId
    );
    if (!vehicle) continue;

    vehicle.stage = VEHICLE_STAGE.EN_ROUTE;
    vehicle.wave = 1;
    vehicle.activeRoute = route.path;
    vehicle.routeElapsedMin = 0;
    vehicle.onSceneElapsedMin = 0;
    vehicle.rescueApplied = false;
    vehicle.missionComplete = false;
    vehicle.readyForRTB = false;
    vehicle.targetAccidentNodeId = route.accidentNodeId;
    vehicle.targetAccidentLabel = route.incident?.label || `Đỉnh ${route.accidentNodeId}`;
    vehicle.targetIncident = route.incident || null;
    vehicle.plannedRescue = 1;
    assigned.push(vehicle);
  }

  return assigned;
}
```

Mỗi tuyến C++ được gắn cho **xe IDLE đầu tiên thuộc đúng trạm** `stationNodeId`. Mã xe hiển thị là
mã JS (`vehicle.id`), không phải `route.vehicleId` của C++. Không đổi phân công, không tự trừ xe.

### Vị trí xe theo thời gian

```javascript
export function sampleRoutePosition(route, elapsedMin) {
  if (!route || !route.path || route.path.length === 0) return null;
  if (!route.legs || route.legs.length === 0) {
    const pt = route.path[route.path.length - 1];
    return { x: pt.x, y: pt.y, angle: 0, finished: true, legIndex: 0 };
  }

  const samplePolyline = (points, ratio) => {
    if (!points || points.length < 2) return null;
    const lengths = [];
    let total = 0;
    for (let i = 1; i < points.length; i += 1) {
      const length = Math.hypot(points[i].x - points[i - 1].x, points[i].y - points[i - 1].y);
      lengths.push(length);
      total += length;
    }
    if (total <= 1e-9) {
      return { x: points[0].x, y: points[0].y, angle: 0 };
    }
    let target = total * Math.max(0, Math.min(1, ratio));
    for (let i = 0; i < lengths.length; i += 1) {
      const length = lengths[i];
      if (target <= length || i === lengths.length - 1) {
        const t = length > 1e-9 ? Math.max(0, Math.min(1, target / length)) : 1;
        const a = points[i];
        const b = points[i + 1];
        return {
          x: a.x + (b.x - a.x) * t,
          y: a.y + (b.y - a.y) * t,
          angle: Math.atan2(b.y - a.y, b.x - a.x),
        };
      }
      target -= length;
    }
    return null;
  };

  for (let i = 0; i < route.legs.length; i += 1) {
    const leg = route.legs[i];
    const startMin = leg.cumulativeMin - leg.timeMin;
    if (elapsedMin <= leg.cumulativeMin) {
      const ratio = leg.timeMin > 1e-9
        ? Math.max(0, Math.min(1, (elapsedMin - startMin) / leg.timeMin))
        : 1;
      const points = leg.geometry || [leg.fromPos, leg.toPos];
      const sample = samplePolyline(points, ratio);
      if (sample) return { ...sample, finished: false, legIndex: i };
    }
  }

  const lastLeg = route.legs[route.legs.length - 1];
  const points = lastLeg.geometry || [lastLeg.fromPos, lastLeg.toPos];
  const end = points[points.length - 1];
  const before = points[Math.max(0, points.length - 2)];
  return {
    x: end.x,
    y: end.y,
    angle: Math.atan2(end.y - before.y, end.x - before.x),
    finished: true,
    legIndex: route.legs.length - 1,
  };
}
```

Hoạt ảnh **tỉ lệ đúng với thời gian di chuyển**: tìm chặng `leg` chứa thời điểm `elapsedMin`
(dựa vào `cumulativeMin`), tính tỉ lệ đã đi trong chặng, rồi nội suy vị trí dọc đường gấp khúc
theo **độ dài**. Vì mỗi chặng có `timeMin` theo vận tốc của loại đường, xe tự chạy nhanh trên cao
tốc và chậm trên đường nhánh — đúng yêu cầu “tốc độ trực quan tỉ lệ thuận với $v_{tb}$”.

### Một khung hình mô phỏng và đường về bệnh viện gốc

`tickSingleShotFrame()` nhận cả `fleet`, `accidents`, `stations` và `sim`. Hàm chỉ cập nhật hoạt
ảnh theo thời gian; nó không tự tính đường hoặc phân công xe. Đường từ trạm tới hiện trường do
C++/WASM lập kế hoạch. Khi xe tiếp nhận bệnh nhân, JavaScript đảo chính tuyến đó để đi về:

```javascript
// Đồ thị hiện tại là vô hướng nên có thể đi về bằng cách đảo chính tuyến đã đi.
export function reverseRoute(route) {
  if (!route) return null;

  const reversedLegs = [];
  let cumulativeMin = 0;
  const legs = route.legs || [];

  for (let index = legs.length - 1; index >= 0; index -= 1) {
    const leg = legs[index];
    const originalGeometry = leg.geometry || [leg.fromPos, leg.toPos];
    const geometry = [...originalGeometry].reverse();
    cumulativeMin += leg.timeMin;
    reversedLegs.push({
      ...leg,
      cumulativeMin,
      geometry,
      fromPos: geometry[0],
      toPos: geometry[geometry.length - 1],
    });
  }

  return {
    ...route,
    nodes: [...(route.nodes || [])].reverse(),
    edges: [...(route.edges || [])].reverse(),
    path: [...(route.path || [])].reverse(),
    legs: reversedLegs,
    geometryPath: [...(route.geometryPath || [])].reverse(),
  };
}
```

Khi xe tới hiện trường, trạng thái chuyển `EN_ROUTE` → `ON_SCENE`. Sau 0,35 phút mô phỏng,
xe nhận bệnh nhân, đặt `carryingVictim = true`, gán tuyến đã đảo vào `activeRoute` và chuyển sang
`RETURNING`. Chỉ khi xe chạy hết tuyến về, chương trình mới:

1. Cộng số bệnh nhân vào `incident.rescuedCount` và `sim.totalRescued`.
2. Giảm `incident.assignedCount`.
3. Đánh dấu `missionComplete = true`, đưa xe về `IDLE` và xóa thông tin nhiệm vụ.
4. Gọi `recomputeStationAvailability(stations, fleet)` để cộng lại xe sẵn sàng ở trạm gốc.

Một lượt mô phỏng kết thúc khi **không còn xe nào khác `IDLE`**. Điều kiện này không đòi hỏi
mọi bệnh nhân đều đã được cứu: người còn chờ sẽ được giữ nguyên. Khi các xe đã về trạm, người
dùng có thể bấm Xuất kích để chạy lượt kế tiếp; hệ thống không tự tạo lượt thứ hai.

> **Quan trọng:** đến hiện trường không đồng nghĩa với cứu xong. Bệnh nhân chỉ được tính là đã
> cứu sau khi xe đưa họ về đúng bệnh viện/trạm gốc. Nếu một xe chưa về, xe vẫn ở trạng thái
> `RETURNING` và đồ thị vẫn khóa chỉnh sửa.

**Checkpoint 11.** Chạy `node tests/test_vehicle_return.mjs`: phải in `VEHICLE RETURN TESTS: PASS`.
Chạy tiếp `node tests/test_demo_accident_lock.mjs`: các xe phải về trạm gốc trước khi đồ thị được
mở khóa sau khi lượt mô phỏng kết thúc.

## Bước 12: `state.js` — trạng thái ứng dụng

`AppState` là “bộ não” của Web: giữ đồ thị, trạm, tai nạn, đội xe, đồ thị phụ, công cụ đang chọn,
ngăn xếp hoàn tác, log, và cài các ràng buộc nghiệp vụ. Mọi thao tác từ giao diện đều gọi một
phương thức của `AppState`, không sửa dữ liệu trực tiếp.

### Đồ thị phụ chứa đỉnh ảo tai nạn

```javascript
  getDispatchGraph() {
    if (this.dispatchGraph) return this.dispatchGraph;

    const routingGraph = new PlanarGraph();
    routingGraph.restore(this.graph.serialize());
    const edgeIncidents = this.accidents
      .filter((incident) => incident.locationType === 'edge')
      .sort((a, b) => a.edgeId - b.edgeId || a.edgeFraction - b.edgeFraction || a.id.localeCompare(b.id));

    const currentEdgeBySource = new Map();
    const previousFractionBySource = new Map();
    let waypointNumber = 1;

    for (const incident of edgeIncidents) {
      if (!routingGraph.hasEdge(currentEdgeBySource.get(incident.edgeId) ?? incident.edgeId)) {
        throw new Error(`Không thể tạo tuyến đến tai nạn trên cạnh ${incident.edgeId}.`);
      }
      const sourceEdgeId = incident.edgeId;
      const currentEdgeId = currentEdgeBySource.get(sourceEdgeId) ?? sourceEdgeId;
      const previousFraction = previousFractionBySource.get(sourceEdgeId) ?? 0;
      const remainingFraction = Math.max(0.02, 1 - previousFraction);
      const localFraction = Math.max(0.02, Math.min(0.98, (incident.edgeFraction - previousFraction) / remainingFraction));
      const split = routingGraph.splitEdgeAtFraction(
        currentEdgeId,
        localFraction,
        `ACC-${waypointNumber++}`
      );
      incident.routeNodeId = split.nodeId;
      incident.routePosition = { ...split.point };
      currentEdgeBySource.set(sourceEdgeId, split.rightEdgeId);
      previousFractionBySource.set(sourceEdgeId, incident.edgeFraction);
    }

    this.dispatchGraph = routingGraph;
    return this.dispatchGraph;
  }
```

- Đồ thị phụ là **bản sao** đồ thị gốc (`restore(serialize())`); đồ thị gốc không bao giờ bị sửa.
- Tai nạn trên cạnh được sắp theo (cạnh, tỉ lệ). Nếu hai tai nạn cùng nằm trên một cạnh, tai nạn
  thứ hai phải chia **nửa bên phải** của lần chia trước (`currentEdgeBySource`), và tỉ lệ được
  quy đổi lại theo phần còn lại: $f_{local} = \dfrac{f - f_{prev}}{1 - f_{prev}}$.
- Mỗi tai nạn nhận `routeNodeId` = id đỉnh ảo `ACC-k`; đó là id được gửi cho C++.
- Kết quả được cache trong `this.dispatchGraph`; mọi thao tác đổi tai nạn hoặc đồ thị gọi
  `invalidateDispatchGraph()` để dựng lại.

### Đặt trạm bằng C++

```javascript
  async runAutoStationPlacement(k, vehiclesPerStation = 2) {
    if (this.graph.nodes.size === 0) {
      throw new Error('Bản đồ chưa có đỉnh nào để đặt trạm');
    }
    if (!ambulanceCore.isCoreReady()) {
      throw new Error('Lõi WASM chưa sẵn sàng. Không thể đặt trạm.');
    }
    this.pushUndo();
    this.stopAndResetSimStateOnly(true);
    const res = await ambulanceCore.placeStationsExact(this.graph, k);
    this.placementResult = res;
    const cap = Math.max(1, Math.min(MAX_VEHICLES_PER_STATION, Math.round(vehiclesPerStation)));
    this.stations = res.stationNodeIds.map((nid, idx) => ({
      nodeId: nid,
      number: idx + 1,
      capacity: cap,
      available: cap,
    }));
    this.rebuildFleet();
    this.reachabilityCache = null;
    const labels = res.stationNodeIds.map((id, i) => `S${i + 1}(${this.graph.node(id)?.label})`).join(', ');
    this.addLog(
      `[trạm] K-Center Exact (C++/WASM): ${res.k} trạm ${labels} · Thời gian xa nhất ${res.maxTimeMin.toFixed(2)} phút.`,
      'success'
    );
    return res;
  }
```

Trạm được đánh số `S1, S2…` theo đúng thứ tự `stationNodeIds` mà C++ trả (id tăng dần). Số xe mỗi
trạm bị kẹp vào $[1, 2]$ trước khi lưu.

### Vùng tiếp cận bằng ma trận khoảng cách C++

```javascript
  async refreshReachability() {
    const matrix = await ambulanceCore.distanceMatrix(this.graph);
    const stationIndices = this.stations
      .map((station) => matrix.indexOf.get(station.nodeId))
      .filter((index) => index !== undefined);
    const reachable = new Set();
    matrix.nodeIds.forEach((nodeId, nodeIndex) => {
      if (stationIndices.some((stationIndex) => Number.isFinite(matrix.timeMin[stationIndex][nodeIndex]))) {
        reachable.add(nodeId);
      }
    });
    this.reachabilityCache = reachable;
    return reachable;
  }
```

Một đỉnh “tiếp cận được” nếu **ít nhất một trạm** có thời gian hữu hạn tới nó (C++ ghi `null` cho
cặp không tới được; `Number.isFinite(null)` là `false`). Nút Random chỉ chọn cạnh có **cả hai đầu
mút** tiếp cận được.

### Đặt tai nạn và giới hạn 5 người

Bấm công cụ Tai nạn (phím `A`) lên một **đỉnh** gọi `setAccident(id, cũ + 1)`; bấm lên **thân
đường** gọi `addAccidentOnEdge`:

```javascript
  addAccidentOnEdge(edgeId, worldPoint, patients = 1, recordUndo = true) {
    this.assertAccidentEditingAllowed();
    const edge = this.graph.edge(edgeId);
    if (!edge) throw new Error('Không tìm thấy đoạn đường được chọn.');

    const nodeU = this.graph.node(edge.u);
    const nodeV = this.graph.node(edge.v);
    const points = edgeGeometryFromUToV(this.graph, edge);
    const projection = closestPointOnPolyline(points, worldPoint);
    if (!projection || projection.dist > 18) {
      throw new Error('Hãy chọn gần đường hơn để đặt vị trí tai nạn.');
    }
    if (projection.fraction < 0.04 || projection.fraction > 0.96) {
      throw new Error('Vị trí tai nạn cần nằm trên thân đường, không quá sát giao lộ.');
    }

    if (!this.sim.running) this.archiveAndClearResolvedAccidents();

    const existing = this.accidents.find((incident) =>
      incident.locationType === 'edge' && incident.edgeId === edgeId &&
      Math.abs(incident.edgeFraction - projection.fraction) * (edge.lengthKm || 0) < 0.03
    );
    const nextTotal = existing ? existing.totalPatients + Math.max(1, Math.round(patients)) : Math.max(1, Math.round(patients));
    if (this.getRemainingSelectionQuota() < (existing ? Math.max(1, Math.round(patients)) : nextTotal)) {
      throw new Error(`Mỗi lượt chỉ cho phép tối đa ${MAX_ACTIVE_PATIENTS_PER_BATCH} người bị nạn.`);
    }

    if (recordUndo) this.pushUndo();
    if (existing) {
      existing.totalPatients = Math.min(MAX_ACTIVE_PATIENTS_PER_BATCH, nextTotal);
      syncIncidentMetrics(existing);
      this.addLog(`Bổ sung nạn nhân tại ${existing.label}.`, 'warn');
      return existing;
    }

    const incident = createIncident(null, Math.min(MAX_ACTIVE_PATIENTS_PER_BATCH, nextTotal));
    const streetName = String(edge.name || '').trim();
    const roadText = streetName || `${nodeU?.label || edge.u} – ${nodeV?.label || edge.v}`;
    incident.id = `edge-${this.nextIncidentId++}`;
    incident.locationType = 'edge';
    incident.edgeId = edgeId;
    incident.edgeFraction = projection.fraction;
    incident.position = { ...projection.point };
    incident.label = `Trên ${roadText}`;
    incident.nodeId = null;
    incident.source = 'manual';
    this.accidents.push(incident);
    this.invalidateDispatchGraph();
    this.addLog(`Tạo hiện trường trên ${roadText}: ${incident.totalPatients} người bị nạn.`, 'warn');
    return incident;
  }
```

Điểm bấm phải cách đường không quá 18 đơn vị và nằm trong khoảng 4 %–96 % chiều dài cạnh (không
sát giao lộ). Bấm lại gần một tai nạn cũ trên cùng cạnh (lệch dưới 30 m) thì cộng thêm người thay
vì tạo điểm mới. **Tổng số người đang chờ trên toàn bản đồ** bị chặn ở
`MAX_ACTIVE_PATIENTS_PER_BATCH = 5` qua `getRemainingSelectionQuota()`.

### Khóa khi Demo đang chạy

```javascript
  // Khóa mọi thao tác chỉnh sửa đồ thị/trạm khi xe cứu thương đang chạy trên bản đồ
  isGraphLocked() {
    return this.sim.running || this.fleet.some((v) => v.stage !== VEHICLE_STAGE.IDLE);
  }

  // Danh sách tai nạn là dữ liệu vào cố định của một lượt mô phỏng.
  // Chỉ khóa khi mô phỏng đang chạy (kể cả lúc tạm dừng). Khi mọi xe đã trở về
  // trạm gốc và lượt kết thúc, sim.running = false nên có thể thiết lập lượt mới.
  isAccidentEditingLocked() {
    return this.sim.running;
  }

  assertAccidentEditingAllowed() {
    if (this.isAccidentEditingLocked()) {
      throw new Error(ACCIDENT_EDIT_LOCK_MESSAGE);
    }
  }
```

Hai mức khóa khác nhau:

| Hàm | Đúng khi | Chặn |
|---|---|---|
| `isGraphLocked()` | mô phỏng chạy **hoặc** còn xe không ở `IDLE` | Vẽ/xóa/kéo đỉnh, đổi trạm, Ctrl+Z, mọi công cụ trừ Tai nạn |
| `isAccidentEditingLocked()` | `sim.running` (kể cả đang tạm dừng) | Thêm/xóa/sửa tai nạn, Random, Xóa hết |

Sau khi lượt cứu hộ hoàn tất tự nhiên, tất cả xe đã về trạm và trở lại `IDLE`. Vì vậy
`sim.running = false` và `isGraphLocked()` cũng trả `false`; người dùng có thể chỉnh đồ thị/trạm
hoặc thiết lập lượt mới mà không cần Reset chỉ để đưa xe về nhà. Test
`tests/test_demo_accident_lock.mjs` kiểm tra 12 tình huống T01–T12 của luật này.

### Random tai nạn và chống “race condition”

```javascript
  async randomizeAccidents(incidentCount, totalPatients, requiredStationCount) {
    const count = Math.round(Number(incidentCount));
    const victims = Math.round(Number(totalPatients));
    const requiredStations = Math.round(Number(requiredStationCount));

    this.assertAccidentEditingAllowed();
    if (!Number.isInteger(requiredStations) || requiredStations < 1 || requiredStations > 10) {
      throw new Error('Số trạm yêu cầu phải nằm trong khoảng 1–10.');
    }
    if (this.stations.length !== requiredStations) {
      throw new Error(`Cần đặt đúng ${requiredStations} trạm trước khi random tai nạn (hiện có ${this.stations.length}).`);
    }
    if (!Number.isInteger(count) || count < 1 || count > MAX_ACTIVE_PATIENTS_PER_BATCH) {
      throw new Error(`Số điểm tai nạn phải nằm trong khoảng 1–${MAX_ACTIVE_PATIENTS_PER_BATCH}.`);
    }
    if (!Number.isInteger(victims) || victims < count || victims > MAX_ACTIVE_PATIENTS_PER_BATCH) {
      throw new Error(`Tổng số người bị nạn phải từ số điểm tai nạn (${count}) đến ${MAX_ACTIVE_PATIENTS_PER_BATCH}. Mỗi điểm có ít nhất 1 người.`);
    }

    // Lấy token phiên trước khi await để phát hiện lần gọi mới hơn chồng lên.
    const opToken = ++this._accidentEditOpSeq;

    const reachableNodes = await this.refreshReachability();

    // Sau await, trạng thái có thể đã đổi: Demo chuyển RUNNING, hoặc một lần
    // Random mới hơn đã được gọi. Khi đó phải hủy thao tác này trước khi
    // chạm vào sim/fleet/danh sách tai nạn của phiên đang chạy.
    if (opToken !== this._accidentEditOpSeq) {
      throw new Error('Thao tác random tai nạn đã bị thay thế bởi một lần gọi mới hơn.');
    }
    this.assertAccidentEditingAllowed();

    const candidates = this.graph.edgeList().filter((edge) =>
      reachableNodes.has(edge.u) && reachableNodes.has(edge.v) &&
      Number(edge.lengthKm || 0) > 0.02
    );
    if (candidates.length < count) {
      throw new Error(`Chỉ còn ${candidates.length} đoạn đường có thể tiếp cận; không đủ ${count} vị trí tai nạn. Hãy giảm số điểm tai nạn.`);
    }

    const shuffled = [...candidates];
    for (let i = shuffled.length - 1; i > 0; i -= 1) {
      const j = Math.floor(Math.random() * (i + 1));
      [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
    }
    const selectedEdges = shuffled.slice(0, count);

    const victimsPerIncident = Array(count).fill(1);
    for (let remaining = victims - count; remaining > 0; remaining -= 1) {
      victimsPerIncident[Math.floor(Math.random() * count)] += 1;
    }

    const unresolvedOldIncidents = this.accidents.some((accident) => {
      syncIncidentMetrics(accident);
      return accident.status === INCIDENT_STATUS.ACTIVE && accident.remainingPatients > 0;
    });
    if (unresolvedOldIncidents) {
      throw new Error('Vẫn còn tai nạn cũ chưa được giải quyết. Hãy xóa hoặc hoàn tất kịch bản cũ trước khi random lượt mới.');
    }

    this.pushUndo();
    this.stopAndResetSimStateOnly(false);
    this.archiveAndClearResolvedAccidents();
    this.accidents = [];
    this.invalidateDispatchGraph();
```

`randomizeAccidents` là hàm `async` vì phải `await refreshReachability()`. Trong lúc chờ, người
dùng có thể bấm Xuất kích (mô phỏng chuyển RUNNING) hoặc bấm Random lần nữa. Hàm xử lý bằng
**token phiên**: lấy `opToken = ++this._accidentEditOpSeq` **trước** `await`; sau `await`, nếu
token đã cũ thì hủy, rồi kiểm tra lại khóa. Chỉ sau đó mới chạm vào dữ liệu. Test
`tests/test_randomize_accidents_race.mjs` tái hiện đúng hai kịch bản này.

Các cạnh ứng viên được xáo bằng **Fisher–Yates** ($O(n)$, mọi hoán vị đồng xác suất), lấy `count`
cạnh đầu; mỗi điểm ít nhất 1 người, phần còn lại rải ngẫu nhiên; vị trí trên cạnh lấy ngẫu nhiên
trong khoảng 15 %–85 % chiều dài.

### Xuất kích

```javascript
  async startDispatchSimulation() {
    if (!ambulanceCore.isCoreReady()) {
      throw new Error('Lõi WASM chưa sẵn sàng. Không thể điều phối.');
    }
    if (this.stations.length === 0) {
      throw new Error('Chưa có trạm cứu thương nào! Hãy đặt trạm (phím S hoặc K-Center) trước.');
    }

    const activePatientsCount = this.getActivePatientsCount();
    if (this.accidents.length === 0 || activePatientsCount === 0) {
      return {
        blocked: true,
        reason: 'no_active_incidents',
        message: '[!] Chưa có điểm bị thương mới! Vui lòng chọn thêm điểm bị thương trên bản đồ (phím A) trước khi xuất kích.',
        dispatchedCount: 0,
        waitingCount: 0,
      };
    }

    const waitingBefore = this.getWaitingPatientsCount();
    if (waitingBefore === 0) {
      return {
        blocked: false,
        alreadyAssigned: true,
        message: 'Các nạn nhân hiện tại đều đã có xe cứu thương đang di chuyển tới đón.',
        dispatchedCount: 0,
        waitingCount: 0,
      };
    }

    const idleVehicles = this.fleet.filter((v) => v.stage === VEHICLE_STAGE.IDLE);
    if (idleVehicles.length === 0) {
      return {
        blocked: true,
        reason: 'no_idle_vehicle',
        message: '[!] Hiện không có xe sẵn sàng ở trạm. Hãy chờ các xe đang làm nhiệm vụ đưa bệnh nhân về bệnh viện gốc.',
        dispatchedCount: 0,
        waitingCount: waitingBefore,
      };
    }

    const dispatchGraph = this.getDispatchGraph();
    const activeItems = this.accidents
      .filter((incident) => {
        syncIncidentMetrics(incident);
        return incident.status === INCIDENT_STATUS.ACTIVE && incident.waitingPatients > 0;
      })
      .map((incident) => ({
        incident,
        routeNodeId: incident.locationType === 'edge' ? incident.routeNodeId : incident.nodeId,
        totalPatients: incident.totalPatients,
        rescuedCount: incident.rescuedCount,
        assignedCount: incident.assignedCount,
      }));

    if (activeItems.some((item) => !Number.isInteger(item.routeNodeId))) {
      throw new Error('Không xác định được đỉnh định tuyến cho tai nạn trên cạnh.');
    }

    const plan = await ambulanceCore.runGreedyDispatch(dispatchGraph, this.stations, activeItems);
    const startingFresh = this.fleet.every((v) => v.stage === VEHICLE_STAGE.IDLE);

    // Áp dụng availability đúng như C++ đã tính và commit.
    for (const update of plan.stationUpdates) {
      const station = this.getStation(update.nodeId);
      if (station) station.available = update.available;
    }
    for (const outcome of plan.accidents) {
      const incident = outcome.incident;
      if (incident) {
        incident.assignedCount = outcome.assignedTotal;
        syncIncidentMetrics(incident);
      }
    }

    const assignedVehicles = applyDispatchPlan({ fleet: this.fleet, routes: plan.routes });

    if (startingFresh) {
      this.sim.timeMin = 0;
      this.sim.rescueFinishTimeMin = null;
      this.sim.totalRescued = 0;
    }
    this.sim.running = assignedVehicles.length > 0;
    this.sim.paused = false;
    this.sim.completed = false;
```

Trình tự: kiểm tra WASM sẵn sàng → có trạm → có người chờ → có xe `IDLE` → dựng đồ thị phụ →
gửi cho C++ → **áp nguyên văn** `stationUpdates` và `assignedTotal` → gắn tuyến cho xe → bật
`sim.running`. Nếu bấm xuất kích khi mọi xe vẫn đang làm nhiệm vụ, hàm trả `no_idle_vehicle` và
nhắc người dùng chờ xe trở về bệnh viện gốc. Khi mọi xe đã về, người dùng có thể chủ động chạy
một lượt mới nếu vẫn còn bệnh nhân đang chờ.

### Hoàn tác (Ctrl+Z)

```javascript
  pushUndo() {
    const snap = {
      graph: this.graph.serialize(),
      stations: this.stations.map((s) => ({ ...s })),
      accidents: this.accidents.map((a) => ({ ...a })),
      mapData: this.mapData,
      readOnlyGraph: this.readOnlyGraph,
      nextIncidentId: this.nextIncidentId,
    };
    this.undoStack.push(snap);
    if (this.undoStack.length > MAX_UNDO) this.undoStack.shift();
  }

  undo() {
    if (this.isGraphLocked() || this.undoStack.length === 0) return false;
    const snap = this.undoStack.pop();
    this.stopAndResetSimStateOnly(false);
    this.graph.restore(snap.graph);
    this.invalidateDispatchGraph();
    this.mapData = snap.mapData || null;
    this.readOnlyGraph = Boolean(snap.readOnlyGraph);
    this.stations = snap.stations.map((s) => ({ ...s, available: s.capacity }));
    this.nextIncidentId = snap.nextIncidentId ?? this.nextIncidentId;
    this.accidents = snap.accidents.map((a) =>
      syncIncidentMetrics({
        ...a,
        nodeId: a.nodeId,
        totalPatients: a.totalPatients,
        rescuedCount: a.rescuedCount || 0,
        assignedCount: 0,
      })
    );
    this.rebuildFleet();
    this.selectedNodeIds.clear();
    this.roadStartNodeId = -1;
    this.placementResult = null;
    this.invalidateAnalysis();
    this.addLog('Đã hoàn tác thao tác trước đó (Ctrl+Z).', 'info');
    return true;
  }
```

Trước mỗi thao tác sửa, gọi `pushUndo()` để chụp đồ thị (`serialize`), trạm, tai nạn và bộ đếm
id tai nạn; ngăn xếp giữ tối đa 50 bản (`MAX_UNDO`). `undo()` bị chặn khi đồ thị đang khóa; khi
khôi phục, mọi trạm được trả đủ xe và `assignedCount` của tai nạn về 0.

**Checkpoint 12.** Trong Node (sau `initAmbulanceCore()`): `new AppState()`,
`await loadDemoScenario(true)` → 13 đỉnh, 23 cạnh, trạm S1 tại C, S2 tại I1, A có 5 nạn nhân;
`setAccident(A, 6)` vẫn giữ 5; `setStationCapacity(C, 5)` kẹp về 2;
`await startDispatchSimulation()` → `dispatchedCount: 4`, `waitingCount: 1`, `shortage: true`.

## Bước 13: `camera.js` và `renderer.js`

### Camera: đổi tọa độ thế giới ↔ màn hình

```javascript
  worldToScreen(wx, wy) {
    return {
      x: wx * this.scale + this.offsetX,
      y: wy * this.scale + this.offsetY,
    };
  }

  screenToWorld(sx, sy) {
    return {
      x: (sx - this.offsetX) / this.scale,
      y: (sy - this.offsetY) / this.scale,
    };
  }

  // Tính biên thế giới từ ma trận nghịch đảo Camera — bảo đảm lưới phủ kín 100% diện tích khung nhìn
  getWorldBounds() {
    const topLeft = this.screenToWorld(0, 0);
    const bottomRight = this.screenToWorld(this.viewportWidth, this.viewportHeight);
    return {
      worldLeft: topLeft.x,
      worldTop: topLeft.y,
      worldRight: bottomRight.x,
      worldBottom: bottomRight.y,
      width: bottomRight.x - topLeft.x,
      height: bottomRight.y - topLeft.y,
    };
  }

  zoomAt(screenX, screenY, factor) {
    const worldBefore = this.screenToWorld(screenX, screenY);
    const nextScale = Math.max(this.minScale, Math.min(this.maxScale, this.scale * factor));
    this.scale = nextScale;
    this.offsetX = screenX - worldBefore.x * this.scale;
    this.offsetY = screenY - worldBefore.y * this.scale;
  }

  setZoomPercent(percent) {
    const cx = this.viewportWidth * 0.5;
    const cy = this.viewportHeight * 0.5;
    const target = Math.max(this.minScale, Math.min(this.maxScale, percent / 100));
    this.zoomAt(cx, cy, target / this.scale);
  }

  panBy(dxScreen, dyScreen) {
    this.offsetX += dxScreen;
    this.offsetY += dyScreen;
  }
```

Phép biến đổi là $\text{screen} = \text{world} \cdot s + \text{offset}$, ngược lại
$\text{world} = (\text{screen} - \text{offset}) / s$. `zoomAt` giữ **điểm dưới con trỏ đứng yên**.
`syncCanvasSize` nhân kích thước Canvas với `devicePixelRatio` để hình không bị mờ trên màn hình
độ phân giải cao.

### Thứ tự vẽ

```javascript
  render(state, nowMs = performance.now()) {
    const ctx = this.ctx;
    const cam = this.camera;
    const dpr = cam.dpr;

    ctx.save();
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const isOSMMap = state.mapData?.mapType === 'osm';
    if (isOSMMap) {
      // The full 500 m OSM backdrop can contain tens of thousands of polygons.
      // Cache it in screen space and redraw only when map data/camera changes;
      // moving ambulances and route animations then remain inexpensive.
      this._drawCachedOSMBase(ctx, state, cam, dpr);
    } else {
      const darkTheme = document.documentElement.dataset.theme === 'dark';
      ctx.fillStyle = darkTheme ? '#101827' : '#f3f5f7';
      ctx.fillRect(0, 0, cam.viewportWidth, cam.viewportHeight);
    }

    // Áp ma trận Camera cho các lớp tương tác/thuật toán.
    ctx.save();
    ctx.translate(cam.offsetX, cam.offsetY);
    ctx.scale(cam.scale, cam.scale);

    if (!isOSMMap) {
      if (this.bgManager && this.bgManager.hasImage) {
        this.bgManager.draw(ctx, cam);
      }
      this._drawFullViewportGrid(ctx, cam);
      this._drawClosedFaces(ctx, state);
    }

    // 4b) Vùng phục vụ của các trạm (nếu bật, dùng màu xanh dương/tím rất nhạt)
    if (state.showVoronoi && state.placementResult && state.stations.length > 0) {
      this._drawVoronoiHalos(ctx, state);
    }

    // 5) Các cạnh đồ thị theo ba cấp đường, kèm nhãn tên và thời gian di chuyển
    this._drawEdges(ctx, cam, state);

    // 6) Đường đi ngắn nhất A -> B (Dijkstra)
    if (state.pathQuery.result && state.pathQuery.result.reachable) {
      this._drawShortestPathHighlight(ctx, cam, state.pathQuery.result, nowMs);
    }

    // 7) Tuyến điều phối và tuyến xe quay về trạm (nét đứt có hướng)
    this._drawActiveVehicleRoutes(ctx, cam, state, nowMs);

    // 8) Xem trước thao tác chuột (Tách ngã ba <= 10px, Nối đường + Điểm cắt dự kiến)
    this._drawInteractivePreview(ctx, cam, state, nowMs);

    // 9) Đỉnh giao lộ, Trạm cứu thương & Điểm bị thương
    this._drawNodes(ctx, cam, state, nowMs);
    this._drawEdgeIncidents(ctx, cam, state, nowMs);

    // 10) Hiệu ứng vòng sáng vàng thông báo tự tách / gộp giao điểm phẳng
    this._drawHighlightRings(ctx, cam, state, nowMs);

    // 11) Đội xe cứu thương chuyển động thời gian thực
    this._drawFleet(ctx, cam, state, nowMs);

    // 12) Khung quét chọn nhiều điểm (Shift + Kéo chuột)
    if (state.marquee) {
      this._drawMarquee(ctx, cam, state.marquee);
    }

    ctx.restore();

    // 13) Thanh thước tọa độ gọn nhẹ sát mép trên & trái khung nhìn + Tooltip cạnh
    this._drawScreenEdgeRulers(ctx, cam);
    if (state.hoveredEdgeId !== -1 && state.tool !== 'add_road') {
      this._drawHoveredEdgeTooltip(ctx, cam, state);
    }

    ctx.restore();
  }
```

So với bản cũ, renderer có thêm: nền tối khi bật dark mode, `_drawEdgeIncidents` (tai nạn nằm
giữa đường vẽ tại `incident.position`), nhãn tên đường theo tuyến OSM. Lớp “Đường đi A→B” vẫn còn
nhưng không có cách nào bật từ giao diện (bước 14). Với bản đồ OSM, lớp nền được vẽ một lần vào
**Canvas phụ** và chỉ vẽ lại khi camera hoặc dữ liệu đổi; mỗi khung hình chỉ cần `drawImage`.
Quầng sáng phân vùng phục vụ (Voronoi trên đồ thị) màu theo trạm trong
`placementResult.assignment` — dữ liệu do C++ tính.

## Bước 14: `main.js`, giao diện và `index.html`

### Khung trang

`index.html` gồm: thanh chỉ số `header.topbar` (|V|, |E|, số trạm, xe sẵn sàng, đang cứu, hoàn
tất, chờ xe; huy hiệu backend `WASM · đang nạp`; nút ☾/☀ đổi giao diện sáng/tối), cột trái
`aside#leftSidebar` (ba bước: **Bản đồ & Đường** → **Trạm cứu thương** → **Điều phối cứu hộ**, và
các nhóm thao tác chính, vùng bản đồ `main#mapViewport` chứa `<canvas id="mapCanvas">`, dải
trạng thái `#coreStatusBanner` và thanh công cụ nổi. **Không còn cột phải** (thẻ Đội xe, Euler,
Danh sách kề, JSON của bản cũ đã bị bỏ). Không còn ngăn “Tùy chọn nâng cao” hay các điều khiển phụ dùng để bật/tắt lớp phân tích hoặc kịch
bản thứ hai; nút nạp dữ liệu mẫu được đưa lên thanh công cụ nổi để thao tác chính luôn dễ thấy.
Cuối trang nạp một module duy nhất:
`<script type="module" src="./js/main.js?v=...">`.

### Khởi động: nạp WASM trước

```javascript
  async _boot() {
    this._setCoreStatus('loading', 'Đang nạp lõi WASM (Dijkstra · K-Center Exact · Greedy)…');
    try {
      await initAmbulanceCore();
      this._setCoreStatus('ready', 'Lõi WASM đã sẵn sàng · backend wasm-cpp');
      await this.state.loadDemoScenario(true);
      this.camera.fitToNodes(this.state.graph.nodeList(), 95);
      this._updateZoomHud();
      this.refreshUI();
      await this._loadHCMUESample();
    } catch (error) {
      this._setCoreStatus('error', `Không nạp được WASM: ${error.message}`);
      this.showToast(`[x] Lõi WASM không nạp được: ${error.message}`, 'error');
      this.state.coreError = error.message;
      this.refreshUI();
    }
  }
```

Thứ tự khởi động quan trọng: **WASM phải sẵn sàng trước** vì `loadDemoScenario(true)` gọi
`runAutoStationPlacement` (C++). Lỗi nạp WASM được hiện ở dải trạng thái màu đỏ và toast; trang
vẫn mở nhưng không đặt trạm/điều phối được. Vòng `requestAnimationFrame` được bật **trước**
`_boot()` để bản đồ vẫn vẽ trong lúc chờ.

```javascript
  _loop(nowMs) {
    const dtSec = Math.min(0.08, Math.max(0, (nowMs - this.lastFrameMs) / 1000));
    this.lastFrameMs = nowMs;

    if (this.state.sim.running && !this.state.sim.paused) {
      const dtSimMin = dtSec * SIM_MINUTES_PER_REAL_SEC * this.state.speedMultiplier;
      const events = tickSingleShotFrame(dtSimMin, this.state);

      if (events.length > 0) {
        for (const ev of events) {
          let cat = 'info';
          if (ev.type === 'vehicle_arrived') {
            cat = 'dispatch';
          } else if (ev.type === 'rescue_complete') {
            cat = 'success';
            this.showToast(ev.message, 'success');
          } else if (ev.type === 'mission_complete') {
            cat = 'success';
            this.showToast(ev.message, 'success');
          }
          this.state.addLog(ev.message, cat);
        }
        this.refreshUI();
      } else {
        // Cập nhật đồng hồ giải cứu: dừng ngay khi nạn nhân cuối cùng được đưa tới bệnh viện
        this.panels._syncKPIs();
      }
    }

    this.renderer.render(this.state, nowMs);
    requestAnimationFrame(this._loop);
  }
```

Mỗi khung hình: đo $\Delta t$ thực (kẹp tối đa 0,08 giây), đổi sang phút mô phỏng —
**1 giây thực = 0,55 phút mô phỏng** ở tốc độ 1x — gọi `tickSingleShotFrame`, ghi sự kiện vào
log, rồi vẽ lại.

### Chuột và phím tắt

Sự kiện chuột chia theo `this.pointer.mode`: `pan` (chuột phải, chuột giữa, giữ Space, hoặc kéo
vùng trống ở chế độ Chọn), `drag_nodes` (kéo đỉnh, lưu undo **một lần**), `marquee` (Shift + kéo
để chọn nhiều đỉnh), `edge_select` (bấm thân đường để mở thẻ đặt tên/đổi cấp/đổi độ dài),
`click_candidate`. Khi nhả chuột mà không di chuyển quá 4 px, `_handleCanvasClick` xử lý theo công
cụ đang chọn:

| Công cụ | Phím | Hành động khi bấm |
|---|---|---|
| `select` | V | Chọn đỉnh/cạnh, mở thẻ thông tin |
| `add_node` | N | `createNodeInteractive` (bắt dính 12 px, ngã ba 10 px) |
| `station` | S | `toggleStation` (đặt/gỡ trạm, mặc định 2 xe) |
| `accident` | A | Đỉnh: `setAccident(id, cũ + 1)`; thân đường: `addAccidentOnEdge` |
| `add_road` | E | Lần 1 chọn đầu, lần 2 gọi `connectNodesInteractive` |
| `delete` | X | Xóa đỉnh (kèm cạnh) hoặc xóa cạnh |
| `shortest_path` | — | Có code chọn A rồi B và gọi Dijkstra qua WASM, **nhưng không có nút hay phím nào bật công cụ này** |

Phím khác: `F` căn vừa khung nhìn, `Delete`/`Backspace` xóa các đỉnh đang chọn, `Esc` hủy thao tác,
`Ctrl+Z` hoàn tác. Ở bản đồ HCMUE (chỉ xem), các công cụ N, E, X bị vô hiệu hóa.

### Bảng điều khiển

`ui/panels.js` gắn sự kiện cho các nút trong ba bước. Ví dụ nút đặt trạm tự động và nút xuất kích:

```javascript
    // Bước 2: Đặt trạm tự động K-Center Exact (C++/WASM)
    document.getElementById('btnAutoPlaceStations')?.addEventListener('click', async () => {
      const k = parseInt(document.getElementById('inputStationK').value, 10) || 2;
      const vehPerSt = parseInt(document.getElementById('inputVehiclesPerStation').value, 10) || 2;
      try {
        const res = await st.runAutoStationPlacement(k, vehPerSt);
        this.cb.showToast(`[trạm] K-Center Exact: ${res.k} trạm · xa nhất ${res.maxTimeMin.toFixed(2)} phút (WASM)`, 'success');
        this.cb.onStateChanged();
      } catch (err) {
        this.cb.showToast(err.message, 'error');
      }
    });
```

```javascript
    document.getElementById('btnRunDispatch')?.addEventListener('click', async () => {
      try {
        const res = await st.startDispatchSimulation();
        if (res.blocked) {
          this.cb.showToast(res.message, 'warn');
          st.addLog(res.message, 'warn');
          // Tự động kích hoạt công cụ Chọn điểm bị thương (A) để người dùng chọn điểm mới ngay
          if (!st.isAccidentEditingLocked()) this.cb.setTool?.('accident');
          this.cb.onStateChanged();
          return;
        }
        if (res.alreadyAssigned) {
          this.cb.showToast(res.message, 'info');
          return;
        }
        if (res.waitingCount > 0) {
          this.cb.showToast(
            `[xe] Đã xuất kích ${res.dispatchedCount} xe · còn ${res.waitingCount} người chưa có xe trong lượt này.`,
            'warn'
          );
        } else if (res.dispatchedCount > 0) {
          this.cb.showToast(`[xe] Đã xuất kích ${res.dispatchedCount} xe cứu thương`, 'success');
        } else {
          this.cb.showToast('Đội xe đang làm nhiệm vụ trên đường', 'info');
        }
        this.cb.onStateChanged();
      } catch (err) {
        this.cb.showToast(err.message, 'error');
      }
    });
```

Mọi lời gọi C++ đều nằm trong `try/catch`: lỗi từ WASM (ví dụ “Số trạm k phải nằm trong [1, 13]”
hoặc “Đồ thị không liên thông…”) hiện thẳng thành toast màu đỏ. Nút Random được bật/tắt bởi
`_syncRandomAccidentControls()`, hàm này hiển thị lý do ngay dưới nút (chưa đủ $k$ trạm, đang kiểm
tra vùng tiếp cận bằng WASM, Demo đang chạy, còn hiện trường cũ…).

`ui/toolbar.js` đồng bộ trạng thái nút công cụ, vẽ thanh ngữ cảnh (bắt lưới, tự tách ngã ba, nối
liên tiếp, nhập tọa độ nhanh) và thẻ thông tin đỉnh/cạnh (đổi tên đường cho cả tuyến, đổi cấp
đường, nhập độ dài km).

**Checkpoint 14.** Chạy `python3 -m http.server 8080 --directory web`, mở trình duyệt: dải trạng
thái chuyển từ “Đang nạp lõi WASM…” sang “Lõi WASM đã sẵn sàng · backend wasm-cpp”, bản đồ HCMUE
hiện ra với huy hiệu “HCMUE · OPENSTREETMAP · 500 M · 10 NÚT ĐỒ THỊ”, 2 trạm và 1 hiện trường
3 người tại HCMUE-01. Bấm Xuất kích: 3 xe chạy, log ghi “(Greedy, C++)”.

## Bước 15: Build WebAssembly bằng Emscripten

Artifact `web/wasm/ambulance.js` và `ambulance.wasm` **đã có sẵn** và được commit (build ngày
10/12/2026, sau lần sửa cuối của `core_api.cpp`). Chỉ cần build lại khi sửa bất kỳ file C++ nào.

```bash
# Cài Emscripten một lần
git clone https://github.com/emscripten-core/emsdk.git ~/emsdk
cd ~/emsdk && ./emsdk install latest && ./emsdk activate latest
source ~/emsdk/emsdk_env.sh

# Build (trong thư mục dự án)
emcmake cmake -S . -B build-wasm -DCMAKE_BUILD_TYPE=Release
cmake --build build-wasm -j
ls -la web/wasm/        # ambulance.js + ambulance.wasm vừa được ghi đè
```

Ý nghĩa các cờ link trong `CMakeLists.txt`:

| Cờ | Tác dụng |
|---|---|
| `-lembind` | Bật Embind để `EMSCRIPTEN_BINDINGS` hoạt động |
| `-sMODULARIZE=1` | Bọc module thành một hàm factory, không tạo biến toàn cục `Module` |
| `-sEXPORT_ES6=1` | Xuất bằng `export default` để `import()` được |
| `-sEXPORT_NAME=createAmbulanceModule` | Tên hàm factory |
| `-sALLOW_MEMORY_GROWTH=1` | Cho phép bộ nhớ WASM tự tăng (đồ thị lớn, ma trận khoảng cách) |
| `-sENVIRONMENT=web,worker,node` | Chạy được cả trong trình duyệt lẫn **Node** — lý do test `.mjs` gọi được WASM thật |

**Deploy lên Vercel.** Theo `docs/audit/VERCEL_WASM_ROOT_CAUSE_AUDIT.md`, lỗi 404
`/wasm/ambulance.js` trên Vercel là do `.gitignore` từng loại `web/wasm/`, trong khi Vercel không
có Emscripten để tự build. Commit `7ad5bed` đã sửa bằng cách commit hai artifact; `.gitignore`
hiện tại chỉ còn bỏ `build/`, `build-*/`, `*.o`, `*.a`, `*.exe`, `.cache/`, `data/osm-source/`.
Root Directory của Vercel đặt là `web`. Mỗi lần build lại WASM nhớ **commit cả hai file**.

**Checkpoint 15.** Sau khi build lại, chạy `node tests/test_random_accidents.mjs` — test này nạp
đúng file WASM vừa build. PASS nghĩa là bản WASM mới khớp hợp đồng JSON mà adapter mong đợi.


# Những đoạn code khó và cách giải thích

## Giao điểm hai đoạn thẳng: vì sao $\lambda = d_3 / (d_3 - d_4)$?

Gọi $d_3$ là khoảng cách có dấu từ $A$ tới đường thẳng $CD$, $d_4$ là khoảng cách có dấu từ $B$
tới đường thẳng $CD$. Điểm $P(\lambda) = A + \lambda (B - A)$ chạy trên đoạn $AB$. Khoảng cách có
dấu là một **hàm tuyến tính** của vị trí điểm (vì nó là tích có hướng chia cho một hằng số), nên
khoảng cách có dấu từ $P(\lambda)$ tới $CD$ là

$$f(\lambda) = d_3 + \lambda (d_4 - d_3).$$

Giao điểm là chỗ $f(\lambda) = 0$, tức $\lambda = \dfrac{d_3}{d_3 - d_4}$. Điều kiện
`strictlyOpposite(d3, d4)` bảo đảm $d_3$ và $d_4$ trái dấu, nên mẫu số khác 0 và
$\lambda \in (0, 1)$ — giao điểm nằm **trong** đoạn $AB$. Tương tự, $\mu = d_1/(d_1 - d_2)$ là vị
trí giao điểm trên $CD$.

Ví dụ: $A(0,0)$, $B(200,200)$, $C(0,200)$, $D(200,0)$. Đường $CD$ là $x + y = 200$;
$d_3 \approx -141{,}4$, $d_4 \approx +141{,}4$, nên $\lambda = 0{,}5$, giao điểm (100, 100).

Vì sao dùng **khoảng cách** chứ không dùng thẳng tích có hướng? Tích có hướng có đơn vị px², phụ
thuộc độ dài đoạn; so nó với `EPS` thì một đoạn dài 1.000 px và một đoạn dài 1 px có ngưỡng
“thẳng hàng” khác nhau hoàn toàn. Chia cho độ dài đưa về đơn vị px, ngưỡng mới có nghĩa hình học
nhất quán.

## Hợp đồng `bool` và “bản sao làm việc”: thao tác nguyên tử

Khi chuyển từ ngoại lệ sang `bool`, một câu hỏi tự nhiên là: *nếu hàm thất bại ở bước thứ 5 của
10 bước, đồ thị ở trạng thái nào?* Bản C++ trả lời bằng hai kỹ thuật:

1. **Kiểm tra hết rồi mới sửa** (`moveNode`, `addEdge`): mọi điều kiện được kiểm tra trước dòng
   ghi đầu tiên. Thất bại thì chưa có gì thay đổi.
2. **Sửa trên bản sao** (`removeNode`, `addNodeWithSnap`, `insertRoadPlanar`, `commitDispatch`):

```cpp
Graph workingGraph = graph;            // 1. sao chép
if (!workingGraph.splitEdgeAt(...)) {  // 2. sửa bản sao; lỗi thì return false
    return false;                      //    -> graph gốc chưa bị đụng tới
}
...
graph = workingGraph;                  // 3. commit duy nhất ở cuối
return true;
```

Đây là ý tưởng *copy-and-swap* / giao dịch (transaction) trong cơ sở dữ liệu: hoặc tất cả, hoặc
không gì cả. Chi phí là một lần sao chép $O(V + E)$ mỗi thao tác — không đáng kể với vài trăm
cạnh. Test `move_node_returns_false_and_keeps_old_position_when_invalid` và
`commit_dispatch_rolls_back_when_station_is_exhausted` kiểm chứng tính chất này.

Bản JS **không** làm vậy: `insertRoadPlanar` của JS sửa thẳng `graph`. `connectNodesInteractive`
gọi `pushUndo()` trước, và khi lỗi chỉ `undoStack.pop()` — tức là **bỏ bản chụp chứ không khôi
phục**. Trong thực tế lỗi JS hầu như chỉ xảy ra ở giai đoạn dò (chồng lấn thẳng hàng), trước khi
sửa gì, nên chưa gây hỏng. Muốn chắc chắn, đổi `this.undoStack.pop()` thành `this.undo()` hoặc làm
trên bản sao như C++.

## Dijkstra với xóa lười

`std::priority_queue` không có thao tác “giảm khóa”. Khi tìm được đường tốt hơn tới $v$, code đẩy
thêm cặp `(newDistance, v)` mới, cặp cũ vẫn nằm trong heap. Lúc lấy ra,
`if (currentDistance > result.dist[currentNodeId]) continue;` bỏ qua bản ghi đã lỗi thời.

Vì sao vẫn đúng? Lần **đầu tiên** đỉnh $u$ được lấy ra với $d = \text{dist}[u]$, khoảng cách đó
đã là tối ưu: mọi đỉnh còn trong heap có khóa $\ge d$, và trọng số **không âm** nên không đường
nào đi vòng qua chúng có thể ngắn hơn. Những lần sau, $u$ chỉ xuất hiện với $d$ lớn hơn và bị bỏ
qua. Heap chứa tối đa $O(E)$ bản ghi, nên chi phí $O(E \log E) = O(E \log V)$ (vì $E \le V^2$).

Điều kiện trọng số dương luôn thỏa: `addEdge` từ chối quãng đường $\le 0$, `addEdgeWithTime` từ
chối thời gian $\le 0$, và `CoreApi::loadGraph` kiểm tra lại cả hai. Đó là lý do **không cần
Bellman–Ford**; và vì trọng số khác nhau nên **BFS không dùng được**.

## Ánh xạ id payload ↔ id nội bộ trong `CoreApi`

`Graph` tự cấp id 0, 1, 2… và không cho chọn id. Nhưng Web có id riêng — sau vài lần xóa, đồ thị
Web có thể có đỉnh 0, 1, 2, 4, 7, và đồ thị phụ có thêm đỉnh ảo id 13. Nếu C++ trả “đường đi
`[0, 3, 4]`” theo id nội bộ, Web sẽ vẽ sai. Giải pháp:

| Bảng | Dùng khi |
|---|---|
| `nodePayloadToInternal_` | Nhận id từ Web (`shortestPath(s, t)`, `stations[].nodeId`) → đổi sang id nội bộ |
| `nodeInternalToPayload_` | Trả kết quả (`nodes`, `stationNodeIds`, `assignments`) → đổi về id Web |
| `edgeInternalToPayload_` | Trả danh sách cạnh của tuyến → đổi về id cạnh Web |

`toInternalNode` trả `false` nếu id không tồn tại → lỗi “Không tồn tại node nguồn …”. Test
`load_graph_keeps_payload_ids` dùng cạnh id 10–13 và test `shortest_path_returns_payload_edge_ids`
kiểm tra tuyến trả về `"edges":[10,11]` chứ không phải `[0,1]`.

## K-Center Exact: mảng tầng, tie-break và giới hạn

Cách ngây thơ: với mỗi tổ hợp $k$ trạm, tính $d(i, S)$ cho mọi $i$ mất $O(nk)$, tổng
$O\big(\binom{n}{k} nk\big)$. Mảng `nearest[depth][i]` lưu sẵn khoảng cách tới trạm gần nhất trong
`depth` trạm đầu. Đệ quy sinh tổ hợp theo kiểu cây: tổ hợp $\{c_1, c_2, c_3\}$ và
$\{c_1, c_2, c_4\}$ dùng chung tầng 2 đã tính cho $\{c_1, c_2\}$. Mỗi nút của cây đệ quy chỉ tốn
$O(n)$, nên tổng là $O\big(\binom{n}{k} n\big)$.

**Tie-break.** Tổ hợp được sinh theo thứ tự từ điển của chỉ số. Chỉ cập nhật khi tốt hơn
**thật sự** (`currentMax < bestMax - TIE`), nên khi nhiều tổ hợp cùng giá trị tối ưu, tổ hợp **nhỏ
nhất theo thứ tự từ điển** được giữ. Kết quả vì vậy xác định (chạy lại luôn ra cùng trạm), và test
`k_center_exact_tie_break_prefers_smallest_node_ids` khóa hành vi này. Đó cũng là lý do bộ HCMUE
với $k = 2$ cho **HCMUE-06 + HCMUE-07** (1,182 phút) — có thể có cặp khác cùng giá trị, nhưng cặp
này đứng trước.

**Có chạy nổi không?** Số phép tính xấp xỉ $\binom{n}{k} \cdot n$:

| Đồ thị | $n$ | $k$ | $\binom{n}{k} \cdot n$ |
|---|---|---|---|
| Mẫu CLI | 6 | 2 | 90 |
| Mẫu Web | 13 | 3 | 3.718 |
| HCMUE | 10 | 5 | 2.520 |
| Bản đồ tự vẽ lớn | 50 | 5 | $\approx 1{,}06 \cdot 10^8$ (vài giây) |
| Bản đồ tự vẽ rất lớn | 100 | 5 | $\approx 7{,}5 \cdot 10^9$ (quá chậm) |

Ô nhập $k$ trên Web giới hạn 1–10, và đồ thị đồ án chỉ vài chục đỉnh, nên vét cạn là lựa chọn
đúng. Nếu giảng viên hỏi “đồ thị lớn thì sao?”: dùng thuật toán **Gonzalez** (farthest-first,
2-xấp xỉ) — bản 1.0 từng có và đã bị bỏ để giữ bản Lite đơn giản.

**Vì sao Gonzalez là 2-xấp xỉ (để trả lời nếu bị hỏi).** Gọi $r$ là giá trị Gonzalez đạt được, $p$
là đỉnh xa tập trạm nhất. $k$ trạm cùng $p$ là $k + 1$ đỉnh cách nhau đôi một ít nhất $r$. Lời
giải tối ưu chỉ có $k$ tâm, nên theo nguyên lý Dirichlet có hai đỉnh $x, y$ cùng được phục vụ bởi
một tâm $c^*$; theo bất đẳng thức tam giác $r \le d(x, y) \le d(x, c^*) + d(c^*, y) \le 2 \cdot
\text{OPT}$. Chứng minh cần $d$ đối xứng — một lý do nữa để giữ đồ thị **vô hướng**.

## Greedy Dispatch: khi nào tối ưu, khi nào không

**Một điểm tai nạn — tối ưu.** Cần $N$ xe; tham lam lấy các cặp (trạm, tai nạn) theo thời gian
tăng dần, tức là lấy hết xe ở trạm gần nhất, rồi trạm gần thứ hai… — chính xác là $N$ xe có thời
gian tới nhỏ nhất. Không cách nào có tổng hay giá trị lớn nhất nhỏ hơn.

**Nhiều điểm — có thể không tối ưu tổng thời gian.** Phản ví dụ đã chạy kiểm chứng bằng
`CoreApi::runGreedyDispatch`: trạm A và B mỗi trạm 1 xe; hai điểm tai nạn C, D mỗi điểm 1 người;
các cạnh A–C 1 phút, A–D 2 phút, B–C 2 phút (B–D phải đi B→C→A→D = 5 phút).

| Phương án | Phân công | Tổng thời gian |
|---|---|---|
| Greedy (kết quả thật của lõi) | A→C (1) rồi B→D (5) | **6 phút** |
| Tối ưu | A→D (2) và B→C (2) | **4 phút** |

Greedy lấy cặp rẻ nhất A→C trước, buộc B phải đi đường vòng. Muốn tối ưu tổng thì cần bài toán
**phân công** (Hungarian) hoặc **luồng cực đại chi phí cực tiểu** — bản 1.0 có Min-Cost Max-Flow,
bản Lite đã bỏ. Comment đầu `dispatch.hpp` ghi rõ: “không tuyên bố tối ưu toàn cục”.

**Nhưng tham lam luôn điều đủ số xe tối đa có thể.** Trong đồ thị vô hướng, “tới được” có tính
bắc cầu: một trạm tới được *một* tai nạn trong thành phần liên thông thì tới được *mọi* tai nạn
trong thành phần đó. Đồ thị hai phía (trạm, tai nạn) vì vậy là hợp của các đồ thị hai phía đầy
đủ, và tham lam trên đồ thị hai phía đầy đủ đạt luồng cực đại
$\min(\sum \text{xe}, \sum \text{người})$ trong mỗi thành phần.

## Đỉnh ảo cho tai nạn giữa đường

Vấn đề: Dijkstra chỉ biết **đỉnh**. Tai nạn ở giữa đoạn G–H thì “điểm đến” không phải đỉnh nào.

Giải pháp của dự án: **biến điểm giữa cạnh thành đỉnh**, nhưng trên một **đồ thị phụ**:

```text
Đồ thị gốc (không đổi):     G ----------------- H
Đồ thị phụ gửi cho C++:     G ------ ACC-1 ----- H     (s, t chia theo tỉ lệ vị trí)
```

Vì sao không sửa đồ thị gốc? (1) Tai nạn là dữ liệu tạm, xóa tai nạn thì phải “ghép” cạnh lại —
phức tạp và dễ sai; (2) đồ thị HCMUE ở chế độ chỉ xem; (3) đỉnh ảo không được tính vào |V|, |E|,
Euler, K-Center (trạm chỉ đặt trên đỉnh thật vì `placeStationsExact` chạy trên `this.graph`, không
phải đồ thị phụ). Nhờ đồ thị phụ, **lõi C++ không cần biết** về khái niệm “điểm trên cạnh” — đúng
nguyên tắc tách lớp.

Ví dụ đã chạy: đặt 2 người ở giữa cạnh G–H (Đ. Võ Văn Kiệt) trên bản đồ mẫu Web → đồ thị phụ có
đỉnh `ACC-1` (id 13); C++ điều AMB-03 và AMB-04 từ S2 theo tuyến `I1→I2→H→ACC-1`, 6,69 km,
6,11 phút.

## Bộ nhớ đệm theo chữ ký đồ thị

Gửi toàn bộ đồ thị sang WASM ở **mỗi** lời gọi sẽ tốn công parse JSON lặp lại. Không gửi thì có
nguy cơ C++ tính trên đồ thị cũ. Adapter dùng `graphSignature(graph)` — một chuỗi ghép id, tọa độ,
thời gian, độ dài của mọi phần tử — làm “dấu vân tay”. Hai đồ thị có cùng chữ ký thì chắc chắn cùng
dữ liệu thuật toán; chữ ký khác thì nạp lại. Cùng ý tưởng được dùng để cache `distanceMatrix`
(`lastMatrixSignature`).

Lưu ý: `getDispatchGraph()` dựng đồ thị phụ **mới** mỗi khi tai nạn đổi, nên chữ ký đổi và C++
được nạp đồ thị phụ; lần gọi `placeStationsExact` sau đó với đồ thị gốc lại nạp lại đồ thị gốc.
Đó là đánh đổi chấp nhận được với đồ thị vài chục đỉnh.

## Duyệt miền bằng nửa cạnh

Quy tắc “đến $v$, rẽ sang nửa cạnh liền trước nửa cạnh ngược theo góc” tương đương với việc
**luôn bám một tay vào tường** khi đi trong mê cung: đi hết một vòng sẽ quay về điểm xuất phát và
vòng đó bao quanh đúng một miền. Mỗi nửa cạnh được đánh dấu `visited` nên được duyệt đúng một lần;
tổng số vòng tìm được là số miền $F$ (kể cả miền ngoài, bị loại sau vì diện tích âm). Tổng chi phí
$O(E \log E)$ (do sắp góc).

Với bản đồ mẫu Web: `extractClosedFaces` tìm 11 miền hữu hạn; công thức Euler cho
$F = E - V + C + 1 = 23 - 13 + 1 + 1 = 12$ = 11 + 1 miền ngoài. Hai cách tính độc lập cho cùng
đáp số — một kiểm chứng đẹp để trình bày (đã chạy bằng Node trên đúng mã nguồn).

## Công thức Euler và giới hạn của nó trên dữ liệu HCMUE

Công thức $F = E - V + C + 1$ chỉ đếm đúng số miền khi đồ thị được **vẽ phẳng**. Với bản đồ tự vẽ,
`insertRoadPlanar` bảo đảm điều đó. Nhưng với HCMUE, 18 “siêu cạnh” là các tuyến OSM và nhiều tuyến
**đi chung một đoạn phố**, nên hình vẽ không phải phép nhúng phẳng. Giá trị
$E - V + C + 1 = 18 - 10 + 1 + 1 = 10$ thực chất là **số chu trình độc lập** ($E - V + C = 9$, còn
gọi là số cyclomatic) cộng 1, không phải số miền nhìn thấy. Renderer cũng không tô miền cho bản đồ
OSM. Đồ thị HCMUE có 4 đỉnh bậc lẻ nên không có đường đi Euler.

## Bộ đọc JSON đệ quy xuống

Đọc `{"a":[1,true]}` diễn ra thế này (mỗi dòng là một lời gọi hàm, thụt lề = độ sâu đệ quy):

```text
parseValue  thấy '{'  -> parseObject
  parseString        -> khóa "a"
  thấy ':'           -> parseValue (depth 1) thấy '[' -> parseArray
    parseValue (depth 2) thấy '1' -> parseNumber  -> 1
    thấy ','
    parseValue (depth 2) thấy 't' -> matchLiteral("true")
    thấy ']'         -> trả mảng [1, true]
  thấy '}'           -> trả object {"a": [1, true]}
parse: skipWhitespace, kiểm tra hết chuỗi -> OK
```

Ba lớp bảo vệ: (1) **giới hạn độ sâu** 128 tầng, (2) **kiểm tra ký tự thừa** sau giá trị gốc
(`{"a":1} xyz` bị từ chối), (3) **chỉ ghi lỗi đầu tiên** để thông báo trỏ đúng chỗ hỏng. Không cần
thư viện ngoài (như nlohmann/json), nên lõi biên dịch được ở bất kỳ đâu, kể cả Emscripten, mà kích
thước WASM vẫn nhỏ (khoảng 240 KB).

## `JsonWriter`: ngăn xếp `first_` và cờ `afterKey_`

Ghi `{"a":1,"b":[2,3]}` diễn ra thế này:

| Lời gọi | `first_` sau gọi | `afterKey_` | Chuỗi ra thêm |
|---|---|---|---|
| `beginObject()` | `[true]` | false | `{` |
| `key("a")` | `[false]` | true | `"a":` |
| `value(1)` | `[false]` | false | `1` (không phẩy vì vừa có khóa) |
| `key("b")` | `[false]` | true | `,"b":` |
| `beginArray()` | `[false, true]` | false | `[` |
| `value(2)` | `[false, false]` | false | `2` |
| `value(3)` | `[false, false]` | false | `,3` |
| `endArray()`, `endObject()` | `[]` | false | `]}` |

## Bộ test tự viết: `TEST_CASE` đăng ký trước `main` thế nào?

`TEST_CASE(x_crossing)` được tiền xử lý thành:

```cpp
static void x_crossing();
static testfw::Registrar registrar_x_crossing("x_crossing", &x_crossing);
static void x_crossing()
{ /* thân test bạn viết */ }
```

Biến toàn cục `static` được khởi tạo **trước khi `main` chạy**; constructor của `Registrar` đẩy
cặp (tên, hàm) vào `registry()`. `registry()` là hàm trả tham chiếu tới một biến `static` cục bộ
— cách này tránh lỗi *static initialization order fiasco*. Hai macro phụ `TF_CONCAT_INNER` /
`TF_CONCAT` cần thiết để `##` ghép tên **sau khi** tham số đã được thay thế. Mỗi macro `CHECK`
được bọc trong `do { ... } while (0)` để dùng an toàn sau `if` không có ngoặc nhọn.

## Chống “race condition” trong hàm `async`

JavaScript chạy đơn luồng, nhưng `await` **nhường quyền** cho sự kiện khác. Trong
`randomizeAccidents`:

```text
t0  người dùng bấm Random (lần 1) -> opToken = 1, await refreshReachability()
t1  người dùng bấm Random (lần 2) -> opToken = 2, await ...
t2  lần 1 tiếp tục: 1 != 2 -> hủy, không đụng dữ liệu
t3  lần 2 tiếp tục: 2 == 2 -> kiểm tra lại khóa -> tạo tai nạn
```

Nếu giữa t0 và t2 người dùng bấm Xuất kích, `assertAccidentEditingAllowed()` sau `await` sẽ ném
lỗi khóa. Nguyên tắc chung: **mọi kiểm tra trạng thái làm trước `await` phải làm lại sau `await`**.

## Camera: phóng to quanh con trỏ

Gọi $s$ là tỉ lệ, $o$ là độ dời. Điểm thế giới $w$ hiện ở màn hình $p = w s + o$. Muốn đổi tỉ lệ
thành $s'$ mà điểm dưới con trỏ $p$ đứng yên: tìm $w = (p - o)/s$ trước, rồi đặt
$o' = p - w s'$. Đúng ba dòng trong `zoomAt`. Kiểm tra va chạm (`_hitTestNode`) dùng bán kính
`Math.max(11, 14 / camera.scale)` đơn vị thế giới: khi thu nhỏ bản đồ, bán kính thế giới tăng để
vùng bấm trên **màn hình** vẫn khoảng 14 px.

# Bộ test và kết quả mong đợi

## Test tự động của lõi C++

Chạy `ctest --test-dir build --output-on-failure -V` (hoặc lệnh biên dịch tay ở mục 3.2). Kết quả
thật trên Ubuntu 22.04, g++ 11.4:

```text
=== Phase 1 - Core Graph ===
  [PASS] auto_label_A_to_Z_then_AA
  [PASS] speed_ranges_and_scale_match_spec
  [PASS] invalid_speed_returns_false
  [PASS] time_formula_three_road_types
  [PASS] invalid_graph_inputs_return_false
  [PASS] move_node_returns_false_and_keeps_old_position_when_invalid
  [PASS] remove_node_removes_all_incident_edges
  [PASS] stress_random_add_remove_keeps_invariants
--- Phase 1 - Core Graph: 8/8 test case PASS, 35 phép kiểm tra ---
=== Phase 2 - Planar Intersection ===
  [PASS] x_crossing_creates_one_intersection_and_four_edges
  [PASS] merge_radius_12px_clusters_nearby_intersections
  [PASS] t_junction_snap_within_10px_splits_edge
  [PASS] stress_random_roads_keep_planarity
--- Phase 2 - Planar Intersection: 4/4 test case PASS, 24 phép kiểm tra ---
=== Phase 3 - Dijkstra & Station Placement ===
  [PASS] dijkstra_prefers_highway_over_local
  [PASS] dijkstra_returns_false_for_missing_source
  [PASS] euler_formula_checks_planar_components_and_faces
  [PASS] k_center_exact_minimax_line_graph
  [PASS] k_center_exact_tie_break_prefers_smallest_node_ids
  [PASS] k_center_exact_matches_bruteforce_objective
  [PASS] place_stations_exact_returns_false_for_invalid_k
  [PASS] place_stations_exact_rejects_disconnected_graph
  [PASS] exact_combination_count_matches_small_values
  [PASS] stress_dijkstra_matches_floyd_warshall
--- Phase 3 - Dijkstra & Station Placement: 10/10 test case PASS, 135 phép kiểm tra ---
=== Phase 4 - Greedy Single-shot Dispatch ===
  [PASS] greedy_single_shot_assigns_nearest_pairs_then_shortage
  [PASS] commit_dispatch_is_atomic_and_repeat_returns_false
  [PASS] commit_dispatch_rolls_back_when_station_is_exhausted
  [PASS] new_accident_can_be_planned_after_batch_commit
  [PASS] validate_accidents_rejects_duplicates_and_bad_patients
  [PASS] resolved_accident_is_ignored_by_plan
--- Phase 4 - Greedy Single-shot Dispatch: 6/6 test case PASS, 35 phép kiểm tra ---
=== Core API - JSON contract ===
  [PASS] load_graph_keeps_payload_ids
  [PASS] shortest_path_returns_payload_edge_ids
  [PASS] shortest_path_validates_ids_and_unreachable_result
  [PASS] distance_matrix_is_minutes_and_symmetric
  [PASS] distance_matrix_writes_null_for_unreachable_pairs
  [PASS] place_stations_exact_returns_k_and_assignments
  [PASS] greedy_dispatch_returns_routes_and_station_updates
  [PASS] greedy_dispatch_reports_shortage_without_algorithms_fallback
  [PASS] greedy_dispatch_validates_payload
  [PASS] load_graph_rejects_invalid_payloads
  [PASS] reset_clears_loaded_state
  [PASS] backend_marker_is_wasm_cpp
--- Core API - JSON contract: 12/12 test case PASS, 74 phép kiểm tra ---
```

Tổng: **40 test case, 303 phép kiểm tra**. Ý nghĩa từng test:

| Test | Kiểm tra gì |
|--------|--------|
| `auto_label_A_to_Z_then_AA` | 0→A, 25→Z, 26→AA; đỉnh thứ 9 là J (bỏ I) |
| `speed_ranges_and_scale_match_spec` | 60 px/km; mặc định 80/50/30 km/h; đọc tên loại đường |
| `invalid_speed_returns_false` | Vận tốc `NaN` → `resolveSpeed` trả `false`, có thông báo |
| `time_formula_three_road_types` | 1 km: 0,75 / 1,2 / 2,0 phút |
| `invalid_graph_inputs_return_false` | Đỉnh trùng vị trí, khuyên, xóa id không tồn tại → `false` |
| `move_node_..._keeps_old_position_when_invalid` | Dời đỉnh đè lên đỉnh khác → `false`, tọa độ cũ giữ nguyên |
| `remove_node_removes_all_incident_edges` | Xóa tâm hình sao 5 cạnh còn đúng 1 cạnh, bất biến đúng |
| `stress_random_add_remove_keeps_invariants` | 3.000 thao tác ngẫu nhiên, bất biến đúng sau mỗi bước |
| `x_crossing_...` | Chữ X: 5 đỉnh, 4 cạnh, I1 ở (100,100), tổng s = 14 km |
| `merge_radius_12px_...` | Đường thứ ba đi qua gần giao lộ cũ: gộp, không tạo đỉnh mới |
| `t_junction_snap_...` | Bấm (120,106) gần cạnh y = 100: đỉnh mới ở y = 100, cạnh tách đôi |
| `stress_random_roads_keep_planarity` | 60 lần nối ngẫu nhiên: không còn cặp cạnh nào cắt nhau |
| `dijkstra_prefers_highway_over_local` | Chọn A→C→B cao tốc 4,8 phút thay vì A→B nhánh 6 phút |
| `dijkstra_returns_false_for_missing_source` | Nguồn không tồn tại → `false` |
| `euler_formula_...` | Hình vuông: C = 1, F = 2, có chu trình Euler |
| `k_center_exact_minimax_line_graph` | Đường 7 đỉnh: trạm ở giữa, xa nhất 18 phút |
| `k_center_exact_tie_break_...` | Đường 4 đỉnh: hai nghiệm 12 phút, chọn id nhỏ hơn |
| `k_center_exact_matches_bruteforce_objective` | Đường 5 đỉnh, $k = 2$: khớp phép duyệt hai vòng lặp độc lập |
| `place_stations_exact_returns_false_for_invalid_k` | $k = 0$ và $k = 99$ → `false` |
| `place_stations_exact_rejects_disconnected_graph` | Có đỉnh cô lập, $k = 1$ → `false` |
| `exact_combination_count_...` | $\binom{10}{2} = 45$, $\binom{10}{3} = 120$, $\binom{5}{6} = 0$ |
| `stress_dijkstra_matches_floyd_warshall` | 100 đồ thị ngẫu nhiên: hai ma trận khớp |
| `greedy_single_shot_..._then_shortage` | 4 xe – 5 người: điều 4, thiếu 1; `planDispatch` không sửa dữ liệu |
| `commit_dispatch_is_atomic_and_repeat_returns_false` | Commit xong, lập kế hoạch lần 2 bị từ chối (không còn người chờ) |
| `commit_dispatch_rolls_back_when_station_is_exhausted` | Kế hoạch đòi quá số xe → rollback |
| `new_accident_can_be_planned_after_batch_commit` | Thêm tai nạn mới sau lượt trước vẫn điều được xe còn lại |
| `validate_accidents_rejects_...` | Trùng đỉnh, 0 người, 6 người, đỉnh không tồn tại → `false` |
| `resolved_accident_is_ignored_by_plan` | Mọi người đã cứu xong → không có gì để điều |
| `load_graph_keeps_payload_ids` | Giữ id payload 0–3 và 10–13; backend `wasm-cpp` |
| `shortest_path_returns_payload_edge_ids` | 0→2 qua `[0,1,2]`, cạnh `[10,11]`, 4 phút |
| `shortest_path_validates_ids_and_unreachable_result` | Id lạ → lỗi; chưa nạp đồ thị → lỗi |
| `distance_matrix_is_minutes_and_symmetric` | Hàng `[0,2,4,3]`, `[2,0,2,3]`, đơn vị phút |
| `distance_matrix_writes_null_for_unreachable_pairs` | Cặp không tới được ghi `null`, không có `Infinity`/`NaN` |
| `place_stations_exact_returns_k_and_assignments` | $k = 2$ → trạm `[1,3]`, xa nhất 2 phút |
| `greedy_dispatch_returns_routes_and_station_updates` | 3 người: trạm 0 hết xe, trạm 2 còn 1 |
| `greedy_dispatch_reports_shortage_...` | 1 xe – 5 người: `shortage`, `unserved: 4` |
| `greedy_dispatch_validates_payload` | 7 loại payload sai (thiếu mảng, JSON hỏng, capacity 9…) → lỗi |
| `load_graph_rejects_invalid_payloads` | 11 loại đồ thị sai (trùng id, thời gian 0, `1e999`, `roadType` lạ…) → lỗi |
| `reset_clears_loaded_state` | Sau `reset()`, mọi truy vấn báo “chưa nạp” |
| `backend_marker_is_wasm_cpp` | Nhãn backend đúng |

Kiểm tra bộ nhớ và hành vi không xác định (đã chạy, cả 5 bộ PASS, không có dòng `ERROR`,
`runtime error` hay `LeakSanitizer`):

```bash
B=build-asan; mkdir -p $B
F="-std=c++17 -O1 -g -fsanitize=address,undefined -fno-omit-frame-pointer \
   -Wall -Wextra -Wpedantic -Wshadow -Werror -Iinclude"
for s in src/*.cpp; do g++ $F -c "$s" -o $B/$(basename "$s" .cpp).o; done
ar rcs $B/libcore.a $B/*.o
for t in test_phase1_graph test_phase2_intersection test_phase3_paths_stations \
         test_phase4_dispatch test_core_api; do
  g++ $F tests/$t.cpp -L$B -lcore -o $B/$t && ./$B/$t
done
```

## Test tự động bằng Node

```bash
for t in tests/*.mjs; do node "$t"; done
```

Kết quả mong đợi (Node 22):

| File | Dòng kết quả | Kiểm tra gì |
|---|---|---|
| `test_demo_accident_lock.mjs` | `DEMO ACCIDENT LOCK TESTS: PASS` | 12 tình huống T01–T12: thêm/xóa trước Start, khóa khi RUNNING (kể cả tạm dừng), Reset và COMPLETED mở khóa |
| `test_hcmue_dataset.mjs` | `HCMUE dataset PASS: 10 nodes, 18 edges, 1146 basemap roads, 674 with names.` | Cấu trúc file dữ liệu HCMUE |
| `test_random_accidents.mjs` | `RANDOM ACCIDENT TESTS: PASS` + `HCMUE OSM PASS: ... 4 vehicles dispatched.` | Random trên bản đồ mẫu và HCMUE, đỉnh ảo, điều phối qua WASM thật |
| `test_randomize_accidents_race.mjs` | `RANDOMIZE ACCIDENTS RACE TESTS: PASS` | Hai kịch bản race của `randomizeAccidents` |
| `test_sample_canvas_dark_theme.mjs` | `SAMPLE CANVAS DARK THEME TESTS: PASS` | Bảng màu nhãn Canvas ở chế độ tối |
| `test_theme_startup.mjs` | `THEME STARTUP TESTS: PASS` | Khôi phục giao diện sáng/tối khi mở trang |
| `test_ui_features.mjs` | `UI FEATURES TESTS: PASS` | URL dữ liệu HCMUE resolve theo module; không còn ngăn thiết lập nâng cao |
| `test_vehicle_return.mjs` | `VEHICLE RETURN TESTS: PASS` | Xe đi hiện trường, nhận bệnh nhân và quay về đúng bệnh viện/trạm gốc; chỉ tính cứu sau khi về |

Các test dùng `AppState` gọi **thật** vào `web/wasm/ambulance.wasm` (nhờ
`-sENVIRONMENT=...,node`) — chứng tỏ lớp trạng thái, adapter và lõi C++ khớp nhau mà không cần
trình duyệt. Số xe điều đi trong dòng `Generated ...` có thể khác giữa các lần chạy vì vị trí tai
nạn là ngẫu nhiên.

## Kiểm tra bằng chương trình dòng lệnh

```bash
./build/ambulance_cli --graph web/data/hcmue_500m_10nodes.json --k 2 --path 0 9
```

Kết quả (rút gọn): `nodeCount: 10`, `edgeCount: 18`; trạm `[5,6]` (HCMUE-06, HCMUE-07),
`maxTimeMin: 1.1824`; đường 0→9 đi `[0,3,9]`, 1,5757 phút, 1,07217 km; tai nạn 3 người tại
HCMUE-01: AMB-03, AMB-04 từ HCMUE-07 (0,7527 phút), AMB-01 từ HCMUE-06 qua HCMUE-05 (1,4465 phút).

## Bộ test tay trên Web — nhóm Đồ thị

Mở Web, bấm nút nạp dữ liệu mẫu, chọn “Mạng lưới mô phỏng hiện tại” (hoặc **xóa trắng bản đồ**
để vẽ từ đầu). Bản đồ HCMUE ở chế độ chỉ xem nên không dùng được cho nhóm này.

| STT | Thao tác | Dữ liệu | Kết quả mong đợi |
|--|-------|--------|----------|
| G1 | Thêm điểm | Phím N, bấm 3 chỗ trống | Đỉnh A, B, C; KPI \|V\| tăng |
| G2 | Bấm gần đỉnh có sẵn | Bấm cách A khoảng 6 px | Không tạo đỉnh mới, toast “Đã chọn đỉnh A gần vị trí bấm” |
| G3 | Nối đường | Phím E, bấm A rồi B | Cạnh A–B, khi rê chuột hiện km và phút dự kiến |
| G4 | Chữ X | Vẽ A(0,0)–B(200,200) rồi C(0,200)–D(200,0) | Giao lộ I1 tại (100,100), vòng sáng vàng, \|E\| = 4 |
| G5 | Nối lại đoạn đã có | A rồi I1 lần nữa | Lỗi “Đã có đoạn đường nối A – I1” |
| G6 | Ngã ba | Đường (0,100)–(240,100), bấm (120,106) | Đỉnh mới ở y = 100, cạnh tách đôi, log “tự động tách cạnh” |
| G7 | Chồng lấn thẳng hàng | Nối hai điểm trên cùng đường thẳng chứa một cạnh cũ | Lỗi “chồng lấn thẳng hàng”, đồ thị không đổi |
| G8 | Đổi loại đường | Chọn cao tốc / chính / nhánh rồi nối | Màu và độ rộng nét khác nhau; phút = km / v × 60 |
| G9 | Xóa đỉnh | Phím X, bấm một đỉnh bậc 3 | Mất đỉnh và cả 3 cạnh |
| G10 | Hoàn tác | Ctrl+Z | Đỉnh và cạnh vừa xóa quay lại |
| G11 | Kéo đỉnh | Phím V, kéo một đỉnh | Độ dài và phút của các cạnh liên thuộc cập nhật |
| G12 | Euler (Console) | F12 → Console: `ambulanceApp.state.getAnalysis()` | Mẫu Web: `vertices 13, edges 23, components 1, faces 12, oddDegreeCount 6` |
| G13 | Đổi tên cả tuyến | Phím V, bấm thân đường, nhập tên, chọn áp dụng cho cả tuyến | Mọi đoạn thẳng hàng cùng loại được đặt tên |

## Bộ test tay trên Web — nhóm Đặt trạm

| STT | Thao tác | Dữ liệu | Kết quả mong đợi |
|--|-------|--------|----------|
| T1 | Đặt trạm tự động | Mẫu Web, $k = 2$ | S1 = C, S2 = I1, toast “K-Center Exact: 2 trạm · xa nhất 7.01 phút (WASM)” |
| T2 | $k = 1$ (tâm đồ thị) | Mẫu Web | Trạm tại E, xa nhất 11,73 phút |
| T3 | $k$ quá lớn | Mẫu Web, $k = 14$ | Toast lỗi “Số trạm k phải nằm trong [1, 13]” (thông báo đến từ C++) |
| T4 | Đồ thị không liên thông | Thêm 1 đỉnh lẻ ở xa, $k = 1$ | Toast “Đồ thị không liên thông: không tồn tại nghiệm hữu hạn với k=1…” |
| T5 | HCMUE, $k = 2$ | Bản đồ HCMUE | HCMUE-06 và HCMUE-07, xa nhất 1,18 phút |
| T6 | Số xe vượt giới hạn | Ô “xe / trạm” nhập 5 | Bị kẹp về 2 |
| T7 | Đặt/gỡ trạm tay | Phím S, bấm một đỉnh hai lần | Lần 1 thêm trạm, lần 2 gỡ; số hiệu trạm đánh lại |
| T8 | Vùng phục vụ | Bật “Tô vùng phục vụ trạm gần nhất” | Quầng màu quanh mỗi đỉnh theo trạm gần nhất |

## Bộ test tay trên Web — nhóm Điều phối

| STT | Thao tác | Dữ liệu | Kết quả mong đợi |
|--|-------|--------|----------|
| D1 | Xuất kích không có tai nạn | Xóa hết điểm bị thương, bấm “▶ Xuất kích Điều phối” | Cảnh báo “Chưa có điểm bị thương mới!”, tự chuyển sang công cụ Tai nạn |
| D2 | Giới hạn 5 người | Phím A, bấm một đỉnh 6 lần | Dừng ở 5, cảnh báo giới hạn |
| D3 | Kịch bản 4 xe – 5 người | Mẫu Web (5 người tại A), Xuất kích | AMB-03, AMB-04 từ S2 `I1→A` 4,34 km 3,25 phút; AMB-01, AMB-02 từ S1 `C→E→I2→I1→A` 13,66 km 10,24 phút; log “Còn 1 người chưa có xe… không tạo đợt tiếp theo” |
| D4 | Xe quay về bệnh viện gốc | Tiếp D3, chờ hết hành trình | 4 xe đưa bệnh nhân về đúng trạm xuất phát; chỉ khi về tới nơi mới tăng số người đã cứu; lượt kết thúc và xe trở lại sẵn sàng |
| D5 | Đủ xe | Mẫu Web, bấm “−” ở dòng tai nạn A cho còn 4 người | 4 xe xuất phát, đón bệnh nhân, rồi quay về bệnh viện gốc; lượt hoàn tất chỉ xuất hiện sau khi xe cuối cùng về trạm |
| D6 | Tai nạn giữa đường | Phím A, bấm giữa đoạn G–H (Đ. Võ Văn Kiệt) 2 lần | Hiện trường “Trên Đ. Võ Văn Kiệt: 2 người”; xuất kích: 2 xe từ S2 theo `I1→I2→H→ACC-1`, 6,11 phút |
| D7 | Xuất kích khi chưa có xe sẵn sàng | Sau D3, bấm Xuất kích trong lúc xe còn đang đi hoặc về | Bị chặn và nhắc chờ xe trở về bệnh viện gốc |
| D14 | Xuất kích lượt tiếp theo | D3 đã kết thúc, còn bệnh nhân chờ; bấm Xuất kích sau khi xe về trạm | Xe đã trở về `IDLE` được phép nhận nhiệm vụ mới; hệ thống không tự điều phối lượt mới |
| D8 | Khóa khi đang chạy | Trong lúc xe chạy, bấm phím N hoặc Ctrl+Z, hoặc công cụ A | Bị từ chối, thông báo đang chạy cứu hộ / không thể thêm tai nạn |
| D9 | Random sai số trạm | HCMUE, đặt 2 trạm, sửa ô $k$ thành 3 | Nút Random bị khóa, dòng trạng thái “Cần đặt đúng K=3 trạm; hiện tại có 2/3.” |
| D10 | Random hợp lệ | HCMUE, $k = 2$, bấm “Xóa” (nút có biểu tượng chổi) để bỏ hiện trường mặc định, rồi 3 điểm, 5 người | 3 hiện trường giữa đường khác nhau, tổng 5 người, xe tự xuất phát |
| D11 | Random khi còn tai nạn cũ | Đặt tay 1 nạn nhân (chưa xuất kích) | Nút Random bị khóa: “Còn hiện trường cũ chưa giải quyết…” |
| D12 | Tốc độ mô phỏng | Bấm 2x, 4x | Xe chạy nhanh gấp 2, 4 lần; số phút trong log không đổi |
| D13 | WASM hỏng | DevTools → Network → chặn `ambulance.wasm`, tải lại | Dải đỏ “Không nạp được WASM…”; nút đặt trạm báo “Lõi WASM chưa sẵn sàng” |

## Kiểm tra số liệu đặt trạm

Đo bằng Node gọi WASM trên đúng mã nguồn (thời gian tính bằng phút; “trung bình” tính từ
`assignments`):

| Bản đồ | $k$ | Trạm | Xa nhất | Trung bình |
|------|--|----------|-----|-----|
| Mẫu Web | 1 | E | 11,731 | 5,717 |
| Mẫu Web | 2 | C, I1 | 7,014 | 3,375 |
| Mẫu Web | 3 | C, K, I1 | 6,053 | 2,701 |
| HCMUE | 1 | HCMUE-07 | 1,590 | 0,941 |
| HCMUE | 2 | HCMUE-06, HCMUE-07 | 1,182 | 0,588 |
| HCMUE | 3 | HCMUE-07, HCMUE-09, HCMUE-10 | 0,912 | 0,456 |
| Mẫu CLI | 2 | A, F | 2,500 | — |

Nhận xét để trình bày: tăng $k$ từ 1 lên 2 giảm thời gian xa nhất 40 % (11,7 → 7,0 phút) trên bản
đồ mẫu, nhưng từ 2 lên 3 chỉ giảm thêm 14 % — **lợi ích giảm dần**, cơ sở để chọn $k$ hợp lý thay
vì “càng nhiều trạm càng tốt”.

# Lỗi thường gặp và cách sửa

## Lỗi biên dịch C++

**`no matching function for call to 'amb::Graph::addNode(double, double)'`** — đang gõ theo chữ
ký cũ. API mới cần thêm `int& newNodeId, std::string& errorMessage`. Tương tự cho `addEdge`,
`dijkstra`, `shortestPath`…

**`'class amb::Graph' has no member named 'node'`** — hàm đọc cũ `node(id)` đã đổi thành
`getNode(id, Node& result)`. Trong test dùng `testNode(graph, id)` của `graph_test_helpers.hpp`.

**`undefined reference to amb::Graph::addRoad`** — `addRoad` và `splitEdgeAt` cài trong
`planar_insert.cpp`, không phải `graph.cpp`.

**`error: declaration of 'x' shadows a member` / `shadows a previous local`** — do `-Wshadow
-Werror`. Đổi tên biến cục bộ hoặc tham số hàm.

**`comparison of integer expressions of different signedness`** — thường do so sánh `int` trực
tiếp với `vector.size()` (kiểu không dấu của thư viện). Trong source của đồ án, lưu kết quả vào
`int count = items.size();` rồi dùng `count` trong điều kiện. Chỉ làm vậy khi số phần tử được giới
hạn nhỏ và đã được kiểm tra.

**`multiple definition of main`** — lỡ thêm `apps/ambulance_cli.cpp`, `bindings/wasm_bindings.cpp`
hoặc file test vào `add_library`. Thư viện chỉ chứa 11 file trong `src/`.

**`fatal error: emscripten/bind.h: No such file`** — đang build native mà include
`bindings/`. File này chỉ build bằng `emcmake`.

## Lỗi khi chạy Web

**Dải đỏ “Không nạp được WASM: Failed to fetch dynamically imported module”** (đường dẫn
`…/wasm/ambulance.js`) — thiếu thư mục `web/wasm/` trên server (lỗi Vercel 404 đã gặp, xem bước 15) hoặc server chạy sai
thư mục gốc. Kiểm tra mở trực tiếp `http://127.0.0.1:8080/wasm/ambulance.js` có tải được không.

**“Module WASM thiếu lớp CoreApi. Hãy build lại web/wasm/ambulance.js.”** — đang dùng artifact
cũ build từ `Engine`. Build lại bằng `emcmake` (bước 15).

**“Lõi WASM chưa sẵn sàng. Không thể đặt trạm.”** — bấm nút trước khi WASM nạp xong, hoặc WASM
nạp lỗi. Chờ dải trạng thái báo sẵn sàng.

**Trang trắng, Console báo `CORS` hoặc `Failed to load module script`** — đang mở bằng `file://`.
Chạy `python3 -m http.server 8080 --directory web`.

**“Dữ liệu HCMUE đang dùng schema cũ”** — file JSON có `schemaVersion < 4`.

**Không thêm được điểm, không nối được đường** — đang ở bản đồ HCMUE (chỉ xem) hoặc còn xe đang
chạy về bệnh viện gốc (`RETURNING`), nên đồ thị vẫn khóa. Đợi xe về trạm; chỉ dùng “↺ Đặt lại”
khi thật sự muốn hủy trạng thái mô phỏng hiện tại.

**Lượt mô phỏng chưa kết thúc dù còn bệnh nhân chờ** — hệ thống phải đợi tất cả xe đã điều phối
quay về đúng trạm gốc. Khi xe cuối cùng về, lượt kết thúc; bệnh nhân chưa được xe tiếp nhận vẫn ở
trạng thái chờ và có thể được điều phối ở lượt chủ động tiếp theo.

**Nhập $k = 0$ nhưng vẫn đặt 2 trạm** — `parseInt('0') || 2` cho ra 2 vì `0` là giá trị “falsy”
trong JS. Muốn thấy lỗi “k phải nằm trong [1, n]” của C++, nhập $k$ lớn hơn số đỉnh.

**Nút “Tạo tai nạn & xuất kích” luôn mờ** — đọc dòng trạng thái ngay dưới nút: số trạm thực tế
phải bằng đúng ô $k$, ma trận tiếp cận phải tính xong, không có xe đang chạy, không còn hiện
trường cũ chưa giải quyết.

**Sửa file JS mà trình duyệt vẫn chạy bản cũ** — trình duyệt giữ cache module. Nhấn Ctrl+Shift+R,
hoặc đổi tham số `?v=...` trong thẻ `<script>` của `index.html`. Sửa C++ thì phải build lại WASM.

**Không tìm thấy công cụ Dijkstra A→B** — code có (`tool === 'shortest_path'` trong `main.js`,
gọi C++ qua `queryShortestPath`) nhưng không có nút hay phím tắt. Muốn dùng, thêm một nút
`data-tool="shortest_path"` vào thanh công cụ trong `index.html` và thêm
`else if (k === 'p') this.toolbar.setTool('shortest_path');` vào `_bindKeyboardShortcuts`.

## Lỗi logic thường bị hỏi vặn

- Tìm đường theo **quãng đường** thay vì **thời gian** — sai yêu cầu cốt lõi của đề.
- Dùng BFS cho đồ thị có trọng số.
- Quên xóa cạnh khi xóa đỉnh, để lại cạnh mồ côi.
- Tách cạnh mà không chia lại quãng đường, hoặc chia mà tổng bị lệch.
- Cho một xe chở 2 nạn nhân trong một chuyến.
- Điều phối lại khi mọi điểm đã `Resolved` hoặc đã có xe (phải bị chặn).
- Đặt trạm bằng tâm hình học (trung bình tọa độ) thay vì tâm **đồ thị** theo khoảng cách đường đi.
- Nói “Web tự tính Dijkstra bằng JS” — sai: Web gọi C++ qua WASM, không có fallback.
- Nói “Greedy tối ưu” mà không kèm điều kiện “với một điểm tai nạn”.
- Trình bày $F = E - V + C + 1$ là số miền trên bản đồ HCMUE.

# Rà soát: những chỗ code, tài liệu cũ và đề bài chưa khớp

Mục này liệt kê thẳng những chỗ chưa khớp để bạn **chủ động nói trước** khi bảo vệ. Mọi mục đều
đã được đối chiếu với bản dự án nền commit `f3749a7` và các chỉnh sửa C++ dễ học trong ZIP ngày 12/12/2026.

## Khác biệt giữa code và đề gốc

| Điểm | Đề gốc | Code | Cách trình bày |
|---|---|---|---|
| Vận tốc | 47,5 / 67,5 / 90 km/h, dải [40,55], [60,75], [80,100] | 30 / 50 / 80 km/h, dải [20,40], [40,65], [70,100] | Quyết định của nhóm cho sát đô thị Việt Nam; đổi được trong `speedRange()` và `ROAD_TYPES` |
| Số điểm tai nạn | 1 hoặc tối đa 2 | C++ tối đa 10 điểm, mỗi điểm 1–5 người; Web tối đa 5 người trên toàn bản đồ | Mở rộng đề, vẫn bao trường hợp 1–2 điểm |
| Đặt trạm | K-Center (tâm đồ thị) | K-Center Exact vét cạn | Đúng đề, kết quả luôn tối ưu |
| Thiếu xe | “báo cờ cảnh báo” | Cờ `shortage` + log; không tự động có đợt 2; xe đã điều vẫn quay về trạm gốc | Đúng phạm vi bản Lite; người dùng chủ động chạy lượt kế tiếp nếu còn bệnh nhân |
| Tai nạn giữa đường | Không yêu cầu | Có (đỉnh ảo) | Phần mở rộng |

## Khác biệt giữa lõi C++ và bản JS

| Điểm | Lõi C++ | Bản JS |
|---|---|---|
| Báo lỗi | `bool` + `errorMessage` | `throw new Error` |
| Chèn phẳng | Làm trên bản sao, có giai đoạn 4 | Sửa trực tiếp, không có giai đoạn 4 |
| Sai số “đỉnh nằm trên đoạn” | $10^{-6}$ px | 2,5 px (đỉnh), 1,5 px (chữ T) |
| Tách cạnh khi chèn | Chia theo tỉ lệ nếu giao điểm nằm đúng trên đoạn | Luôn tính lại từ tọa độ |
| Trùng vị trí đỉnh | $< 10^{-6}$ px | $< 0{,}5$ px, tọa độ làm tròn 0,01 |
| Vận tốc ngoài dải | Từ chối | Không kiểm tra |
| Euler khi có đỉnh cô lập | Coi là không liên thông | Bỏ qua đỉnh cô lập |
| Mã xe `AMB-xx` | Đánh theo id đỉnh trạm tăng dần | Đánh theo số hiệu trạm `S1, S2…` (giao diện dùng mã JS) |

Comment đầu `web/js/core/planar_insert.js` đã được sửa để nói rõ đây là phần chuyển ngữ logic
sang JavaScript, không khẳng định hai bản triển khai giống nhau 1–1. Những khác biệt thuật toán
và sai số vẫn được liệt kê trong bảng trên.

## Tài liệu và file build nói sai so với code

| File | Nội dung sai | Sự thật |
|---|---|---|
| `README.md` | Bản cũ từng dẫn tới các tài liệu và script không được đóng gói | Đã rút gọn; hiện chỉ liên kết tới hướng dẫn v2.2 và phụ lục thực sự có trong dự án |
| `Makefile` | Tên test API trước đây trỏ tới `test_engine_api` | Đã sửa thành `test_core_api`; `make test` đã được chạy xác nhận |
| `docs/huong_dan/README.md` (bản cũ) | Trỏ tới `docs/CPP_BOOL_ERROR_HANDLING.md` | File không tồn tại (nội dung đó nay nằm ở mục 4.3 của tài liệu này) |
| `HUONG_DAN_SU_DUNG.md` | “Điều phối Đa đợt”, “đồng bộ 1–1”, “Command Center Dark UI” | Bản Lite một lượt; Web gọi WASM; giao diện sáng/tối |
| `HUONG_DAN_SU_DUNG.md` | Số xe mỗi trạm `1..5` | Tối đa 2 (`max="2"`, `MAX_VEHICLES = 2`) |
| `HUONG_DAN_SU_DUNG.md` | Phím `P` — Đường đi A→B | Không có nút, không có phím tắt |
| `HUONG_DAN_SU_DUNG.md` | Một số trạng thái/thiết lập thuộc bản cũ | Source hiện tại dùng `IDLE`, `EN_ROUTE`, `ON_SCENE`, `RETURNING`; xe quay về bệnh viện gốc và UI không còn ngăn thiết lập nâng cao |
| `index.html` | Một số nội dung mẫu cũ có thể còn được thay thế lúc khởi tạo | Kiểm tra trạng thái sau khi trang nạp xong; dữ liệu HCMUE và dữ liệu mô phỏng được hiển thị theo chế độ đã chọn |

## Những điểm kỹ thuật cần biết

- Khi thiếu xe, mô phỏng kết thúc lượt hiện tại sau khi toàn bộ xe đã hoàn tất hành trình về trạm.
  Bệnh nhân chưa được tiếp nhận vẫn ở trạng thái chờ; người dùng có thể chạy lượt điều phối tiếp theo.
- `isGraphLocked()` chỉ mở khóa khi mô phỏng đã dừng và mọi xe đều ở `IDLE`; do đó xe đang `RETURNING`
  vẫn khóa thao tác chỉnh sửa đồ thị/trạm.
- `web/style.css` không được `index.html` nạp; `exportStateJSON()` và `getAnalysis()` không có
  nút nào gọi — mã chết, nên ghi chú hoặc xóa.
- `insertRoadPlanar`, `analyzeGraph`, `floydWarshall`, `commitDispatch` của C++ có test nhưng
  Web không dùng.
- Dữ liệu HCMUE dùng 600 đơn vị = 1 km, bản đồ tự vẽ dùng 60 px = 1 km. Không gây sai vì đồ thị
  HCMUE chỉ xem và adapter luôn gửi `lengthKm`/`timeMin` có sẵn.

## Kiểm tra cuối trước khi nộp

1. Chạy `cmake -S . -B build`, `cmake --build build -j` và
   `ctest --test-dir build --output-on-failure` để xác nhận 5 bộ test C++.
2. Có thể dùng `make test` như một cách build/test native thay thế; Makefile hiện trỏ đúng tới
   `test_core_api`.
3. Chạy toàn bộ `tests/*.mjs` bằng Node.js; bản hiện tại có 8 bài test, trong đó
   `test_vehicle_return.mjs` kiểm tra xe quay về bệnh viện gốc.
4. Trên Web, kiểm tra các tình huống D3–D7 và D14: xe chỉ được tính đã cứu bệnh nhân sau khi về
   trạm; xe đang `RETURNING` vẫn khóa chỉnh sửa; khi xe về hết, có thể xuất kích lượt tiếp theo.
5. Kiểm tra giao diện không còn ngăn “Tùy chọn nâng cao”; nút nạp dữ liệu mẫu vẫn có trên thanh
   công cụ nổi.
6. Nếu cần build WASM từ source C++ mới, cài Emscripten rồi chạy lệnh ở mục build WASM. ZIP này
   giữ artifact WASM có sẵn từ bản nền vì môi trường đóng gói không có Emscripten để build lại.

# Câu hỏi vấn đáp và gợi ý trả lời

**1. Bài toán này liên quan Lý thuyết đồ thị ở đâu?** Mạng đường là đồ thị vô hướng có trọng số
$G = (V, E)$: giao lộ là đỉnh, đoạn đường là cạnh, trọng số là thời gian $t = s/v$. Quy hoạch trạm
là bài toán K-Center trên ma trận đường đi ngắn nhất; điều phối là bài toán phân công trên đồ thị
hai phía trạm–tai nạn; bản đồ tự vẽ là đồ thị phẳng, kiểm chứng bằng công thức Euler.

**2. Vì sao trọng số là thời gian mà không phải quãng đường?** Cấp cứu quan tâm thời gian tới nơi.
Cao tốc 80 km/h dài 6,4 km mất 4,8 phút, nhanh hơn đường nhánh 30 km/h dài 3 km mất 6 phút.

**3. Vì sao dùng Dijkstra mà không BFS hay Bellman–Ford?** BFS chỉ đúng khi mọi cạnh cùng trọng
số. Trọng số ở đây luôn dương nên Dijkstra đúng và nhanh hơn Bellman–Ford
($O((V+E)\log V)$ so với $O(VE)$).

**4. “Xóa lười” trong Dijkstra là gì?** Không giảm khóa trong heap mà đẩy bản ghi mới; khi lấy ra
bản ghi có $d$ lớn hơn `dist[u]` thì bỏ qua. Lần đầu $u$ được lấy ra, khoảng cách đã tối ưu.

**5. Làm sao biết Dijkstra cài đúng?** Test so ma trận khoảng cách của Dijkstra với Floyd–Warshall
trên 100 đồ thị ngẫu nhiên, khớp tới $10^{-9}$; thêm test JSON kiểm tra tuyến 0→2 chọn đường 4 phút
chứ không phải 8 phút.

**6. Vì sao biểu diễn bằng danh sách kề?** Đồ thị phẳng có $E \le 3V - 6$, tức thưa. Danh sách kề
tốn $O(V + E)$, ma trận kề tốn $O(V^2)$.

**7. Danh sách kề lưu id đỉnh hay id cạnh?** Id cạnh. Từ cạnh lấy được trọng số và đỉnh còn lại
bằng `other(u)`; khi xóa cạnh chỉ cần gỡ id đó khỏi hai tập.

**8. Đồ thị phẳng là gì, chương trình giữ phẳng thế nào?** Đồ thị vẽ được trên mặt phẳng mà các
cạnh chỉ gặp nhau tại đỉnh. Mỗi lần nối đường, `insertRoadPlanar` tìm mọi giao điểm với cạnh cũ,
tạo đỉnh giao lộ và tách cạnh. Test stress nối 60 đường ngẫu nhiên rồi kiểm tra không còn cặp
cạnh nào cắt nhau.

**9. Tìm giao điểm hai đoạn thẳng thế nào?** Dùng khoảng cách có dấu. Cắt chéo khi $C$, $D$ ở hai
phía $AB$ và $A$, $B$ ở hai phía $CD$. Giao điểm tại $\lambda = d_3/(d_3 - d_4)$.

**10. Vì sao cần sai số `EPS`?** Số thực có sai số làm tròn; so `== 0` sẽ sai với điểm gần như nằm
trên đường. `EPS = 1e-6` px là sai số vô hình trên màn hình.

**11. Vì sao gộp giao điểm trong 12 px?** Tránh sinh nhiều đỉnh li ti khi ba đường gần đồng quy.

**12. Khi tách cạnh, quãng đường chia thế nào?** Theo tỉ lệ độ dài hình học; mảnh cuối lấy phần còn
lại nên tổng $s$ bảo toàn. Mỗi mảnh giữ loại đường, vận tốc, rồi tính lại $t = s/v$.

**13. Vì sao chuyển từ ngoại lệ sang `bool`?** Biên dịch WASM không cần bật exception (nhỏ, nhanh
hơn); chữ ký hàm cho thấy ngay hàm nào có thể thất bại; test viết `CHECK(!f(...))` trực tiếp.
Đổi lại phải kiểm tra từng lời gọi.

**14. Nếu một thao tác nhiều bước lỗi giữa chừng thì đồ thị có hỏng không?** Bản C++ thì không:
`insertRoadPlanar`, `removeNode`, `addNodeWithSnap`, `commitDispatch` làm trên bản sao, thành công
mới gán lại. Bản JS dựa vào hoàn tác và có thể sửa một phần.

**15. Công thức Euler trong chương trình là gì?** $V - E + F = C + 1$, suy ra $F = E - V + C + 1$.
Bản đồ mẫu Web: $23 - 13 + 1 + 1 = 12$, khớp 11 miền hữu hạn do `extractClosedFaces` đếm cộng
miền ngoài.

**16. $E \le 3V - 6$ dùng để làm gì?** Điều kiện cần của đồ thị đơn phẳng ($V \ge 3$). Vi phạm thì
chắc chắn không phẳng; thỏa thì chưa kết luận được.

**17. Khi nào có đường đi Euler, chu trình Euler?** Đồ thị liên thông (bỏ qua đỉnh cô lập) có 0
hoặc 2 đỉnh bậc lẻ thì có đường đi Euler; 0 đỉnh bậc lẻ thì có chu trình Euler. Bản đồ mẫu Web có
6 đỉnh bậc lẻ nên không có.

**18. Thẻ Euler đâu rồi?** Giao diện Lite đã bỏ; phần tính vẫn còn trong `graph_stats.js` (gọi
`ambulanceApp.state.getAnalysis()` trong Console) và trong lõi C++ có test.

**19. K-Center là gì, vì sao chọn nó?** Chọn $k$ đỉnh làm trạm để cực tiểu hóa thời gian tới **xa
nhất** — bảo đảm công bằng cho nơi thiệt thòi nhất. Cấp cứu không chấp nhận “trung bình tốt nhưng
có nơi phải chờ quá lâu”.

**20. Tâm đồ thị là gì?** Đỉnh có độ lệch tâm (khoảng cách xa nhất tới đỉnh khác) nhỏ nhất. Đó
chính là K-Center với $k = 1$; bản đồ mẫu Web: đỉnh E, 11,73 phút.

**21. K-Center là NP-khó, sao chương trình vẫn ra nghiệm tối ưu?** NP-khó khi $k$ và $n$ tùy ý.
Đồ án có $n \le$ vài chục, nên vét cạn $\binom{n}{k}$ tổ hợp với mảng tầng $O(n)$ mỗi tổ hợp vẫn
nhanh: HCMUE $n = 10$, $k = 5$ chỉ 2.520 phép tính.

**22. Hai tổ hợp cùng giá trị tối ưu thì chọn cái nào?** Tổ hợp có chỉ số nhỏ nhất theo thứ tự từ
điển, vì chỉ cập nhật khi tốt hơn thật sự. Kết quả xác định, có test khóa hành vi.

**23. Đồ thị không liên thông thì đặt trạm ra sao?** Nếu không tổ hợp nào phủ được mọi đỉnh với
thời gian hữu hạn, C++ từ chối và gợi ý tăng $k$ hoặc nối các thành phần.

**24. Đồ thị lớn thì sao?** Vét cạn bùng nổ ($n = 100$, $k = 5$: $7{,}5 \cdot 10^9$). Khi đó dùng
Gonzalez (2-xấp xỉ, chứng minh bằng Dirichlet + bất đẳng thức tam giác) — bản 1.0 từng có.

**25. Phân vùng phục vụ trên bản đồ là gì?** Mỗi đỉnh thuộc trạm có thời gian tới nhỏ nhất — sơ đồ
Voronoi trên đồ thị (theo khoảng cách đường đi, không theo đường chim bay). C++ tính, JS tô màu.

**26. Ràng buộc “1 xe = 1 nạn nhân” cài ở đâu?** Mỗi `VehicleRoute` ứng với đúng một nạn nhân; số xe
cần bằng `waitingPatients`; JS đặt `plannedRescue = 1` cho mỗi xe.

**27. Điều phối tham lam có tối ưu không?** Với một điểm tai nạn: có. Với nhiều điểm: không — phản
ví dụ chạy thật trên lõi: tham lam 6 phút, tối ưu 4 phút. Nhưng tham lam luôn điều đủ số xe tối đa
có thể.

**28. Muốn tối ưu tổng thời gian thì làm gì?** Mô hình luồng: nguồn → trạm (sức chứa = số xe), trạm
→ tai nạn (chi phí = thời gian), tai nạn → đích (sức chứa = số người); chạy luồng cực đại chi phí
cực tiểu (successive shortest path với Bellman–Ford vì đồ thị dư có cạnh âm).

**29. Thiếu xe thì sao?** Điều tối đa số xe có, bật cờ `shortage`, ghi “Còn N người chưa có xe”.
Bản Lite không tự động tạo đợt 2. Xe phải trở về đúng trạm gốc trước; sau khi lượt trước kết thúc,
người dùng có thể chủ động bấm Xuất kích để sử dụng các xe đã sẵn sàng cho những bệnh nhân còn chờ.

**30. Vì sao Dijkstra chạy từ điểm tai nạn chứ không từ trạm?** Thường có ít điểm tai nạn hơn trạm.
Đồ thị vô hướng nên khoảng cách hai chiều bằng nhau; một cây từ tai nạn cho khoảng cách tới mọi
trạm. C++ trả tuyến từ trạm tới hiện trường; Web dùng `reverseRoute()` để đảo tuyến đó cho hành trình về bệnh viện gốc.

**31. Tai nạn nằm giữa đường thì Dijkstra tìm thế nào?** JS dựng đồ thị phụ, chia cạnh tại vị trí tai
nạn thành hai cạnh quanh một đỉnh ảo `ACC-k`, rồi gửi đồ thị phụ cho C++. Đồ thị gốc không đổi.

**32. Web có dùng C++ không?** Có. Dijkstra, ma trận khoảng cách, K-Center Exact và Greedy chạy trong
C++ biên dịch WebAssembly; adapter `ambulance_wasm.js` là cửa duy nhất, không có fallback JS. Huy
hiệu trên thanh tiêu đề và log ghi “(Greedy, C++)”, “(WASM)”.

**33. WebAssembly là gì, đưa C++ lên Web thế nào?** Định dạng mã nhị phân chạy trong trình duyệt
với tốc độ gần native. Emscripten biên dịch C++ ra `.wasm` + file JS “keo”; Embind
(`EMSCRIPTEN_BINDINGS`) xuất lớp `CoreApi` để JS gọi `new Module.CoreApi()`.

**34. Vì sao `CoreApi` nhận và trả chuỗi JSON?** Chuỗi là kiểu Embind chuyển dễ nhất; JSON tự mô tả,
dễ log, dễ test native (test C++ kiểm tra chuỗi trả về) và không ràng buộc layout bộ nhớ giữa hai
ngôn ngữ.

**35. Id của Web và id của C++ khác nhau thì sao?** `CoreApi` giữ bảng ánh xạ hai chiều; mọi kết quả
trả về dùng id của Web.

**36. Làm sao C++ biết đồ thị đã đổi?** Adapter tính chữ ký đồ thị; khác chữ ký thì gửi lại toàn bộ
đồ thị qua `loadGraph`.

**37. Hoạt ảnh xe chạy có đúng tỉ lệ vận tốc không?** Có. Mỗi chặng có `timeMin` theo vận tốc loại
đường; `sampleRoutePosition` tìm chặng chứa thời điểm hiện tại và nội suy theo độ dài. 1 giây thực
= 0,55 phút mô phỏng ở tốc độ 1x.

**38. Bộ đọc JSON tự viết hoạt động thế nào?** Parser đệ quy xuống: mỗi hàm đọc một cú pháp con và
gọi lại `parseValue` cho phần tử bên trong; giới hạn độ sâu 128, từ chối khóa trùng, ký tự thừa,
số không hữu hạn.

**39. Vì sao cảnh báo là lỗi (`-Werror`)?** Ép code sạch từ đầu; `-Wshadow` bắt biến trùng tên,
`-Wsign-compare` bắt so `int` với kiểu không dấu trả về từ `vector.size()`. Lưu `size()` vào biến `int`
trước rồi kiểm tra chỉ số trong phạm vi dữ liệu nhỏ của đồ án.

**40. Bộ test tự viết hoạt động thế nào?** Macro `TEST_CASE` tạo biến `static Registrar` đăng ký hàm
test trước `main`; `TEST_MAIN` chạy lần lượt, đếm `CHECK` và in PASS/FAIL. Không còn `CHECK_THROWS`.

**41. Làm sao hoàn tác (Ctrl+Z)?** Trước mỗi thao tác sửa, chụp đồ thị, trạm, tai nạn vào ngăn xếp
(tối đa 50). Hoàn tác là lấy bản chụp gần nhất ra khôi phục. Khi đồ thị bị khóa thì không hoàn tác.

**42. Random tai nạn chọn vị trí thế nào?** Lọc các cạnh có hai đầu mút tiếp cận được từ trạm (theo
ma trận C++), xáo bằng Fisher–Yates (mọi hoán vị đồng xác suất, $O(n)$), lấy $m$ cạnh đầu, đặt tai
nạn ở vị trí ngẫu nhiên 15–85 % chiều dài; mỗi điểm ít nhất 1 người.

**43. Bấm Random hai lần liên tiếp có lỗi không?** Không. Hàm dùng token phiên: lần cũ bị hủy sau
`await`, chỉ lần mới nhất được ghi dữ liệu; và kiểm tra khóa được làm lại sau `await`.

**44. Dữ liệu HCMUE lấy từ đâu?** OpenStreetMap (giấy phép ODbL), bán kính 500 m quanh 280 An Dương
Vương; 10 giao lộ thật, 18 cạnh là tuyến đường thật. Thời gian là ước tính theo vận tốc 80/50/30
km/h, không phải giao thông trực tiếp.

**45. Thẻ Euler/công thức trên bản đồ HCMUE ra $F = 10$, đúng không?** Đó là $E - V + C + 1$ (số chu
trình độc lập cộng 1). Các siêu cạnh HCMUE đi chung đoạn phố nên hình vẽ không phải phép nhúng
phẳng; số này không phải số miền nhìn thấy.

# Phụ lục: chạy trên Windows

## Những chỗ khác nhau giữa hai hệ điều hành

| Việc | Ubuntu | Windows |
|---|---|---|
| Biên dịch C++ | `cmake -S . -B build` | Thêm `-G "MinGW Makefiles"` hoặc dùng Visual Studio |
| Cờ cảnh báo | `-Wall -Wextra -Wpedantic -Wshadow -Werror` | MSVC: `/W4 /WX /utf-8 /permissive-` (tự chọn trong `CMakeLists.txt`) |
| Chạy CLI | `./build/ambulance_cli` | `build\ambulance_cli.exe` |
| Emscripten | `source ~/emsdk/emsdk_env.sh` | `emsdk_env.bat` (CMD) hoặc `emsdk_env.ps1` (PowerShell) |
| Web server | `python3 -m http.server 8080 --directory web` | `python -m http.server 8080 --directory web` hoặc `powershell -ExecutionPolicy Bypass -File .\serve_web.ps1` |
| Test Node | `node tests/...mjs` | như Ubuntu |

## Lỗi thường gặp trên Windows

- **Tiếng Việt bị lỗi trong terminal** khi chạy test: chạy `chcp 65001` trước.
- **MSVC báo cảnh báo thành lỗi** khác với g++: `/W4` bắt một số cảnh báo g++ không bắt. Sửa theo
  thông báo, không tắt `/WX`.
- **`serve_web.ps1` bị chặn**: dùng đúng lệnh có `-ExecutionPolicy Bypass`.
- **`.wasm` bị phục vụ sai MIME** (một số server cũ trả `application/octet-stream`): Emscripten vẫn
  tự rơi về cách nạp không streaming, nhưng nên dùng `python -m http.server` (đã trả
  `application/wasm`).

# Checklist trước khi nộp

## Mã nguồn

- [ ] `cmake --build build` không có warning (cảnh báo đã là lỗi).
- [ ] `ctest --test-dir build` báo `100% tests passed, 0 tests failed out of 5`.
- [ ] Bản build AddressSanitizer + UBSan chạy test sạch.
- [ ] Cả 8 file `node tests/*.mjs` PASS.
- [ ] Khi có môi trường Emscripten, build lại WASM từ source C++ cuối cùng và cập nhật **cả**
      `ambulance.js` lẫn `ambulance.wasm`. ZIP v2.2 giữ artifact WASM từ bản nền vì môi trường
      đóng gói không cài Emscripten; native C++ đã được build/test riêng.
- [x] Makefile trỏ tới `test_core_api`; `make test` chạy đủ 5 bộ test C++.
- [ ] Mỗi hàm thuật toán có comment ý tưởng + độ phức tạp.

## Dữ liệu và tài liệu

- [ ] `web/data/hcmue_500m_10nodes.json` có `schemaVersion` 4, 10 đỉnh, 18 cạnh.
- [ ] Giữ dòng ghi nguồn “© OpenStreetMap contributors · ODbL 1.0” trên giao diện và trong báo cáo.
- [ ] `README.md` không còn liên kết tới file không tồn tại; `HUONG_DAN_SU_DUNG.md` mô tả đúng bản Lite.

## Chức năng

- [ ] Dải trạng thái báo “Lõi WASM đã sẵn sàng · backend wasm-cpp”.
- [ ] Thêm/xóa đỉnh, nối đường ba loại, tự tách chữ X, ngã ba 10 px, gộp 12 px.
- [ ] Từ chối đường chồng lấn thẳng hàng; Ctrl+Z hoạt động.
- [ ] Đặt trạm K-Center Exact, 1–2 xe mỗi trạm, có vùng phục vụ; lỗi $k$/không liên thông hiện đúng.
- [ ] Kịch bản 4 xe – 5 người: điều 4 xe, báo còn 1 người chờ; cả 4 xe quay về đúng trạm gốc.
- [ ] Số bệnh nhân đã cứu chỉ tăng sau khi xe về tới bệnh viện/trạm gốc; xe trở lại `IDLE` và trạm cộng lại số xe sẵn sàng.
- [ ] Đặt tai nạn giữa đường và điều phối được.
- [ ] Random tai nạn trên HCMUE chạy được sau khi đặt đúng $k$ trạm.
- [ ] Giao diện không còn ngăn “Tùy chọn nâng cao”; nạp dữ liệu mẫu từ thanh công cụ nổi.

## Kịch bản demo 5 phút

1. Mở Web (đã chạy sẵn server). Chỉ vào dải “Lõi WASM đã sẵn sàng · backend wasm-cpp”: thuật toán
   chạy bằng C++ ngay trong trình duyệt.
2. Bản đồ HCMUE hiện ra; giới thiệu hai lớp: bản đồ nền OSM và đồ thị 10 đỉnh, 18 cạnh. Đặt 2 trạm
   K-Center Exact: HCMUE-06 và HCMUE-07, xa nhất 1,18 phút; bật vùng phục vụ.
3. Bấm “Xóa” (nút có biểu tượng chổi) (bỏ hiện trường mặc định tại HCMUE-01), rồi Random 3 điểm, 5 người; xe xuất phát từ hai trạm tới các hiện trường **giữa đường**; chỉ vào log
   (trạm, lộ trình, phút, “Greedy, C++”).
4. Chuyển sang bản đồ mẫu; vẽ một đường cao tốc cắt chéo qua khu phố: vòng sáng vàng, giao lộ `I_k`
   mới, miền mới được tô màu.
5. Chạy kịch bản 4 xe – 5 người ở tốc độ 2x; chỉ cờ thiếu xe; giải thích vì sao Greedy tối ưu với
   một điểm tai nạn nhưng không chắc với nhiều điểm (phản ví dụ 6 phút vs 4 phút).
6. Mở terminal: `ctest` 5/5 PASS (40 test case) và `node tests/test_random_accidents.mjs` PASS —
   chứng minh cả lõi C++ lẫn đường nối WASM đều có kiểm thử.

## Câu chốt khi bảo vệ

> “Nhóm mô hình hóa mạng giao thông thành đồ thị phẳng vô hướng có trọng số thời gian, tự giữ tính
> phẳng bằng thuật toán chèn cạnh có tách giao điểm và kiểm chứng bằng công thức Euler. Vị trí trạm
> được chọn bằng K-Center Exact — vét cạn trên ma trận đường đi ngắn nhất Dijkstra nên luôn cho lời
> giải tối ưu. Điều phối tuân thủ 1 xe = 1 nạn nhân, chi viện liên trạm theo chiến lược tham lam,
> tối ưu khi có một điểm tai nạn. Lõi C++ có 40 test case chạy sạch cả dưới AddressSanitizer, và
> được biên dịch sang WebAssembly để chính các thuật toán đã kiểm thử đó chạy trực tiếp trên giao
> diện Web.”
