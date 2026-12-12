---
title: "Hướng dẫn đồ án AMBULANCE-SIM LITE"
subtitle: "C++17 theo phong cách cơ bản · HCMUE Connected Schematic · WebAssembly"
date: "Bản 2.8 — 12/12/2026"
toc-title: "Mục lục"
header-includes:
  - \usepackage{fvextra}
  - \RecustomVerbatimEnvironment{Highlighting}{Verbatim}{commandchars=\\\{\},breaklines=true,breakanywhere=true,breakindent=2em,fontsize=\footnotesize}
---

# 1. Mục tiêu của phiên bản 2.8

Đây là tài liệu chính cho source hiện tại. Dự án mô phỏng mạng lưới đường quanh HCMUE, đặt trạm
cấp cứu bằng K-Center Exact và điều phối xe bằng Greedy Dispatch. C++17 giữ các thuật toán đồ thị;
JavaScript phụ trách bản đồ, thao tác, giới hạn tình huống demo và hoạt ảnh; Web gọi thuật toán C++
qua WebAssembly.

## Các điểm chính của phiên bản

| Hạng mục | Hiện trạng |
|---|---|
| Bản đồ HCMUE | 26 nút, 31 tuyến; 10 điểm mốc và 16 nút giao bổ sung |
| Mô hình đường | Đồ thị vô hướng; mọi tuyến đi được hai chiều, rẽ tự do tại nút giao |
| Hình học đường | Mỗi cạnh có một polyline `geometry`; không lưu bản sao `routeSegments` |
| Nhà | Renderer tự tạo các footprint nhỏ dọc hai bên đường |
| Tai nạn lúc mở Web | Không tạo tai nạn mẫu khi khởi động |
| Giới hạn demo | Tổng bệnh nhân ACTIVE không vượt tổng biên chế xe; Web và C++ cùng kiểm tra |
| Xe cứu thương | Mỗi xe nhận một bệnh nhân, về đúng trạm/bệnh viện gốc; về tới nơi mới tính đã cứu |
| Popup | Không hiển thị toast/banner nổi |
| Đặt trạm | K-Center Exact, vét cạn tất cả tổ hợp |
| Điều phối | Greedy một lượt, không tự chạy đợt thứ hai |

Sơ đồ HCMUE dùng nền lưới đơn giản. Các tuyến đường có dạng polyline cong, được biểu diễn bằng
các cạnh của đồ thị. Mọi điểm giao nhau có thể rẽ đều được biểu diễn thành nút giao chung; không có
đường một chiều, giải phân cách hoặc quy tắc cấm rẽ trong mô hình. Đây là mô hình giao thông giản
lược của đồ án, không phải bản đồ dẫn đường ngoài đời.

Dữ liệu nằm tại:

```text
web/data/hcmue_schematic_connected_network.json
```

Hình học được giản lược từ dữ liệu OpenStreetMap. Khi công bố hoặc phân phối, giữ attribution
`© OpenStreetMap contributors` và giấy phép ODbL 1.0: <https://www.openstreetmap.org/copyright>.

# 2. Phong cách C++ theo bài thực hành DFS

Bài thực hành DFS của học phần có cách viết trực tiếp: đánh dấu đỉnh, duyệt từng đỉnh kề bằng
`for`, kiểm tra bằng `if`, rồi gọi tiếp hàm DFS. Phiên bản đồ án áp dụng cùng tinh thần đó:

- Dùng `int` cho ID, chỉ số và biến đếm của thuật toán.
- Mỗi hàm tập trung vào một công việc.
- Ưu tiên `for`, `while`, `if` và `return` trực tiếp.
- Dùng tên hàm/biến nói lên mục đích.
- Dùng chú thích để chia thuật toán thành các bước.
- Hàm nội bộ có thể trả `bool`; không truyền chuỗi mô tả lỗi qua nhiều tầng.
- Khi cần tìm lỗi từ Web, `CoreApi` trả một mã vị trí ngắn như `loadGraph/nodes[2]/id`.

## Vì sao không dùng ma trận kề `a[100][100]` như bài DFS?

Bài DFS giả sử đồ thị nhỏ, số đỉnh cố định và đánh số 1 đến n, nên ma trận kề rất dễ hiểu. Đồ án
này cho phép thêm, xóa và nối các điểm; ID có thể không liên tục; mỗi cạnh còn có chiều dài,
loại đường, thời gian và polyline. Vì vậy đồ án dùng danh sách kề:

```cpp
std::map<int, Node> nodes_;
std::map<int, Edge> edges_;
std::map<int, std::set<int>> adj_;
```

Có thể hiểu:

- `nodes_`: tìm thông tin một đỉnh theo ID.
- `edges_`: tìm thông tin một cạnh theo ID.
- `adj_`: từ ID đỉnh, lấy các ID cạnh nối với đỉnh đó.

Đây vẫn là cách duyệt đồ thị theo danh sách kề; chỉ khác cách lưu so với ma trận trong bài DFS.

## Cấu trúc dữ liệu C++ được sử dụng

| Cấu trúc | Dùng ở đâu | Cách hiểu |
|---|---|---|
| `vector` | Danh sách nút, cạnh, đường đi, ma trận | Danh sách có thể tăng/giảm |
| `map` | Lưu đỉnh/cạnh và khoảng cách theo ID | Tra cứu theo khóa |
| `set` | Danh sách cạnh kề, tập ID đã thăm | Không có phần tử trùng |
| `priority_queue` | Dijkstra | Lấy trạng thái có thời gian nhỏ nhất trước |
| `template` | Bộ ghi JSON | Một hàm có thể dùng cho nhiều kiểu |

Không cần học thêm `unordered_map` hoặc `unordered_set` để đọc source hiện tại. Chúng đã được
thay bằng `map` và `set` trong thuật toán đường đi. Source hiện tại không dùng `std::queue`;
`priority_queue` là cấu trúc cần cho Dijkstra. Bài DFS trong tài liệu thực hành dùng mảng và stack
để minh họa cách duyệt, còn đồ án giữ danh sách kề vì đồ thị có thể thêm/xóa nút và ID không liên tục.

# 3. Xử lý lỗi: chỉ giữ thông tin cần thiết

Các hàm trong Graph và thuật toán không cần mang theo một chuỗi lỗi. Ví dụ:

```cpp
bool addNode(double x, double y, int& newNodeId);
bool dijkstra(const Graph& graph, int source, ShortestPathTree& result);
bool placeStationsExact(const Graph& graph, int k, ExactPlacementResult& result);
```

Quy ước:

- `true`: thao tác thành công.
- `false`: thao tác thất bại hoặc đầu vào không phù hợp.
- Không tạo chuỗi giải thích lỗi riêng trong từng hàm thuật toán.
- Ở ranh giới JSON/WASM, `CoreApi` trả trường `error` ngắn để chỉ vị trí lỗi, ví dụ `shortestPath/source`, `loadGraph/edges[4]/timeMin`.

Một số kiểm tra vẫn cần giữ: ID có tồn tại không, cạnh có hai đầu mút hợp lệ không, dữ liệu JSON
có đúng kiểu không, thời gian có hữu hạn không, bệnh nhân có vượt số xe không. Các kiểm tra này
ngăn đồ thị hoặc trạng thái mô phỏng bị hỏng; chúng không phải phần thuật toán chính.

# 4. Cấu trúc thư mục và cách build

```text
Đồ_án_cuối_kì_FINAL/
|-- apps/                 # Chương trình CLI để thử CoreApi
|-- bindings/             # Cầu nối C++ sang WebAssembly
|-- docs/                 # PDF và Markdown hướng dẫn hiện hành
|-- include/ambulance/    # Khai báo struct, class và hàm
|-- src/                  # Phần triển khai C++
|-- tests/                # Bộ kiểm thử C++ và Node.js
`-- web/
    |-- data/              # Sơ đồ HCMUE
    |-- js/                # Trạng thái, bản đồ, điều phối, giao diện
    |-- css/               # Giao diện sáng/tối
    `-- wasm/              # Artifact WebAssembly đóng gói sẵn
```

## Build và test bằng CMake

```bash
cmake -S . -B build -DCMAKE_BUILD_TYPE=Debug
cmake --build build --parallel 2
ctest --test-dir build --output-on-failure
```

## Hoặc dùng Makefile

```bash
make clean
make test
make demo
```

## Chạy test JavaScript

```bash
for file in tests/*.mjs; do node "$file" || exit 1; done
```

## Chạy Web

```bash
python3 -m http.server 8080 --directory web
```

Mở `http://127.0.0.1:8080`. Không mở trực tiếp bằng `file://` vì WebAssembly cần tải file qua
HTTP.

# 5. Lộ trình đọc và tự code lại

| Bước | Nội dung | File chính |
|---|---|---|
| 1 | Loại đường, tốc độ mặc định, thời gian | `road_type.hpp/.cpp` |
| 2 | Điểm, đoạn thẳng, khoảng cách, giao cắt | `geometry.hpp/.cpp` |
| 3 | Đỉnh, cạnh, danh sách kề | `graph.hpp/.cpp` |
| 4 | Tách đường tại giao điểm hoặc điểm bấm gần cạnh | `planar_insert.hpp/.cpp` |
| 5 | Dijkstra và ma trận thời gian | `shortest_path.hpp/.cpp` |
| 6 | Vét cạn K-Center Exact | `station_placement.hpp/.cpp` |
| 7 | Danh sách trạm, số xe tại từng trạm | `stations.hpp/.cpp` |
| 8 | Greedy Dispatch và tuyến của từng xe | `dispatch.hpp/.cpp` |
| 9 | Đọc/ghi JSON và CoreApi | `json_reader.*`, `json_writer.*`, `core_api.*` |
| 10 | Adapter gọi C++ và dựng bản đồ | `web/js/adapters/`, `web/js/canvas/` |
| 11 | Tai nạn giữa đường, hoạt ảnh và xe về trạm | `web/js/state.js`, `web/js/dispatch.js` |
| 12 | Giao diện, chạy thử và deploy | `web/js/main.js`, `web/js/ui/`, `web/index.html` |

Mỗi bước nên làm theo vòng lặp: đọc một phần nhỏ → tự gõ → build/test → xem kết quả → mới
chuyển sang bước sau. Không cần học toàn bộ JavaScript trước khi hiểu lõi thuật toán C++.

# 6. Bước 1 — road_type: loại đường và thời gian

Dự án có ba loại đường và tốc độ mặc định:

| `RoadType` | Chuỗi JSON | Tốc độ mặc định |
|---|---|---:|
| `Local` | `local` | 30 km/h |
| `Main` | `main` | 50 km/h |
| `Highway` | `highway` | 80 km/h |

Công thức:

$$
t_{hour} = \frac{s_{km}}{v_{km/h}}, \qquad t_{minute} = 60t_{hour}
$$

Hàm `defaultSpeedKmh()` chỉ trả tốc độ mặc định. `roadTypeFromString()` chỉ nhận ba chuỗi chữ
thường nói trên. Không có các bí danh `residential`/`arterial`, không tự đổi chữ hoa/thường và
không kiểm tra dải min/max.

Một cạnh có thể dùng tốc độ dương hữu hạn riêng. Nếu không có tốc độ dương, Graph lấy tốc độ mặc
định. Dữ liệu HCMUE có `timeMin`, vì vậy thời gian đã lưu được ưu tiên giữ nguyên khi nạp.

# 7. Bước 2 — geometry: hình học phẳng

`geometry.hpp/.cpp` chứa các phép tính độc lập với đồ thị:

- Khoảng cách giữa hai điểm.
- Chiếu điểm lên đoạn thẳng.
- Kiểm tra điểm có nằm trên đoạn thẳng không.
- Phân loại hai đoạn thẳng: không giao, chạm, cắt hoặc chồng lấn.
- Tìm tọa độ giao điểm và tỷ lệ vị trí trên đoạn.

Các hàm hình học được dùng bởi `planar_insert.cpp` và phần bản đồ JavaScript. Giữ các kiểm tra
sai số hình học vì chúng quyết định hai đường có thật sự chạm/cắt nhau hay không.

# 8. Bước 3 — Graph: lưu đồ thị

`Node` lưu ID, nhãn và tọa độ. `Edge` lưu ID, hai đầu mút `u`/`v`, loại đường, tốc độ, chiều dài
và thời gian.

Đồ thị là vô hướng. Hàm:

```cpp
int other(int nodeId) const {
    return nodeId == u ? v : u;
}
```

trả về đầu còn lại của cạnh.

Các hàm thường dùng:

- `addNode()`, `removeNode()`: thêm/xóa đỉnh.
- `addEdge()`, `addEdgeWithTime()`, `removeEdge()`: thêm/xóa cạnh.
- `getNode()`, `getEdge()`, `getIncidentEdges()`: lấy dữ liệu.
- `hasNode()`, `hasEdge()`, `findEdge()`: kiểm tra/tìm ID.

`checkInvariants()` là hàm kiểm tra cấu trúc đồ thị, được dùng trong test. Nó không nằm trong
vòng lặp Dijkstra hoặc điều phối bình thường.

# 9. Bước 4 — planar_insert: giữ các đường giao nhau thành nút chung

Khi thêm một đường mới, thuật toán kiểm tra giao cắt với các cạnh hiện có. Nếu hai đường cắt
nhau, nó tạo một nút giao rồi chia các cạnh tại điểm đó. Khi người dùng bấm gần thân đường, một
nút mới có thể được snap lên đường và cạnh cũ được chia thành hai cạnh.

Phần này cần nhiều điều kiện hình học hơn DFS vì phải xử lý các trường hợp: cắt chữ X, chạm đầu
mút, ngã ba chữ T, điểm gần nhau trong bán kính gộp, và trường hợp chồng lấn. Đây là kiểm tra
nghiệp vụ của thuật toán hình học, không phải lớp thông báo lỗi.

# 10. Bước 5 — shortest_path: Dijkstra

Cách trình bày được giữ gần với bài DFS thực hành: khởi tạo, lặp, duyệt cạnh kề, kiểm tra điều
kiện và cập nhật kết quả theo từng bước. Khác với DFS, Dijkstra phải chọn đỉnh có thời gian nhỏ
nhất tiếp theo nên dùng `priority_queue`, không thể thay bằng stack mà vẫn giữ đúng thuật toán.

Dijkstra tìm thời gian đi ngắn nhất từ một đỉnh nguồn đến các đỉnh khác. Trọng số mỗi cạnh là
`timeH` (giờ). `priority_queue` lấy trạng thái có thời gian nhỏ nhất ra xử lý trước.

Phần quan trọng của hàm:

```cpp
bool dijkstra(const Graph& graph, int source, ShortestPathTree& result) {
    result = ShortestPathTree();

    if (!graph.hasNode(source)) return false;

    // Buoc 1: Khoi tao dinh bat dau.
    result.source = source;
    result.dist[source] = 0.0;

    // Buoc 2: Dua dinh co thoi gian nho nhat vao hang doi uu tien.
    using QueueItem = std::pair<double, int>;
    std::priority_queue<QueueItem, std::vector<QueueItem>,
                        std::greater<QueueItem>> pending;
    pending.push({0.0, source});

    // Buoc 3: Lay tung dinh ra va cap nhat cac dinh ke.
    while (!pending.empty()) {
        const QueueItem current = pending.top();
        pending.pop();

        const double currentTime = current.first;
        const int currentNode = current.second;

        // Bo qua ket qua cu neu dinh nay da co thoi gian tot hon.
        if (currentTime > result.distanceTo(currentNode)) continue;

        std::vector<int> edgeIds;
        graph.getIncidentEdges(currentNode, edgeIds);

        for (int edgeId : edgeIds) {
            Edge edge;
            graph.getEdge(edgeId, edge);

            const int nextNode = edge.other(currentNode);
            const double newTime = currentTime + edge.timeH;

            if (newTime < result.distanceTo(nextNode)) {
                result.dist[nextNode] = newTime;
                result.parentEdge[nextNode] = edgeId;
                pending.push({newTime, nextNode});
            }
        }
    }

    return true;
}
```

Đọc hàm theo bốn bước:

1. Xóa kết quả cũ và đưa nguồn vào hàng đợi với thời gian 0.
2. Lấy đỉnh có thời gian nhỏ nhất ra khỏi `priority_queue`.
3. Duyệt từng cạnh kề để tìm đỉnh kế tiếp.
4. Nếu tìm được thời gian tốt hơn, cập nhật `dist`, `parentEdge` và đưa trạng thái mới vào hàng đợi.

Trong vòng lặp, `getIncidentEdges()` và `getEdge()` được gọi trực tiếp, không lặp thêm nhiều lớp
kiểm tra `bool`. Lý do: `currentNode` là đỉnh nguồn hợp lệ hoặc là đầu còn lại của một cạnh hợp lệ;
`edgeIds` được lấy từ danh sách kề do `Graph` tự quản lý. Nếu danh sách kề bị hỏng thì đó là lỗi
cấu trúc của `Graph`, được kiểm tra trong bộ test bằng `checkInvariants()`.

`parentEdge` lưu cạnh cha để có thể truy ngược đường đi sau khi Dijkstra chạy xong.
`pathFromTree()` lần ngược từ đích về nguồn rồi đảo danh sách nút/cạnh. `reversePath()` đảo
đường đi để dùng chiều ngược lại khi xe rời hiện trường về trạm.

`allPairsDijkstra()` chạy Dijkstra từ từng đỉnh để tạo ma trận thời gian. K-Center dùng ma trận
này để đánh giá các vị trí đặt trạm.

# 11. Bước 6 — K-Center Exact

Bài toán: chọn đúng `k` đỉnh làm trạm sao cho thời gian từ mỗi đỉnh đến trạm gần nhất là nhỏ
nhất trong trường hợp xấu nhất.

$$
\min_{S \subseteq V, |S|=k} \; \max_{v \in V} \; \min_{s \in S} d(v,s)
$$

`placeStationsExact()` thực hiện:

1. Kiểm tra số trạm `k` hợp lệ.
2. Tạo ma trận khoảng cách bằng `allPairsDijkstra()`.
3. Dùng đệ quy `searchStations()` để thử từng tổ hợp k đỉnh.
4. Với mỗi tổ hợp, tìm thời gian từ đỉnh xa nhất đến trạm gần nhất.
5. Giữ lại tổ hợp có giá trị lớn nhất nhỏ nhất.

Hàm đệ quy có tinh thần giống DFS: chọn một đỉnh, gọi tiếp để chọn phần còn lại; khi đủ `k`
đỉnh thì tính kết quả; sau đó quay lui bằng `pop_back()`.

Đây là thuật toán vét cạn exact nên luôn tìm nghiệm tối ưu, nhưng số tổ hợp tăng theo
$\binom{n}{k}$. Với bản đồ hiện tại, số đỉnh còn nhỏ nên có thể trình bày và chạy trực tiếp.
Nếu đồ thị không liên thông và không đủ trạm để phủ mọi thành phần, hàm trả `false`.

# 12. Bước 7 — Greedy Dispatch

Mỗi xe được phân công tối đa một bệnh nhân trong một lượt. Thuật toán:

1. Lấy danh sách tai nạn còn người chờ.
2. Tính thời gian từ từng trạm đến từng điểm tai nạn.
3. Tạo các cặp `(thời gian, trạm, tai nạn)`.
4. Sắp xếp cặp theo thời gian tăng dần.
5. Lần lượt lấy xe còn khả dụng của trạm và giảm số bệnh nhân còn cần xe.

Đây là Greedy theo cặp gần nhất trước. Với một điểm tai nạn, thuật toán lấy các xe gần nhất. Với
nhiều điểm, đây không phải tối ưu toàn cục; dự án không tuyên bố điều đó.

Sau khi lập kế hoạch, `commitDispatch()` duyệt từng xe trong kế hoạch, trừ một xe khỏi số xe
khả dụng của trạm và tăng số người đã được phân công tại hiện trường. Không có cơ chế copy toàn
bộ trạng thái rồi rollback; kế hoạch được tạo từ chính trạng thái trạm hiện tại nên các cập nhật
thông thường sẽ thành công. Các kiểm tra chỉ số và số xe vẫn được giữ để ngăn truy cập sai.

# 13. Vòng đời xe cứu thương

Mỗi xe có một trạm gốc. Web mô phỏng trạng thái:

```text
IDLE -> EN_ROUTE -> ON_SCENE -> RETURNING -> IDLE
```

- `IDLE`: xe sẵn sàng tại trạm gốc.
- `EN_ROUTE`: xe chạy từ trạm tới điểm tai nạn.
- `ON_SCENE`: xe tiếp nhận một bệnh nhân.
- `RETURNING`: xe quay về đúng trạm/bệnh viện ban đầu.
- `IDLE`: xe đã về đến trạm và có thể được dùng ở lượt tiếp theo.

Chỉ khi xe về tới bệnh viện gốc, hệ thống mới tăng số bệnh nhân đã cứu và trả xe về trạng thái
sẵn sàng. Không tự động tạo lượt điều phối thứ hai.

# 14. Tai nạn và giới hạn số bệnh nhân demo

Khi mở Web, danh sách tai nạn ban đầu rỗng. Người dùng có thể tự đặt tai nạn ở giao lộ hoặc dọc
một cạnh; cũng có thể dùng nút tạo tai nạn ngẫu nhiên.

Giới hạn tổng số bệnh nhân của lượt demo lấy trực tiếp từ tổng số xe đang có:

```js
getPatientLimit() {
  return this.fleet.length;
}
```

Ví dụ: 2 trạm × 2 xe = 4 xe, vì vậy lượt demo chỉ được chọn tối đa 4 bệnh nhân. Không tạo người
thứ năm để phải chờ toàn bộ xe hoàn thành rồi mới chạy lượt sau. Khi số xe thay đổi, giới hạn
cập nhật theo. C++ cũng kiểm tra tổng `remainingPatients()` của tất cả hiện trường ACTIVE không
vượt tổng `capacity` của các trạm. Giới hạn tính cả bệnh nhân đã được xe nhận nhưng chưa về bệnh viện;
không có giới hạn cứng 5 bệnh nhân cho mỗi hiện trường hoặc giới hạn cứng 10 hiện trường.

Tai nạn đặt giữa đường được biểu diễn bằng một nút ảo `ACC-k` trên đồ thị phụ. Cạnh gốc được chia
thành hai phần theo vị trí trên polyline; chiều dài và thời gian được chia theo cùng tỷ lệ để bảo
toàn tổng của cạnh ban đầu. Đồ thị HCMUE gốc không bị chỉnh sửa bởi thao tác này.

# 15. CoreApi, JSON và WebAssembly

`CoreApi` là lớp trung gian giữa Web và C++. Web gửi chuỗi JSON, CoreApi đọc dữ liệu, gọi Graph/
Dijkstra/K-Center/Dispatch rồi trả chuỗi JSON. Lõi thuật toán không phụ thuộc DOM hay Canvas.

`json_reader.cpp` kiểm tra cú pháp JSON, đọc object/array/string/number và xử lý escape Unicode.
Các `static_cast` còn lại trong `json_reader.cpp`/`json_writer.cpp` dùng để chuyển byte khi xử lý
UTF-8 hoặc ghi escape JSON. Không cần học sâu các phép này để hiểu thuật toán đường đi.

Khi dữ liệu lỗi, helper nội bộ trả `false`. `CoreApi::errorAt(location)` thêm mã vị trí như:

```text
loadGraph/json
loadGraph/nodes[2]/id
loadGraph/edges[4]/timeMin
shortestPath/source
runGreedyDispatch/plan
```

Như vậy, hàm thuật toán không phải tạo hoặc ghép chuỗi lỗi; khi có lỗi từ Web vẫn biết bước nào
không thành công.

# 16. Kết quả kiểm thử và giới hạn build

Các lệnh kiểm thử của source hiện tại:

- `make test`: 42/42 test case C++, 17.014 phép kiểm tra.
- `ctest --test-dir build-cmake --output-on-failure`: 5/5 bộ test C++.
- `for file in tests/*.mjs; do node "$file" || exit 1; done`: 8/8 bài test Node.js.

Các bài test chính kiểm tra Graph, giao cắt, Dijkstra, K-Center, Greedy Dispatch, JSON contract,
HCMUE topology, giới hạn bệnh nhân, khởi động không tai nạn và xe quay về trạm gốc.

**Lưu ý WebAssembly:** môi trường đóng gói hiện không có Emscripten. Hai artifact
`web/wasm/ambulance.js` và `web/wasm/ambulance.wasm` được giữ từ baseline trước. Source C++ đã
build/test native; Node tests xác nhận adapter và hợp đồng JSON hiện tại. Khi có Emscripten, build
lại bằng:

```bash
source /path/to/emsdk/emsdk_env.sh
emcmake cmake -S . -B build-wasm -DCMAKE_BUILD_TYPE=Release
cmake --build build-wasm --parallel 2
```

Sau khi build, kiểm tra hai artifact trong `web/wasm/` rồi chạy lại toàn bộ test.

# 17. Những phần không nên xóa khi đơn giản hóa

Một số kiểm tra vẫn cần để bảo vệ mô hình:

- `Graph::addNode/addEdge`: ngăn ID không tồn tại, điểm trùng, cạnh tự nối hoặc trọng số không hợp lệ.
- `planar_insert`: cần các kiểm tra hình học để xử lý giao cắt và ngã ba.
- `dijkstra`: kiểm tra đỉnh nguồn tồn tại và bỏ qua trạng thái cũ trong hàng đợi. Khi duyệt,
  hàm tin vào danh sách kề do `Graph` quản lý; không lặp lại kiểm tra từng cạnh vì các hàm
  `Graph` đã giữ quan hệ đỉnh/cạnh nhất quán.
- `placeStationsExact`: cần kiểm tra `k` và đồ thị có nghiệm hữu hạn.
- `validateAccidents`: cần kiểm tra điểm tai nạn, số người và trạng thái phân công.
- `CoreApi`: cần kiểm tra kiểu dữ liệu JSON trước khi chuyển sang kiểu C++.
- `commitDispatch`: kiểm tra chỉ số tai nạn và xe còn khả dụng trước khi cập nhật.

`Graph::checkInvariants()` chỉ được dùng trong các bài test để phát hiện lỗi cấu trúc. Nó không
phải một lớp kiểm tra lặp trong mỗi bước Dijkstra.

# 18. Checklist trước khi nộp

- [ ] `make test` thành công.
- [ ] CMake build và CTest thành công.
- [ ] Tất cả test Node.js thành công.
- [ ] Web mở lên không có tai nạn mẫu.
- [ ] Bản đồ HCMUE có 26 nút và 31 tuyến.
- [ ] Có thể đi hai chiều và rẽ tại mọi nút giao.
- [ ] Số bệnh nhân không vượt tổng số xe.
- [ ] Xe về đúng bệnh viện/trạm gốc trước khi được tính là đã cứu.
- [ ] Không có popup/toast/banner nổi.
- [ ] Giữ attribution OpenStreetMap khi phân phối sơ đồ HCMUE.
- [ ] Nếu build WASM mới, xác nhận `ambulance.js` và `ambulance.wasm` cùng được cập nhật.
