---
title: "Hướng dẫn tự học, đọc hiểu và gõ lại dự án AMBULANCE-SIM LITE"
subtitle: "Đồ án Lý thuyết đồ thị và ứng dụng — C++17 · WebAssembly · JavaScript · Bản cho source FINAL (commit c2e57c0)"
date: "Cập nhật ngày 14/12/2026 — đối chiếu trực tiếp với source trong Đồ_án_cuối_kì_FINAL_FINAL.zip"
lang: vi
toc-title: "Mục lục"
---

<!-- TOC -->
## Mục lục

- [1. Giới thiệu và cách dùng tài liệu](#1-giới-thiệu-và-cách-dùng-tài-liệu)
    - [1.1. Tài liệu này dùng để làm gì?](#11-tài-liệu-này-dùng-để-làm-gì)
    - [1.2. Bản source đang được mô tả](#12-bản-source-đang-được-mô-tả)
    - [1.3. Kiến trúc tổng quan](#13-kiến-trúc-tổng-quan)
    - [1.4. Trạng thái build và kiểm thử đã kiểm chứng](#14-trạng-thái-build-và-kiểm-thử-đã-kiểm-chứng)
    - [1.5. Cách học với tài liệu này](#15-cách-học-với-tài-liệu-này)
    - [1.6. Những điểm bản hướng dẫn v2.9 cũ mô tả sai so với source FINAL](#16-những-điểm-bản-hướng-dẫn-v29-cũ-mô-tả-sai-so-với-source-final)
    - [1.7. Lộ trình tự học](#17-lộ-trình-tự-học)
    - [1.8. Kiến thức cần chuẩn bị](#18-kiến-thức-cần-chuẩn-bị)
- [2. Cơ sở lý thuyết: định nghĩa và công thức dùng trong đồ án](#2-cơ-sở-lý-thuyết-định-nghĩa-và-công-thức-dùng-trong-đồ-án)
    - [2.1. Đồ thị và các khái niệm cơ bản](#21-đồ-thị-và-các-khái-niệm-cơ-bản)
    - [2.2. Hai cách biểu diễn đồ thị trong dự án và vì sao](#22-hai-cách-biểu-diễn-đồ-thị-trong-dự-án-và-vì-sao)
    - [2.3. Đường đi ngắn nhất và thuật toán Dijkstra](#23-đường-đi-ngắn-nhất-và-thuật-toán-dijkstra)
    - [2.4. Độ lệch tâm, tâm đồ thị và bài toán K-Center](#24-độ-lệch-tâm-tâm-đồ-thị-và-bài-toán-k-center)
    - [2.5. Thuật toán tham lam và Greedy Dispatch](#25-thuật-toán-tham-lam-và-greedy-dispatch)
    - [2.6. Hình học vector trong mặt phẳng](#26-hình-học-vector-trong-mặt-phẳng)
    - [2.7. Miền của đồ thị phẳng, diện tích và trọng tâm đa giác](#27-miền-của-đồ-thị-phẳng-diện-tích-và-trọng-tâm-đa-giác)
    - [2.8. Công thức của mô hình giao thông và mô phỏng](#28-công-thức-của-mô-hình-giao-thông-và-mô-phỏng)
    - [2.9. Phép biến đổi camera (thế giới ↔ màn hình)](#29-phép-biến-đổi-camera-thế-giới--màn-hình)
    - [2.10. Bảng tra nhanh: khái niệm → hàm trong source](#210-bảng-tra-nhanh-khái-niệm--hàm-trong-source)
- [3. Đề bài, giả định và quyết định thiết kế](#3-đề-bài-giả-định-và-quyết-định-thiết-kế)
    - [3.1. Bài toán của đồ án](#31-bài-toán-của-đồ-án)
    - [3.2. Giả định giao thông](#32-giả-định-giao-thông)
    - [3.3. Bản đồ HCMUE](#33-bản-đồ-hcmue)
    - [3.4. Loại đường và tốc độ](#34-loại-đường-và-tốc-độ)
    - [3.5. Ranh giới C++ và JavaScript](#35-ranh-giới-c-và-javascript)
    - [3.6. Những gì đồ án KHÔNG làm](#36-những-gì-đồ-án-không-làm)
- [4. Cấu trúc thư mục, cài đặt và biên dịch](#4-cấu-trúc-thư-mục-cài-đặt-và-biên-dịch)
    - [4.1. Cây thư mục thực tế](#41-cây-thư-mục-thực-tế)
    - [4.2. Thứ tự phụ thuộc giữa các module C++](#42-thứ-tự-phụ-thuộc-giữa-các-module-c)
    - [4.3. Cài đặt trên Ubuntu](#43-cài-đặt-trên-ubuntu)
    - [4.4. Build bằng CMake](#44-build-bằng-cmake)
    - [4.5. Build bằng Makefile](#45-build-bằng-makefile)
    - [4.6. Chạy CLI](#46-chạy-cli)
    - [4.7. Chạy test JavaScript](#47-chạy-test-javascript)
    - [4.8. Chạy Web](#48-chạy-web)
    - [4.9. Quy trình mỗi khi sửa code](#49-quy-trình-mỗi-khi-sửa-code)
- [5. Chuẩn code của dự án](#5-chuẩn-code-của-dự-án)
    - [5.1. Phong cách C++ (lấy geometry.cpp làm mẫu)](#51-phong-cách-c-lấy-geometrycpp-làm-mẫu)
    - [5.2. Quy ước đặt tên](#52-quy-ước-đặt-tên)
    - [5.3. .hpp và .cpp](#53-hpp-và-cpp)
    - [5.4. Phong cách JavaScript](#54-phong-cách-javascript)
- [6. Mô hình dữ liệu](#6-mô-hình-dữ-liệu)
    - [6.1. Dinh (graph.hpp)](#61-dinh-graphhpp)
    - [6.2. Canh (graph.hpp)](#62-canh-graphhpp)
    - [6.3. Bên trong DoThi](#63-bên-trong-dothi)
    - [6.4. Tram và quanLyTram (stations.hpp)](#64-tram-và-quanlytram-stationshpp)
    - [6.5. TaiNan (dispatch.hpp)](#65-tainan-dispatchhpp)
    - [6.6. Hai hệ ID ở ranh giới CoreApi](#66-hai-hệ-id-ở-ranh-giới-coreapi)
- [7. Phần A — Gõ lại lõi C++ từng bước](#7-phần-a--gõ-lại-lõi-c-từng-bước)
    - [Bước 1. road_type — loại đường, đơn vị, thời gian](#bước-1-road_type--loại-đường-đơn-vị-thời-gian)
    - [Bước 2. geometry — điểm, khoảng cách, so trùng](#bước-2-geometry--điểm-khoảng-cách-so-trùng)
    - [Bước 3. graph — đồ thị bằng ma trận trọng số](#bước-3-graph--đồ-thị-bằng-ma-trận-trọng-số)
    - [Bước 4. shortest_path — Dijkstra, truy vết, ma trận mọi cặp](#bước-4-shortest_path--dijkstra-truy-vết-ma-trận-mọi-cặp)
    - [Bước 5. station_placement — K-Center Exact](#bước-5-station_placement--k-center-exact)
    - [Bước 6. stations — quản lý trạm và xe](#bước-6-stations--quản-lý-trạm-và-xe)
    - [Bước 7. dispatch — Greedy Dispatch một lượt](#bước-7-dispatch--greedy-dispatch-một-lượt)
    - [Bước 8. CoreApi, JSON, CLI và bindings](#bước-8-coreapi-json-cli-và-bindings)
- [8. Phần B — Gõ lại phần Web từng bước](#8-phần-b--gõ-lại-phần-web-từng-bước)
    - [Bước 9. geometry.js — hình học 2D của Web](#bước-9-geometryjs--hình-học-2d-của-web)
    - [Bước 10. planar_insert.js — đồ thị phẳng chỉnh sửa được](#bước-10-planar_insertjs--đồ-thị-phẳng-chỉnh-sửa-được)
    - [Bước 11. planar_faces.js — tìm ô phố (miền khép kín)](#bước-11-planar_facesjs--tìm-ô-phố-miền-khép-kín)
    - [Bước 12. Adapter WASM — ambulance_wasm.js](#bước-12-adapter-wasm--ambulance_wasmjs)
    - [Bước 13. dispatch.js — đội xe và hoạt ảnh](#bước-13-dispatchjs--đội-xe-và-hoạt-ảnh)
    - [Bước 14. state.js — trạng thái ứng dụng](#bước-14-statejs--trạng-thái-ứng-dụng)
    - [Bước 15. camera.js và renderer.js](#bước-15-camerajs-và-rendererjs)
    - [Bước 16. main.js, toolbar, panel và index.html](#bước-16-mainjs-toolbar-panel-và-indexhtml)
- [9. Build WebAssembly và triển khai](#9-build-webassembly-và-triển-khai)
    - [9.1. WebAssembly trong dự án](#91-webassembly-trong-dự-án)
    - [9.2. Cấu hình CMake cho Emscripten](#92-cấu-hình-cmake-cho-emscripten)
    - [9.3. Lệnh build](#93-lệnh-build)
    - [9.4. Native build khác WASM build](#94-native-build-khác-wasm-build)
    - [9.5. Triển khai Web tĩnh](#95-triển-khai-web-tĩnh)
- [10. Những đoạn code khó và cách giải thích khi vấn đáp](#10-những-đoạn-code-khó-và-cách-giải-thích-khi-vấn-đáp)
    - [10.1. Vì sao Dijkstra dùng hai vòng for mà không dùng priority_queue?](#101-vì-sao-dijkstra-dùng-hai-vòng-for-mà-không-dùng-priority_queue)
    - [10.2. Vì sao dist/dinhCha đánh chỉ số trực tiếp bằng ID?](#102-vì-sao-distdinhcha-đánh-chỉ-số-trực-tiếp-bằng-id)
    - [10.3. Vì sao lưu đỉnh cha mà không lưu cạnh cha?](#103-vì-sao-lưu-đỉnh-cha-mà-không-lưu-cạnh-cha)
    - [10.4. Vì sao truy vết đi từ đích về nguồn rồi mới đảo?](#104-vì-sao-truy-vết-đi-từ-đích-về-nguồn-rồi-mới-đảo)
    - [10.5. dijkstraTatCaCapDinh có phải Floyd–Warshall không?](#105-dijkstratatcacapdinh-có-phải-floydwarshall-không)
    - [10.6. K-Center Exact bằng quay lui](#106-k-center-exact-bằng-quay-lui)
    - [10.7. Vì sao Greedy không tối ưu toàn cục?](#107-vì-sao-greedy-không-tối-ưu-toàn-cục)
    - [10.8. Vì sao Dijkstra trong điều phối chạy từ hiện trường?](#108-vì-sao-dijkstra-trong-điều-phối-chạy-từ-hiện-trường)
    - [10.9. Vì sao tách keHoachDieuPhoi và xacNhanDieuPhoi?](#109-vì-sao-tách-kehoachdieuphoi-và-xacnhandieuphoi)
    - [10.10. Vì sao tai nạn giữa đường cần đỉnh ảo?](#1010-vì-sao-tai-nạn-giữa-đường-cần-đỉnh-ảo)
    - [10.11. Vì sao HCMUE cần 16 nút giao?](#1011-vì-sao-hcmue-cần-16-nút-giao)
    - [10.12. Vì sao có hai cách chia cạnh trong JS?](#1012-vì-sao-có-hai-cách-chia-cạnh-trong-js)
    - [10.13. Vì sao kiểm tra dữ liệu ở CoreApi mà không kiểm tra trong vòng lặp Dijkstra?](#1013-vì-sao-kiểm-tra-dữ-liệu-ở-coreapi-mà-không-kiểm-tra-trong-vòng-lặp-dijkstra)
    - [10.14. Luồng từ click đến xe chạy](#1014-luồng-từ-click-đến-xe-chạy)
- [11. Bộ test và cách tự viết test](#11-bộ-test-và-cách-tự-viết-test)
    - [11.1. Test C++ (43 test case, 17.037 phép kiểm tra)](#111-test-c-43-test-case-17037-phép-kiểm-tra)
    - [11.2. Test Node.js (9 file)](#112-test-nodejs-9-file)
    - [11.3. Tự viết một test C++ mới](#113-tự-viết-một-test-c-mới)
    - [11.4. Kiểm thử tay](#114-kiểm-thử-tay)
- [12. Lỗi phát hiện khi rà soát source FINAL (và cách sửa)](#12-lỗi-phát-hiện-khi-rà-soát-source-final-và-cách-sửa)
- [13. Lỗi thường gặp khi tự gõ lại và cách sửa](#13-lỗi-thường-gặp-khi-tự-gõ-lại-và-cách-sửa)
- [14. Giả định và giới hạn phải trình bày trung thực](#14-giả-định-và-giới-hạn-phải-trình-bày-trung-thực)
- [15. Câu hỏi vấn đáp và gợi ý trả lời](#15-câu-hỏi-vấn-đáp-và-gợi-ý-trả-lời)
- [Phụ lục A. Chạy trên Windows](#phụ-lục-a-chạy-trên-windows)
- [Phụ lục B. Bảng đổi tên: hướng dẫn v2.9 cũ → source FINAL](#phụ-lục-b-bảng-đổi-tên-hướng-dẫn-v29-cũ--source-final)
- [Phụ lục C. Checklist trước khi nộp và kịch bản demo](#phụ-lục-c-checklist-trước-khi-nộp-và-kịch-bản-demo)
    - [C.1. Mã nguồn](#c1-mã-nguồn)
    - [C.2. Thuật toán (tự kiểm tra bằng cách giải thích to thành tiếng)](#c2-thuật-toán-tự-kiểm-tra-bằng-cách-giải-thích-to-thành-tiếng)
    - [C.3. Kịch bản demo 5 phút](#c3-kịch-bản-demo-5-phút)
    - [C.4. Câu kết khi bảo vệ](#c4-câu-kết-khi-bảo-vệ)

<!-- /TOC -->

# 1. Giới thiệu và cách dùng tài liệu

## 1.1. Tài liệu này dùng để làm gì?

Tài liệu giúp bạn làm được bốn việc với dự án **AMBULANCE-SIM LITE**:

1. **Đọc hiểu**: biết mỗi file làm gì, dữ liệu đi qua nó ra sao, vì sao code được viết như vậy.
2. **Gõ lại**: tự viết lại từng module theo đúng thứ tự phụ thuộc, build và chạy test ngay sau mỗi bước.
3. **Giải thích**: nắm lý thuyết đồ thị và hình học đứng sau code (định nghĩa, công thức, chứng minh ý tưởng) để trả lời vấn đáp.
4. **Bảo vệ trung thực**: biết rõ dự án *làm* gì và *không làm* gì, kể cả các lỗi đã phát hiện khi rà soát.

Tài liệu giữ khung của bản hướng dẫn v2.9 cũ (giới thiệu → đề bài → build → chuẩn code → mô hình dữ liệu → gõ lại C++ → gõ lại Web → code khó → test → lỗi → vấn đáp → checklist). Điểm khác là **mọi đoạn code, tên hàm, khóa JSON và số liệu đều được đối chiếu lại với source FINAL**, và có thêm một chương lớn về **định nghĩa và công thức** (Chương 2).

> **Vì sao cần bản mới?** Source FINAL đã được rút gọn và Việt hóa sau bản v2.9. Bản hướng dẫn cũ vẫn còn nhiều đoạn mô tả kiến trúc cũ: danh sách kề `map/set` trong C++, `priority_queue`, `IDLE/EN_ROUTE`, `initAmbulanceCore`, khóa JSON `maDinhTramId`, `thieuXe`... Nếu bạn gõ theo bản cũ, code sẽ **không khớp** với source đang build được. Mục 1.6 liệt kê các điểm đã sửa; Phụ lục B có bảng đổi tên đầy đủ.

## 1.2. Bản source đang được mô tả

| Hạng mục | Trạng thái trong source FINAL |
|---|---|
| Commit cuối | `c2e57c0` (14/12/2026), nhánh có 18 commit, bắt đầu từ `59461b3 first commit` |
| Ngôn ngữ lõi | C++17, build với `-Wall -Wextra -Wpedantic -Wshadow -Werror` |
| Thư viện ngoài | `nlohmann/json` ≥ 3.9.0 (dùng `nlohmann::ordered_json`) |
| Biểu diễn đồ thị C++ | `vector<Dinh>`, `vector<Canh>` và **ma trận trọng số** `vector<vector<double>>` đối xứng |
| Biểu diễn đồ thị JS | `DoThiPhang`: `Map` đỉnh, `Map` cạnh, **danh sách kề** `Map<maDinh, Set<maCanh>>` |
| Đơn vị trọng số | Phút (`thoiGianPhut` trong C++, `timeMin` trong JSON/JS) |
| Vô cùng | `const double THOI_GIAN_VO_CUNG = 1e15;` khai báo trong **`graph.hpp`** |
| Tìm đường | Dijkstra $O(V^2)$ trên ma trận (hai vòng `for`), không dùng `priority_queue` |
| Ma trận mọi cặp | `dijkstraTatCaCapDinh()`: chạy Dijkstra từ từng đỉnh (không phải Floyd–Warshall) |
| Đặt trạm | K-Center Exact: vét cạn tổ hợp bằng đệ quy quay lui |
| Điều phối | Greedy Dispatch một lượt: sắp xếp cặp (trạm, tai nạn) theo thời gian tăng dần |
| Xe | 1–2 xe/trạm (mặc định 2); mỗi xe nhận 1 bệnh nhân/lượt |
| Ghi nhận cứu | Khi xe **tới hiện trường**; xe chỉ sẵn sàng lại khi **về trạm gốc** |
| Mạng HCMUE | 26 đỉnh (10 mốc `HCMUE-01…10` + 16 giao lộ `HCMUE-J01…J16`), 31 cạnh, 278 điểm polyline |
| Loại đường HCMUE | 25 cạnh `main`, 6 cạnh `local`; tổng chiều dài 5,47 km |
| Lúc mở Web | Nạp bản đồ mẫu, rồi nạp HCMUE và tự đặt 2 trạm bằng K-Center (2 xe/trạm); chưa có tai nạn |
| Thuật toán trong Web | Chỉ chạy bằng C++ qua WASM; JS **không** có bản dự phòng (fallback) |

## 1.3. Kiến trúc tổng quan

Dự án có ba tầng:

1. **Lõi thuật toán C++17** (`include/`, `src/`): `DoThi`, Dijkstra, K-Center Exact, `quanLyTram`, Greedy Dispatch.
2. **Lớp giao tiếp** (`CoreApi`, `bindings/wasm_bindings.cpp`, `web/js/adapters/ambulance_wasm.js`): nhận/trả **chuỗi JSON**, đổi ID dữ liệu ↔ ID nội bộ.
3. **Ứng dụng Web** (`web/js/...`): trạng thái, chỉnh sửa đồ thị phẳng, tai nạn giữa đường, hoạt ảnh xe, Canvas, UI.

```text
Người dùng thao tác (chuột, nút bấm)
        |
        v
main.js (UngDungMoPhongCapCuu) ── ToolbarUI / BangDieuKhien
        |
        v
TrangThaiUngDung (state.js) ── DoThiPhang (planar_insert.js)
        |                        └─ doThiDieuPhoi: bản sao có đỉnh ảo ACC-*
        v
ambulance_wasm.js  ── chuỗi JSON ──>  CoreApi (C++/WASM)
                                        ├─ DoThi (ma trận trọng số)
                                        ├─ dijkstra / dijkstraTatCaCapDinh
                                        ├─ tinhViTriDatTramChinhXac (K-Center)
                                        └─ keHoachDieuPhoi (Greedy)
        <── chuỗi JSON kết quả ──
        |
        v
taoDuongDiDeVe(): ID cạnh → legs + geometry để vẽ
        |
        v
dispatch.js: nội suy vị trí xe theo thời gian ── renderer.js vẽ Canvas
```

Nguyên tắc vàng: **C++ quyết định, JS trình bày**. JS không tự tính Dijkstra/K-Center/Greedy. JS chỉ biến danh sách ID mà C++ trả về thành hình vẽ và hoạt ảnh.

## 1.4. Trạng thái build và kiểm thử đã kiểm chứng

Các số liệu dưới đây được chạy lại trên Ubuntu 24.04, g++ 13.3, CMake, Node.js 22 và `nlohmann/json` 3.11.3, với đúng source trong file ZIP:

| Hạng mục | Kết quả |
|---|---|
| CMake build (`-Werror`) | Sạch, không cảnh báo |
| CTest | 4/4 chương trình test đạt |
| `test_phase1_graph` | 11/11 test case, 66 phép kiểm tra |
| `test_phase3_paths_stations` | 9/9 test case, 16.844 phép kiểm tra |
| `test_phase4_dispatch` | 5/5 test case, 34 phép kiểm tra |
| `test_core_api` | 18/18 test case, 93 phép kiểm tra |
| **Tổng C++** | **43 test case, 17.037 phép kiểm tra** |
| `make test` | Đạt (`==> TẤT CẢ TEST PASS`) |
| Test Node.js (`tests/*.mjs`) | **9/9 đạt**; 3 test (`test_random_accidents`, `test_randomize_accidents_race`, `test_demo_accident_lock`) nạp **file WASM thật** trong `web/wasm/` |
| WASM | `web/wasm/ambulance.{js,wasm}` được cập nhật trong commit cuối `c2e57c0`; tương thích hợp đồng JSON hiện tại (3 test Node dùng WASM thật đều đạt). Môi trường kiểm tra không có Emscripten nên **chưa build lại** WASM từ source |
| Web thật (Chrome headless) | Nạp HCMUE + K-Center thành công; **phát hiện lỗi nối UI** sau đợt Việt hóa (xem Chương 12) |

> **Lưu ý trung thực:** bản hướng dẫn v2.9 cũ ghi "5 bộ test C++, 42 test case, 17.014 phép kiểm tra" và "8 bài test Node.js". Số liệu đó **đã cũ**. Khi nộp, hãy chạy lại test trên máy bạn và ghi đúng kết quả thật.

## 1.5. Cách học với tài liệu này

Đừng đọc hết rồi mới mở VS Code. Hãy dùng vòng lặp sau cho **từng bước**:

1. Đọc phần lý thuyết liên quan ở Chương 2 (mỗi bước đều ghi "Lý thuyết: mục 2.x").
2. Đọc phần giải thích code của bước đó.
3. Mở source gốc ở một cửa sổ VS Code để tham khảo.
4. **Tự gõ lại** vào một project thực hành riêng (không sửa source gốc).
5. Build ngay và chạy đúng **checkpoint** cuối bước.
6. Làm bài tập tự kiểm tra. Khi sai, so sánh với source và đọc Chương 13.

> **Mẹo:** dân CP thường muốn gõ nhanh cả file rồi mới compile. Với `-Werror`, cách đó dễ sinh ra 30 lỗi dồn một lúc. Ở đây hãy gõ ít, compile thường xuyên.

## 1.6. Những điểm bản hướng dẫn v2.9 cũ mô tả sai so với source FINAL

| Bản cũ viết | Source FINAL thực tế |
|---|---|
| `THOI_GIAN_VO_CUNG` khai báo trong `shortest_path.hpp` | Khai báo trong `graph.hpp` (để `DoThi` dùng cho ma trận) |
| `CayDuongDiNganNhat` dùng `map<int,double> dist` | `vector<double> dist`, `vector<int> dinhCha`, chỉ số = ID nội bộ |
| Dijkstra duyệt `layDanhSachCanhLienKe()` và `canh.layDinhConLai()` | Không còn hai hàm này; Dijkstra quét mọi đỉnh và đọc `layTrongSo(u, v)` từ ma trận |
| `DoThi` dùng `map<int,Dinh>` và `map<int,set<int>> danhSachKe_` | `vector<Dinh>`, `vector<Canh>`, `vector<vector<double>> maTranTrongSo_` |
| Xóa đỉnh/cạnh bằng `erase` | Đánh dấu `dangHoatDong = false`, **không** xóa vật lý, ID không bị dồn |
| `KeHoachDieuPhoi` có `danhSachKetQuaTaiNan`, `totalTimeMin` | Có `danhSachLoTrinh`, `thieuXe`, `tongSoBenhNhan`, `tongSoXeDuocDieuPhoi`, `tongThoiGianPhut`, `thoiGianLonNhatPhut`, `canhBao` |
| `LoTrinhXe` có `KetQuaDuongDi path` | Có `maXe`, `maDinhTram`, `soThuTuTram`, `chiSoXe`, `maDinhTaiNan`, `chiSoTaiNan`, `duongDi` |
| Khóa JSON dispatch: `maDinhTramId`, `thieuXe`, `tongSoBenhNhan`... | `stationNodeId`, `accidentNodeId`, `shortage`, `totalVictims`, `totalDispatched`, `totalTimeMin`, `maxTimeMin`, `warnings` |
| Trạng thái xe `IDLE/EN_ROUTE/ON_SCENE/RETURNING` | `sanSang / dangDenHienTruong / taiHienTruong / dangQuayVe` |
| `tickSingleShotFrame`, `reverseRoute`, `applyDispatchPlan` | `capNhatKhungMoPhongMotLuot`, `daoNguocLoTrinh`, `apDungKeHoachDieuPhoi` |
| `initAmbulanceCore`, `ensureGraphLoaded`, `buildRenderablePath` | `khoiTaoLoiCuuThuong`, `damBaoDoThiDaNap`, `taoDuongDiDeVe` |
| Vấn đáp: "Dijkstra dùng priority queue" | Sai với source: dùng vòng `for` tìm min, $O(V^2)$ |
| Vấn đáp: "`dinhCha` lưu cạnh dẫn tới node" | Sai: `dinhCha[v]` lưu **đỉnh** đứng trước `v`; cạnh được tìm lại bằng `timCanh()` |
| 5 bộ test C++, 42 case, 17.014 kiểm tra; 8 test Node | 4 bộ test C++, 43 case, 17.037 kiểm tra; 9 test Node |

## 1.7. Lộ trình tự học

| Buổi | Nội dung | File | Xong khi |
|---|---|---|---|
| 1 | Chương 2: định nghĩa đồ thị, ma trận trọng số, Dijkstra, K-Center, hình học | — | Làm được ví dụ tay ở 2.3.6 và 2.4.5 |
| 2 | Bước 1–2: loại đường, hình học C++ | `road_type.*`, `geometry.*` | Compile được thư viện nhỏ |
| 3 | Bước 3: `DoThi` ma trận trọng số | `graph.*` | `test_phase1_graph` PASS |
| 4 | Bước 4: Dijkstra, truy vết, ma trận mọi cặp | `shortest_path.*` | Phần Dijkstra của `test_phase3` PASS |
| 5 | Bước 5–6: K-Center Exact, quản lý trạm | `station_placement.*`, `stations.*` | `test_phase3_paths_stations` PASS |
| 6 | Bước 7: Greedy Dispatch | `dispatch.*` | `test_phase4_dispatch` PASS |
| 7 | Bước 8: JSON, `CoreApi`, CLI, bindings | `core_api.*`, `apps/`, `bindings/` | 4/4 CTest PASS, `make demo` chạy |
| 8 | Bước 9–10: hình học JS, đồ thị phẳng | `geometry.js`, `planar_insert.js`, `planar_faces.js` | `test_planar_insert.mjs` PASS |
| 9 | Bước 11–12: adapter WASM, mô hình đội xe | `ambulance_wasm.js`, `dispatch.js` | `test_vehicle_return.mjs` PASS |
| 10 | Bước 13–14: trạng thái ứng dụng | `state.js` | Các test `accident*`, `hcmue` PASS |
| 11 | Bước 15–16: camera, renderer, main, UI | `canvas/`, `ui/`, `main.js` | 9/9 test Node + chạy Web thật |
| 12 | Chương 9–15: WASM, code khó, lỗi, vấn đáp | — | Trả lời được 30 câu hỏi vấn đáp |

## 1.8. Kiến thức cần chuẩn bị

**C++:** biến, kiểu `int`/`double`/`bool`/`string`, hàm, tham chiếu `&`, `const`, `struct`, `class`, `enum class`, `vector`, `vector<vector<...>>`, `map` (chỉ ở `CoreApi`), `sort` với hàm so sánh, đệ quy. **Không cần** `priority_queue`, template nâng cao hay iterator nâng cao.

**JavaScript:** `const`/`let`, arrow function, object/array, `Map`, `Set`, `class`, `import`/`export` (ES module), `Promise`, `async`/`await`, spread `...`, optional chaining `?.`, DOM event, Canvas 2D cơ bản.

**Toán/đồ thị:** đồ thị vô hướng có trọng số, bậc, đường đi, liên thông, ma trận trọng số, đường đi ngắn nhất, tâm đồ thị, tổ hợp $C(n,k)$, vector 2D, tích vô hướng, tích có hướng (Chương 2 trình bày lại đầy đủ).

**Công cụ (Ubuntu):** `g++`, `cmake`, `make`, `node`, `python3` (để chạy web server tĩnh), VS Code, `git`. Emscripten chỉ cần khi build lại WASM.


# 2. Cơ sở lý thuyết: định nghĩa và công thức dùng trong đồ án

Chương này gom **mọi khái niệm và công thức** mà source thực sự dùng. Mỗi mục đều ghi rõ *"Trong code"*, tức là hàm hoặc biến nào hiện thực khái niệm đó. Phần đồ thị đánh số theo kiểu **ĐN 1, ĐN 2…** giống mẫu báo cáo của môn học, để bạn có thể chép gần như nguyên văn vào Chương 1 của báo cáo.

Ký hiệu chung: $G = (V, E)$ là đồ thị, $n = |V|$, $m = |E|$, $w(e)$ là trọng số cạnh $e$, $d(u,v)$ là khoảng cách ngắn nhất. Trong đồ án, **trọng số luôn là thời gian đi tính bằng phút**.

## 2.1. Đồ thị và các khái niệm cơ bản

**ĐN 1 (đồ thị vô hướng).** Đồ thị vô hướng $G = (V, E)$ gồm tập đỉnh $V \neq \emptyset$ và tập cạnh $E$, mỗi cạnh là một cặp **không sắp thứ tự** $\{u, v\}$ của hai đỉnh. Ta viết cạnh là $uv$ và nói cạnh $uv$ *nối* $u$ với $v$.

- **Đơn đồ thị:** không có khuyên (cạnh $uu$) và không có hai cạnh song song nối cùng một cặp đỉnh.
- *Trong code:* `DoThi::themCanh()` trả `false` nếu `dinhDau == dinhCuoi` (chặn khuyên) hoặc `timCanh(dinhDau, dinhCuoi) != -1` (chặn cạnh song song). Vậy **mạng đường của đồ án là đơn đồ thị vô hướng**. JS `DoThiPhang.themCanh()` cũng ném lỗi trong hai trường hợp này.
- *Ý nghĩa mô hình:* đỉnh là giao lộ hoặc điểm mốc, cạnh là một đoạn đường **đi được hai chiều**.

**ĐN 2 (kề, liên thuộc).** Nếu $uv \in E$ thì $u$ và $v$ **kề** nhau, còn cạnh $uv$ **liên thuộc** với $u$ và $v$.

- *Trong code C++:* $u$ kề $v$ ⇔ `layTrongSo(u, v) < THOI_GIAN_VO_CUNG` với $u \ne v$.
- *Trong code JS:* các cạnh liên thuộc với $v$ là `danhSachKe.get(v)` (một `Set` ID cạnh).

**ĐN 3 (bậc).** Bậc của đỉnh $v$, ký hiệu $\deg(v)$, là số cạnh liên thuộc với $v$.

**Định lý (bổ đề bắt tay).** Với mọi đồ thị vô hướng:
$$\sum_{v \in V} \deg(v) = 2|E|.$$
*Chứng minh:* mỗi cạnh $uv$ được đếm đúng hai lần, một lần ở $\deg(u)$ và một lần ở $\deg(v)$. $\square$

*Hệ quả:* số đỉnh bậc lẻ luôn là số chẵn.

- *Kiểm chứng trên HCMUE:* tổng bậc $= 62 = 2 \times 31$. Phân bố bậc: 7 đỉnh bậc 1, 3 đỉnh bậc 2, 15 đỉnh bậc 3, 1 đỉnh bậc 4. Có 22 đỉnh bậc lẻ, là số chẵn đúng như hệ quả.
- *Trong code JS:* `DoThiPhang.bacDinh(maDinh)` trả `danhSachKe.get(maDinh).size`. File JSON HCMUE còn lưu sẵn trường `degree` cho mỗi đỉnh.

**ĐN 4 (đỉnh cô lập, đỉnh treo).** Đỉnh bậc 0 là đỉnh cô lập, đỉnh bậc 1 là đỉnh treo.

- HCMUE có **7 đỉnh treo**, thường là đầu đường cụt hoặc chỗ tuyến đường đi ra khỏi vùng sơ đồ.

**ĐN 5 (đồ thị con, phép chia cạnh).** $G' = (V', E')$ là đồ thị con của $G$ nếu $V' \subseteq V$ và $E' \subseteq E$. **Phép chia cạnh** (subdivision) thay cạnh $uv$ bằng đỉnh mới $x$ cùng hai cạnh $ux$ và $xv$.

- *Trong code:* `doThiDieuPhoi` (đồ thị điều phối) **không** phải đồ thị con. Nó là đồ thị thu được từ $G$ bằng **phép chia cạnh** tại vị trí tai nạn (`tachCanhTheoTiLe`), đỉnh mới mang nhãn `ACC-1`, `ACC-2`...
- *Tính chất quan trọng:* nếu chia trọng số theo tỉ lệ, $w(ux) + w(xv) = w(uv)$, thì **khoảng cách giữa các đỉnh cũ không đổi** (mọi đường đi cũ qua $uv$ giờ đi qua $u \to x \to v$ với cùng tổng thời gian). Vì vậy dùng đồ thị phụ không làm sai Dijkstra trên mạng gốc.

**ĐN 6 (đường đi, chu trình).** Đường đi độ dài $k$ từ $u$ đến $v$ là dãy $v_0 e_1 v_1 e_2 \ldots e_k v_k$ với $v_0 = u$, $v_k = v$ và $e_i = v_{i-1}v_i \in E$. Chu trình là đường đi có $v_0 = v_k$ và $k \ge 3$ (với đơn đồ thị). Đường đi **sơ cấp** không lặp đỉnh.

- *Trong code:* `KetQuaDuongDi` lưu đúng dãy này: `danhSachDinh` $= [v_0, \ldots, v_k]$ và `danhSachCanh` $= [e_1, \ldots, e_k]$, nên luôn có `danhSachDinh.size() == danhSachCanh.size() + 1`.

**ĐN 7 (liên thông).** Định nghĩa quan hệ $u \sim v$ ⇔ $u = v$ hoặc có đường đi từ $u$ đến $v$. Đây là quan hệ tương đương; mỗi lớp tương đương là một **thành phần liên thông**. $G$ liên thông nếu chỉ có một thành phần.

- *Kiểm chứng:* mạng HCMUE **liên thông** (một thành phần gồm 26 đỉnh).
- *Trong code:* trên đồ thị không liên thông, Dijkstra để `dist = THOI_GIAN_VO_CUNG` cho đỉnh không tới được. `CoreApi` xuất `null` trong ma trận, và K-Center trả `false` nếu không có nghiệm hữu hạn (test `place_stations_exact_rejects_disconnected_graph`). Ở Web, `capNhatKhaNangKetNoi()` dùng ma trận C++ để biết đỉnh nào tới được từ ít nhất một trạm.

**ĐN 8 (đồ thị có trọng số, khoảng cách).** $G$ có trọng số nếu mỗi cạnh $e$ được gán số thực $w(e)$. Độ dài (có trọng số) của đường đi $P$ là $w(P) = \sum_{e \in P} w(e)$. **Khoảng cách**
$$d(u,v) = \min\{\, w(P) : P \text{ là đường đi từ } u \text{ đến } v \,\},$$
quy ước $d(u,v) = \infty$ nếu không có đường đi.

Với trọng số dương trên đồ thị vô hướng, $d$ là một **metric**:

1. $d(u,u) = 0$ và $d(u,v) > 0$ khi $u \ne v$;
2. đối xứng: $d(u,v) = d(v,u)$, vì đi ngược cùng đường được cùng tổng thời gian;
3. bất đẳng thức tam giác: $d(u,x) \le d(u,v) + d(v,x)$.

- *Trong code:* $w(uv)$ = `Canh::thoiGianPhut` (phút, luôn $> 0$, được `kiemTraBatBien()` kiểm tra), và $\infty$ = `THOI_GIAN_VO_CUNG = 1e15`.
- Tính đối xứng của $d$ là lý do code được phép **chạy Dijkstra từ hiện trường** rồi đảo đường để có tuyến trạm → hiện trường (mục 2.5.3), và là lý do **ma trận mọi cặp đối xứng** (test `stress_all_pairs_dijkstra_matrix_is_symmetric`).

**ĐN 9 (cây, cây đường đi ngắn nhất).** Cây là đồ thị liên thông không có chu trình; cây $n$ đỉnh có đúng $n-1$ cạnh. **Cây đường đi ngắn nhất** gốc $s$ là cây con của $G$ chứa các đỉnh tới được từ $s$, trong đó đường đi duy nhất từ $s$ tới $v$ trên cây là một đường đi ngắn nhất trong $G$.

- *Trong code:* struct `CayDuongDiNganNhat` lưu cây này dưới dạng **mảng cha**: `dinhCha[v]` là đỉnh đứng ngay trước $v$, còn gốc có `dinhCha[s] = -1`. Mảng cha biểu diễn được cây vì mỗi đỉnh (trừ gốc) có đúng một cha.

**ĐN 10 (đồ thị phẳng, miền).** Đồ thị phẳng là đồ thị vẽ được trên mặt phẳng sao cho các cạnh chỉ gặp nhau tại đỉnh (một **phép nhúng phẳng**). Các vùng liên thông của mặt phẳng sau khi bỏ hình vẽ đi gọi là **miền** (face), gồm cả một miền ngoài vô hạn.

**Định lý (công thức Euler).** Với đồ thị phẳng liên thông: $\;|V| - |E| + F = 2$, trong đó $F$ là số miền.

- *Kiểm chứng trên HCMUE:* các polyline của 31 cạnh **không cắt nhau** ở ngoài đỉnh (đã kiểm tra 0 giao cắt), và đồ thị liên thông. Suy ra $F = 2 - 26 + 31 = 7$: **6 miền hữu hạn** (6 "ô phố") và 1 miền ngoài. Con số $|E| - |V| + 1 = 6$ cũng chính là **số chu trình độc lập** của đồ thị.
- *Trong code:* `chenDuongPhang()` giữ cho bản đồ mẫu luôn là phép nhúng phẳng bằng cách biến mọi giao điểm thành đỉnh. `trichXuatMatKhep()` (`planar_faces.js`) tìm các miền hữu hạn để tô màu ô phố (mục 2.7).
- *Lưu ý khi bảo vệ:* đồ án dùng **công thức Euler cho đồ thị phẳng**, không cài **đường đi/chu trình Euler**. Đây là hai khái niệm khác nhau.

**ĐN 11 (ma trận kề, ma trận trọng số).** Đánh số đỉnh $0..N-1$. Ma trận trọng số $W$ có kích thước $N \times N$:
$$W[u][v] = \begin{cases} 0 & u = v \\ w(uv) & uv \in E \\ \infty & \text{ngược lại.} \end{cases}$$
Đồ thị vô hướng thì $W$ **đối xứng**: $W[u][v] = W[v][u]$.

- *Trong code:* `DoThi::maTranTrongSo_`. Thêm cạnh ghi **cả hai ô** `[u][v]` và `[v][u]`. Xóa cạnh trả cả hai ô về `THOI_GIAN_VO_CUNG`. Xóa đỉnh đưa cả hàng và cột về vô cùng, **kể cả đường chéo** (để đánh dấu đỉnh "chết").

**ĐN 12 (danh sách kề).** Với mỗi đỉnh $v$, lưu danh sách các cạnh (hoặc đỉnh) kề với $v$. Bộ nhớ $O(n + m)$.

- *Trong code:* chỉ JS dùng danh sách kề: `DoThiPhang.danhSachKe: Map<maDinh, Set<maCanh>>`.

## 2.2. Hai cách biểu diễn đồ thị trong dự án và vì sao

| Tiêu chí | C++ `DoThi`: ma trận trọng số | JS `DoThiPhang`: danh sách kề |
|---|---|---|
| Bộ nhớ | $O(N^2)$; HCMUE: $26^2 = 676$ ô | $O(n + m)$ |
| Kiểm tra $u$ kề $v$ | $O(1)$: đọc `W[u][v]` | $O(\deg u)$ |
| Duyệt đỉnh kề của $u$ | $O(N)$: quét cả hàng | $O(\deg u)$ |
| Tìm ID cạnh nối $u,v$ | `timCanh()`: $O(m)$, quét danh sách cạnh | `timCanh()`: $O(\deg u)$ |
| Thêm đỉnh | $O(N)$: thêm 1 cột vào mỗi hàng + 1 hàng mới | $O(1)$ |
| Mục đích | Dạy học: gần với bài thực hành `a[u][v]`; Dijkstra $O(V^2)$ đọc ma trận | Chỉnh sửa bản đồ: chia cạnh, gộp giao điểm, undo |

$N$ ở cột C++ là `soChiSoDinh()` = số ID đã cấp, kể cả ID của đỉnh đã xóa (vì ID không bị tái sử dụng). Với mạng nhỏ như HCMUE, ma trận là lựa chọn hợp lý và dễ giải thích. Với mạng hàng chục nghìn đỉnh thì $N^2$ ô sẽ quá lớn.

## 2.3. Đường đi ngắn nhất và thuật toán Dijkstra

### 2.3.1. Bài toán

**Bài toán đường đi ngắn nhất một nguồn (SSSP).** Cho đồ thị có trọng số **không âm** và đỉnh nguồn $s$. Tìm $d(s,v)$ và một đường đi đạt giá trị đó cho mọi $v$.

### 2.3.2. Hai ý tưởng nền tảng

**Nguyên lý tối ưu (cấu trúc con tối ưu).** Nếu $s \to \cdots \to u \to v$ là đường đi ngắn nhất tới $v$, thì đoạn $s \to \cdots \to u$ là đường đi ngắn nhất tới $u$. (Nếu có đường tới $u$ ngắn hơn, ghép thêm cạnh $uv$ sẽ được đường tới $v$ ngắn hơn, mâu thuẫn.) Nhờ nguyên lý này, chỉ cần lưu **một đỉnh cha** cho mỗi đỉnh là dựng lại được cả đường đi.

**Phép nới lỏng (relaxation)** cạnh $uv$:
$$\text{nếu } \operatorname{dist}[u] + w(uv) < \operatorname{dist}[v] \text{ thì } \operatorname{dist}[v] \leftarrow \operatorname{dist}[u] + w(uv),\; \operatorname{cha}[v] \leftarrow u.$$
*Trong code:* `thoiGianMoi = ketQua.dist[dinhNhoNhat] + trongSo; if (thoiGianMoi < ketQua.dist[dinhKe]) {...}`.

### 2.3.3. Mã giả đúng với source

```text
DIJKSTRA(G, s):
  for mọi ID v:  dist[v] = ∞ ; cha[v] = -1 ; daXet[v] = false
  dist[s] = 0
  lặp tối đa n lần:                       // n = số đỉnh đang hoạt động
      u = đỉnh hoạt động, chưa xét, có dist nhỏ nhất (quét tuyến tính)
      nếu không có u (mọi đỉnh còn lại đều ∞): dừng
      daXet[u] = true
      for mọi ID v hoạt động, chưa xét:
          if W[u][v] < ∞ và dist[u] + W[u][v] < dist[v]:
              dist[v] = dist[u] + W[u][v] ; cha[v] = u
```

### 2.3.4. Vì sao Dijkstra đúng (phác thảo chứng minh)

**Bất biến:** khi một đỉnh $u$ được đánh dấu `daXet`, ta có $\operatorname{dist}[u] = d(s,u)$.

*Phác thảo:* giả sử $u$ là đỉnh **đầu tiên** bị đánh dấu với $\operatorname{dist}[u] > d(s,u)$. Xét một đường đi ngắn nhất thật $P$ từ $s$ tới $u$. Gọi $y$ là đỉnh đầu tiên trên $P$ chưa được xét, và $x$ là đỉnh đứng ngay trước $y$ (đã xét, nên $\operatorname{dist}[x] = d(s,x)$). Khi $x$ được xét, cạnh $xy$ đã được nới lỏng, nên $\operatorname{dist}[y] = d(s,y)$. Vì trọng số **không âm**: $d(s,y) \le d(s,u) < \operatorname{dist}[u]$. Vậy $\operatorname{dist}[y] < \operatorname{dist}[u]$, tức thuật toán phải chọn $y$ trước $u$, mâu thuẫn. $\square$

*Vì sao cần trọng số không âm?* Xét $s \to a$ nặng 2, $s \to b$ nặng 3, $b \to a$ nặng $-2$. Dijkstra chốt $a$ với 2, nhưng đường $s \to b \to a$ chỉ tốn 1. Đồ án an toàn vì thời gian luôn $> 0$ (`themCanh`/`themCanhCoThoiGian` từ chối thời gian $\le 0$).

### 2.3.5. Độ phức tạp của phiên bản trong source

Gọi $n$ = số đỉnh hoạt động, $N$ = `soChiSoDinh()` (kể cả ID đã xóa).

- Vòng ngoài chạy tối đa $n$ lần.
- Mỗi lần: quét $N$ ID để tìm min, rồi quét $N$ ID để nới lỏng, mỗi phép `layTrongSo` tốn $O(1)$.
- Tổng: $O(n \cdot N) = O(V^2)$ khi không có đỉnh bị xóa. Bộ nhớ $O(N)$.

So sánh: bản dùng heap tốn $O((V + E)\log V)$, chỉ tốt hơn rõ rệt khi đồ thị lớn và thưa. Với $V = 26$, bản $O(V^2)$ chỉ khoảng vài nghìn phép tính, đủ nhanh và dễ trình bày hơn.

**Quy tắc chọn khi bằng nhau (tie-break):** vì so sánh chặt `ketQua.dist[i] < thoiGianNhoNhat` khi quét `i` tăng dần, trong các đỉnh có cùng `dist` nhỏ nhất, **đỉnh có ID nhỏ nhất** được chọn. Nhờ vậy kết quả luôn xác định (deterministic).

### 2.3.6. Ví dụ chạy tay (đồ thị demo của CLI)

`apps/ambulance_cli.cpp` có sẵn đồ thị 6 đỉnh (ID 0–5, nhãn A–F, trọng số là phút):

```text
 A(0) ──2.0── B(1) ──2.0── C(2)        cạnh 10: A-B  2.0     cạnh 14: A-D  2.0
  │            │            │          cạnh 11: B-C  2.0     cạnh 15: B-E  2.0
 2.0          2.0          2.0         cạnh 12: D-E  2.5     cạnh 16: C-F  2.0
  │            │            │          cạnh 13: E-F  2.5
 D(3) ──2.5── E(4) ──2.5── F(5)
```

Chạy `dijkstra` từ A:

| Lần | Đỉnh được chọn | Nới lỏng thành công | `dist` [A,B,C,D,E,F] sau lần lặp |
|---|---|---|---|
| khởi tạo | — | — | [0, ∞, ∞, ∞, ∞, ∞] |
| 1 | A (0) | B = 2 (cha A), D = 2 (cha A) | [0, 2, ∞, 2, ∞, ∞] |
| 2 | B (2): B và D cùng 2, chọn ID nhỏ hơn | C = 4 (cha B), E = 4 (cha B) | [0, 2, 4, 2, 4, ∞] |
| 3 | D (2) | E: 2 + 2.5 = 4.5 không < 4 | không đổi |
| 4 | C (4): C và E cùng 4, chọn C | F = 6 (cha C) | [0, 2, 4, 2, 4, 6] |
| 5 | E (4) | F: 4 + 2.5 = 6.5 không < 6 | không đổi |
| 6 | F (6) | — | kết thúc |

Kết quả: `dist = [0, 2, 4, 2, 4, 6]`, `dinhCha = [-1, 0, 1, 0, 1, 2]`.

**Truy vết A → F:** F ← C ← B ← A, đảo lại thành A → B → C → F, các cạnh 10, 11, 16, thời gian 6.0 phút, 3.0 km. Lệnh `./build/ambulance_cli --path 0 5` in ra đúng:

```json
{"ok":true,"reachable":true,"source":0,"target":5,"timeMin":6.0,"lengthKm":3.0,"nodes":[0,1,2,5],"edges":[10,11,16]}
```

### 2.3.7. Ma trận khoảng cách mọi cặp

`dijkstraTatCaCapDinh()` chạy Dijkstra từ **mỗi** đỉnh hoạt động: $n$ lần × $O(V^2)$ = $O(V^3)$. Ma trận của đồ thị demo (đơn vị phút, hàng/cột theo thứ tự A–F):

```text
        A    B    C    D    E    F
  A   0.0  2.0  4.0  2.0  4.0  6.0
  B   2.0  0.0  2.0  4.0  2.0  4.0
  C   4.0  2.0  0.0  6.0  4.0  2.0
  D   2.0  4.0  6.0  0.0  2.5  5.0
  E   4.0  2.0  4.0  2.5  0.0  2.5
  F   6.0  4.0  2.0  5.0  2.5  0.0
```

Ma trận đối xứng (ĐN 8) và đường chéo bằng 0. `MaTranKhoangCach::danhSachMaDinh[i]` cho biết hàng/cột $i$ ứng với ID đỉnh nào. **Không** được giả định $i$ = ID, vì khi có đỉnh đã xóa, ma trận chỉ chứa các đỉnh hoạt động.

*Vì sao không dùng Floyd–Warshall?* Floyd cũng tốn $O(V^3)$, nhưng đồ án đã có Dijkstra đúng và đã test. Tái sử dụng nó giúp giảm lượng code phải giải thích. Source **không có** Floyd–Warshall.

## 2.4. Độ lệch tâm, tâm đồ thị và bài toán K-Center

### 2.4.1. Các định nghĩa

**ĐN 13 (độ lệch tâm, bán kính, đường kính, tâm).** Với $G$ liên thông:

- Độ lệch tâm: $e(v) = \max_{u \in V} d(v,u)$, là thời gian để từ $v$ tới được đỉnh **xa nhất**.
- Bán kính: $\operatorname{rad}(G) = \min_{v} e(v)$. Đường kính: $\operatorname{diam}(G) = \max_v e(v)$.
- **Tâm** của $G$ là tập các đỉnh có $e(v) = \operatorname{rad}(G)$.
- Luôn có $\operatorname{rad}(G) \le \operatorname{diam}(G) \le 2\operatorname{rad}(G)$ (theo bất đẳng thức tam giác).

**ĐN 14 (khoảng cách tới một tập).** Với tập trạm $S \subseteq V$: $d(v, S) = \min_{s \in S} d(s, v)$, là thời gian từ $v$ tới **trạm gần nhất**.

**ĐN 15 (bài toán K-Center trên đồ thị).** Cho $k$, tìm $S \subseteq V$ với $|S| = k$ để cực tiểu
$$r(S) = \max_{v \in V} d(v, S) = \max_{v \in V}\; \min_{s \in S}\; d(s,v).$$
Ta tìm $r^*_k = \min_{|S|=k} r(S)$. Đây là mục tiêu **minimax**: làm cho điểm *tệ nhất* (xa trạm nhất) được phục vụ nhanh nhất có thể. Mục tiêu này phù hợp cấp cứu, vì ta quan tâm đến người ở xa nhất chứ không chỉ thời gian trung bình.

**Liên hệ quan trọng:** với $k = 1$, $r(\{s\}) = e(s)$. Vậy **K-Center với $k = 1$ chính là tìm tâm đồ thị**, và $r^*_1 = \operatorname{rad}(G)$.

**Tính đơn điệu:** thêm trạm không bao giờ làm $d(v,S)$ tăng, nên $r^*_1 \ge r^*_2 \ge r^*_3 \ge \cdots$.

### 2.4.2. Thuật toán chính xác: vét cạn tổ hợp

Số tập $S$ cần xét là
$$C(n,k) = \frac{n!}{k!\,(n-k)!}.$$

| $n = 26$ (HCMUE) | $k=1$ | $k=2$ | $k=3$ | $k=5$ | $k=10$ (giới hạn ô nhập UI) |
|---|---|---|---|---|---|
| $C(26,k)$ | 26 | 325 | 2.600 | 65.780 | 5.311.735 |

K-Center tổng quát là bài toán **NP-khó**, nên vét cạn chỉ khả thi với $n$ nhỏ. Đó là lý do đồ án ghi rõ **Exact** và chỉ dùng cho mạng 26 đỉnh.

### 2.4.3. Kỹ thuật tính tăng dần trong code

Thay vì với mỗi tập $S$ lại tính $\min_{s \in S}$ từ đầu, code giữ bảng `thoiGianDenTramGanNhat[t][j]`, là khoảng cách từ đỉnh $j$ tới trạm gần nhất trong **$t$ trạm đầu tiên** đã chọn trên nhánh đệ quy hiện tại:
$$\text{best}[0][j] = \infty, \qquad \text{best}[t+1][j] = \min\big(\text{best}[t][j],\; D[c_{t+1}][j]\big).$$

Mỗi nút của cây đệ quy chỉ tốn $O(n)$. Tổng chi phí là $O\!\left(n \sum_{t=0}^{k} C(n,t)\right)$. Ở lá ($t = k$): $r(S) = \max_j \text{best}[k][j]$.

**Tie-break:** tổ hợp được sinh theo **thứ tự từ điển** (lexicographic), và chỉ cập nhật khi tốt hơn *thực sự*: `thoiGianXaNhatHienTai < thoiGianXaNhatTotNhat - 1e-12`. Vì vậy trong các phương án hòa nhau, **phương án đầu tiên theo thứ tự từ điển** được giữ (test `k_center_exact_tie_break_prefers_smallest_node_ids`).

### 2.4.4. Phân công đỉnh về trạm (vùng phục vụ)

Sau khi có $S^*$, mỗi đỉnh $v$ được gán cho trạm $\arg\min_{s \in S^*} d(s,v)$. Các nhóm đỉnh thu được giống như **"vùng Voronoi trên đồ thị"**. *Trong code:* `KetQuaDatTramChinhXac::danhSachPhanCong` (mỗi đỉnh đúng một `PhanCongTram`). Renderer định vẽ các vùng này bằng `veVungVoronoi()`, nhưng hiện chưa vẽ được do lỗi đổi tên (Chương 12).

### 2.4.5. Ví dụ chạy tay

**Đồ thị demo (6 đỉnh)**, dùng ma trận ở 2.3.7:

- Độ lệch tâm $e = [6, 4, 6, 6, 4, 6]$, nên $\operatorname{rad} = 4$, tâm $= \{B, E\}$, $\operatorname{diam} = 6$.
- $k = 1$: $r^*_1 = 4$, code chọn **B** (ID nhỏ hơn E).
- $k = 2$: có $C(6,2) = 15$ tổ hợp:

| $S$ | $r(S)$ | $S$ | $r(S)$ | $S$ | $r(S)$ |
|---|---|---|---|---|---|
| {A,B} | 4.0 | {B,C} | 4.0 | {C,E} | 4.0 |
| {A,C} | 4.0 | {B,D} | 4.0 | {C,F} | 5.0 |
| {A,D} | 5.0 | **{B,E}** | **2.5** | {D,E} | 4.0 |
| {A,E} | 4.0 | {B,F} | 4.0 | {D,F} | 4.0 |
| **{A,F}** | **2.5** | **{C,D}** | **2.5** | {E,F} | 4.0 |

  Ba tổ hợp cùng đạt $r^* = 2.5$. Code giữ **{A, F}** vì nó xuất hiện đầu tiên theo thứ tự từ điển. CLI in ra `"stationNodeIds":[0,5],"maxTimeMin":2.5`.
- Kiểm tra {A,F}: $d(\cdot, S) = [0, 2, 2, 2, 2.5, 0]$ nên $\max = 2.5$ (đỉnh xa nhất là E).
- $k = 3$: $r^*_3 = 2.0$ với {A,B,C}. Dãy $4 \ge 2.5 \ge 2.0$ minh họa tính đơn điệu.

**Mạng HCMUE (26 đỉnh)**, tính từ ma trận do C++ xuất:

| | Kết quả |
|---|---|
| Bán kính / đường kính | $\operatorname{rad} = 1{,}329$ phút, $\operatorname{diam} = 2{,}601$ phút |
| Tâm ($k = 1$) | HCMUE-J11 (ID 20), $r^*_1 = 1{,}329$ phút |
| $k = 2$ (mặc định khi mở Web) | {HCMUE-06, HCMUE-J07} (ID 5 và 16), $r^*_2 = 0{,}972$ phút |
| $k = 3$ | {HCMUE-09, HCMUE-J04, HCMUE-J11} (ID 8, 13, 20), $r^*_3 = 0{,}714$ phút |

## 2.5. Thuật toán tham lam và Greedy Dispatch

### 2.5.1. Định nghĩa

**Thuật toán tham lam** xây dựng lời giải từng bước, mỗi bước chọn phương án **tốt nhất tại thời điểm đó** theo một tiêu chí cục bộ, và **không quay lại** sửa lựa chọn cũ. Tham lam chạy nhanh và dễ giải thích, nhưng nhìn chung **không bảo đảm tối ưu toàn cục**.

### 2.5.2. Mô hình điều phối

- Tập trạm $S$, trạm $s$ còn $c_s$ xe sẵn sàng (`xeSanSang`).
- Tập tai nạn $A$, tai nạn $a$ còn $q_a$ người chờ (`soBenhNhanDangCho`).
- Chi phí cặp $(s,a)$ là $d(s,a)$.

**Greedy Dispatch:**

1. Tạo mọi cặp $(s,a)$ có $d(s,a) < \infty$ và $q_a > 0$.
2. Sắp xếp theo $(d(s,a),\; \text{chỉ số trạm},\; \text{chỉ số tai nạn})$ tăng dần (`soSanhCapDieuPhoi`).
3. Duyệt lần lượt, giao $x = \min(c_s, q_a)$ xe, rồi giảm $c_s$ và $q_a$ đi $x$.
4. Sau cùng, nếu còn $q_a > 0$ thì đặt `thieuXe = true` và thêm cảnh báo.

**Độ phức tạp:** $|A|$ lần Dijkstra, tức $O(|A| \cdot V^2)$, cộng tạo cặp $O(|S||A|)$ và sắp xếp $O(|S||A|\log(|S||A|))$.

### 2.5.3. Mẹo dùng tính đối xứng: chạy Dijkstra từ hiện trường

Code **không** chạy Dijkstra từ mỗi trạm. Nó chạy **một lần từ mỗi tai nạn**: `dijkstra(doThi, maDinhTaiNan, cayDuongDi)`, rồi đọc `cayDuongDi.dist[maDinhTram]` cho mọi trạm. Cách này đúng vì $d(s,a) = d(a,s)$ (ĐN 8). Đường đi tìm được là hiện trường → trạm, nên code gọi `daoNguocDuongDi()` để có tuyến trạm → hiện trường. Ở Web, chặng về lại đảo ngược thêm một lần nữa (`daoNguocLoTrinh`).

### 2.5.4. Phản ví dụ: tham lam không tối ưu

Hai trạm $S_1$, $S_2$, mỗi trạm 1 xe; hai tai nạn $A$, $B$, mỗi nơi 1 người:

| | A | B |
|---|---|---|
| $S_1$ | 1 | 2 |
| $S_2$ | 3 | 10 |

- **Greedy:** cặp nhỏ nhất là $(S_1, A) = 1$, giao trước; còn lại $(S_2, B) = 10$. Tổng $= 11$, lớn nhất $= 10$.
- **Tối ưu:** $S_1 \to B$ (2) và $S_2 \to A$ (3). Tổng $= 5$, lớn nhất $= 3$.

Vì vậy, khi bảo vệ phải nói: **"Greedy Dispatch là heuristic"**. Lời giải tối ưu thực sự là **bài toán phân công** (Hungarian, $O(n^3)$) hoặc **luồng chi phí nhỏ nhất**. Đồ án **không cài** các thuật toán này.

### 2.5.5. Ví dụ từ CLI

Đồ thị demo, trạm {A, F} (2 xe mỗi trạm), một tai nạn tại B với 3 người:

- Cặp: $(A, B) = 2.0$, $(F, B) = 4.0$, sắp xếp: A trước.
- $(A,B)$: giao $\min(2, 3) = 2$ xe (AMB-01, AMB-02); còn 1 người.
- $(F,B)$: giao $\min(2, 1) = 1$ xe (AMB-03, tuyến F→C→B).
- Kết quả: `totalDispatched = 3`, `totalTimeMin = 2 + 2 + 4 = 8`, `maxTimeMin = 4`, `stationUpdates`: A còn 0 xe, F còn 1 xe.

## 2.6. Hình học vector trong mặt phẳng

Phần này giải thích các công thức trong `geometry.cpp`, `web/js/core/geometry.js`, `planar_insert.js` và `renderer.js`. Ký hiệu điểm $A = (x_A, y_A)$, vector $\vec{AB} = B - A = (x_B - x_A,\; y_B - y_A)$.

> **Lưu ý hệ trục Canvas:** trục $y$ hướng **xuống**. Mọi công thức độ dài, tích vô hướng và giao điểm không đổi, nhưng **chiều quay bị đảo**: "ngược chiều kim đồng hồ" trên giấy sẽ thành "cùng chiều kim đồng hồ" trên màn hình. Điều này ảnh hưởng đến **dấu** của tích có hướng và của diện tích có dấu.

### 2.6.1. Độ dài và khoảng cách Euclid

$$|\vec{v}| = \sqrt{v_x^2 + v_y^2}, \qquad d(A,B) = |\vec{AB}| = \sqrt{(x_B - x_A)^2 + (y_B - y_A)^2}.$$

*Trong code:* C++ `khoangCach(a, b)`, JS `khoangCach(a, b) = Math.hypot(...)`. Hai điểm được coi là **trùng** nếu $d(A,B) < \varepsilon$ (`cungMotDiem`; C++ $\varepsilon = 10^{-6}$; JS `themDinh` dùng $0{,}5$ px).

### 2.6.2. Tích vô hướng (dot product)

$$\vec{a} \cdot \vec{b} = a_x b_x + a_y b_y = |\vec{a}|\,|\vec{b}|\cos\theta,$$
với $\theta$ là góc giữa hai vector. Các tính chất cần nhớ:

- $\vec{a} \cdot \vec{a} = |\vec{a}|^2$;
- $\vec{a} \cdot \vec{b} = 0$ ⇔ vuông góc; $> 0$ ⇔ góc nhọn; $< 0$ ⇔ góc tù;
- với vector **đơn vị** thì $\vec{a} \cdot \vec{b} = \cos\theta \in [-1, 1]$.

**Ứng dụng 1: hình chiếu vuông góc lên đường thẳng.** Điểm trên đường thẳng $AB$ có dạng $H(t) = A + t\,\vec{AB}$. Tìm $t$ để $H$ gần $P$ nhất bằng cách cực tiểu $f(t) = |A + t\vec{AB} - P|^2$. Đạo hàm bằng 0:
$$2\,\vec{AB} \cdot (A + t\vec{AB} - P) = 0 \;\Longrightarrow\; t = \frac{\vec{AP} \cdot \vec{AB}}{|\vec{AB}|^2}.$$
*Trong code:* `thamSoHinhChieu(a, b, p)` trả đúng $t$ này.

**Ứng dụng 2: điểm gần nhất trên đoạn thẳng.** Đoạn $AB$ ứng với $t \in [0,1]$, nên **kẹp** $\lambda = \min(1, \max(0, t))$ và lấy $H = A + \lambda\vec{AB}$. *Trong code:* `diemGanNhatTrenDoan(a, b, p)` trả `{ diem, lambda, lambdaTho, dist }`. Hàm này dùng để bắt dính chuột vào cạnh (≤ 10 px), đặt tai nạn và tính khoảng cách từ nhà minh họa tới đường.

**Ứng dụng 3: đo độ "thẳng hàng" của hai đoạn đường.** Trong `layDanhSachMaCanhTheoTuyen()` (gom các cạnh nối tiếp thành một tuyến để đặt tên), tại đỉnh trục, `huongDen` và `huongDi` là hai vector **đơn vị đi ra khỏi** đỉnh. Hai cạnh nối tiếp thẳng hàng thì hai vector này **ngược chiều**, nên $\cos\theta \approx -1$. Code dùng
$$\text{doThangHang} = -(\vec{u} \cdot \vec{v})$$
và chỉ nhận khi `doThangHang > 0.72` $\approx \cos 44^\circ$, tức đường bị bẻ góc không quá khoảng $44^\circ$.

### 2.6.3. Tích có hướng 2D (cross product, định thức)

$$\vec{a} \times \vec{b} = a_x b_y - a_y b_x = |\vec{a}|\,|\vec{b}|\sin\theta.$$
Đây là thành phần $z$ của tích có hướng 3D khi coi hai vector nằm trong mặt phẳng $z = 0$.

- $\vec{a} \times \vec{b} = 0$ ⇔ cùng phương (thẳng hàng);
- **dấu** cho biết $\vec{b}$ nằm bên trái hay bên phải $\vec{a}$ (đảo chiều trên Canvas);
- $|\vec{a} \times \vec{b}|$ = diện tích hình bình hành dựng trên $\vec{a}, \vec{b}$; chia 2 được diện tích tam giác.

*Trong code:* `tichCoHuongBaDiem(o, a, b)` $= \vec{OA} \times \vec{OB}$.

**Khoảng cách có dấu từ $P$ tới đường thẳng $AB$:**
$$\delta(P) = \frac{\vec{AB} \times \vec{AP}}{|\vec{AB}|}.$$
Lý do: $|\vec{AB} \times \vec{AP}|$ = diện tích hình bình hành = đáy $|AB|$ × chiều cao. Hai điểm nằm **khác phía** đường thẳng khi $\delta$ trái dấu. *Trong code:* `khoangCachCoDauToiDuongThang(a, b, p)`.

### 2.6.4. Giao hai đoạn thẳng `giaoHaiDuongThang(A, B, C, D)`

Đặt các khoảng cách có dấu:
$$d_1 = \delta_{AB}(C),\quad d_2 = \delta_{AB}(D),\quad d_3 = \delta_{CD}(A),\quad d_4 = \delta_{CD}(B).$$

**Trường hợp cắt trong (chữ X):** $C, D$ nằm khác phía $AB$ ($d_1, d_2$ trái dấu rõ ràng) **và** $A, B$ nằm khác phía $CD$ ($d_3, d_4$ trái dấu rõ ràng). Khi đi từ $A$ tới $B$, khoảng cách có dấu tới đường $CD$ thay đổi **tuyến tính** từ $d_3$ tới $d_4$, và bằng 0 tại giao điểm:
$$d_3 + \lambda(d_4 - d_3) = 0 \;\Longrightarrow\; \lambda = \frac{d_3}{d_3 - d_4}, \qquad P = A + \lambda\,\vec{AB}.$$
Tương tự, tham số trên $CD$ là $\mu = \dfrac{d_1}{d_1 - d_2}$.

**Bốn quan hệ mà hàm trả về:**

| `quanHe` | Điều kiện | Xử lý trong `chenDuongPhang` |
|---|---|---|
| `catTrong` | Cắt chữ X ở phần trong cả hai đoạn | Tạo (hoặc gộp vào) đỉnh giao lộ, chia cả hai cạnh |
| `chamDauMut` | Một đầu mút nằm trên đoạn kia (chữ T, chữ V) | Chia cạnh tại đầu mút đó |
| `chongLan` | Thẳng hàng ($|d_1|, |d_2| \le \varepsilon$) và phần chung dài $> \varepsilon$ | **Ném lỗi**: không cho vẽ đường chồng lên đường |
| `khongGiao` | Còn lại | Bỏ qua |

Với trường hợp thẳng hàng, code chiếu $C, D$ lên $AB$ được $t_1, t_2$, rồi lấy đoạn chung $[\max(0, \min(t_1,t_2)),\; \min(1, \max(t_1,t_2))]$. Độ dài đoạn chung quyết định `chongLan` hay `chamDauMut`.

**Điểm nằm trong lòng đoạn** (`diemNamTrongLongDoan(a, b, p, tol)`): $|\delta(P)| \le \text{tol}$ và hình chiếu $\lambda$ thỏa $\lambda \cdot |AB| > \text{tol}$ và $(1 - \lambda)|AB| > \text{tol}$ (không sát hai đầu mút).

### 2.6.5. Nội suy tuyến tính và đường gấp khúc (polyline)

**Nội suy (lerp):** $P(t) = A + t\,(B - A)$ với $t \in [0, 1]$. Đây là công thức đặt xe chạy trên từng đoạn, đặt nhãn ở giữa đường và chia cạnh.

**Đường gấp khúc** $P_0 P_1 \ldots P_k$ có chiều dài $L = \sum_{i=0}^{k-1} |P_i P_{i+1}|$ (`chieuDaiDuongGhep`).

- **Điểm tại tỉ lệ $f$** (`diemTaiTiLeDuongGhep`): đi dọc polyline cho tới quãng $f \cdot L$, rồi nội suy trong đoạn chứa nó.
- **Chiếu điểm lên polyline** (`diemGanNhatTrenDuongGhep`): lấy hình chiếu gần nhất trên từng đoạn, và đổi ra tỉ lệ
$$\text{tiLe} = \frac{\text{quãng đã đi trước đoạn } i + |P_iP_{i+1}| \cdot \lambda}{L}.$$
  Nhờ lưu tai nạn bằng cặp **(cạnh, tỉ lệ)** thay vì tọa độ, vị trí không bị lệch khi zoom hay thay đổi hình học.

### 2.6.6. Góc, pháp tuyến và phép quay

- **Góc hướng:** $\theta = \operatorname{atan2}(dy, dx) \in (-\pi, \pi]$, dùng để xoay icon xe theo hướng chạy. Nhãn tên đường được lật thêm $\pi$ khi $|\theta| > \pi/2$ để chữ không bị lộn ngược.
- **Pháp tuyến đơn vị** của đoạn $(dx, dy)$ có độ dài $L$: $\vec{n} = \left(-\dfrac{dy}{L}, \dfrac{dx}{L}\right)$. Renderer đặt nhà minh họa tại $\text{tâm} = P \pm \text{offset}\cdot\vec{n}$ ở hai bên đường.
- **Phép quay** một điểm $(x, y)$ quanh tâm $(c_x, c_y)$ góc $\theta$ (`veToaNha`):
$$x' = c_x + x\cos\theta - y\sin\theta, \qquad y' = c_y + x\sin\theta + y\cos\theta.$$
- **Bắt lưới:** $x' = \operatorname{round}(x / \text{step}) \cdot \text{step}$ (`batDiemTheoLuoi`, bước 25 px).

## 2.7. Miền của đồ thị phẳng, diện tích và trọng tâm đa giác

### 2.7.1. Duyệt miền bằng nửa cạnh (half-edge)

`trichXuatMatKhep()` tìm các miền hữu hạn của bản đồ mẫu như sau:

1. Mỗi cạnh vô hướng $uv$ sinh hai **nửa cạnh có hướng** $u \to v$ và $v \to u$.
2. Tại mỗi đỉnh, sắp các nửa cạnh đi ra theo góc $\operatorname{atan2}$ tăng dần.
3. Từ nửa cạnh $u \to v$: tại $v$, tìm nửa cạnh ngược $v \to u$ trong danh sách của $v$, rồi đi tiếp bằng nửa cạnh **đứng trước nó** theo thứ tự góc (`(idx - 1 + deg) % deg`). Lặp lại cho tới khi quay về nửa cạnh ban đầu thì được một chu trình biên của một miền.
4. Mỗi nửa cạnh thuộc đúng một miền, nên toàn bộ việc duyệt tốn $O(m \log m)$ (do bước sắp xếp).

### 2.7.2. Công thức Shoelace (diện tích có dấu)

Với đa giác $P_0 \ldots P_{k-1}$:
$$2A = \sum_{i=0}^{k-1} \left(x_i\, y_{i+1} - x_{i+1}\, y_i\right) \qquad (\text{chỉ số lấy mod } k).$$
Mỗi số hạng là tích có hướng $\vec{OP_i} \times \vec{OP_{i+1}}$. Dấu của $A$ cho biết chiều duyệt. Code giữ miền có $A > 120$ px² và **loại miền ngoài** (diện tích không dương) cùng các vòng suy biến quá nhỏ.

### 2.7.3. Trọng tâm đa giác

$$C_x = \frac{1}{6A}\sum_i (x_i + x_{i+1})\,c_i, \qquad C_y = \frac{1}{6A}\sum_i (y_i + y_{i+1})\,c_i, \qquad c_i = x_i y_{i+1} - x_{i+1} y_i.$$
Code tính `cx / (3 * haiLanDienTichCoDau)`; vì `haiLanDienTichCoDau` $= 2A$ nên đây chính là $\dfrac{\sum (x_i + x_{i+1})c_i}{6A}$.

### 2.7.4. Điểm trong đa giác (ray casting)

Bắn một tia ngang từ $P$ sang phải và đếm số cạnh đa giác cắt tia. Số lần cắt **lẻ** ⇔ $P$ nằm trong (`CanvasRenderer.diemNamTrongDaGiac`).

## 2.8. Công thức của mô hình giao thông và mô phỏng

| Đại lượng | Công thức | Trong code |
|---|---|---|
| Đổi pixel → km | $\text{km} = \text{px} / 60$ (60 px = 1 km) | `SO_PIXEL_MOI_KM = 60`, `doiPixelSangKm()` |
| Thời gian đi cạnh | $t_{\text{phút}} = \dfrac{L_{\text{km}}}{v_{\text{km/h}}} \times 60$ | `tinhThoiGianDiPhut()` |
| Tốc độ mặc định | local 30, main 50, highway 80 km/h | `tocDoMacDinhKmH()`, `CAC_LOAI_DUONG` |
| Suy tốc độ khi có sẵn thời gian | $v = \dfrac{L \times 60}{t}$ | `themCanhCoThoiGian()` |
| Chia cạnh tại tỉ lệ $r$ | $L_1 = rL,\; L_2 = L - L_1;\; T_1 = rT,\; T_2 = T - T_1$ | `tachCanhTheoTiLe()` (kẹp $r \in [0{,}02;\, 0{,}98]$) |
| Nhiều tai nạn trên một cạnh | tỉ lệ nội bộ $r' = \dfrac{t_i - t_{i-1}}{1 - t_{i-1}}$ | `layDoThiDieuPhoi()` |
| Chia cạnh khi chèn đường | $L_1 = \max(0{,}01, |CX|/60)$, $L_2 = \max(0{,}01, |XD|/60)$ | `tachCanhTaiDinh(..., true)` |
| Chia chiều dài tự nhập cho chuỗi cạnh mới | $L_i = L_{\text{nhập}} \cdot \dfrac{|seg_i|}{\sum_j |seg_j|}$ | cuối `chenDuongPhang()` |
| Đồng hồ mô phỏng | $\Delta\tau = \Delta t_{\text{thực}} \cdot 0{,}55 \cdot \text{hệ số tốc độ}$ (phút), $\Delta t_{\text{thực}} \le 0{,}08$ s | `vongLapMoPhong()` |
| Vị trí xe trên chặng $i$ | $\text{ratio} = \dfrac{\tau - (\text{cum}_i - t_i)}{t_i}$, rồi lerp trên polyline của chặng | `layViTriXeTrenLoTrinh()` |
| Thời gian dừng tại hiện trường | 0,35 phút mô phỏng | `THOI_GIAN_TAI_HIEN_TRUONG_PHUT` |
| Bệnh nhân còn lại / đang chờ | $\text{conLai} = \text{tong} - \text{daCuu}$; $\text{dangCho} = \text{tong} - \text{daCuu} - \text{daPhanCong}$ | `soBenhNhanConLai()`, `soBenhNhanDangCho()` |
| Giới hạn một lượt | $\sum \text{conLai} \le \sum_{\text{trạm}} \text{sucChua}$ | `layGioiHanBenhNhan()`, kiểm tra trong `keHoachDieuPhoi()` |

**Ví dụ kiểm tra nhanh:**

- 1,5 km đường local: $1{,}5/30 \times 60 = 3$ phút.
- Test `dijkstra_prefers_highway_over_local`: đi thẳng 3 km đường local tốn **6 phút**; đi vòng $3{,}2 + 3{,}2 = 6{,}4$ km cao tốc tốn $6{,}4/80 \times 60 = $ **4,8 phút**. Dijkstra chọn đường vòng vì trọng số là **thời gian**, không phải km.
- Cạnh HCMUE id 0: $L = 0{,}106693$ km, $t = 0{,}213385$ phút, suy ra $v = 0{,}106693 \times 60 / 0{,}213385 \approx 30{,}0001$ km/h, khớp trường `speedKmh` trong JSON.

## 2.9. Phép biến đổi camera (thế giới ↔ màn hình)

Camera (`GocNhin`) là một **phép biến đổi affine** gồm co giãn $s$ (`scale`) và tịnh tiến $(o_x, o_y)$:
$$\text{màn hình} = \text{thế giới} \cdot s + o, \qquad \text{thế giới} = \frac{\text{màn hình} - o}{s}.$$

**Phóng to quanh con trỏ** (`phongToTaiViTri`): muốn điểm thế giới $W$ đang nằm dưới con trỏ $S$ vẫn đứng yên sau khi đổi $s \to s'$. Từ $S = W s' + o'$ suy ra
$$o' = S - W\,s'.$$

**Căn khung** (`canKhungTheoCacDinh`): lấy hộp bao $[x_{\min}, x_{\max}] \times [y_{\min}, y_{\max}]$, chọn
$$s = \operatorname{clamp}\!\left(\min\!\left(\frac{W_{\text{khả dụng}}}{w}, \frac{H_{\text{khả dụng}}}{h}\right), 0{,}2, 1{,}6\right), \qquad o = \text{tâm màn hình} - \text{tâm hộp} \cdot s.$$

**Màn hình mật độ cao:** canvas có số pixel thật = kích thước CSS × `devicePixelRatio`. Renderer gọi `setTransform(dpr, 0, 0, dpr, 0, 0)` trước khi áp camera.

## 2.10. Bảng tra nhanh: khái niệm → hàm trong source

| Khái niệm/công thức | C++ | JavaScript |
|---|---|---|
| Đồ thị, đỉnh, cạnh | `DoThi`, `Dinh`, `Canh` | `DoThiPhang`, object đỉnh/cạnh |
| Ma trận trọng số $W$ | `maTranTrongSo_`, `layTrongSo()` | — |
| Danh sách kề | — | `danhSachKe`, `danhSachCanhLienKe()` |
| Bậc | — | `bacDinh()` |
| Dijkstra, cây đường đi | `dijkstra()`, `CayDuongDiNganNhat` | — (gọi C++) |
| Truy vết, đảo đường | `truyVetDuongDi()`, `daoNguocDuongDi()` | `taoDuongDiDeVe()`, `daoNguocLoTrinh()` |
| Ma trận mọi cặp | `dijkstraTatCaCapDinh()` | `lapMaTranKhoangCach()` |
| K-Center minimax | `tinhViTriDatTramChinhXac()`, `timToHopTram()` | `datTramChinhXac()` |
| Tham lam | `keHoachDieuPhoi()`, `soSanhCapDieuPhoi()` | `chayDieuPhoiThamLam()` |
| Khoảng cách Euclid | `khoangCach()` | `khoangCach()` |
| Tích vô hướng, hình chiếu | — | `thamSoHinhChieu()`, `diemGanNhatTrenDoan()` |
| Tích có hướng | — | `tichCoHuongBaDiem()`, `khoangCachCoDauToiDuongThang()` |
| Giao đoạn thẳng | — | `giaoHaiDuongThang()` |
| Polyline | — | `chieuDaiDuongGhep()`, `diemTaiTiLeDuongGhep()`, `diemGanNhatTrenDuongGhep()` |
| Phép chia cạnh | — | `tachCanhTaiDinh()`, `tachCanhTheoTiLe()` |
| Miền, Shoelace, trọng tâm | — | `trichXuatMatKhep()` |
| Camera affine | — | `GocNhin` |


# 3. Đề bài, giả định và quyết định thiết kế

## 3.1. Bài toán của đồ án

Đồ án mô phỏng mạng đường quanh **Trường ĐH Sư phạm TP.HCM (HCMUE)**. Người dùng quan sát mạng đường, đặt trạm cứu thương, tạo tai nạn có bệnh nhân và chạy **một lượt** điều phối. Về mặt học thuật, đồ án thể hiện năm nội dung:

1. **Mô hình hóa** đường phố thành đơn đồ thị vô hướng có trọng số thời gian (mục 2.1).
2. **Tìm đường nhanh nhất** bằng Dijkstra (mục 2.3).
3. **Chọn vị trí $k$ trạm** bằng K-Center Exact, với mục tiêu minimax (mục 2.4).
4. **Phân công xe** bằng Greedy Dispatch (mục 2.5).
5. **Mô phỏng trực quan** để quan sát kết quả thuật toán.

Đây là mô hình học tập, **không phải** hệ thống điều phối cấp cứu thật. Các giả định được đơn giản hóa có chủ đích để thuật toán dễ giải thích và kiểm thử.

## 3.2. Giả định giao thông

- Đồ thị **vô hướng**: mọi tuyến đi được hai chiều.
- Được **rẽ tại mọi nút giao** đã mô hình hóa thành đỉnh.
- Không mô phỏng đường một chiều, dải phân cách, cấm rẽ, quay đầu, đèn tín hiệu hay ùn tắc.
- Xe cứu thương là xe ưu tiên; không cộng thời gian chờ.
- Trọng số cạnh là **thời gian** (phút), không phải độ dài.
- **Polyline chỉ để vẽ.** Kết nối thuật toán chỉ đến từ hai đầu mút của `Canh`. Hai polyline cắt nhau trên màn hình mà **không có đỉnh chung** thì **không** tạo thành giao lộ.

```text
Sai (chỉ vẽ chữ X, không có đỉnh J):      Đúng (có đỉnh J, 4 cạnh):
A ───────X─────── B                       A ────── J ────── B
         │                                         │
         C                                         C
=> xe không thể rẽ từ AB sang C           => cạnh A-J, J-B, J-C; rẽ được tại J
```

## 3.3. Bản đồ HCMUE

File: `web/data/hcmue_schematic_connected_network.json` (`schemaVersion: 2`, `metadata.mapType: "schematic"`).

| Thành phần | Số lượng |
|---|---:|
| Đỉnh | 26 |
| — điểm mốc `HCMUE-01` … `HCMUE-10` (`isIntersection: false`) | 10 |
| — giao lộ `HCMUE-J01` … `HCMUE-J16` (`isIntersection: true`) | 16 |
| Cạnh (tuyến hai chiều) | 31 (25 `main`, 6 `local`) |
| Điểm hình học trên các polyline | 278 |
| Tổng chiều dài | 5,47 km |
| Thời gian cạnh ngắn nhất / dài nhất | 0,009 / 0,972 phút |

Một cạnh trong JSON (rút gọn polyline):

```json
{
  "id": 0, "u": 0, "v": 14,
  "roadType": "local", "name": "Đường không tên",
  "lengthKm": 0.106693, "speedKmh": 30.0001, "timeMin": 0.213385,
  "geometry": [[282.985, 274.516], [338.54, 252.15], [342.397, 250.616]]
}
```

- `u`, `v`: ID hai đầu mút. Đây là **thứ duy nhất** quyết định kết nối.
- `geometry`: mảng các cặp `[x, y]` để vẽ đường cong. Điểm đầu và điểm cuối trùng với tọa độ hai đỉnh.
- `timeMin`: trọng số giữ nguyên khi nạp (C++ dùng `themCanhCoThoiGian`).

Metadata ghi rõ nguồn: *sơ đồ giản lược từ dữ liệu © OpenStreetMap contributors, giấy phép ODbL 1.0* (`https://www.openstreetmap.org/copyright`). Khi phân phối hoặc công bố, phải giữ dòng ghi nguồn này (Web hiển thị nó ở `mapAttribution`).

## 3.4. Loại đường và tốc độ

| `enum class LoaiDuong` | Chuỗi JSON | Tốc độ mặc định | Màu JS |
|---|---|---:|---|
| `DuongNoiBo = 0` | `local` | 30 km/h | `#64748b` |
| `DuongChinh = 1` | `main` | 50 km/h | `#cbd5e1` |
| `CaoToc = 2` | `highway` | 80 km/h | `#E8D69B` |

`docLoaiDuongTuChuoi()` chỉ nhận đúng 3 chuỗi chữ thường trên. Không có alias, không tự đổi chữ hoa. Chuỗi lạ thì `CoreApi` trả lỗi `loadGraph/edges[i]/roadType`.

## 3.5. Ranh giới C++ và JavaScript

| C++ (qua WASM) | JavaScript |
|---|---|
| `DoThi` + ma trận trọng số | `DoThiPhang` để vẽ và chỉnh sửa |
| Dijkstra, ma trận mọi cặp | Biến ID cạnh thành `legs`/`geometry` để vẽ |
| K-Center Exact | Đặt/gỡ trạm bằng tay, đổi số xe |
| Greedy Dispatch | Tạo đỉnh ảo `ACC-*` cho tai nạn giữa đường |
| Kiểm tra dữ liệu ở `CoreApi` | Giới hạn bệnh nhân, khóa thao tác khi đang chạy |
| — | Hoạt ảnh xe, camera, Canvas, UI, undo |

Nếu WASM không nạp được, adapter **ném lỗi** chứ không âm thầm dùng một bản JS khác. Nhờ vậy CLI native và Web luôn cho cùng một kết quả.

## 3.6. Những gì đồ án KHÔNG làm

- Không có Floyd–Warshall, Bellman–Ford, A*, đường đi Euler, K-Median, Gonzalez, Min-Cost Max-Flow, Hungarian.
- Không điều phối nhiều đợt, không tự động cho xe quay lại đón người thứ hai.
- Không có bệnh viện riêng: xe **đưa bệnh nhân về chính trạm gốc** của nó.
- Không mô phỏng một chiều, cấm rẽ, đèn, tắc đường.
- Footprint nhà trên HCMUE là hình minh họa do renderer sinh ra, **không phải** dữ liệu GIS.
- Không còn module Planar Insert trong C++; chỉ còn bản JS.

# 4. Cấu trúc thư mục, cài đặt và biên dịch

## 4.1. Cây thư mục thực tế

```text
Đồ_án_cuối_kì_FINAL_FINAL/
├── apps/ambulance_cli.cpp              CLI thử CoreApi (native)
├── bindings/wasm_bindings.cpp          Embind: export CoreApi sang JS
├── docs/HUONG_DAN_AMBULANCE_v2.9.{md,pdf}   hướng dẫn cũ (đã lỗi thời một phần)
├── include/ambulance/                  header (.hpp), KHÔNG có using namespace std
│   ├── road_type.hpp   geometry.hpp   graph.hpp   shortest_path.hpp
│   ├── station_placement.hpp   stations.hpp   dispatch.hpp   core_api.hpp
├── src/                                cài đặt (.cpp), có using namespace std
│   ├── road_type.cpp   geometry.cpp   graph.cpp   shortest_path.cpp
│   ├── station_placement.cpp   stations.cpp   dispatch.cpp   core_api.cpp
├── tests/
│   ├── test_framework.hpp  graph_test_helpers.hpp       (khung test tự viết)
│   ├── test_phase1_graph.cpp  test_phase3_paths_stations.cpp
│   ├── test_phase4_dispatch.cpp  test_core_api.cpp      (4 bộ test C++)
│   └── test_*.mjs  (9 test Node.js)
├── web/
│   ├── index.html
│   ├── css/  styles.css  light-map-theme.css  dark-theme.css
│   ├── data/hcmue_schematic_connected_network.json
│   ├── js/
│   │   ├── main.js               UngDungMoPhongCapCuu: khởi động, sự kiện, vòng lặp
│   │   ├── state.js              TrangThaiUngDung: toàn bộ trạng thái
│   │   ├── adapters/ambulance_wasm.js   cửa duy nhất sang C++
│   │   ├── core/geometry.js      hình học 2D
│   │   ├── core/planar_insert.js DoThiPhang + chèn đường phẳng
│   │   ├── core/planar_faces.js  tìm miền khép kín
│   │   ├── core/dispatch.js      mô hình đội xe + hoạt ảnh
│   │   ├── canvas/camera.js      GocNhin
│   │   ├── canvas/renderer.js    CanvasRenderer
│   │   └── ui/toolbar.js  ui/panels.js   ToolbarUI, BangDieuKhien
│   └── wasm/ambulance.js  ambulance.wasm   (Emscripten sinh ra)
├── CMakeLists.txt   Makefile   serve_web.ps1   README.md   PATCH_NOTES.md   .gitignore
```

> `README.md` có liên kết tới `docs/THAY_DOI_KIEN_TRUC_SAU_DON_GIAN_HOA.md`, nhưng **file này không có trong ZIP**. Nên bỏ liên kết đó hoặc bổ sung file trước khi nộp.

## 4.2. Thứ tự phụ thuộc giữa các module C++

```text
road_type ─┐
geometry  ─┴─> graph ──> shortest_path ──> station_placement
                  │            │
                  └──> stations ┴──> dispatch ──> core_api ──> ambulance_cli / wasm_bindings
```

Gõ lại theo đúng thứ tự mũi tên. Module sau chỉ `#include` module trước nó.

## 4.3. Cài đặt trên Ubuntu

```bash
sudo apt update
sudo apt install build-essential cmake nlohmann-json3-dev nodejs python3
```

Dự án cần `nlohmann_json` **≥ 3.9.0** (vì dùng `ordered_json`). Nếu bản phân phối không có gói `nlohmann-json3-dev`, có thể cài từ mã nguồn:

```bash
git clone --depth 1 --branch v3.11.3 https://github.com/nlohmann/json.git /tmp/nljson
cmake -S /tmp/nljson -B /tmp/nljson/build -DJSON_BuildTests=OFF
sudo cmake --install /tmp/nljson/build
```

## 4.4. Build bằng CMake

```bash
cmake -S . -B build -DCMAKE_BUILD_TYPE=Debug
cmake --build build --parallel 2
ctest --test-dir build --output-on-failure
```

- `-S .`: thư mục nguồn; `-B build`: thư mục build riêng (đã có trong `.gitignore`).
- `CMakeLists.txt` tạo thư viện tĩnh `ambulance_core` từ 8 file `src/*.cpp`, rồi link vào `ambulance_cli` và 4 chương trình test.
- `find_package(nlohmann_json 3.9.0 REQUIRED)`: thiếu thư viện thì CMake dừng ngay ở bước cấu hình.
- Cờ `-Wall -Wextra -Wpedantic -Wshadow -Werror` được gắn `PUBLIC`, nên **cả test và CLI** cũng phải sạch cảnh báo.

Build lại từ đầu: `rm -rf build` rồi chạy lại ba lệnh trên. Chỉ xóa thư mục build, **không bao giờ** xóa source.

## 4.5. Build bằng Makefile

```bash
make clean   # xóa build-make/
make test    # build + chạy 4 test, in "==> TẤT CẢ TEST PASS"
make demo    # build + chạy ./build-make/ambulance_cli
```

Makefile dùng `$(wildcard src/*.cpp)`, nên mọi file `.cpp` trong `src/` đều được biên dịch. Khi gõ lại dở dang, file nào chưa xong sẽ làm hỏng build. Trong giai đoạn học, CMake (liệt kê file tường minh) dễ kiểm soát hơn.

## 4.6. Chạy CLI

```bash
./build/ambulance_cli                                  # đồ thị demo 6 đỉnh, k = 2
./build/ambulance_cli --path 0 5                       # thêm truy vấn Dijkstra 0 -> 5
./build/ambulance_cli --graph web/data/hcmue_schematic_connected_network.json --k 3
./build/ambulance_cli --json-dir out                   # ghi 01_loadGraph.json ... 06_runGreedyDispatch.json
```

Thứ tự CLI gọi: `napDoThi` → `thongTinDoThi` → `datTramChinhXac(k)` → (tùy chọn) `timDuongDiNganNhat` → `maTranKhoangCach` → tạo tai nạn mẫu 3 người tại đỉnh đầu tiên không phải trạm → `chayDieuPhoiThamLam`.

> Comment đầu file CLI còn ghi `--duongDi` và `hcmue_schematic_10nodes.json`. Tham số thật là `--path`, và file dữ liệu hiện tại là `hcmue_schematic_connected_network.json`.

## 4.7. Chạy test JavaScript

```bash
for file in tests/*.mjs; do
    node "$file" || exit 1
done
```

Các test Node `import` trực tiếp module trong `web/js/`. Ba test có gọi thuật toán (`test_random_accidents`, `test_randomize_accidents_race`, `test_demo_accident_lock`) còn **nạp file WASM thật** (`web/wasm/ambulance.js` được build với `-sENVIRONMENT=web,worker,node`). Sáu test còn lại chỉ kiểm tra JS thuần (hình học, dataset, renderer giả lập, hoạt ảnh xe).

## 4.8. Chạy Web

```bash
python3 -m http.server 8080 --directory web
```

Mở `http://127.0.0.1:8080`. **Không** mở `index.html` bằng `file://`, vì ES module và `fetch()` JSON/WASM sẽ bị trình duyệt chặn. Trên Windows có thể dùng `serve_web.ps1` (Phụ lục A).

## 4.9. Quy trình mỗi khi sửa code

```text
Sửa 1 module C++ → make test (hoặc cmake --build + ctest)
   → nếu đổi hợp đồng JSON: build lại WASM (Chương 9)
   → chạy tests/*.mjs → chạy Web, mở DevTools (F12) xem Console
   → git status → git diff --check → git commit
```

**Bài học từ chính dự án này:** đợt đổi tên biến sang tiếng Việt (commit `6bf3949`) chỉ được kiểm tra bằng test, mà test không click chuột trên Canvas. Vì vậy 5 lỗi nối UI lọt qua (Chương 12). **Sau mỗi đợt đổi tên, hãy mở Web và bấm thử mọi công cụ.**

# 5. Chuẩn code của dự án

## 5.1. Phong cách C++ (lấy `geometry.cpp` làm mẫu)

1. Comment ngắn đầu file nêu mục đích.
2. Chia thuật toán thành các bước rõ ràng; mỗi nhánh `if` đều có khối `{}`.
3. Dùng **biến trung gian** có tên, ví dụ `const double dx = ...;`, và `return result;` cho giá trị đã tính.
4. Dùng `int` cho mọi ID, chỉ số và biến đếm. Source C++ (`src/`, `include/`, `apps/`, `bindings/`) **không có** `auto`, `size_t`, `static_cast` (đã kiểm tra bằng `grep`).
5. Hàm nghiệp vụ trả `bool` (thành công/thất bại) và ghi kết quả qua **tham chiếu**. Không truyền chuỗi lỗi qua nhiều tầng.
6. Chỉ `CoreApi` mới sinh thông báo lỗi, dạng **vị trí ngắn**: `loadGraph/edges[3]/timeMin`.

Khi gán `size()` vào `int`, code viết: `const int soLuong = danhSach.size();`. Đây là chuyển đổi ngầm, hợp lệ với các cờ cảnh báo đang bật (`-Wsign-conversion` không bật).

## 5.2. Quy ước đặt tên

| Loại | Quy ước | Ví dụ |
|---|---|---|
| Kiểu (struct/class/enum) | PascalCase tiếng Việt không dấu | `DoThi`, `Canh`, `KeHoachDieuPhoi`, `LoaiDuong` |
| Ngoại lệ lịch sử | giữ nguyên | `CoreApi`, `CanvasRenderer`, `ToolbarUI`, `quanLyTram` (viết thường chữ đầu) |
| Hàm, biến | camelCase tiếng Việt không dấu | `themCanh`, `dinhNhoNhat`, `thoiGianMoi` |
| Thành viên private C++ | hậu tố `_` | `danhSachDinh_`, `maTranTrongSo_` |
| Hằng | CHỮ_HOA | `THOI_GIAN_VO_CUNG`, `SO_PIXEL_MOI_KM` |
| Giữ tiếng Anh | đơn vị/khóa JSON/API | `lengthKm`, `speedKmh`, `timeMin`, `dijkstra`, `loadGraph` |

**Không dùng dấu** trong identifier (`dinhHienTai`, không viết `đỉnhHiệnTại`).

## 5.3. `.hpp` và `.cpp`

| Loại file | Quy tắc |
|---|---|
| `.hpp` | `#pragma once`; **không** `using namespace std;`; ghi đầy đủ `std::vector`, `std::string` |
| `.cpp` | `#include` header của chính nó trước, rồi thư viện chuẩn, rồi `using namespace std;` |

Lý do: header được `#include` vào nhiều file. Nếu header có `using namespace std;`, mọi file include nó đều bị kéo toàn bộ tên trong `std` vào phạm vi toàn cục, dễ đụng tên. Dự án cũng **không** dùng namespace riêng: `DoThi`, `CoreApi`... nằm ở phạm vi toàn cục.

## 5.4. Phong cách JavaScript

- ES module (`import`/`export`), không có bundler; trình duyệt tải trực tiếp.
- Tên tiếng Việt không dấu cho biến/hàm nội bộ. Khóa JSON trao đổi với C++ giữ tiếng Anh (`nodeId`, `totalPatients`...).
- Lỗi được **ném** (`throw new Error(...)`); tầng UI bắt bằng `try/catch` rồi ghi vào nhật ký.
- Cẩn thận khi đổi tên: thuộc tính của **DOM** (`tagName`, `dataset.ctxRoad`...) và tên đã dùng ở **file khác** không được đổi một chiều (xem Chương 12).

# 6. Mô hình dữ liệu

## 6.1. `Dinh` (graph.hpp)

```cpp
struct Dinh {
    int id = -1;
    std::string nhan;
    double x = 0.0;
    double y = 0.0;
    bool laGiaoLo = false;
    bool dangHoatDong = true;

    Diem layToaDo() const {
        Diem result;
        result.x = x;
        result.y = y;
        return result;
    }
};
```

- `id`: ID nội bộ, **bằng vị trí** trong `danhSachDinh_`.
- `nhan`: nhãn hiển thị (`HCMUE-05`, `A`, `I1`...).
- `laGiaoLo`: đỉnh là giao lộ (JSON: `isIntersection`).
- `dangHoatDong`: `false` nghĩa là đã xóa. Phần tử vẫn nằm tại chỗ để ID không bị dồn.

## 6.2. `Canh` (graph.hpp)

```cpp
struct Canh {
    int id = -1;
    int u = -1;
    int v = -1;
    LoaiDuong loai = LoaiDuong::DuongNoiBo;
    double speedKmh = 30.0;
    double lengthKm = 0.0;
    double thoiGianPhut = 0.0;
    bool dangHoatDong = true;

};
```

Bất biến: $\text{thoiGianPhut} = \text{lengthKm} / \text{speedKmh} \times 60$ (sai số $10^{-12}$), và `maTranTrongSo_[u][v] == maTranTrongSo_[v][u] == thoiGianPhut`.

## 6.3. Bên trong `DoThi`

```cpp
std::vector<Dinh> danhSachDinh_;
std::vector<Canh> danhSachCanh_;
std::vector<std::vector<double>> maTranTrongSo_;
int soLuongDinh_ = 0;      // số đỉnh ĐANG hoạt động
int soLuongCanh_ = 0;      // số cạnh ĐANG hoạt động
int maDinhTiepTheo_ = 0;   // = số ID đỉnh đã cấp = kích thước ma trận
int maCanhTiepTheo_ = 0;
int demNhanTuDong_ = 0;    // bộ đếm sinh nhãn A, B, ..., Z, AA, ...
```

Ví dụ: thêm 3 đỉnh (ID 0, 1, 2), nối 0–1 (2 phút) và 1–2 (3 phút), rồi xóa đỉnh 1:

```text
Trước khi xóa đỉnh 1:          Sau khi xóa đỉnh 1:
      0    1    2                    0    1    2
 0 [  0    2    ∞ ]             0 [  0    ∞    ∞ ]
 1 [  2    0    3 ]             1 [  ∞    ∞    ∞ ]   <- cả hàng/cột 1 (kể cả chéo) = ∞
 2 [  ∞    3    0 ]             2 [  ∞    ∞    0 ]
soLuongDinh() = 3               soLuongDinh() = 2, soChiSoDinh() = 3 (ID 1 không tái sử dụng)
soLuongCanh() = 2               soLuongCanh() = 0 (hai cạnh liên thuộc bị đánh dấu xóa)
```

## 6.4. `Tram` và `quanLyTram` (stations.hpp)

```cpp
struct Tram {
    int maDinh = -1;     // đỉnh đặt trạm
    int soThuTu = 0;     // S1, S2, ...
    int sucChua = 2;     // tổng số xe (1..2)
    int xeSanSang = 2;   // số xe đang ở trạm
};
```

Khóa JSON tương ứng: `nodeId`, `number`, `capacity`, `available`. Trong JS, object trạm là `{ maDinh, number, sucChua, available }`.

## 6.5. `TaiNan` (dispatch.hpp)

| Trường C++ | Khóa JSON | Trường JS | Ý nghĩa |
|---|---|---|---|
| `maDinh` | `nodeId` | `maDinh` / `maDinhLoTrinh` | đỉnh hiện trường (đỉnh ảo nếu nằm trên cạnh) |
| `tongSoBenhNhan` | `totalPatients` | `tongSoBenhNhan` | tổng số người |
| `soBenhNhanDaCuu` | `rescuedCount` | `soBenhNhanDaCuu` | đã được xe tiếp nhận tại hiện trường |
| `soBenhNhanDaPhanCong` | `assignedCount` | `soBenhNhanDaPhanCong` | đã có xe nhận nhưng xe chưa tới |
| `soBenhNhanConLai()` | — | `soBenhNhanConLai` | `tong - daCuu` |
| `soBenhNhanDangCho()` | — | `soBenhNhanDangCho` | `tong - daCuu - daPhanCong` |
| `trangThai()` | `status` | `trangThai` | `ACTIVE` / `RESOLVED` (JS: `dangHoatDong` / `daGiaiQuyet`) |

Ví dụ 3 người, xe A đã tới (1 người), xe B đang trên đường (1 người): `tong = 3`, `daCuu = 1`, `daPhanCong = 1`, nên `conLai = 2` và `dangCho = 1`.

Tai nạn trong JS còn có `loaiViTri: 'node' | 'edge'`. Với `'edge'`, thêm `maCanh`, `tiLeTrenCanh` (0..1), `position` và `maDinhLoTrinh` (ID đỉnh ảo trong `doThiDieuPhoi`).

## 6.6. Hai hệ ID ở ranh giới `CoreApi`

```text
JSON (ID dữ liệu, có thể không liên tục)      C++ DoThi (ID nội bộ, liên tục từ 0)
        100  ─────────────────────────────>  0
          5  ─────────────────────────────>  1
         42  ─────────────────────────────>  2
  map<int,int> maDinhDuLieuSangNoiBo_      vector<int> maDinhNoiBoSangDuLieu_ = {100, 5, 42}
```

Chiều vào dùng `map` (vì ID dữ liệu có thể là số bất kỳ). Chiều ra dùng `vector`, vì ID nội bộ chính là chỉ số liên tục. Cạnh cũng có `maCanhNoiBoSangDuLieu_`. Test `load_graph_preserves_non_contiguous_payload_ids` kiểm tra đúng tình huống này.


# 7. Phần A — Gõ lại lõi C++ từng bước

**Cách dùng chương này:** mỗi bước gồm *Mục tiêu → Lý thuyết liên quan → Code (trích nguyên văn từ source) → Giải thích → Lỗi hay gặp → Checkpoint → Bài tập*. Mọi khối code đều ghi file và số dòng gốc để bạn mở đối chiếu.

**Chuẩn bị project thực hành:**

```bash
mkdir -p ~/ambulance_practice/{include/ambulance,src,tests,apps}
cd ~/ambulance_practice
cp <source>/tests/test_framework.hpp <source>/tests/graph_test_helpers.hpp tests/
```

Tạo `CMakeLists.txt` tối giản, **mỗi bước thêm một dòng** vào `add_library`:

```cmake
cmake_minimum_required(VERSION 3.16)
project(AmbulancePractice LANGUAGES CXX)
set(CMAKE_CXX_STANDARD 17)
set(CMAKE_CXX_STANDARD_REQUIRED ON)
add_library(ambulance_core STATIC
  src/road_type.cpp
  src/geometry.cpp
  # thêm dần: src/graph.cpp, src/shortest_path.cpp, ...
)
target_include_directories(ambulance_core PUBLIC include)
target_compile_options(ambulance_core PUBLIC -Wall -Wextra -Wpedantic -Wshadow -Werror)
```

## Bước 1. `road_type` — loại đường, đơn vị, thời gian

**Mục tiêu:** định nghĩa 3 loại đường và hai phép quy đổi (px→km, km + km/h → phút). **Lý thuyết:** mục 2.8.

```cpp
// road_type.hpp - Phan loai duong va tinh thoi gian di chuyen.
#pragma once

#include <string>
const double SO_PIXEL_MOI_KM = 60.0;
const double SO_KM_MOI_PIXEL = 1.0 / SO_PIXEL_MOI_KM;
const double SO_PHUT_MOI_GIO = 60.0;

enum class LoaiDuong {
    DuongNoiBo = 0,
    DuongChinh = 1,
    CaoToc = 2
};

double tocDoMacDinhKmH(LoaiDuong loai);
bool docLoaiDuongTuChuoi(const std::string& layTen, LoaiDuong& out);

double doiPixelSangKm(double khoangCachPixel);
double tinhThoiGianDiPhut(double lengthKm, double speedKmh);
```

*Nguồn: `include/ambulance/road_type.hpp`, dòng 1–19.*


- `const double` ở phạm vi namespace trong header có **liên kết nội** (internal linkage) trong C++, nên include ở nhiều `.cpp` không gây lỗi "multiple definition".
- `enum class` tạo kiểu mạnh: phải viết `LoaiDuong::DuongChinh`, không so sánh ngầm với `int`. Các giá trị `= 0, 1, 2` được ghi tường minh để khớp `code` bên JS (`CAC_LOAI_DUONG.main.code = 1`).

```cpp
#include "ambulance/road_type.hpp"

using namespace std;

double tocDoMacDinhKmH(LoaiDuong loai) {
    double result = 0.0;

    switch (loai) {
        case LoaiDuong::DuongNoiBo:
            result = 30.0;
            break;
        case LoaiDuong::DuongChinh:
            result = 50.0;
            break;
        case LoaiDuong::CaoToc:
            result = 80.0;
            break;
    }

    return result;
}

bool docLoaiDuongTuChuoi(const string& layTen, LoaiDuong& loaiDuongKetQua) {
    if (layTen == "local") {
        loaiDuongKetQua = LoaiDuong::DuongNoiBo;
        return true;
    }

    if (layTen == "main") {
        loaiDuongKetQua = LoaiDuong::DuongChinh;
        return true;
    }

    if (layTen == "highway") {
        loaiDuongKetQua = LoaiDuong::CaoToc;
        return true;
    }

    return false;
}

double doiPixelSangKm(double khoangCachPixel) {
    const double result = khoangCachPixel * SO_KM_MOI_PIXEL;
    return result;
}

double tinhThoiGianDiPhut(double lengthKm, double speedKmh) {
    const double result = (lengthKm / speedKmh) * SO_PHUT_MOI_GIO;
    return result;
}
```

*Nguồn: `src/road_type.cpp`, dòng 1–50.*


- `switch` trên `enum class` không có `default`. Nếu sau này thêm loại đường mới mà quên `case`, `-Wall` (cụ thể là `-Wswitch`) sẽ cảnh báo, và vì có `-Werror` nên build hỏng ngay. Đây là cách "bắt lỗi quên" bằng compiler.
- `docLoaiDuongTuChuoi` trả `bool` và ghi kết quả qua tham chiếu. Đây là mẫu chung của cả dự án.
- `tinhThoiGianDiPhut` **không** kiểm tra `speedKmh > 0`. Việc kiểm tra nằm ở nơi sở hữu dữ liệu (`DoThi::themCanh`).

**Checkpoint 1:** build được `ambulance_core` chỉ với `road_type.cpp`.

**Bài tập:** (1) `tinhThoiGianDiPhut(2.0, 40.0)` = ? (đáp: 3 phút). (2) `docLoaiDuongTuChuoi("Main", x)` trả gì, vì sao? (3) Vì sao không đặt `using namespace std;` trong `road_type.hpp`?

## Bước 2. `geometry` — điểm, khoảng cách, so trùng

**Mục tiêu:** cung cấp cho `DoThi` hai phép hình học tối thiểu. **Lý thuyết:** mục 2.6.1.

```cpp
// geometry.hpp - Cac phep hinh hoc co ban ma DoThi su dung.
#pragma once

struct Diem {
    double x = 0.0;
    double y = 0.0;
};

double khoangCach(Diem a, Diem b);
bool cungMotDiem(Diem a, Diem b, double eps = 1e-6);
```

*Nguồn: `include/ambulance/geometry.hpp`, dòng 1–10.*


```cpp
#include "ambulance/geometry.hpp"

#include <cmath>

using namespace std;

double khoangCach(Diem a, Diem b) {
    const double dx = a.x - b.x;
    const double dy = a.y - b.y;
    const double dist = sqrt(dx * dx + dy * dy);
    return dist;
}

bool cungMotDiem(Diem a, Diem b, double eps) {
    const double dist = khoangCach(a, b);
    return dist < eps;
}
```

*Nguồn: `src/geometry.cpp`, dòng 1–17.*


- Tham số mặc định `eps = 1e-6` chỉ ghi ở **khai báo** (header), không ghi lại ở định nghĩa (`.cpp`). Ghi ở cả hai nơi là lỗi biên dịch.
- C++ chỉ giữ hai hàm này. Toàn bộ hình học "nặng" (hình chiếu, giao đoạn, polyline) nằm ở `web/js/core/geometry.js` (Bước 9).

**Checkpoint 2:** tự viết `main` nhỏ in `khoangCach({0,0},{3,4})`, phải ra `5`.

## Bước 3. `graph` — đồ thị bằng ma trận trọng số

**Mục tiêu:** lớp `DoThi` quản lý đỉnh, cạnh và ma trận trọng số đối xứng, với ID ổn định. **Lý thuyết:** ĐN 1, 3, 11 và mục 2.2.

### 3.1. Header

```cpp
// graph.hpp - Bieu dien do thi vo huong bang ma tran trong so.
#pragma once

#include <string>
#include <vector>

#include "ambulance/geometry.hpp"
#include "ambulance/road_type.hpp"

const double THOI_GIAN_VO_CUNG = 1e15;

struct Dinh {
    int id = -1;
    std::string nhan;
    double x = 0.0;
    double y = 0.0;
    bool laGiaoLo = false;
    bool dangHoatDong = true;

    Diem layToaDo() const {
        Diem result;
        result.x = x;
        result.y = y;
        return result;
    }
};

struct Canh {
    int id = -1;
    int u = -1;
    int v = -1;
    LoaiDuong loai = LoaiDuong::DuongNoiBo;
    double speedKmh = 30.0;
    double lengthKm = 0.0;
    double thoiGianPhut = 0.0;
    bool dangHoatDong = true;

};

class DoThi {
private:
    std::string nhanTuDongTiepTheo();

    std::vector<Dinh> danhSachDinh_;
    std::vector<Canh> danhSachCanh_;
    std::vector<std::vector<double>> maTranTrongSo_;

    int soLuongDinh_ = 0;
    int soLuongCanh_ = 0;
    int maDinhTiepTheo_ = 0;
    int maCanhTiepTheo_ = 0;
    int demNhanTuDong_ = 0;

public:
    bool themDinh(double toaDoX, double toaDoY, int& maDinhMoi);
    bool themDinh(double toaDoX, double toaDoY, const std::string& nhan,
                  bool laGiaoLo, int& maDinhMoi);
    bool diChuyenDinh(int maDinh, double toaDoX, double toaDoY,
                      bool tinhLaiCanh);
    bool xoaDinh(int maDinh);

    bool themCanh(int dinhDau, int dinhCuoi, LoaiDuong loaiDuong,
                  double chieuDaiKm, double tocDoKmH, int& maCanhMoi);
    bool themCanhCoThoiGian(int dinhDau, int dinhCuoi, LoaiDuong loaiDuong,
                            double chieuDaiKm, double thoiGianPhut,
                            int& maCanhMoi);
    bool xoaCanh(int maCanh);

    bool layDinh(int maDinh, Dinh& ketQua) const;
    bool layCanh(int maCanh, Canh& ketQua) const;

    bool coDinh(int maDinh) const;
    bool coCanh(int maCanh) const;
    int timCanh(int dinhDau, int dinhCuoi) const;
    double layTrongSo(int dinhDau, int dinhCuoi) const;

    std::vector<int> danhSachMaDinh() const;
    std::vector<int> layDanhSachMaCanh() const;

    int soLuongDinh() const {
        return soLuongDinh_;
    }

    int soLuongCanh() const {
        return soLuongCanh_;
    }

    // So chi so da cap phat, co the lon hon so dinh dang hoat dong khi da xoa dinh.
    int soChiSoDinh() const {
        return maDinhTiepTheo_;
    }

    bool kiemTraBatBien() const;
    void xoaDuLieu();
};

std::string taoNhan(int chiSo);
```

*Nguồn: `include/ambulance/graph.hpp`, dòng 1–97.*


Điểm cần nhớ:

- `THOI_GIAN_VO_CUNG` nằm ở đây (không phải ở `shortest_path.hpp`), vì ma trận của `DoThi` cần nó ngay từ khi tạo.
- `soLuongDinh()` (đỉnh đang hoạt động) khác `soChiSoDinh()` (số ID đã cấp, bằng kích thước ma trận). Dijkstra cần **cả hai**.
- Hàm đọc (`layDinh`, `layCanh`, `coDinh`, ...) đều có `const` ở cuối, nghĩa là không sửa đối tượng. Nhờ vậy thuật toán nhận `const DoThi&` mà vẫn gọi được chúng.

### 3.2. Sinh nhãn tự động A, B, …, Z, AA, AB, …

```cpp
string taoNhan(int chiSo) {
    string nhan;
    int soDuong = chiSo + 1;

    while (soDuong > 0) {
        const int phanDu = (soDuong - 1) % 26;
        nhan.push_back('A' + phanDu);
        soDuong = (soDuong - 1) / 26;
    }

    reverse(nhan.begin(), nhan.end());
    return nhan;
}

string DoThi::nhanTuDongTiepTheo() {
    while (true) {
        const string nhan = taoNhan(demNhanTuDong_);
        ++demNhanTuDong_;

        if (nhan == "I") {
            continue;
        }

        bool nhanDaDuocSuDung = false;
        for (const Dinh& dinh : danhSachDinh_) {
            if (dinh.dangHoatDong && dinh.nhan == nhan) {
                nhanDaDuocSuDung = true;
                break;
            }
        }

        if (!nhanDaDuocSuDung) {
            return nhan;
        }
    }
}
```

*Nguồn: `src/graph.cpp`, dòng 8–43.*


`taoNhan` là phép đổi sang **hệ cơ số 26 kiểu bảng tính** (không có chữ số 0): 0→A, 25→Z, 26→AA, 27→AB. Mẹo `(soDuong - 1) % 26` xử lý việc "không có chữ số 0". Nhãn `I` bị bỏ qua để không nhầm với nhãn giao lộ `I1, I2...` mà JS sinh ra. Test: `auto_label_A_to_Z_then_AA`.

### 3.3. Thêm đỉnh: mở rộng ma trận

```cpp
bool DoThi::themDinh(double toaDoX, double toaDoY, int& maDinhMoi) {
    const string nhan = nhanTuDongTiepTheo();
    return themDinh(toaDoX, toaDoY, nhan, false, maDinhMoi);
}

bool DoThi::themDinh(double toaDoX, double toaDoY, const string& nhan,
                     bool laGiaoLo, int& maDinhMoi) {
    maDinhMoi = -1;

    if (!isfinite(toaDoX) || !isfinite(toaDoY)) {
        return false;
    }

    Diem viTriMoi;
    viTriMoi.x = toaDoX;
    viTriMoi.y = toaDoY;

    for (const Dinh& dinh : danhSachDinh_) {
        if (!dinh.dangHoatDong) {
            continue;
        }

        if (cungMotDiem(dinh.layToaDo(), viTriMoi)) {
            return false;
        }
    }

    Dinh dinhMoi;
    dinhMoi.id = maDinhTiepTheo_;
    dinhMoi.nhan = nhan;
    dinhMoi.x = toaDoX;
    dinhMoi.y = toaDoY;
    dinhMoi.laGiaoLo = laGiaoLo;
    dinhMoi.dangHoatDong = true;

    danhSachDinh_.push_back(dinhMoi);

    const int soChiSoDinh = maDinhTiepTheo_ + 1;
    for (vector<double>& hang : maTranTrongSo_) {
        hang.push_back(THOI_GIAN_VO_CUNG);
    }

    vector<double> hangMoi(soChiSoDinh, THOI_GIAN_VO_CUNG);
    hangMoi[maDinhTiepTheo_] = 0.0;
    maTranTrongSo_.push_back(hangMoi);

    maDinhMoi = maDinhTiepTheo_;
    ++maDinhTiepTheo_;
    ++soLuongDinh_;
    return true;
}
```

*Nguồn: `src/graph.cpp`, dòng 45–95.*


Diễn giải theo ma trận: trước khi thêm, ma trận có kích thước $N \times N$ với $N$ = `maDinhTiepTheo_`.

1. Mỗi hàng cũ được `push_back` thêm một cột $\infty$, thành $N \times (N+1)$.
2. Thêm hàng mới dài $N+1$, toàn $\infty$, riêng ô chéo bằng 0, thành $(N+1) \times (N+1)$.
3. ID mới = $N$ = vị trí cuối vector, nên **ID = chỉ số**.

Việc từ chối đỉnh trùng vị trí (`cungMotDiem`) giúp tránh hai đỉnh chồng lên nhau mà không nối được với nhau (mục 3.2).

### 3.4. Xóa đỉnh: đánh dấu, không xóa vật lý

```cpp
bool DoThi::xoaDinh(int maDinh) {
    if (!coDinh(maDinh)) {
        return false;
    }

    for (Canh& canh : danhSachCanh_) {
        if (!canh.dangHoatDong) {
            continue;
        }

        if (canh.u == maDinh || canh.v == maDinh) {
            canh.dangHoatDong = false;
            --soLuongCanh_;
        }
    }

    for (int i = 0; i < maDinhTiepTheo_; ++i) {
        maTranTrongSo_[maDinh][i] = THOI_GIAN_VO_CUNG;
        maTranTrongSo_[i][maDinh] = THOI_GIAN_VO_CUNG;
    }

    danhSachDinh_[maDinh].dangHoatDong = false;
    --soLuongDinh_;
    return true;
}
```

*Nguồn: `src/graph.cpp`, dòng 151–175.*


- Mọi cạnh liên thuộc bị đánh dấu xóa (giảm `soLuongCanh_`).
- Vòng `for (int i = 0; i < maDinhTiepTheo_; ++i)` chạy qua **cả** `i == maDinh`, nên ô chéo `[maDinh][maDinh]` cũng thành $\infty$. `kiemTraBatBien()` dựa vào quy ước này để nhận biết đỉnh đã chết.
- Không gọi `erase`. Nếu `erase`, mọi đỉnh phía sau dịch lên một vị trí, ID không còn bằng chỉ số, và Web (đang giữ ID cũ) sẽ trỏ sai.

### 3.5. Thêm cạnh (tính thời gian từ tốc độ)

```cpp
bool DoThi::themCanh(int dinhDau, int dinhCuoi, LoaiDuong loaiDuong,
                     double chieuDaiKm, double tocDoKmH, int& maCanhMoi) {
    maCanhMoi = -1;

    if (!coDinh(dinhDau) || !coDinh(dinhCuoi) || dinhDau == dinhCuoi) {
        return false;
    }

    const double tocDoMacDinh = tocDoMacDinhKmH(loaiDuong);
    if (!isfinite(tocDoMacDinh) || tocDoMacDinh <= 0.0) {
        return false;
    }

    if (!isfinite(tocDoKmH)) {
        return false;
    }

    if (tocDoKmH <= 0.0) {
        tocDoKmH = tocDoMacDinh;
    }

    if (chieuDaiKm <= 0.0) {
        const double khoangCachPixel = khoangCach(
            danhSachDinh_[dinhDau].layToaDo(),
            danhSachDinh_[dinhCuoi].layToaDo());
        chieuDaiKm = doiPixelSangKm(khoangCachPixel);
    }

    if (!isfinite(chieuDaiKm) || chieuDaiKm <= 0.0) {
        return false;
    }

    if (timCanh(dinhDau, dinhCuoi) != -1) {
        return false;
    }

    Canh canhMoi;
    canhMoi.id = maCanhTiepTheo_;
    canhMoi.u = dinhDau;
    canhMoi.v = dinhCuoi;
    canhMoi.loai = loaiDuong;
    canhMoi.speedKmh = tocDoKmH;
    canhMoi.lengthKm = chieuDaiKm;
    canhMoi.thoiGianPhut = tinhThoiGianDiPhut(
        chieuDaiKm, tocDoKmH);
    canhMoi.dangHoatDong = true;

    danhSachCanh_.push_back(canhMoi);
    maTranTrongSo_[dinhDau][dinhCuoi] = canhMoi.thoiGianPhut;
    maTranTrongSo_[dinhCuoi][dinhDau] = canhMoi.thoiGianPhut;

    maCanhMoi = maCanhTiepTheo_;
    ++maCanhTiepTheo_;
    ++soLuongCanh_;
    return true;
}
```

*Nguồn: `src/graph.cpp`, dòng 177–232.*


Thứ tự kiểm tra rất có chủ đích:

1. Hai đầu tồn tại và khác nhau (chặn khuyên).
2. Tốc độ: không hữu hạn (NaN/∞) thì **từ chối**; $\le 0$ thì **dùng mặc định** theo loại đường.
3. Chiều dài $\le 0$ thì **tự tính** từ tọa độ (px → km).
4. Chặn cạnh song song bằng `timCanh`.
5. Ghi **cả hai ô** đối xứng của ma trận.

Tham số `tocDoKmH` và `chieuDaiKm` được truyền **theo giá trị**, nên hàm được phép gán lại chúng mà không ảnh hưởng bên gọi.

### 3.6. Thêm cạnh khi đã biết thời gian (dữ liệu HCMUE)

```cpp
bool DoThi::themCanhCoThoiGian(int dinhDau, int dinhCuoi,
                               LoaiDuong loaiDuong, double chieuDaiKm,
                               double thoiGianPhut, int& maCanhMoi) {
    maCanhMoi = -1;

    if (!coDinh(dinhDau) || !coDinh(dinhCuoi) || dinhDau == dinhCuoi) {
        return false;
    }

    if (!isfinite(chieuDaiKm) || chieuDaiKm <= 0.0) {
        return false;
    }

    if (!isfinite(thoiGianPhut) || thoiGianPhut <= 0.0) {
        return false;
    }

    if (timCanh(dinhDau, dinhCuoi) != -1) {
        return false;
    }

    const double tocDoKmH = chieuDaiKm * SO_PHUT_MOI_GIO / thoiGianPhut;
    if (!isfinite(tocDoKmH) || tocDoKmH <= 0.0) {
        return false;
    }

    Canh canhMoi;
    canhMoi.id = maCanhTiepTheo_;
    canhMoi.u = dinhDau;
    canhMoi.v = dinhCuoi;
    canhMoi.loai = loaiDuong;
    canhMoi.speedKmh = tocDoKmH;
    canhMoi.lengthKm = chieuDaiKm;
    canhMoi.thoiGianPhut = thoiGianPhut;
    canhMoi.dangHoatDong = true;

    danhSachCanh_.push_back(canhMoi);
    maTranTrongSo_[dinhDau][dinhCuoi] = thoiGianPhut;
    maTranTrongSo_[dinhCuoi][dinhDau] = thoiGianPhut;

    maCanhMoi = maCanhTiepTheo_;
    ++maCanhTiepTheo_;
    ++soLuongCanh_;
    return true;
}
```

*Nguồn: `src/graph.cpp`, dòng 234–278.*


Hàm này giữ nguyên `thoiGianPhut` lấy từ JSON và **suy ngược** tốc độ $v = L \cdot 60 / t$, để bất biến $t = L/v \cdot 60$ vẫn đúng. Nếu nạp HCMUE bằng `themCanh()`, thời gian sẽ bị tính lại theo tốc độ truyền vào, và kết quả Dijkstra có thể lệch khỏi dữ liệu đã biên tập.

### 3.7. Xóa cạnh, đọc, tra cứu

```cpp
bool DoThi::xoaCanh(int maCanh) {
    if (!coCanh(maCanh)) {
        return false;
    }

    const Canh& canh = danhSachCanh_[maCanh];
    maTranTrongSo_[canh.u][canh.v] = THOI_GIAN_VO_CUNG;
    maTranTrongSo_[canh.v][canh.u] = THOI_GIAN_VO_CUNG;

    danhSachCanh_[maCanh].dangHoatDong = false;
    --soLuongCanh_;
    return true;
}

bool DoThi::layDinh(int maDinh, Dinh& ketQua) const {
    ketQua = Dinh();

    if (!coDinh(maDinh)) {
        return false;
    }

    ketQua = danhSachDinh_[maDinh];
    return true;
}

bool DoThi::layCanh(int maCanh, Canh& ketQua) const {
    ketQua = Canh();

    if (!coCanh(maCanh)) {
        return false;
    }

    ketQua = danhSachCanh_[maCanh];
    return true;
}


bool DoThi::coDinh(int maDinh) const {
    if (maDinh < 0 || maDinh >= maDinhTiepTheo_) {
        return false;
    }

    return danhSachDinh_[maDinh].dangHoatDong;
}

bool DoThi::coCanh(int maCanh) const {
    if (maCanh < 0 || maCanh >= maCanhTiepTheo_) {
        return false;
    }

    return danhSachCanh_[maCanh].dangHoatDong;
}

int DoThi::timCanh(int dinhDau, int dinhCuoi) const {
    if (!coDinh(dinhDau) || !coDinh(dinhCuoi)) {
        return -1;
    }

    for (const Canh& canh : danhSachCanh_) {
        if (!canh.dangHoatDong) {
            continue;
        }

        if ((canh.u == dinhDau && canh.v == dinhCuoi) ||
            (canh.u == dinhCuoi && canh.v == dinhDau)) {
            return canh.id;
        }
    }

    return -1;
}

double DoThi::layTrongSo(int dinhDau, int dinhCuoi) const {
    if (!coDinh(dinhDau) || !coDinh(dinhCuoi)) {
        return THOI_GIAN_VO_CUNG;
    }

    return maTranTrongSo_[dinhDau][dinhCuoi];
}

vector<int> DoThi::danhSachMaDinh() const {
    vector<int> ketQua;

    for (const Dinh& dinh : danhSachDinh_) {
        if (dinh.dangHoatDong) {
            ketQua.push_back(dinh.id);
        }
    }

    return ketQua;
}

vector<int> DoThi::layDanhSachMaCanh() const {
    vector<int> ketQua;

    for (const Canh& canh : danhSachCanh_) {
        if (canh.dangHoatDong) {
            ketQua.push_back(canh.id);
        }
    }

    return ketQua;
}
```

*Nguồn: `src/graph.cpp`, dòng 280–382.*


- `layDinh`/`layCanh` **reset** tham số kết quả trước (`ketQua = Dinh();`). Nhờ vậy, khi trả `false`, bên gọi không vô tình đọc dữ liệu rác của lần gọi trước.
- `coDinh` kiểm tra biên trước khi truy cập vector. Mọi hàm khác đều đi qua `coDinh`/`coCanh`, nên không bao giờ truy cập ngoài mảng.
- `timCanh` quét toàn bộ danh sách cạnh, $O(m)$. Hàm này chỉ dùng khi truy vết đường (mỗi bước một lần) và khi chặn cạnh song song, nên không ảnh hưởng độ phức tạp của Dijkstra.

### 3.8. Kiểm tra bất biến

```cpp
bool DoThi::kiemTraBatBien() const {
    const int soChiSoDinhTrongVector = danhSachDinh_.size();
    const int soChiSoCanhTrongVector = danhSachCanh_.size();
    const int soHangMaTran = maTranTrongSo_.size();

    if (soChiSoDinhTrongVector != maDinhTiepTheo_) {
        return false;
    }

    if (soChiSoCanhTrongVector != maCanhTiepTheo_) {
        return false;
    }

    if (soHangMaTran != maDinhTiepTheo_) {
        return false;
    }

    int soDinhHoatDong = 0;
    int soCanhHoatDong = 0;

    vector<vector<bool>> coCanhTrongDoThi(
        maDinhTiepTheo_, vector<bool>(maDinhTiepTheo_, false));

    for (int u = 0; u < maDinhTiepTheo_; ++u) {
        const int soCot = maTranTrongSo_[u].size();
        if (soCot != maDinhTiepTheo_) {
            return false;
        }

        if (danhSachDinh_[u].id != u) {
            return false;
        }

        if (danhSachDinh_[u].dangHoatDong) {
            ++soDinhHoatDong;

            if (!isfinite(danhSachDinh_[u].x) ||
                !isfinite(danhSachDinh_[u].y)) {
                return false;
            }

            if (maTranTrongSo_[u][u] != 0.0) {
                return false;
            }
        } else {
            if (maTranTrongSo_[u][u] != THOI_GIAN_VO_CUNG) {
                return false;
            }
        }

        for (int v = 0; v < maDinhTiepTheo_; ++v) {
            if (maTranTrongSo_[u][v] != maTranTrongSo_[v][u]) {
                return false;
            }

            if (!danhSachDinh_[u].dangHoatDong ||
                !danhSachDinh_[v].dangHoatDong) {
                if (maTranTrongSo_[u][v] != THOI_GIAN_VO_CUNG) {
                    return false;
                }
            }
        }
    }

    for (int maCanh = 0; maCanh < maCanhTiepTheo_; ++maCanh) {
        const Canh& canh = danhSachCanh_[maCanh];

        if (canh.id != maCanh) {
            return false;
        }

        if (!canh.dangHoatDong) {
            continue;
        }

        ++soCanhHoatDong;

        if (!coDinh(canh.u) || !coDinh(canh.v) || canh.u == canh.v) {
            return false;
        }

        if (!isfinite(canh.lengthKm) || canh.lengthKm <= 0.0) {
            return false;
        }

        if (!isfinite(canh.speedKmh) || canh.speedKmh <= 0.0) {
            return false;
        }

        if (!isfinite(canh.thoiGianPhut) || canh.thoiGianPhut <= 0.0) {
            return false;
        }

        if (coCanhTrongDoThi[canh.u][canh.v]) {
            return false;
        }

        coCanhTrongDoThi[canh.u][canh.v] = true;
        coCanhTrongDoThi[canh.v][canh.u] = true;

        if (fabs(maTranTrongSo_[canh.u][canh.v] - canh.thoiGianPhut) > 1e-12) {
            return false;
        }

        const double thoiGianTheoTocDo = tinhThoiGianDiPhut(
            canh.lengthKm, canh.speedKmh);

        if (fabs(canh.thoiGianPhut - thoiGianTheoTocDo) > 1e-12) {
            return false;
        }
    }

    if (soDinhHoatDong != soLuongDinh_) {
        return false;
    }

    if (soCanhHoatDong != soLuongCanh_) {
        return false;
    }

    for (int u = 0; u < maDinhTiepTheo_; ++u) {
        for (int v = u + 1; v < maDinhTiepTheo_; ++v) {
            const bool coTrongSo =
                maTranTrongSo_[u][v] < THOI_GIAN_VO_CUNG;
            const bool coCanh = coCanhTrongDoThi[u][v];

            if (coTrongSo != coCanh) {
                return false;
            }
        }
    }

    return true;
}
```

*Nguồn: `src/graph.cpp`, dòng 384–517.*


Danh sách bất biến mà hàm kiểm tra:

1. Kích thước `danhSachDinh_`, `danhSachCanh_` và ma trận khớp với các bộ đếm ID.
2. `danhSachDinh_[u].id == u` và `danhSachCanh_[e].id == e`, tức ID bằng chỉ số.
3. Đỉnh sống có chéo = 0; đỉnh chết có chéo = ∞, cả hàng và cột = ∞.
4. Ma trận đối xứng.
5. Cạnh sống có hai đầu sống, khác nhau, $L, v, t$ hữu hạn và dương, không trùng cặp đỉnh.
6. `W[u][v]` khớp `thoiGianPhut`, và `thoiGianPhut` khớp $L/v \cdot 60$.
7. **Ô hữu hạn ngoài đường chéo ⇔ có cạnh**, tức ma trận không chứa "cạnh ma".
8. Bộ đếm `soLuongDinh_`, `soLuongCanh_` đúng.

Test `stress_random_add_remove_keeps_invariants` thêm/xóa ngẫu nhiên hàng trăm lần và gọi hàm này sau mỗi thao tác. Đây là kỹ thuật **stress test** quen thuộc trong CP.

### 3.9. Khung test tự viết

```cpp
#define TF_CONCAT_INNER(a, b) a##b
#define TF_CONCAT(a, b) TF_CONCAT_INNER(a, b)

#define TEST_CASE(layTen)                                                       \
    static void layTen();                                                       \
    static testfw::DangKyKiemThu TF_CONCAT(registrar_, layTen)(#layTen, &layTen);       \
    static void layTen()

#define CHECK(cond)                                                           \
    do {                                                                      \
        ++testfw::tongSoLanKiemTra();                                              \
        if (!(cond)) testfw::baoLoiKiemThu(__FILE__, __LINE__, "CHECK(" #cond ")"); \
    } while (0)

#define CHECK_NEAR(actual, expected, eps)                                     \
    do {                                                                      \
        ++testfw::tongSoLanKiemTra();                                              \
        const double tf_a = actual;                      \
        const double tf_e = expected;                    \
        if (!(std::fabs(tf_a - tf_e) <= (eps))) {                             \
            testfw::baoLoiKiemThu(__FILE__, __LINE__,                         \
                std::string("CHECK_NEAR(" #actual ", " #expected "): ") +     \
                std::to_string(tf_a) + " != " + std::to_string(tf_e));        \
        }                                                                     \
    } while (0)

#define TEST_MAIN(suite)                    \
    int main() {                             \
        return testfw::chayTatCaKiemThu(suite); \
    }
```

*Nguồn: `tests/test_framework.hpp`, dòng 67–96.*


- `TEST_CASE(ten)` vừa **khai báo** hàm `ten`, vừa tạo một biến `static` mà constructor của nó **đăng ký** hàm vào danh sách test (chạy trước `main`). Sau macro là phần thân hàm.
- `CHECK(cond)` tăng bộ đếm phép kiểm tra và ghi lỗi kèm `__FILE__:__LINE__`.
- `CHECK_NEAR(a, b, eps)` so sánh số thực với sai số, vì so `==` với số thực thường sai do làm tròn.

Một test mẫu:

```cpp
TEST_CASE(weight_matrix_is_symmetric_and_uses_infinity_without_edge) {
    DoThi doThi;
    const int a = taoDinhKiemThu(doThi, 0.0, 0.0);
    const int b = taoDinhKiemThu(doThi, 60.0, 0.0);
    const int c = taoDinhKiemThu(doThi, 120.0, 0.0);

    CHECK(doThi.layTrongSo(a, b) == THOI_GIAN_VO_CUNG);
    CHECK(doThi.layTrongSo(b, a) == THOI_GIAN_VO_CUNG);

    int maCanh = -1;
    CHECK(doThi.themCanh(a, b, LoaiDuong::DuongChinh, 1.0, 0.0, maCanh));
    CHECK_NEAR(doThi.layTrongSo(a, b), 1.2, 1e-12);
    CHECK_NEAR(doThi.layTrongSo(b, a), 1.2, 1e-12);
    CHECK(doThi.layTrongSo(a, c) == THOI_GIAN_VO_CUNG);

    CHECK(doThi.xoaCanh(maCanh));
    CHECK(doThi.layTrongSo(a, b) == THOI_GIAN_VO_CUNG);
    CHECK(doThi.layTrongSo(b, a) == THOI_GIAN_VO_CUNG);
    CHECK(doThi.kiemTraBatBien());
}

TEST_CASE(removing_nodes_keeps_old_ids_and_new_ids_do_not_shift) {
    DoThi doThi;
    const int a = taoDinhKiemThu(doThi, 0.0, 0.0);
    const int b = taoDinhKiemThu(doThi, 60.0, 0.0);
    const int c = taoDinhKiemThu(doThi, 120.0, 0.0);

    int maCanh = -1;
    CHECK(doThi.themCanh(a, c, LoaiDuong::DuongChinh, 2.0, 0.0, maCanh));
    CHECK(doThi.xoaDinh(b));

    int d = -1;
    CHECK(doThi.themDinh(180.0, 0.0, d));
    CHECK(d == 3);
    CHECK(doThi.coDinh(a));
    CHECK(!doThi.coDinh(b));
    CHECK(doThi.coDinh(c));
    CHECK(doThi.coDinh(d));
    CHECK(doThi.timCanh(a, c) == maCanh);
    CHECK(doThi.kiemTraBatBien());
}

TEST_MAIN("Phase 1 - Core Graph")
```

*Nguồn: `tests/test_phase1_graph.cpp`, dòng 201–243.*


**Lỗi hay gặp ở Bước 3:**

- Chỉ ghi `W[u][v]` mà quên `W[v][u]`: đồ thị thành có hướng, và bất biến số 4 hỏng.
- Dùng `erase` khi xóa: ID dồn, test `removing_nodes_keeps_old_ids_and_new_ids_do_not_shift` hỏng.
- Quên đặt chéo của đỉnh mới bằng 0, hoặc quên đặt chéo đỉnh xóa bằng ∞.
- Nhầm `soLuongDinh()` với `soChiSoDinh()` khi cấp phát mảng: truy cập ngoài mảng.

**Checkpoint 3:** thêm `src/graph.cpp` và `tests/test_phase1_graph.cpp` vào CMake. Chạy `./build/test_phase1_graph`, phải được **11/11 test case, 66 phép kiểm tra**.

**Bài tập:** (1) Vẽ ma trận sau khi: thêm 4 đỉnh, nối 0–1, 1–2, 2–3, rồi xóa cạnh 1–2. (2) Vì sao `kiemTraBatBien` cần bất biến số 7? (3) `taoNhan(51)` = ? (đáp: `AZ`).

## Bước 4. `shortest_path` — Dijkstra, truy vết, ma trận mọi cặp

**Lý thuyết:** toàn bộ mục 2.3 (đọc kỹ ví dụ chạy tay 2.3.6 trước khi gõ).

### 4.1. Header

```cpp
// shortest_path.hpp - Dijkstra va ma tran thoi gian giua cac dinh.
#pragma once

#include <vector>

#include "ambulance/graph.hpp"

struct CayDuongDiNganNhat {
    int maDinhNguon = -1;
    std::vector<double> dist;
    std::vector<int> dinhCha;
};

struct KetQuaDuongDi {
    bool coDuongDi = false;
    double thoiGianPhut = THOI_GIAN_VO_CUNG;
    double lengthKm = 0.0;
    std::vector<int> danhSachDinh;
    std::vector<int> danhSachCanh;
};

struct MaTranKhoangCach {
    std::vector<int> danhSachMaDinh;
    std::vector<std::vector<double>> thoiGian;

    int soLuongDinh() const {
        const int result = danhSachMaDinh.size();
        return result;
    }
};

bool dijkstra(const DoThi& doThi, int dinhNguon,
              CayDuongDiNganNhat& ketQua);
bool truyVetDuongDi(const DoThi& doThi,
                    const CayDuongDiNganNhat& cayDuongDi,
                    int dinhDich, KetQuaDuongDi& ketQua);
KetQuaDuongDi daoNguocDuongDi(const KetQuaDuongDi& duongDi);
bool timDuongDiNganNhatTrenDoThi(const DoThi& doThi, int dinhNguon,
                                  int dinhDich, KetQuaDuongDi& ketQua);
bool dijkstraTatCaCapDinh(const DoThi& doThi,
                          MaTranKhoangCach& maTranKetQua);
```

*Nguồn: `include/ambulance/shortest_path.hpp`, dòng 1–41.*


- `CayDuongDiNganNhat`: kết quả Dijkstra một nguồn. `dist` và `dinhCha` có độ dài `soChiSoDinh()` và **đánh chỉ số bằng ID nội bộ**. Điều này làm được vì ID = chỉ số (Bước 3).
- `KetQuaDuongDi`: một đường đi cụ thể. Khởi tạo `thoiGianPhut = THOI_GIAN_VO_CUNG`, `coDuongDi = false`.
- `MaTranKhoangCach`: ma trận **nén**, chỉ gồm đỉnh hoạt động, kèm `danhSachMaDinh` để đổi chỉ số hàng/cột sang ID.

### 4.2. Dijkstra

```cpp
bool dijkstra(const DoThi& doThi, int dinhNguon,
              CayDuongDiNganNhat& ketQua) {
    ketQua = CayDuongDiNganNhat();

    if (!doThi.coDinh(dinhNguon)) {
        return false;
    }

    const int soChiSoDinh = doThi.soChiSoDinh();
    const int soLuongDinh = doThi.soLuongDinh();

    ketQua.maDinhNguon = dinhNguon;
    ketQua.dist.assign(soChiSoDinh, THOI_GIAN_VO_CUNG);
    ketQua.dinhCha.assign(soChiSoDinh, -1);

    vector<bool> daXet(soChiSoDinh, false);
    ketQua.dist[dinhNguon] = 0.0;

    for (int lap = 0; lap < soLuongDinh; ++lap) {
        int dinhNhoNhat = -1;
        double thoiGianNhoNhat = THOI_GIAN_VO_CUNG;

        for (int i = 0; i < soChiSoDinh; ++i) {
            if (!doThi.coDinh(i)) {
                continue;
            }

            if (daXet[i]) {
                continue;
            }

            if (ketQua.dist[i] < thoiGianNhoNhat) {
                dinhNhoNhat = i;
                thoiGianNhoNhat = ketQua.dist[i];
            }
        }

        if (dinhNhoNhat == -1) {
            break;
        }

        daXet[dinhNhoNhat] = true;

        for (int dinhKe = 0; dinhKe < soChiSoDinh; ++dinhKe) {
            if (!doThi.coDinh(dinhKe) || daXet[dinhKe]) {
                continue;
            }

            const double trongSo = doThi.layTrongSo(dinhNhoNhat, dinhKe);
            if (trongSo >= THOI_GIAN_VO_CUNG) {
                continue;
            }

            const double thoiGianMoi = ketQua.dist[dinhNhoNhat] + trongSo;
            if (thoiGianMoi < ketQua.dist[dinhKe]) {
                ketQua.dist[dinhKe] = thoiGianMoi;
                ketQua.dinhCha[dinhKe] = dinhNhoNhat;
            }
        }
    }

    return true;
}
```

*Nguồn: `src/shortest_path.cpp`, dòng 7–69.*


Đối chiếu với mã giả 2.3.3:

| Mã giả | Code |
|---|---|
| `dist[v] = ∞, cha[v] = -1` | `assign(soChiSoDinh, THOI_GIAN_VO_CUNG)`, `assign(soChiSoDinh, -1)` |
| lặp tối đa $n$ lần | `for (int lap = 0; lap < soLuongDinh; ++lap)` |
| chọn $u$ chưa xét có `dist` nhỏ nhất | vòng `for (int i ...)` với hai lần `continue` (đỉnh chết, đỉnh đã xét) |
| không còn $u$ thì dừng | `if (dinhNhoNhat == -1) break;`. Lưu ý: đỉnh có `dist = ∞` không bao giờ thỏa `< thoiGianNhoNhat` (ban đầu = ∞), nên đỉnh không tới được tự động bị bỏ |
| nới lỏng mọi $v$ kề $u$ | vòng `for (int dinhKe ...)` + `layTrongSo` + `if (trongSo >= ∞) continue` |

Đây là cách viết **ma trận** của Dijkstra, giống hệt bài thực hành `a[u][v]`. "Duyệt đỉnh kề" được thay bằng "duyệt mọi đỉnh và bỏ qua ô ∞".

### 4.3. Truy vết đường đi

```cpp
bool truyVetDuongDi(const DoThi& doThi,
                    const CayDuongDiNganNhat& cayDuongDi,
                    int dinhDich, KetQuaDuongDi& ketQua) {
    ketQua = KetQuaDuongDi();

    if (!doThi.coDinh(dinhDich)) {
        return false;
    }

    const int soGiaTriDist = cayDuongDi.dist.size();
    const int soGiaTriCha = cayDuongDi.dinhCha.size();
    if (dinhDich >= soGiaTriDist || dinhDich >= soGiaTriCha) {
        return false;
    }

    if (cayDuongDi.maDinhNguon < 0 ||
        !doThi.coDinh(cayDuongDi.maDinhNguon)) {
        return false;
    }

    if (cayDuongDi.dist[dinhDich] >= THOI_GIAN_VO_CUNG) {
        return true;
    }

    ketQua.coDuongDi = true;
    ketQua.thoiGianPhut = cayDuongDi.dist[dinhDich];

    int dinhHienTai = dinhDich;
    ketQua.danhSachDinh.push_back(dinhHienTai);

    int soBuoc = 0;
    while (dinhHienTai != cayDuongDi.maDinhNguon) {
        if (soBuoc >= doThi.soLuongDinh()) {
            ketQua = KetQuaDuongDi();
            return false;
        }

        const int dinhCha = cayDuongDi.dinhCha[dinhHienTai];
        if (!doThi.coDinh(dinhCha)) {
            ketQua = KetQuaDuongDi();
            return false;
        }

        const int maCanh = doThi.timCanh(dinhHienTai, dinhCha);
        Canh canh;
        if (!doThi.layCanh(maCanh, canh)) {
            ketQua = KetQuaDuongDi();
            return false;
        }

        ketQua.danhSachCanh.push_back(maCanh);
        ketQua.lengthKm += canh.lengthKm;
        dinhHienTai = dinhCha;
        ketQua.danhSachDinh.push_back(dinhHienTai);
        ++soBuoc;
    }

    reverse(ketQua.danhSachDinh.begin(), ketQua.danhSachDinh.end());
    reverse(ketQua.danhSachCanh.begin(), ketQua.danhSachCanh.end());
    return true;
}
```

*Nguồn: `src/shortest_path.cpp`, dòng 71–131.*


1. Không tới được (`dist >= ∞`) thì trả `true` với `coDuongDi = false`. Đây là **kết quả hợp lệ**, không phải lỗi; `CoreApi` xuất `"reachable": false`.
2. Đi ngược theo `dinhCha` từ đích về nguồn. Mỗi bước tìm lại ID cạnh bằng `timCanh` và cộng `lengthKm`.
3. **Khóa an toàn** `soBuoc >= soLuongDinh()`: một đường đi sơ cấp có tối đa $n-1$ cạnh. Nếu đi quá $n$ bước tức là mảng cha bị hỏng (có chu trình), nên dừng và trả `false` thay vì lặp vô hạn.
4. `reverse` cả hai danh sách để được thứ tự nguồn → đích.

Lưu ý: `thoiGianPhut` lấy trực tiếp từ `dist[dinhDich]` của Dijkstra, còn `lengthKm` được **cộng dồn lại** khi truy vết. Dijkstra tối ưu theo thời gian, nên chiều dài chỉ là thông tin đi kèm.

### 4.4. Đảo đường, gộp hai bước, ma trận mọi cặp

```cpp
KetQuaDuongDi daoNguocDuongDi(const KetQuaDuongDi& duongDi) {
    KetQuaDuongDi ketQua = duongDi;

    reverse(ketQua.danhSachDinh.begin(), ketQua.danhSachDinh.end());
    reverse(ketQua.danhSachCanh.begin(), ketQua.danhSachCanh.end());
    return ketQua;
}

bool timDuongDiNganNhatTrenDoThi(const DoThi& doThi, int dinhNguon,
                                  int dinhDich, KetQuaDuongDi& ketQua) {
    ketQua = KetQuaDuongDi();

    CayDuongDiNganNhat cayDuongDi;
    const bool daChayDijkstra = dijkstra(doThi, dinhNguon, cayDuongDi);
    if (!daChayDijkstra) {
        return false;
    }

    return truyVetDuongDi(doThi, cayDuongDi, dinhDich, ketQua);
}

bool dijkstraTatCaCapDinh(const DoThi& doThi,
                          MaTranKhoangCach& maTranKetQua) {
    maTranKetQua = MaTranKhoangCach();
    maTranKetQua.danhSachMaDinh = doThi.danhSachMaDinh();

    const int soLuongDinh = maTranKetQua.soLuongDinh();
    maTranKetQua.thoiGian.assign(
        soLuongDinh,
        vector<double>(soLuongDinh, THOI_GIAN_VO_CUNG)
    );

    for (int i = 0; i < soLuongDinh; ++i) {
        const int maDinhNguon = maTranKetQua.danhSachMaDinh[i];

        CayDuongDiNganNhat cayDuongDi;
        const bool daChayDijkstra = dijkstra(doThi, maDinhNguon, cayDuongDi);
        if (!daChayDijkstra) {
            return false;
        }

        for (int j = 0; j < soLuongDinh; ++j) {
            const int maDinhDich = maTranKetQua.danhSachMaDinh[j];
            maTranKetQua.thoiGian[i][j] = cayDuongDi.dist[maDinhDich];
        }
    }

    return true;
}
```

*Nguồn: `src/shortest_path.cpp`, dòng 133–181.*


- `daoNguocDuongDi` nhận `const&`, **sao chép** rồi đảo, nên không sửa bản gốc.
- `dijkstraTatCaCapDinh`: hàng $i$ = Dijkstra từ `danhSachMaDinh[i]`. Ô $(i,j)$ = `cay.dist[danhSachMaDinh[j]]`, tức đổi chỉ số ma trận sang ID để đọc `dist`.

**Lỗi hay gặp ở Bước 4:**

- Dùng `soLuongDinh()` làm kích thước `dist`: sai ngay khi có đỉnh bị xóa (test `dijkstra_works_with_deleted_node_id_holes`).
- Nới lỏng cả đỉnh đã xét: vẫn đúng kết quả nhưng tốn thêm phép tính; code bỏ qua bằng `daXet[dinhKe]`.
- Coi "không có đường" là lỗi và trả `false`: `CoreApi` khi đó sẽ báo `shortestPath/dijkstra` thay vì `reachable: false`.

**Checkpoint 4:** chạy tay ví dụ 2.3.6 rồi so với code. Sau Bước 5, chạy `test_phase3_paths_stations`.

**Bài tập:** (1) Trên đồ thị demo, chạy tay Dijkstra từ F. (2) Vì sao `truyVetDuongDi` cần `timCanh` mà không lưu "cạnh cha"? (đáp: struct gọn hơn; vì là đơn đồ thị nên cặp đỉnh xác định duy nhất một cạnh.) (3) Độ phức tạp của `dijkstraTatCaCapDinh`?

## Bước 5. `station_placement` — K-Center Exact

**Lý thuyết:** mục 2.4 (đặc biệt 2.4.3 và bảng 15 tổ hợp ở 2.4.5).

```cpp
// station_placement.hpp — K-Center Exact (minimax) đặt vị trí trạm cấp cứu.
//
// Bài toán: chọn S ⊆ V, |S| = k sao cho max_{v∈V} min_{s∈S} d(s,v) nhỏ nhất,
// với d là thời gian đi ngắn nhất trên đồ thị (Dijkstra), đơn vị phút.
//
// Bản rút gọn chỉ giữ vét cạn chinhXac. Không heuristic, không K-Median.
#pragma once

#include <vector>

#include "ambulance/graph.hpp"
struct PhanCongTram {
    int maDinh = -1;         // đỉnh được gán
    int maTram = -1;  // trạm gần nhất
    double thoiGianPhut = 0.0;    // thời gian đi ngắn nhất tới trạm
};

struct KetQuaDatTramChinhXac {
    std::vector<int> danhSachMaTram;  // đúng k ID, tăng dần (lexicographic)
    double thoiGianLonNhatPhut = 0.0;          // objective minimax (phút)
    bool chinhXac = true;
    std::vector<PhanCongTram> danhSachPhanCong;  // mỗi node đúng một assignment
};

// Trả false nếu k không hợp lệ hoặc không có nghiệm hữu hạn.
bool tinhViTriDatTramChinhXac(const DoThi& doThi, int soTramCanDat,
                               KetQuaDatTramChinhXac& ketQua);
```

*Nguồn: `include/ambulance/station_placement.hpp`, dòng 1–27.*


### 5.1. Đệ quy sinh tổ hợp

```cpp
const double SAI_SO_SO_SANH = 1e-12;

void timToHopTram(const MaTranKhoangCach& maTranThoiGian,
                  int soTramCanDat, int viTriBatDau,
                  vector<int>& cacViTriTramDangChon,
                  vector<vector<double>>& thoiGianDenTramGanNhat,
                  vector<int>& phuongAnTotNhat,
                  double& thoiGianXaNhatTotNhat) {
    const int soLuongDinh = maTranThoiGian.soLuongDinh();
    const int soTramDaChon = cacViTriTramDangChon.size();

    if (soTramDaChon == soTramCanDat) {
        double thoiGianXaNhatHienTai = 0.0;

        for (int i = 0; i < soLuongDinh; ++i) {
            const double thoiGian =
                thoiGianDenTramGanNhat[soTramDaChon][i];
            thoiGianXaNhatHienTai = max(
                thoiGianXaNhatHienTai, thoiGian);
        }

        if (phuongAnTotNhat.empty() ||
            thoiGianXaNhatHienTai <
                thoiGianXaNhatTotNhat - SAI_SO_SO_SANH) {
            thoiGianXaNhatTotNhat = thoiGianXaNhatHienTai;
            phuongAnTotNhat = cacViTriTramDangChon;
        }

        return;
    }

    const int soTramConThieu = soTramCanDat - soTramDaChon;
    const int viTriTramCuoi = soLuongDinh - soTramConThieu;

    for (int chiSoTram = viTriBatDau;
         chiSoTram <= viTriTramCuoi;
         ++chiSoTram) {
        for (int chiSoDinh = 0;
             chiSoDinh < soLuongDinh;
             ++chiSoDinh) {
            const double thoiGianCu =
                thoiGianDenTramGanNhat[soTramDaChon][chiSoDinh];
            const double thoiGianMoi =
                maTranThoiGian.thoiGian[chiSoTram][chiSoDinh];

            thoiGianDenTramGanNhat[soTramDaChon + 1][chiSoDinh] =
                min(thoiGianCu, thoiGianMoi);
        }

        cacViTriTramDangChon.push_back(chiSoTram);

        timToHopTram(
            maTranThoiGian,
            soTramCanDat,
            chiSoTram + 1,
            cacViTriTramDangChon,
            thoiGianDenTramGanNhat,
            phuongAnTotNhat,
            thoiGianXaNhatTotNhat
        );

        cacViTriTramDangChon.pop_back();
    }
}
```

*Nguồn: `src/station_placement.cpp`, dòng 9–72.*


Cây đệ quy với $n = 4$, $k = 2$ (chỉ số $0..3$):

```text
timToHopTram(start=0, chon=[])
├── chon=[0] → start=1: [0,1] [0,2] [0,3]   (lá: tính max)
├── chon=[1] → start=2: [1,2] [1,3]
└── chon=[2] → start=3: [2,3]
    (chiSoTram chạy tới viTriTramCuoi = n - (k - soTramDaChon) = 4 - 2 = 2 ở tầng đầu)
```

- **Cắt tỉa** `viTriTramCuoi = soLuongDinh - soTramConThieu`: nếu chọn trạm ở chỉ số quá lớn thì không còn đủ đỉnh phía sau để chọn đủ $k$, nên dừng sớm.
- Mẫu **thêm → đi sâu → bỏ** (`push_back` → đệ quy → `pop_back`) là khung backtracking chuẩn.
- Hàng `thoiGianDenTramGanNhat[soTramDaChon + 1]` được ghi đè ở mỗi lần thử, nên không cần "khôi phục" khi quay lui. Mỗi tầng có hàng riêng, và tầng con chỉ đọc hàng của cha.

### 5.2. Hàm chính và phân công

```cpp
bool tinhViTriDatTramChinhXac(const DoThi& doThi, int soTramCanDat,
                              KetQuaDatTramChinhXac& ketQua) {
    ketQua = KetQuaDatTramChinhXac();

    const int soLuongDinh = doThi.soLuongDinh();
    if (soLuongDinh == 0) {
        return false;
    }

    if (soTramCanDat < 1 || soTramCanDat > soLuongDinh) {
        return false;
    }

    MaTranKhoangCach maTranThoiGian;
    const bool taoMaTranThanhCong =
        dijkstraTatCaCapDinh(doThi, maTranThoiGian);
    if (!taoMaTranThanhCong) {
        return false;
    }

    vector<int> cacViTriTramDangChon;
    vector<int> phuongAnTotNhat;

    const int soLuongDinhTrongMaTran = maTranThoiGian.soLuongDinh();
    vector<vector<double>> thoiGianDenTramGanNhat(
        soTramCanDat + 1,
        vector<double>(soLuongDinhTrongMaTran, THOI_GIAN_VO_CUNG)
    );

    double thoiGianXaNhatTotNhat = THOI_GIAN_VO_CUNG;

    timToHopTram(
        maTranThoiGian,
        soTramCanDat,
        0,
        cacViTriTramDangChon,
        thoiGianDenTramGanNhat,
        phuongAnTotNhat,
        thoiGianXaNhatTotNhat
    );

    if (phuongAnTotNhat.empty() ||
        thoiGianXaNhatTotNhat >= THOI_GIAN_VO_CUNG) {
        return false;
    }

    ketQua.chinhXac = true;
    ketQua.thoiGianLonNhatPhut = thoiGianXaNhatTotNhat;

    for (int chiSoTram : phuongAnTotNhat) {
        const int maTram = maTranThoiGian.danhSachMaDinh[chiSoTram];
        ketQua.danhSachMaTram.push_back(maTram);
    }

    for (int chiSoDinh = 0;
         chiSoDinh < soLuongDinhTrongMaTran;
         ++chiSoDinh) {
        int maTramGanNhat = -1;
        double thoiGianGanNhat = THOI_GIAN_VO_CUNG;

        for (int chiSoTram : phuongAnTotNhat) {
            const double thoiGian =
                maTranThoiGian.thoiGian[chiSoTram][chiSoDinh];

            if (thoiGian < thoiGianGanNhat) {
                thoiGianGanNhat = thoiGian;
                maTramGanNhat =
                    maTranThoiGian.danhSachMaDinh[chiSoTram];
            }
        }

        PhanCongTram phanCong;
        phanCong.maDinh = maTranThoiGian.danhSachMaDinh[chiSoDinh];
        phanCong.maTram = maTramGanNhat;
        phanCong.thoiGianPhut = thoiGianGanNhat;
        ketQua.danhSachPhanCong.push_back(phanCong);
    }

    return true;
}
```

*Nguồn: `src/station_placement.cpp`, dòng 74–153.*


1. Kiểm tra $1 \le k \le n$.
2. Tính ma trận mọi cặp (Bước 4).
3. Tạo bảng `(k+1) × n` toàn ∞; hàng 0 là "chưa chọn trạm nào".
4. Đệ quy từ chỉ số 0.
5. Không có nghiệm hữu hạn (đồ thị không liên thông và $k$ không đủ phủ) thì trả `false`.
6. Đổi chỉ số → ID, rồi gán mỗi đỉnh về trạm gần nhất.

**Checkpoint 5:** thêm `station_placement.cpp`, `test_phase3_paths_stations.cpp`. Kết quả phải là **9/9 test case, 16.844 phép kiểm tra**. Con số lớn đến từ test `k_center_exact_matches_bruteforce_objective` và test stress ma trận đối xứng.

**Bài tập:** (1) $k = 1$ thì thuật toán thử bao nhiêu tổ hợp và trả về khái niệm nào ở 2.4.1? (2) Vì sao `pop_back()` phải đứng **sau** lời gọi đệ quy? (3) Chứng minh `thoiGianLonNhatPhut` bằng max của cột `thoiGianPhut` trong `danhSachPhanCong`.

## Bước 6. `stations` — quản lý trạm và xe

```cpp
// stations.hpp - Quan ly tram va so xe cuu thuong.
#pragma once

#include <string>
#include <vector>

#include "ambulance/graph.hpp"

struct Tram {
    int maDinh = -1;
    int soThuTu = 0;
    int sucChua = 2;
    int xeSanSang = 2;

    std::string layMa() const {
        const std::string result = "S" + std::to_string(soThuTu);
        return result;
    }

    std::string layTen() const {
        const std::string result = "Trạm " + std::to_string(soThuTu);
        return result;
    }
};

class quanLyTram {
public:
    static const int SO_XE_TOI_THIEU = 1;
    static const int SO_XE_TOI_DA = 2;
    static const int SO_XE_MAC_DINH = 2;

    bool themTram(const DoThi& doThi, int maDinh, int soLuongXe);
    bool xoaTram(int maDinh);
    bool datSoXe(int maDinh, int soLuongXe);
    bool coTram(int maDinh) const;

    std::vector<Tram> layDanhSachTram() const;

    int soLuongTram() const {
        const int result = danhSachTram_.size();
        return result;
    }

    int tongSucChua() const;
    int tongXeSanSang() const;
    bool suDungXe(int maDinh, int soLuong);
    void datLaiXeSanSang();
    void dongBoVoiDoThi(const DoThi& doThi);
    void xoaTatCaTram();

private:
    bool kiemTraSoXe(int soLuongXe) const;

    std::vector<Tram> danhSachTram_;
    int soThuTuTiepTheo_ = 1;
};
```

*Nguồn: `include/ambulance/stations.hpp`, dòng 1–56.*


```cpp
bool quanLyTram::kiemTraSoXe(int soLuongXe) const {
    if (soLuongXe < SO_XE_TOI_THIEU || soLuongXe > SO_XE_TOI_DA) {
        return false;
    }

    return true;
}

bool quanLyTram::themTram(const DoThi& doThi, int maDinh, int soLuongXe) {
    if (!doThi.coDinh(maDinh)) {
        return false;
    }

    if (coTram(maDinh)) {
        return false;
    }

    if (!kiemTraSoXe(soLuongXe)) {
        return false;
    }

    Tram tramMoi;
    tramMoi.maDinh = maDinh;
    tramMoi.soThuTu = soThuTuTiepTheo_;
    tramMoi.sucChua = soLuongXe;
    tramMoi.xeSanSang = soLuongXe;

    danhSachTram_.push_back(tramMoi);
    ++soThuTuTiepTheo_;
    return true;
}

bool quanLyTram::xoaTram(int maDinh) {
    const int soLuongTram = danhSachTram_.size();

    for (int i = 0; i < soLuongTram; ++i) {
        if (danhSachTram_[i].maDinh == maDinh) {
            danhSachTram_.erase(danhSachTram_.begin() + i);
            return true;
        }
    }

    return false;
}
```

*Nguồn: `src/stations.cpp`, dòng 5–48.*


```cpp
bool quanLyTram::suDungXe(int maDinh, int soLuong) {
    const int soLuongTram = danhSachTram_.size();

    for (int i = 0; i < soLuongTram; ++i) {
        if (danhSachTram_[i].maDinh != maDinh) {
            continue;
        }

        if (soLuong < 0 || soLuong > danhSachTram_[i].xeSanSang) {
            return false;
        }

        danhSachTram_[i].xeSanSang -= soLuong;
        return true;
    }

    return false;
}

void quanLyTram::datLaiXeSanSang() {
    const int soLuongTram = danhSachTram_.size();

    for (int i = 0; i < soLuongTram; ++i) {
        danhSachTram_[i].xeSanSang = danhSachTram_[i].sucChua;
    }
}

void quanLyTram::dongBoVoiDoThi(const DoThi& doThi) {
    int i = 0;
    int soLuongTram = danhSachTram_.size();

    while (i < soLuongTram) {
        if (!doThi.coDinh(danhSachTram_[i].maDinh)) {
            danhSachTram_.erase(danhSachTram_.begin() + i);
            --soLuongTram;
        } else {
            ++i;
        }
    }
}

void quanLyTram::xoaTatCaTram() {
    danhSachTram_.clear();
    soThuTuTiepTheo_ = 1;
}
```

*Nguồn: `src/stations.cpp`, dòng 106–150.*


- `vector<Tram>` thay cho `map`: số trạm rất nhỏ (≤ 10), nên tìm tuyến tính là đủ và dễ đọc.
- `xoaTram` dùng `erase`. Ở đây erase an toàn vì trạm được tra theo `maDinh`, không theo chỉ số.
- `suDungXe` từ chối nếu dùng quá số xe đang sẵn sàng, để bảo vệ bất biến `0 ≤ xeSanSang ≤ sucChua`.
- `dongBoVoiDoThi` dùng `while` + `erase` + **không tăng `i` khi xóa**. Đây là mẫu xóa phần tử trong lúc duyệt vector.
- Hằng `static const int` trong class: `SO_XE_TOI_DA = 2` được `CoreApi` dùng để kiểm tra `capacity`.

## Bước 7. `dispatch` — Greedy Dispatch một lượt

**Lý thuyết:** mục 2.5 (đọc phản ví dụ 2.5.4 và mẹo 2.5.3).

### 7.1. Header

```cpp
enum class TrangThaiTaiNan {
    DangHoatDong = 0,
    DaGiaiQuyet = 1
};

struct TaiNan {
    int maDinh = -1;
    int tongSoBenhNhan = 1;
    int soBenhNhanDaCuu = 0;
    int soBenhNhanDaPhanCong = 0;

    TaiNan() = default;

    TaiNan(int maDinhMoi, int tongSoBenhNhanMoi,
           int soBenhNhanDaCuuMoi = 0,
           int soBenhNhanDuocPhanCongMoi = 0) {
        maDinh = maDinhMoi;
        tongSoBenhNhan = tongSoBenhNhanMoi;
        soBenhNhanDaCuu = soBenhNhanDaCuuMoi;
        soBenhNhanDaPhanCong = soBenhNhanDuocPhanCongMoi;
    }

    int soBenhNhanConLai() const {
        const int result = std::max(0, tongSoBenhNhan - soBenhNhanDaCuu);
        return result;
    }

    int soBenhNhanDangCho() const {
        const int result = std::max(
            0,
            tongSoBenhNhan - soBenhNhanDaCuu - soBenhNhanDaPhanCong
        );
        return result;
    }

    TrangThaiTaiNan trangThai() const {
        TrangThaiTaiNan result;

        if (soBenhNhanConLai() == 0) {
            result = TrangThaiTaiNan::DaGiaiQuyet;
        } else {
            result = TrangThaiTaiNan::DangHoatDong;
        }

        return result;
    }
};

struct LoTrinhXe {
    std::string maXe;
    int maDinhTram = -1;
    int soThuTuTram = 0;
    int chiSoXe = 0;
    int maDinhTaiNan = -1;
    int chiSoTaiNan = -1;
    KetQuaDuongDi duongDi;
};

struct KeHoachDieuPhoi {
    std::vector<LoTrinhXe> danhSachLoTrinh;
    bool thieuXe = false;
    int tongSoBenhNhan = 0;
    int tongSoXeDuocDieuPhoi = 0;
    double tongThoiGianPhut = 0.0;
    double thoiGianLonNhatPhut = 0.0;
    std::vector<std::string> canhBao;
};

bool kiemTraDanhSachTaiNan(const DoThi& doThi,
                           const std::vector<TaiNan>& danhSachTaiNan);
bool keHoachDieuPhoi(const DoThi& doThi, const quanLyTram& quanLyTram,
                     const std::vector<TaiNan>& danhSachTaiNan,
                     KeHoachDieuPhoi& ketQua);
bool xacNhanDieuPhoi(quanLyTram& danhSachTram,
                     std::vector<TaiNan>& danhSachTaiNan,
                     const KeHoachDieuPhoi& keHoach);
bool dieuPhoi(const DoThi& doThi, quanLyTram& quanLyTram,
              std::vector<TaiNan>& danhSachTaiNan,
              KeHoachDieuPhoi& ketQua);

std::string layTenTrangThaiTaiNan(TrangThaiTaiNan trangThai);
```

*Nguồn: `include/ambulance/dispatch.hpp`, dòng 12–92.*


### 7.2. Cặp điều phối, so sánh, mã xe, kiểm tra đầu vào

```cpp
struct CapDieuPhoi {
    double thoiGianDenPhut = 0.0;
    int chiSoTram = -1;
    int chiSoTaiNan = -1;
};

bool soSanhCapDieuPhoi(const CapDieuPhoi& capTrai,
                       const CapDieuPhoi& capPhai) {
    if (capTrai.thoiGianDenPhut != capPhai.thoiGianDenPhut) {
        return capTrai.thoiGianDenPhut < capPhai.thoiGianDenPhut;
    }

    if (capTrai.chiSoTram != capPhai.chiSoTram) {
        return capTrai.chiSoTram < capPhai.chiSoTram;
    }

    return capTrai.chiSoTaiNan < capPhai.chiSoTaiNan;
}

string taoMaXe(int soThuTuToanCuc) {
    string chuoiSo = to_string(soThuTuToanCuc);

    if (soThuTuToanCuc < 10) {
        chuoiSo = "0" + chuoiSo;
    }

    const string result = "AMB-" + chuoiSo;
    return result;
}

bool kiemTraDanhSachTaiNan(const DoThi& doThi,
                           const vector<TaiNan>& danhSachTaiNan) {
    if (danhSachTaiNan.empty()) {
        return false;
    }

    int tongSoBenhNhanDangCho = 0;
    const int soLuongTaiNan = danhSachTaiNan.size();

    for (int i = 0; i < soLuongTaiNan; ++i) {
        const TaiNan& taiNan = danhSachTaiNan[i];

        if (!doThi.coDinh(taiNan.maDinh)) {
            return false;
        }

        for (int j = 0; j < i; ++j) {
            if (danhSachTaiNan[j].maDinh == taiNan.maDinh) {
                return false;
            }
        }

        if (taiNan.tongSoBenhNhan < 1) {
            return false;
        }

        if (taiNan.soBenhNhanDaCuu < 0 ||
            taiNan.soBenhNhanDaPhanCong < 0) {
            return false;
        }

        const int soBenhNhanDaXuLy =
            taiNan.soBenhNhanDaCuu + taiNan.soBenhNhanDaPhanCong;
        if (soBenhNhanDaXuLy > taiNan.tongSoBenhNhan) {
            return false;
        }

        tongSoBenhNhanDangCho += taiNan.soBenhNhanDangCho();
    }

    return tongSoBenhNhanDangCho > 0;
}
```

*Nguồn: `src/dispatch.cpp`, dòng 15–86.*


- `soSanhCapDieuPhoi` là **thứ tự từ điển** trên bộ ba (thời gian, chỉ số trạm, chỉ số tai nạn), nên kết quả `sort` luôn xác định.
- `taoMaXe(3)` = `"AMB-03"`.
- `kiemTraDanhSachTaiNan` từ chối: danh sách rỗng, đỉnh không tồn tại, **hai tai nạn cùng một đỉnh**, `tong < 1`, số âm, `daCuu + daPhanCong > tong`, hoặc không còn ai đang chờ.

### 7.3. `keHoachDieuPhoi` — phần 1: chuẩn bị

```cpp
bool keHoachDieuPhoi(const DoThi& doThi, const quanLyTram& quanLyTram,
                     const vector<TaiNan>& danhSachTaiNan,
                     KeHoachDieuPhoi& ketQua) {
    ketQua = KeHoachDieuPhoi();

    if (!kiemTraDanhSachTaiNan(doThi, danhSachTaiNan)) {
        return false;
    }

    int tongSoBenhNhan = 0;
    const int soLuongTaiNan = danhSachTaiNan.size();

    for (int i = 0; i < soLuongTaiNan; ++i) {
        tongSoBenhNhan += danhSachTaiNan[i].soBenhNhanConLai();
    }

    if (tongSoBenhNhan > quanLyTram.tongSucChua()) {
        return false;
    }

    vector<int> danhSachChiSoTaiNanHoatDong;
    for (int i = 0; i < soLuongTaiNan; ++i) {
        const TaiNan& taiNan = danhSachTaiNan[i];
        if (taiNan.trangThai() == TrangThaiTaiNan::DangHoatDong &&
            taiNan.soBenhNhanDangCho() > 0) {
            danhSachChiSoTaiNanHoatDong.push_back(i);
        }
    }

    const vector<Tram> danhSachTram = quanLyTram.layDanhSachTram();
    const int soLuongTram = danhSachTram.size();
    const int soLuongTaiNanHoatDong = danhSachChiSoTaiNanHoatDong.size();

    if (soLuongTram == 0) {
        ketQua.canhBao.push_back("Chưa có trạm cứu thương nào trên bản đồ");
    }

    vector<CayDuongDiNganNhat> cacCayDuongDi;
    cacCayDuongDi.reserve(soLuongTaiNanHoatDong);

    for (int i = 0; i < soLuongTaiNanHoatDong; ++i) {
        const int chiSoTaiNanGoc = danhSachChiSoTaiNanHoatDong[i];
        const int maDinhTaiNan = danhSachTaiNan[chiSoTaiNanGoc].maDinh;

        CayDuongDiNganNhat cayDuongDi;
        const bool daChayDijkstra = dijkstra(doThi, maDinhTaiNan, cayDuongDi);
        if (!daChayDijkstra) {
            ketQua = KeHoachDieuPhoi();
            return false;
        }

        cacCayDuongDi.push_back(cayDuongDi);
    }

    vector<int> soXeConLai(soLuongTram, 0);
    vector<int> soXeCan(soLuongTaiNanHoatDong, 0);
    for (int i = 0; i < soLuongTram; ++i) {
        soXeConLai[i] = danhSachTram[i].xeSanSang;
    }

    for (int i = 0; i < soLuongTaiNanHoatDong; ++i) {
        const int chiSoTaiNanGoc = danhSachChiSoTaiNanHoatDong[i];
        soXeCan[i] = danhSachTaiNan[chiSoTaiNanGoc].soBenhNhanDangCho();
        ketQua.tongSoBenhNhan += soXeCan[i];
    }
```

*Nguồn: `src/dispatch.cpp`, dòng 88–152.*


- Kiểm tra sức chứa toàn đội: $\sum \text{conLai} \le \sum \text{sucChua}$. Đây là lớp bảo vệ thứ hai, sau giới hạn ở Web.
- **Một Dijkstra cho mỗi tai nạn đang hoạt động**, lưu vào `cacCayDuongDi` (mẹo đối xứng 2.5.3).
- `soXeConLai[i]` = số xe sẵn sàng của trạm $i$; `soXeCan[j]` = số người đang chờ ở tai nạn $j$.

### 7.4. Phần 2: tạo cặp và cảnh báo

```cpp
    vector<CapDieuPhoi> danhSachCap;
    vector<bool> tramCoDuongDenTaiNan(soLuongTram, false);

    for (int chiSoTram = 0; chiSoTram < soLuongTram; ++chiSoTram) {
        const int maDinhTram = danhSachTram[chiSoTram].maDinh;

        for (int chiSoTaiNan = 0;
             chiSoTaiNan < soLuongTaiNanHoatDong;
             ++chiSoTaiNan) {
            if (soXeCan[chiSoTaiNan] <= 0) {
                continue;
            }

            const double thoiGianDenPhut =
                cacCayDuongDi[chiSoTaiNan].dist[maDinhTram];
            if (thoiGianDenPhut >= THOI_GIAN_VO_CUNG) {
                continue;
            }

            CapDieuPhoi cap;
            cap.thoiGianDenPhut = thoiGianDenPhut;
            cap.chiSoTram = chiSoTram;
            cap.chiSoTaiNan = chiSoTaiNan;
            danhSachCap.push_back(cap);
            tramCoDuongDenTaiNan[chiSoTram] = true;
        }

        if (!tramCoDuongDenTaiNan[chiSoTram] &&
            danhSachTram[chiSoTram].xeSanSang > 0) {
            Dinh dinhTram;
            doThi.layDinh(maDinhTram, dinhTram);

            const string canhBao = danhSachTram[chiSoTram].layTen() +
                " (" + dinhTram.nhan +
                ") không có đường tới điểm tai nạn đang hoạt động nào";
            ketQua.canhBao.push_back(canhBao);
        }
    }

    sort(danhSachCap.begin(), danhSachCap.end(), soSanhCapDieuPhoi);
```

*Nguồn: `src/dispatch.cpp`, dòng 154–193.*


Trạm có xe nhưng **không có đường tới bất kỳ tai nạn nào** sẽ sinh cảnh báo, ví dụ khi đồ thị không liên thông.

### 7.5. Phần 3: phân công tham lam và tạo lộ trình

```cpp
    vector<int> soXeBatDauCuaMoiTram(soLuongTram, 1);
    int soThuTuXeTiepTheo = 1;

    for (int i = 0; i < soLuongTram; ++i) {
        soXeBatDauCuaMoiTram[i] = soThuTuXeTiepTheo;
        soThuTuXeTiepTheo += danhSachTram[i].sucChua;
    }

    vector<int> soXeDaPhanCongTaiTram(soLuongTram, 0);

    for (const CapDieuPhoi& cap : danhSachCap) {
        const int chiSoTram = cap.chiSoTram;
        const int chiSoTaiNan = cap.chiSoTaiNan;
        const int soXeDuocPhanCong = min(
            soXeConLai[chiSoTram], soXeCan[chiSoTaiNan]);

        if (soXeDuocPhanCong <= 0) {
            continue;
        }

        const int chiSoTaiNanGoc = danhSachChiSoTaiNanHoatDong[chiSoTaiNan];
        const int maDinhTram = danhSachTram[chiSoTram].maDinh;

        KetQuaDuongDi duongDiTuTaiNan;
        const bool truyVetThanhCong = truyVetDuongDi(
            doThi, cacCayDuongDi[chiSoTaiNan], maDinhTram,
            duongDiTuTaiNan);
        if (!truyVetThanhCong || !duongDiTuTaiNan.coDuongDi) {
            ketQua = KeHoachDieuPhoi();
            return false;
        }

        const KetQuaDuongDi duongDiDenTaiNan =
            daoNguocDuongDi(duongDiTuTaiNan);

        for (int i = 0; i < soXeDuocPhanCong; ++i) {
            ++soXeDaPhanCongTaiTram[chiSoTram];

            const int soXeDaDungTruocDo =
                danhSachTram[chiSoTram].sucChua -
                danhSachTram[chiSoTram].xeSanSang;
            const int chiSoXeTaiTram =
                soXeDaDungTruocDo + soXeDaPhanCongTaiTram[chiSoTram];

            LoTrinhXe loTrinh;
            loTrinh.maDinhTram = maDinhTram;
            loTrinh.soThuTuTram = danhSachTram[chiSoTram].soThuTu;
            loTrinh.chiSoXe = chiSoXeTaiTram;
            loTrinh.maXe = taoMaXe(
                soXeBatDauCuaMoiTram[chiSoTram] + chiSoXeTaiTram - 1);
            loTrinh.maDinhTaiNan = danhSachTaiNan[chiSoTaiNanGoc].maDinh;
            loTrinh.chiSoTaiNan = chiSoTaiNanGoc;
            loTrinh.duongDi = duongDiDenTaiNan;

            ketQua.danhSachLoTrinh.push_back(loTrinh);
            ++ketQua.tongSoXeDuocDieuPhoi;
            ketQua.tongThoiGianPhut += cap.thoiGianDenPhut;
            ketQua.thoiGianLonNhatPhut = max(
                ketQua.thoiGianLonNhatPhut, cap.thoiGianDenPhut);
        }

        soXeConLai[chiSoTram] -= soXeDuocPhanCong;
        soXeCan[chiSoTaiNan] -= soXeDuocPhanCong;
    }

    for (int i = 0; i < soLuongTaiNanHoatDong; ++i) {
        if (soXeCan[i] <= 0) {
            continue;
        }

        ketQua.thieuXe = true;
        const int chiSoTaiNanGoc = danhSachChiSoTaiNanHoatDong[i];
        const int maDinhTaiNan = danhSachTaiNan[chiSoTaiNanGoc].maDinh;

        Dinh dinhTaiNan;
        doThi.layDinh(maDinhTaiNan, dinhTaiNan);

        const string canhBao = "Còn " + to_string(soXeCan[i]) +
            " nạn nhân chưa có xe tại điểm " + dinhTaiNan.nhan;
        ketQua.canhBao.push_back(canhBao);
    }

    return true;
}
```

*Nguồn: `src/dispatch.cpp`, dòng 195–278.*


- Đánh số xe toàn cục: trạm 1 có xe `AMB-01..`, trạm 2 tiếp nối. `soXeBatDauCuaMoiTram` là **tổng tiền tố** (prefix sum) của `sucChua`.
- `chiSoXeTaiTram` tính thêm `sucChua - xeSanSang` (số xe đã dùng trước đó), để xe mới không trùng mã với xe đang chạy.
- Mỗi xe = một `LoTrinhXe` với tuyến **trạm → tai nạn** (đã đảo từ cây Dijkstra gốc tai nạn).
- `tongThoiGianPhut` cộng theo **từng xe**, nên 2 xe cùng cặp được cộng 2 lần (ví dụ CLI: 2 + 2 + 4 = 8).

### 7.6. Lập kế hoạch và xác nhận là hai bước tách rời

```cpp
bool xacNhanDieuPhoi(quanLyTram& danhSachTram,
                     vector<TaiNan>& danhSachTaiNan,
                     const KeHoachDieuPhoi& keHoach) {
    const int soLuongTaiNan = danhSachTaiNan.size();

    for (const LoTrinhXe& loTrinh : keHoach.danhSachLoTrinh) {
        if (loTrinh.chiSoTaiNan < 0 ||
            loTrinh.chiSoTaiNan >= soLuongTaiNan) {
            return false;
        }

        const bool suDungThanhCong =
            danhSachTram.suDungXe(loTrinh.maDinhTram, 1);
        if (!suDungThanhCong) {
            return false;
        }

        ++danhSachTaiNan[loTrinh.chiSoTaiNan].soBenhNhanDaPhanCong;
    }

    return true;
}

bool dieuPhoi(const DoThi& doThi, quanLyTram& quanLyTram,
              vector<TaiNan>& danhSachTaiNan,
              KeHoachDieuPhoi& ketQua) {
    const bool lapKeHoachThanhCong =
        keHoachDieuPhoi(doThi, quanLyTram, danhSachTaiNan, ketQua);
    if (!lapKeHoachThanhCong) {
        return false;
    }

    const bool xacNhanThanhCong =
        xacNhanDieuPhoi(quanLyTram, danhSachTaiNan, ketQua);
    return xacNhanThanhCong;
}
```

*Nguồn: `src/dispatch.cpp`, dòng 280–315.*


`keHoachDieuPhoi` nhận `const&` nên **không sửa** trạm và tai nạn (test kiểm tra `tongXeSanSang() == 4` sau khi lập kế hoạch). `xacNhanDieuPhoi` mới trừ xe và tăng `soBenhNhanDaPhanCong`. Tách như vậy giúp có thể xem trước phương án mà chưa thay đổi gì, và test được từng nửa riêng.

Test mẫu:

```cpp
TEST_CASE(greedy_single_shot_assigns_nearest_pairs_within_fleet_limit) {
    DoThi doThi;
    const int tramThuNhat = taoDinhKiemThu(doThi, 0.0, 0.0);
    const int tramThuHai = taoDinhKiemThu(doThi, 240.0, 0.0);
    const int maDinhTaiNan = taoDinhKiemThu(doThi, 60.0, 0.0);

    taoCanhKiemThu(doThi, tramThuNhat, maDinhTaiNan, LoaiDuong::DuongChinh, 1.0);
    taoCanhKiemThu(doThi, tramThuHai, maDinhTaiNan, LoaiDuong::DuongChinh, 3.0);

    quanLyTram danhSachTram;
    taoTramKiemThu(danhSachTram, doThi, tramThuNhat, 2);
    taoTramKiemThu(danhSachTram, doThi, tramThuHai, 2);

    vector<TaiNan> danhSachTaiNan{TaiNan(maDinhTaiNan, 4)};
    KeHoachDieuPhoi keHoach;
    const bool planned = keHoachDieuPhoi(doThi, danhSachTram, danhSachTaiNan, keHoach);

    CHECK(planned);
    CHECK(keHoach.tongSoXeDuocDieuPhoi == 4);
    CHECK(!keHoach.thieuXe);
    // KeHoachDieuPhoi chỉ giữ danh sách lộ trình, không sao chép danh sách tai nạn.
    CHECK(keHoach.danhSachLoTrinh.size() == 4);
    for (const LoTrinhXe& loTrinh : keHoach.danhSachLoTrinh) {
        CHECK(loTrinh.maDinhTaiNan == maDinhTaiNan);
        CHECK(loTrinh.chiSoTaiNan == 0);
    }

    // Greedy toàn cục: cặp gần nhất được lấp đầy trước.
    CHECK(keHoach.danhSachLoTrinh[0].maDinhTram == tramThuNhat);
    CHECK_NEAR(keHoach.danhSachLoTrinh[0].duongDi.thoiGianPhut, 1.2, 1e-9);
    CHECK(!keHoach.danhSachLoTrinh[0].maXe.empty());

    // Trạm/accident không bị mutate bởi keHoachDieuPhoi.
    CHECK(danhSachTram.tongXeSanSang() == 4);
    CHECK(danhSachTaiNan[0].soBenhNhanDaPhanCong == 0);
}
```

*Nguồn: `tests/test_phase4_dispatch.cpp`, dòng 13–48.*


Giải thích con số `1.2`: cạnh dài 1 km, loại `DuongChinh` 50 km/h, nên $1/50 \times 60 = 1{,}2$ phút.

**Checkpoint 7:** `test_phase4_dispatch`: **5/5 test case, 34 phép kiểm tra**.

**Bài tập:** (1) Chạy tay ví dụ 2.5.5. (2) Nếu hai trạm cùng cách tai nạn 2 phút thì trạm nào được ưu tiên? (3) Dựng một ví dụ để `thieuXe = true` dù tổng số xe ≥ tổng số người (gợi ý: đồ thị không liên thông).

## Bước 8. `CoreApi`, JSON, CLI và bindings

### 8.1. Header

```cpp
// core_api.hpp — Facade nhỏ, ổn định cho Web/WASM.
#pragma once

#include <map>
#include <string>
#include <vector>

#include "ambulance/graph.hpp"

class CoreApi {
public:
    CoreApi() = default;

    std::string napDoThi(const std::string& duLieuJson);
    std::string thongTinDoThi() const;
    std::string timDuongDiNganNhat(int maDinhNguon, int maDinhDich) const;
    std::string maTranKhoangCach() const;
    std::string datTramChinhXac(int k) const;
    std::string chayDieuPhoiThamLam(const std::string& duLieuJson) const;
    std::string datLai();
    static std::string layNenTang();

private:
    std::string loiTaiViTri(const std::string& viTri) const;
    bool yeuCauDoThiDaNap() const;

    bool doiSangMaDinhNoiBo(int maDinhDuLieu, int& maDinhNoiBo) const;
    int doiSangMaDinhDuLieu(int maDinhNoiBo) const;
    int doiSangMaCanhDuLieu(int maCanhNoiBo) const;

    DoThi doThi_;
    bool daNap_ = false;

    // ID đầu vào có thể không liên tục, nên cần map để đổi sang ID nội bộ.
    // Graph cấp ID nội bộ liên tục từ 0, vì vậy vector có thể đổi ngược ID.
    std::map<int, int> maDinhDuLieuSangNoiBo_;
    std::vector<int> maDinhNoiBoSangDuLieu_;
    std::vector<int> maCanhNoiBoSangDuLieu_;
};
```

*Nguồn: `include/ambulance/core_api.hpp`, dòng 1–39.*


### 8.2. Đọc số an toàn từ JSON

```cpp
bool docSoNguyen(const Json& giaTri, int& result) {
    if (!giaTri.is_number()) {
        return false;
    }

    const double soThuTu = giaTri.get<double>();
    if (!isfinite(soThuTu) || floor(soThuTu) != soThuTu) {
        return false;
    }
    if (soThuTu < numeric_limits<int>::min() ||
        soThuTu > numeric_limits<int>::max()) {
        return false;
    }

    result = giaTri.get<int>();
    return true;
}

bool docSo(const Json& giaTri, double& result) {
    if (!giaTri.is_number()) {
        return false;
    }

    const double soThuTu = giaTri.get<double>();
    if (!isfinite(soThuTu)) {
        return false;
    }

    result = soThuTu;
    return true;
}
```

*Nguồn: `src/core_api.cpp`, dòng 32–62.*


`docSoNguyen` không tin vào `is_number_integer()` mà kiểm tra **số thực có phần lẻ bằng 0** và **nằm trong miền `int`**. Nhờ vậy `5.0` được chấp nhận, còn `5.5` hoặc `1e20` bị từ chối. JavaScript gửi mọi số dưới dạng số thực, nên cách kiểm tra này cần thiết.

### 8.3. Lỗi dạng vị trí và ánh xạ ID

```cpp
string CoreApi::loiTaiViTri(const string& viTri) const {
    Json ketQua;
    ketQua["ok"] = false;
    ketQua["error"] = viTri;
    const string result = ketQua.dump();
    return result;
}

bool CoreApi::yeuCauDoThiDaNap() const {
    return daNap_;
}

bool CoreApi::doiSangMaDinhNoiBo(int maDinhDuLieu, int& maDinhNoiBo) const {
    const map<int, int>::const_iterator viTri =
        maDinhDuLieuSangNoiBo_.find(maDinhDuLieu);
    if (viTri == maDinhDuLieuSangNoiBo_.end()) {
        return false;
    }

    maDinhNoiBo = viTri->second;
    return true;
}

int CoreApi::doiSangMaDinhDuLieu(int maDinhNoiBo) const {
    const int soLuong = maDinhNoiBoSangDuLieu_.size();
    if (maDinhNoiBo < 0 || maDinhNoiBo >= soLuong) {
        return maDinhNoiBo;
    }

    const int result = maDinhNoiBoSangDuLieu_[maDinhNoiBo];
    return result;
}

int CoreApi::doiSangMaCanhDuLieu(int maCanhNoiBo) const {
    const int soLuong = maCanhNoiBoSangDuLieu_.size();
    if (maCanhNoiBo < 0 || maCanhNoiBo >= soLuong) {
        return maCanhNoiBo;
    }

    const int result = maCanhNoiBoSangDuLieu_[maCanhNoiBo];
    return result;
}
```

*Nguồn: `src/core_api.cpp`, dòng 77–118.*


### 8.4. `napDoThi` — nạp đồ thị từ JSON

```cpp
string CoreApi::napDoThi(const string& duLieuJson) {
    Json doiTuongGoc = Json::parse(duLieuJson, nullptr, false);
    if (doiTuongGoc.is_discarded()) {
        return loiTaiViTri("loadGraph/json");
    }
    if (!doiTuongGoc.is_object()) {
        return loiTaiViTri("loadGraph/root");
    }
    if (!doiTuongGoc.contains("nodes") || !doiTuongGoc["nodes"].is_array()) {
        return loiTaiViTri("loadGraph/nodes");
    }
    if (!doiTuongGoc.contains("edges") || !doiTuongGoc["edges"].is_array()) {
        return loiTaiViTri("loadGraph/edges");
    }

    const Json& danhSachDinh = doiTuongGoc["nodes"];
    const Json& danhSachCanh = doiTuongGoc["edges"];
    if (danhSachDinh.empty()) {
        return loiTaiViTri("loadGraph/empty");
    }

    // Nap do thi moi. Neu loi giua chung, datLai xoa trang thai dang nap.
    doThi_.xoaDuLieu();
    daNap_ = false;
    maDinhDuLieuSangNoiBo_.clear();
    maDinhNoiBoSangDuLieu_.clear();
    maCanhNoiBoSangDuLieu_.clear();

    const int soLuongDinh = danhSachDinh.size();
    for (int i = 0; i < soLuongDinh; ++i) {
        const Json& dinh = danhSachDinh[i];
        if (!dinh.is_object()) {
            doThi_.xoaDuLieu();
            return loiTaiViTri(moTaChiSo("loadGraph/nodes", i));
        }

        int maDinhDuLieu = 0;
        if (!dinh.contains("id") || !docSoNguyen(dinh["id"], maDinhDuLieu)) {
            doThi_.xoaDuLieu();
            return loiTaiViTri(moTaChiSo("loadGraph/nodes", i) + "/id");
        }
        if (maDinhDuLieuSangNoiBo_.count(maDinhDuLieu) != 0) {
            doThi_.xoaDuLieu();
            return loiTaiViTri("loadGraph/duplicate-node-id");
        }

        double x = 0.0;
        double y = 0.0;
        if (!dinh.contains("x") || !docSo(dinh["x"], x) ||
            !dinh.contains("y") || !docSo(dinh["y"], y)) {
            doThi_.xoaDuLieu();
            return loiTaiViTri(moTaChiSo("loadGraph/nodes", i) + "/position");
        }

        string nhan = "N" + to_string(maDinhDuLieu);
        if (dinh.contains("label") && dinh["label"].is_string()) {
            nhan = dinh["label"].get<string>();
        }

        bool laGiaoLo = false;
        if (dinh.contains("isIntersection") && dinh["isIntersection"].is_boolean()) {
            laGiaoLo = dinh["isIntersection"].get<bool>();
        }

        int maDinhNoiBo = -1;
        if (!doThi_.themDinh(x, y, nhan, laGiaoLo, maDinhNoiBo)) {
            doThi_.xoaDuLieu();
            return loiTaiViTri(moTaChiSo("loadGraph/nodes", i) + "/addNode");
        }

        maDinhDuLieuSangNoiBo_[maDinhDuLieu] = maDinhNoiBo;
        maDinhNoiBoSangDuLieu_.push_back(maDinhDuLieu);
    }
```

*Nguồn: `src/core_api.cpp`, dòng 120–192.*


```cpp
    set<int> cacMaCanhDaGap;
    const int soLuongCanh = danhSachCanh.size();
    for (int i = 0; i < soLuongCanh; ++i) {
        const Json& canh = danhSachCanh[i];
        if (!canh.is_object()) {
            doThi_.xoaDuLieu();
            return loiTaiViTri(moTaChiSo("loadGraph/edges", i));
        }

        int maCanhDuLieu = 0;
        if (!canh.contains("id") || !docSoNguyen(canh["id"], maCanhDuLieu)) {
            doThi_.xoaDuLieu();
            return loiTaiViTri(moTaChiSo("loadGraph/edges", i) + "/id");
        }
        if (!cacMaCanhDaGap.insert(maCanhDuLieu).second) {
            doThi_.xoaDuLieu();
            return loiTaiViTri("loadGraph/duplicate-edge-id");
        }

        int uDuLieu = 0;
        int vDuLieu = 0;
        if (!canh.contains("u") || !docSoNguyen(canh["u"], uDuLieu) ||
            !canh.contains("v") || !docSoNguyen(canh["v"], vDuLieu)) {
            doThi_.xoaDuLieu();
            return loiTaiViTri(moTaChiSo("loadGraph/edges", i) + "/endpoints");
        }

        int uNoiBo = -1;
        int vNoiBo = -1;
        if (!doiSangMaDinhNoiBo(uDuLieu, uNoiBo) ||
            !doiSangMaDinhNoiBo(vDuLieu, vNoiBo)) {
            doThi_.xoaDuLieu();
            return loiTaiViTri(moTaChiSo("loadGraph/edges", i) + "/node-reference");
        }

        double lengthKm = 0.0;
        if (!canh.contains("lengthKm") ||
            !docSo(canh["lengthKm"], lengthKm) || lengthKm <= 0.0) {
            doThi_.xoaDuLieu();
            return loiTaiViTri(moTaChiSo("loadGraph/edges", i) + "/lengthKm");
        }

        LoaiDuong loai = LoaiDuong::DuongNoiBo;
        if (canh.contains("roadType") && canh["roadType"].is_string()) {
            LoaiDuong loaiDaDoc = LoaiDuong::DuongNoiBo;
            const string tenLoai = canh["roadType"].get<string>();
            if (!docLoaiDuongTuChuoi(tenLoai, loaiDaDoc)) {
                doThi_.xoaDuLieu();
                return loiTaiViTri(moTaChiSo("loadGraph/edges", i) + "/roadType");
            }
            loai = loaiDaDoc;
        }

        int maCanhNoiBo = -1;
        bool daThem = false;
        if (canh.contains("timeMin")) {
            double thoiGianPhut = 0.0;
            if (!docSo(canh["timeMin"], thoiGianPhut) || thoiGianPhut <= 0.0) {
                doThi_.xoaDuLieu();
                return loiTaiViTri(moTaChiSo("loadGraph/edges", i) + "/timeMin");
            }
            daThem = doThi_.themCanhCoThoiGian(
                uNoiBo, vNoiBo, loai, lengthKm, thoiGianPhut, maCanhNoiBo);
        } else {
            double speedKmh = 0.0;
            if (canh.contains("speedKmh")) {
                if (!docSo(canh["speedKmh"], speedKmh) || speedKmh <= 0.0) {
                    doThi_.xoaDuLieu();
                    return loiTaiViTri(moTaChiSo("loadGraph/edges", i) + "/speedKmh");
                }
            }
            daThem = doThi_.themCanh(
                uNoiBo, vNoiBo, loai, lengthKm, speedKmh, maCanhNoiBo);
        }

        if (!daThem) {
            doThi_.xoaDuLieu();
            return loiTaiViTri(moTaChiSo("loadGraph/edges", i) + "/addEdge");
        }

        maCanhNoiBoSangDuLieu_.push_back(maCanhDuLieu);
    }

    daNap_ = true;

    Json ketQua;
    ketQua["ok"] = true;
    ketQua["nodeCount"] = doThi_.soLuongDinh();
    ketQua["edgeCount"] = doThi_.soLuongCanh();
    ketQua["nodeIds"] = maDinhNoiBoSangDuLieu_;
    ketQua["edgeIds"] = maCanhNoiBoSangDuLieu_;
    const string result = ketQua.dump();
    return result;
}
```

*Nguồn: `src/core_api.cpp`, dòng 194–287.*


Luồng xử lý:

1. Parse với `Json::parse(chuoi, nullptr, false)`: tham số thứ ba `false` nghĩa là **không ném exception**; JSON hỏng thì `is_discarded()` trả `true`.
2. Kiểm tra cấu trúc `{ nodes: [...], edges: [...] }`, rồi **xóa đồ thị cũ trước** khi nạp.
3. Mỗi đỉnh: `id` nguyên và không trùng, `x`/`y` hữu hạn, `label` và `isIntersection` tùy chọn. Ghi ánh xạ hai chiều.
4. Mỗi cạnh: `id` không trùng (dùng `set`; `insert(...).second == false` nghĩa là đã có), `u`/`v` phải là ID đã khai báo, `lengthKm > 0`, `roadType` hợp lệ. Có `timeMin` thì gọi `themCanhCoThoiGian`, không có thì gọi `themCanh` với `speedKmh` (nếu có).
5. Lỗi ở bất kỳ đâu: `xoaDuLieu()` rồi trả lỗi kèm vị trí. Hàm có tính **"tất cả hoặc không"**: không bao giờ để lại đồ thị nạp dở.

### 8.5. Các API còn lại và JSON trả về

```cpp
string CoreApi::timDuongDiNganNhat(int maDinhNguonDuLieu, int maDinhDichDuLieu) const {
    if (!yeuCauDoThiDaNap()) {
        return loiTaiViTri("graph/not-loaded");
    }

    int maDinhNguonNoiBo = -1;
    int maDinhDichNoiBo = -1;
    if (!doiSangMaDinhNoiBo(maDinhNguonDuLieu, maDinhNguonNoiBo)) {
        return loiTaiViTri("shortestPath/source");
    }
    if (!doiSangMaDinhNoiBo(maDinhDichDuLieu, maDinhDichNoiBo)) {
        return loiTaiViTri("shortestPath/target");
    }

    KetQuaDuongDi duongDi;
    if (!timDuongDiNganNhatTrenDoThi(doThi_, maDinhNguonNoiBo,
                                     maDinhDichNoiBo, duongDi)) {
        return loiTaiViTri("shortestPath/dijkstra");
    }

    Json ketQua;
    ketQua["ok"] = true;
    ketQua["reachable"] = duongDi.coDuongDi;
    ketQua["source"] = maDinhNguonDuLieu;
    ketQua["target"] = maDinhDichDuLieu;

    if (duongDi.coDuongDi) {
        ketQua["timeMin"] = duongDi.thoiGianPhut;
        ketQua["lengthKm"] = duongDi.lengthKm;

        Json danhSachDinh = Json::array();
        for (int maDinh : duongDi.danhSachDinh) {
            danhSachDinh.push_back(doiSangMaDinhDuLieu(maDinh));
        }
        ketQua["nodes"] = danhSachDinh;

        Json danhSachCanh = Json::array();
        for (int maCanh : duongDi.danhSachCanh) {
            danhSachCanh.push_back(doiSangMaCanhDuLieu(maCanh));
        }
        ketQua["edges"] = danhSachCanh;
    }

    const string result = ketQua.dump();
    return result;
}
```

*Nguồn: `src/core_api.cpp`, dòng 302–347.*


| Hàm C++ (tên export JS) | Đầu vào | Khóa chính của JSON trả về |
|---|---|---|
| `napDoThi` (`loadGraph`) | `{nodes, edges}` | `ok, nodeCount, edgeCount, nodeIds, edgeIds` |
| `thongTinDoThi` (`graphInfo`) | — | `ok, backend, loaded, nodeCount, edgeCount, nodeIds, edgeIds` |
| `timDuongDiNganNhat` (`shortestPath`) | `source, target` (ID dữ liệu) | `ok, reachable, source, target`; nếu tới được thêm `timeMin, lengthKm, nodes, edges` |
| `maTranKhoangCach` (`distanceMatrix`) | — | `ok, unit: "min", nodeIds, timeMin` (ô không tới được = `null`) |
| `datTramChinhXac` (`placeStationsExact`) | `k` | `ok, exact, k, stationNodeIds, maxTimeMin, assignments[{nodeId, stationNodeId, timeMin}]` |
| `chayDieuPhoiThamLam` (`runGreedyDispatch`) | `{stations[{nodeId, capacity, available}], accidents[{nodeId, totalPatients, rescuedCount, assignedCount}]}` | `ok, shortage, totalVictims, totalDispatched, totalTimeMin, maxTimeMin, routes[{vehicleId, stationNodeId, accidentNodeId, reachable, timeMin, lengthKm, nodes, edges}], accidents[{nodeId, assigned, assignedTotal, unserved, status}], stationUpdates[{nodeId, available}], warnings` |
| `datLai` (`reset`) | — | `ok, reset` |
| `layNenTang` (hàm tự do `backend`) | — | `ok, backend: "wasm-cpp"` |

Mọi lỗi đều có dạng `{"ok": false, "error": "<vị trí>"}`, ví dụ `graph/not-loaded`, `shortestPath/source`, `placeStationsExact/search`, `runGreedyDispatch/plan`, `loadGraph/edges[3]/timeMin`.

### 8.6. Điều phối qua `CoreApi`: dựng trạm từ JSON

```cpp
    quanLyTram danhSachTram;
    sort(danhSachTramDauVao.begin(), danhSachTramDauVao.end(),
         soSanhTramTheoMaDinhDuLieu);

    for (const DuLieuTramDauVao& dauVao : danhSachTramDauVao) {
        int maDinhNoiBo = -1;
        if (!doiSangMaDinhNoiBo(dauVao.maDinhDuLieu, maDinhNoiBo)) {
            return loiTaiViTri("runGreedyDispatch/stations/node-reference");
        }
        if (!danhSachTram.themTram(doThi_, maDinhNoiBo, dauVao.sucChua)) {
            return loiTaiViTri("runGreedyDispatch/addStation");
        }

        const int soXeDaSuDung = dauVao.sucChua - dauVao.xeSanSang;
        if (soXeDaSuDung > 0 &&
            !danhSachTram.suDungXe(maDinhNoiBo, soXeDaSuDung)) {
            return loiTaiViTri("runGreedyDispatch/consume");
        }
    }

    KeHoachDieuPhoi keHoach;
    if (!keHoachDieuPhoi(doThi_, danhSachTram, danhSachTaiNan, keHoach)) {
        return loiTaiViTri("runGreedyDispatch/plan");
    }

    map<int, int> soXeDaSuDungTheoTram;
    const int soLuongTaiNan = danhSachTaiNan.size();
    vector<int> soBenhNhanDuocPhanCongTheoTaiNan(soLuongTaiNan, 0);
    for (const LoTrinhXe& loTrinh : keHoach.danhSachLoTrinh) {
        soXeDaSuDungTheoTram[loTrinh.maDinhTram] += 1;
        if (loTrinh.chiSoTaiNan >= 0 && loTrinh.chiSoTaiNan < soLuongTaiNan) {
            soBenhNhanDuocPhanCongTheoTaiNan[loTrinh.chiSoTaiNan] += 1;
        }
    }
```

*Nguồn: `src/core_api.cpp`, dòng 525–558.*


- Trạm được **sắp theo ID dữ liệu** trước khi thêm. Vì vậy số thứ tự trạm (S1, S2) và mã xe (`AMB-..`) ổn định, không phụ thuộc thứ tự JS gửi.
- `available < capacity` được mô phỏng bằng `suDungXe(capacity - available)`.
- `CoreApi` chỉ gọi `keHoachDieuPhoi` (lập kế hoạch), **không** gọi `xacNhanDieuPhoi`. Việc "xác nhận" xảy ra ở JS: adapter đọc `stationUpdates` và `assignedTotal` để cập nhật trạng thái.

### 8.7. WebAssembly bindings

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

    emscripten::function("backend", &CoreApi::layNenTang);
}
```

*Nguồn: `bindings/wasm_bindings.cpp`, dòng 11–23.*


Chỉ "mặt tiền" (facade) `CoreApi` được export, `DoThi` không lộ ra JS. Tên ở JS giữ tiếng Anh (`loadGraph`...) để adapter không phải đổi, còn tên C++ bên phải đã Việt hóa (`&CoreApi::napDoThi`).

**Checkpoint 8:** thêm `core_api.cpp`, `apps/ambulance_cli.cpp`, `test_core_api.cpp`. CTest phải được **4/4**; `test_core_api` cho **18/18 test case, 93 phép kiểm tra**. Chạy `./build/ambulance_cli --path 0 5` phải ra đúng các JSON ở mục 2.3.6, 2.4.5 và 2.5.5.

**Bài tập:** (1) Gửi `{"nodes":[{"id":1,"x":0,"y":0},{"id":1,"x":5,"y":5}],"edges":[]}` vào `loadGraph` thì nhận lỗi gì? (2) Vì sao `CoreApi` cần cả `map` (chiều vào) lẫn `vector` (chiều ra)? (3) Với ID dữ liệu `[100, 5, 42]`, `nodeIds` trong JSON trả về có thứ tự thế nào?


# 8. Phần B — Gõ lại phần Web từng bước

> **Ghi chú trình bày:** một số chuỗi thông báo trong JS có emoji. Font của bản PDF không vẽ được emoji, nên trong các đoạn trích bên dưới, emoji được thay bằng chữ trong ngoặc vuông, ví dụ `[xe]`, `[v]`, `[!]`. Mã nguồn thật vẫn giữ emoji.

Phần Web có ba lớp:

1. **Lõi hình học và mô hình** (`web/js/core/`): không cần DOM, chạy được bằng Node. **Gõ trước**, kiểm tra bằng các test `.mjs`.
2. **Adapter** (`web/js/adapters/ambulance_wasm.js`): cửa duy nhất sang C++. Cần `web/wasm/ambulance.{js,wasm}`.
3. **Ứng dụng** (`state.js`, `canvas/`, `ui/`, `main.js`): trạng thái, vẽ, sự kiện. Gõ sau cùng.

## Bước 9. `geometry.js` — hình học 2D của Web

**Lý thuyết:** toàn bộ mục 2.6.

### 9.1. Hằng số, loại đường, khoảng cách

```javascript
// geometry.js — Hình học phẳng 2D, quy đổi tỉ lệ (60px = 1km), 3 cấp đường và tìm giao điểm đoạn thẳng.

export const EPS = 1e-6;
export const SO_PIXEL_MOI_KM = 60.0;
export const SO_KM_MOI_PIXEL = 1.0 / SO_PIXEL_MOI_KM;
export const SO_PHUT_MOI_GIO = 60.0;

export const BAN_KINH_GOP = 12.0;   // Bán kính gộp giao điểm & đỉnh gần nhau (12px)
export const BAN_KINH_NGA_BA = 10.0;   // Bán kính tự tách ngã ba khi bấm gần thân cạnh (10px)
export const KICH_THUOC_LUOI_PHU = 25;
export const KICH_THUOC_LUOI_CHINH = 100;

export const CAC_LOAI_DUONG = {
  highway: {
    code: 2,
    key: 'highway',
    nhanTiengViet: 'Cao tốc',
    nhanNgan: 'Cao tốc 80',
    speedKmh: 80,
    color: '#E8D69B',       // Vàng kem ấm (Warm Cream/Sand Yellow)
  },
  main: {
    code: 1,
    key: 'main',
    nhanTiengViet: 'Đường chính',
    nhanNgan: 'Chính 50',
    speedKmh: 50,
    color: '#cbd5e1',
  },
  local: {
    code: 0,
    key: 'local',
    nhanTiengViet: 'Đường nhánh',
    nhanNgan: 'Nhánh 30',
    speedKmh: 30,
    color: '#64748b',
  },
};

export function layThongSoLoaiDuong(maKhoaHoacMa) {
  if (typeof maKhoaHoacMa === 'number') {
    if (maKhoaHoacMa === 2) return CAC_LOAI_DUONG.highway;
    if (maKhoaHoacMa === 1) return CAC_LOAI_DUONG.main;
    return CAC_LOAI_DUONG.local;
  }
  const key = String(maKhoaHoacMa || 'main');
  if (key === 'highway') return CAC_LOAI_DUONG.highway;
  if (key === 'main') return CAC_LOAI_DUONG.main;
  if (key === 'local') return CAC_LOAI_DUONG.local;
  return CAC_LOAI_DUONG.local;
}

export function khoangCach(a, b) {
  return Math.hypot(a.x - b.x, a.y - b.y);
}

export function cungMotDiem(a, b, eps = EPS) {
  return khoangCach(a, b) < eps;
}
```

*Nguồn: `web/js/core/geometry.js`, dòng 1–59.*


- `BAN_KINH_GOP = 12` px: giao điểm hoặc đỉnh cách nhau ≤ 12 px được **gộp** thành một đỉnh.
- `BAN_KINH_NGA_BA = 10` px: bấm cách thân cạnh ≤ 10 px thì **tự tách cạnh** để tạo ngã ba.
- `layThongSoLoaiDuong` nhận cả mã số (0/1/2) lẫn khóa chuỗi. Khóa lạ thì mặc định `local`.

### 9.2. Tích có hướng, khoảng cách có dấu, hình chiếu

```javascript
export function tichCoHuongBaDiem(o, a, b) {
  return (a.x - o.x) * (b.y - o.y) - (a.y - o.y) * (b.x - o.x);
}

export function khoangCachCoDauToiDuongThang(a, b, p) {
  const len = khoangCach(a, b);
  if (len < EPS) return khoangCach(a, p);
  return tichCoHuongBaDiem(a, b, p) / len;
}

export function thamSoHinhChieu(a, b, p) {
  const abx = b.x - a.x;
  const aby = b.y - a.y;
  const len2 = abx * abx + aby * aby;
  if (len2 < EPS * EPS) return 0;
  return ((p.x - a.x) * abx + (p.y - a.y) * aby) / len2;
}

// Chiếu vuông góc P lên đoạn AB (kẹp lambda trong [0, 1]) — phục vụ tách ngã ba <= 10px & hit-test.
export function diemGanNhatTrenDoan(a, b, p) {
  const tTho = thamSoHinhChieu(a, b, p);
  const lambda = Math.max(0, Math.min(1, tTho));
  const diem = {
    x: a.x + (b.x - a.x) * lambda,
    y: a.y + (b.y - a.y) * lambda,
  };
  return {
    diem,
    lambda,
    lambdaTho: tTho,
    dist: khoangCach(p, diem),
  };
}
```

*Nguồn: `web/js/core/geometry.js`, dòng 61–93.*


Đối chiếu công thức (mục 2.6.2–2.6.3):

- `tichCoHuongBaDiem(o, a, b)` $= \vec{OA} \times \vec{OB}$.
- `khoangCachCoDauToiDuongThang(a, b, p)` $= (\vec{AB} \times \vec{AP}) / |AB|$.
- `thamSoHinhChieu(a, b, p)` $= (\vec{AP} \cdot \vec{AB}) / |AB|^2$; trả 0 nếu đoạn suy biến.
- `diemGanNhatTrenDoan`: kẹp $\lambda \in [0,1]$, trả cả `lambdaTho` (chưa kẹp) để biết điểm chiếu nằm ngoài đoạn hay không.

### 9.3. Polyline

```javascript
export function chieuDaiDuongGhep(danhSachDiem) {
  if (!Array.isArray(danhSachDiem) || danhSachDiem.length < 2) return 0;
  let tong = 0;
  for (let i = 1; i < danhSachDiem.length; i += 1) tong += khoangCach(danhSachDiem[i - 1], danhSachDiem[i]);
  return tong;
}

// Chieu diem len polyline; fraction la ti le theo chieu dai hinh hoc tu dau den cuoi.
export function diemGanNhatTrenDuongGhep(danhSachDiem, diem) {
  if (!Array.isArray(danhSachDiem) || danhSachDiem.length < 2) return null;
  const tongChieuDai = chieuDaiDuongGhep(danhSachDiem);
  if (tongChieuDai < EPS) return null;

  let quangDuongDaDi = 0;
  let best = null;
  for (let i = 1; i < danhSachDiem.length; i += 1) {
    const a = danhSachDiem[i - 1];
    const b = danhSachDiem[i];
    const chieuDaiDoan = khoangCach(a, b);
    const projection = diemGanNhatTrenDoan(a, b, diem);
    if (!best || projection.dist < best.dist) {
      best = {
        diem: projection.diem,
        dist: projection.dist,
        tiLe: (quangDuongDaDi + chieuDaiDoan * projection.lambda) / tongChieuDai,
        chiSoDoan: i - 1,
      };
    }
    quangDuongDaDi += chieuDaiDoan;
  }
  return best;
}

export function diemTaiTiLeDuongGhep(danhSachDiem, tiLe) {
  if (!Array.isArray(danhSachDiem) || danhSachDiem.length < 2) return null;
  const tongChieuDai = chieuDaiDuongGhep(danhSachDiem);
  if (tongChieuDai < EPS) return { ...danhSachDiem[0] };
  const dich = Math.max(0, Math.min(1, Number(tiLe))) * tongChieuDai;
  let quangDuongDaDi = 0;
  for (let i = 1; i < danhSachDiem.length; i += 1) {
    const a = danhSachDiem[i - 1];
    const b = danhSachDiem[i];
    const chieuDaiDoan = khoangCach(a, b);
    if (quangDuongDaDi + chieuDaiDoan >= dich || i === danhSachDiem.length - 1) {
      const ratio = chieuDaiDoan > EPS ? (dich - quangDuongDaDi) / chieuDaiDoan : 0;
      return { x: a.x + (b.x - a.x) * ratio, y: a.y + (b.y - a.y) * ratio };
    }
    quangDuongDaDi += chieuDaiDoan;
  }
  return { ...danhSachDiem[danhSachDiem.length - 1] };
}
```

*Nguồn: `web/js/core/geometry.js`, dòng 95–145.*


### 9.4. Giao hai đoạn thẳng

```javascript
export function diemNamTrongLongDoan(a, b, p, tol = EPS) {
  const len = khoangCach(a, b);
  if (len < EPS) return { daBatDuoc: false, lambda: 0 };
  if (Math.abs(khoangCachCoDauToiDuongThang(a, b, p)) > tol) return { daBatDuoc: false, lambda: 0 };
  const lambda = thamSoHinhChieu(a, b, p);
  if (lambda * len <= tol || (1 - lambda) * len <= tol) return { daBatDuoc: false, lambda: 0 };
  return { daBatDuoc: true, lambda };
}

export function diemNamTrenDoan(a, b, p, tol = EPS) {
  if (cungMotDiem(a, p, tol) || cungMotDiem(b, p, tol)) return true;
  return diemNamTrongLongDoan(a, b, p, tol).daBatDuoc;
}

function traiDauRoRang(u, v) {
  return (u > EPS && v < -EPS) || (u < -EPS && v > EPS);
}

// Kiểm tra quan hệ giao cắt giữa 2 đoạn thẳng AB và CD trong O(1).
export function giaoHaiDuongThang(a, b, c, d) {
  const lenAB = khoangCach(a, b);
  const lenCD = khoangCach(c, d);
  if (lenAB < EPS || lenCD < EPS) {
    return { quanHe: 'khongGiao', diem: { x: 0, y: 0 }, lambda: 0, mu: 0 };
  }

  const d1 = khoangCachCoDauToiDuongThang(a, b, c);
  const d2 = khoangCachCoDauToiDuongThang(a, b, d);
  const d3 = khoangCachCoDauToiDuongThang(c, d, a);
  const d4 = khoangCachCoDauToiDuongThang(c, d, b);

  // Thẳng hàng
  if (Math.abs(d1) <= EPS && Math.abs(d2) <= EPS) {
    const t1 = thamSoHinhChieu(a, b, c);
    const t2 = thamSoHinhChieu(a, b, d);
    const lo = Math.max(0, Math.min(t1, t2));
    const hi = Math.min(1, Math.max(t1, t2));
    const chieuDaiChongLan = (hi - lo) * lenAB;
    if (chieuDaiChongLan > EPS) {
      return { quanHe: 'chongLan', diem: { x: 0, y: 0 }, lambda: lo, mu: 0 };
    }
    if (chieuDaiChongLan >= -EPS) {
      return {
        quanHe: 'chamDauMut',
        diem: { x: a.x + (b.x - a.x) * lo, y: a.y + (b.y - a.y) * lo },
        lambda: lo,
        mu: 0,
      };
    }
    return { quanHe: 'khongGiao', diem: { x: 0, y: 0 }, lambda: 0, mu: 0 };
  }

  // Cắt chéo thật sự tại phần trong của cả 2 đoạn (chữ X)
  if (traiDauRoRang(d1, d2) && traiDauRoRang(d3, d4)) {
    const mu = d1 / (d1 - d2);
    const lambda = d3 / (d3 - d4);
    return {
      quanHe: 'catTrong',
      diem: { x: a.x + (b.x - a.x) * lambda, y: a.y + (b.y - a.y) * lambda },
      lambda,
      mu,
    };
  }

  // Chạm nhau tại đầu mút (chữ T / chữ V)
  if (diemNamTrenDoan(a, b, c)) return { quanHe: 'chamDauMut', diem: { ...c }, lambda: thamSoHinhChieu(a, b, c), mu: 0 };
  if (diemNamTrenDoan(a, b, d)) return { quanHe: 'chamDauMut', diem: { ...d }, lambda: thamSoHinhChieu(a, b, d), mu: 1 };
  if (diemNamTrenDoan(c, d, a)) return { quanHe: 'chamDauMut', diem: { ...a }, lambda: 0, mu: thamSoHinhChieu(c, d, a) };
  if (diemNamTrenDoan(c, d, b)) return { quanHe: 'chamDauMut', diem: { ...b }, lambda: 1, mu: thamSoHinhChieu(c, d, b) };

  return { quanHe: 'khongGiao', diem: { x: 0, y: 0 }, lambda: 0, mu: 0 };
}
```

*Nguồn: `web/js/core/geometry.js`, dòng 147–218.*


Đọc cùng bảng bốn quan hệ ở mục 2.6.4. `traiDauRoRang(u, v)` yêu cầu hai giá trị **trái dấu và cách 0 quá $\varepsilon$**. Nhờ vậy trường hợp "chạm" (một giá trị ≈ 0) rơi xuống nhánh `chamDauMut`, không bị coi là cắt chữ X.

```javascript
export function doiPixelSangKm(khoangCachPx) {
  return khoangCachPx * SO_KM_MOI_PIXEL;
}


export function tinhThoiGianDiPhut(lengthKm, speedKmh) {
  return (lengthKm / speedKmh) * SO_PHUT_MOI_GIO;
}

export function batDiemTheoLuoi(x, y, step = KICH_THUOC_LUOI_PHU) {
  return {
    x: Math.round(x / step) * step,
    y: Math.round(y / step) * step,
  };
}
```

*Nguồn: `web/js/core/geometry.js`, dòng 220–234.*


**Checkpoint 9 (Node):**

```javascript
// thu_geometry.mjs (chạy: node thu_geometry.mjs, đặt cạnh thư mục web/)
import { giaoHaiDuongThang, diemGanNhatTrenDoan } from './web/js/core/geometry.js';
console.log(giaoHaiDuongThang({x:0,y:0},{x:100,y:100},{x:0,y:100},{x:100,y:0}));
// quanHe 'catTrong', diem (50, 50), lambda 0.5, mu 0.5
console.log(diemGanNhatTrenDoan({x:0,y:0},{x:10,y:0},{x:4,y:3}));
// diem (4, 0), lambda 0.4, dist 3
```

## Bước 10. `planar_insert.js` — đồ thị phẳng chỉnh sửa được

**Lý thuyết:** ĐN 5 (phép chia cạnh), ĐN 10 (đồ thị phẳng), ĐN 12 (danh sách kề), mục 2.6.4, 2.8.

### 10.1. Lớp `DoThiPhang`: lưu trữ và tra cứu

```javascript
export function taoNhan(index) {
  let s = '';
  let n = index + 1;
  while (n > 0) {
    const r = (n - 1) % 26;
    s = String.fromCharCode(65 + r) + s;
    n = Math.floor((n - 1) / 26);
  }
  return s;
}

export class DoThiPhang {
  constructor() {
    this.cacDinh = new Map(); // id -> { id, label, x, y, isIntersection }
    this.cacCanh = new Map(); // id -> { id, u, v, type, tenLoaiDuong, speedKmh, lengthKm, timeMin }
    this.danhSachKe = new Map();   // nodeId -> Set<edgeId>
    this.maDinhTiepTheo = 0;
    this.maCanhTiepTheo = 0;
    this.soThuTuNhanTuDong = 0;
    this.soThuTuGiaoLo = 0;
  }

  nhanTuDongTiepTheo() {
    while (true) {
      const label = taoNhan(this.soThuTuNhanTuDong++);
      if (label === 'I') continue; // Tránh trùng ký hiệu giao lộ I1, I2...
      let used = false;
      for (const n of this.cacDinh.values()) {
        if (n.label === label) {
          used = true;
          break;
        }
      }
      if (!used) return label;
    }
  }

  nhanGiaoLoTiepTheo() {
    this.soThuTuGiaoLo += 1;
    return `I${this.soThuTuGiaoLo}`;
  }

  coDinh(id) {
    return this.cacDinh.has(id);
  }

  coCanh(id) {
    return this.cacCanh.has(id);
  }

  dinh(id) {
    return this.cacDinh.get(id) || null;
  }

  canh(id) {
    return this.cacCanh.get(id) || null;
  }

  bacDinh(maDinh) {
    const s = this.danhSachKe.get(maDinh);
    return s ? s.size : 0;
  }

  danhSachCanhLienKe(maDinh) {
    const s = this.danhSachKe.get(maDinh);
    return s ? Array.from(s) : [];
  }

  danhSachDinh() {
    return Array.from(this.cacDinh.values()).sort((a, b) => a.id - b.id);
  }

  danhSachCanh() {
    return Array.from(this.cacCanh.values()).sort((a, b) => a.id - b.id);
  }

  timCanh(u, v) {
    const taiNan = this.danhSachKe.get(u);
    if (!taiNan) return -1;
    for (const eid of taiNan) {
      const e = this.cacCanh.get(eid);
      if (e && ((e.u === u && e.v === v) || (e.u === v && e.v === u))) {
        return eid;
      }
    }
    return -1;
  }

  timDinhGan(p, banKinh = BAN_KINH_GOP, danhSachMaBoQua = null) {
    let maTotNhat = -1;
    let khoangCachTotNhat = banKinh;
    for (const n of this.cacDinh.values()) {
      if (danhSachMaBoQua && danhSachMaBoQua.has(n.id)) continue;
      const d = khoangCach(n, p);
      if (d <= khoangCachTotNhat) {
        khoangCachTotNhat = d;
        maTotNhat = n.id;
      }
    }
    return maTotNhat;
  }
```

*Nguồn: `web/js/core/planar_insert.js`, dòng 52–152.*


So với C++ `DoThi`:

| Điểm | C++ `DoThi` | JS `DoThiPhang` |
|---|---|---|
| Lưu trữ | vector + ma trận | `Map` đỉnh, `Map` cạnh, `Map<id, Set<idCạnh>>` |
| Xóa | đánh dấu `dangHoatDong` | xóa thật khỏi `Map` (ID vẫn không tái sử dụng) |
| Báo lỗi | trả `false` | `throw new Error(...)` |
| Trùng vị trí | $< 10^{-6}$ | $< 0{,}5$ px |
| Làm tròn tọa độ | không | 2 chữ số thập phân |
| Chiều dài tối thiểu | $10^{-4}$ km (khi di chuyển đỉnh) | 0,01 km |
| Đặc thù | — | tên đường, hình học polyline, chia cạnh theo tỉ lệ, `dongGoiDuLieu`/`khoiPhucDuLieu` (undo) |

`timDinhGan(p, banKinh)` trả đỉnh **gần nhất** trong bán kính. Điều kiện `d <= khoangCachTotNhat` vừa lọc theo bán kính vừa cập nhật khoảng cách tốt nhất.

### 10.2. Thêm đỉnh, thêm cạnh

```javascript
  themDinh(x, y, label = null, laGiaoLo = false) {
    if (!Number.isFinite(x) || !Number.isFinite(y)) {
      throw new Error('Tọa độ đỉnh không hợp lệ');
    }
    for (const n of this.cacDinh.values()) {
      if (cungMotDiem(n, { x, y }, 0.5)) {
        throw new Error(`Đã có đỉnh '${n.label}' tại vị trí này`);
      }
    }
    const id = this.maDinhTiepTheo++;
    const nodeObj = {
      id,
      label: label || this.nhanTuDongTiepTheo(),
      x: Math.round(x * 100) / 100,
      y: Math.round(y * 100) / 100,
      laGiaoLo: Boolean(laGiaoLo),
    };
    this.cacDinh.set(id, nodeObj);
    this.danhSachKe.set(id, new Set());
    return id;
  }

  diChuyenDinh(maDinh, x, y, tinhLaiCacCanh = true) {
    const n = this.cacDinh.get(maDinh);
    if (!n) throw new Error(`Không tồn tại đỉnh id ${maDinh}`);
    if (!Number.isFinite(x) || !Number.isFinite(y)) {
      throw new Error('Tọa độ X, Y không hợp lệ');
    }
    n.x = Math.round(x * 100) / 100;
    n.y = Math.round(y * 100) / 100;
    if (tinhLaiCacCanh) {
      const taiNan = this.danhSachKe.get(maDinh);
      if (taiNan) {
        for (const eid of taiNan) {
          const e = this.cacCanh.get(eid);
          if (!e) continue;
          const nu = this.cacDinh.get(e.u);
          const nv = this.cacDinh.get(e.v);
          const khoangCachPx = khoangCach(nu, nv);
          e.lengthKm = Math.max(0.01, doiPixelSangKm(khoangCachPx));
          e.timeMin = tinhThoiGianDiPhut(e.lengthKm, e.speedKmh);
        }
      }
    }
  }

  xoaDinh(maDinh) {
    if (!this.cacDinh.has(maDinh)) return 0;
    const taiNan = Array.from(this.danhSachKe.get(maDinh) || []);
    for (const eid of taiNan) {
      this.xoaCanh(eid);
    }
    this.danhSachKe.delete(maDinh);
    this.cacDinh.delete(maDinh);
    return taiNan.length;
  }

  themCanh(u, v, khoaLoaiDuong = 'main', lengthKm = 0, speedKmh = 0, tenDuong = '') {
    if (!this.cacDinh.has(u) || !this.cacDinh.has(v)) {
      throw new Error('Đỉnh đầu hoặc đỉnh cuối không tồn tại');
    }
    if (u === v) {
      throw new Error('Không thể nối một đỉnh với chính nó');
    }
    const existing = this.timCanh(u, v);
    if (existing !== -1) {
      throw new Error(`Đã có đoạn đường nối ${this.dinh(u).label} – ${this.dinh(v).label}`);
    }
    const spec = layThongSoLoaiDuong(khoaLoaiDuong);
    const spd = speedKmh > 0 ? speedKmh : spec.speedKmh;
    const nu = this.cacDinh.get(u);
    const nv = this.cacDinh.get(v);
    const km = lengthKm > 0 ? lengthKm : Math.max(0.01, doiPixelSangKm(khoangCach(nu, nv)));

    const id = this.maCanhTiepTheo++;
    const doiTuongCanh = {
      id,
      u,
      v,
      type: spec.code,
      tenLoaiDuong: spec.key,
      nhanTiengViet: spec.nhanTiengViet,
      tenDuong: String(tenDuong || '').trim(),
      speedKmh: spd,
      lengthKm: km,
      timeMin: tinhThoiGianDiPhut(km, spd),
    };
    this.cacCanh.set(id, doiTuongCanh);
    this.danhSachKe.get(u).add(id);
    this.danhSachKe.get(v).add(id);
    return id;
  }
```

*Nguồn: `web/js/core/planar_insert.js`, dòng 154–245.*


### 10.3. Tạo đỉnh ảo tại vị trí tai nạn: `tachCanhTheoTiLe`

```javascript
function tachDuongGhepTheoTiLe(danhSachDiem, tiLe) {
  if (!Array.isArray(danhSachDiem) || danhSachDiem.length < 2) {
    throw new Error('Cạnh không có hình học hợp lệ để đặt tai nạn.');
  }

  const tong = chieuDaiDuongGhep(danhSachDiem);
  if (tong <= EPS) throw new Error('Không thể đặt tai nạn trên cạnh có độ dài bằng 0.');

  const dich = Math.max(0, Math.min(1, tiLe)) * tong;
  let quangDuongDaDi = 0;
  for (let i = 1; i < danhSachDiem.length; i += 1) {
    const a = danhSachDiem[i - 1];
    const b = danhSachDiem[i];
    const chieuDaiDoan = khoangCach(a, b);
    if (quangDuongDaDi + chieuDaiDoan >= dich || i === danhSachDiem.length - 1) {
      const local = chieuDaiDoan > EPS ? (dich - quangDuongDaDi) / chieuDaiDoan : 0;
      const diem = {
        x: a.x + (b.x - a.x) * local,
        y: a.y + (b.y - a.y) * local,
      };
      const left = danhSachDiem.slice(0, i).map((p) => ({ ...p }));
      left.push(diem);
      const right = [diem, ...danhSachDiem.slice(i).map((p) => ({ ...p }))];
      return { left, right, diem, tongChieuDai: tong, chieuDaiDaTach: dich };
    }
    quangDuongDaDi += chieuDaiDoan;
  }

  throw new Error('Không tìm được vị trí chia cạnh.');
}
```

*Nguồn: `web/js/core/planar_insert.js`, dòng 21–50.*


```javascript
  // Tao mot dinh ao tai mot vi tri tren hinh hoc cua canh.
  // Dung trong do thi dinh tuyen cho tai nan nam giua duong; graph goc khong bi sua.
  tachCanhTheoTiLe(maCanh, tiLe, label = 'ACC') {
    const canh = this.cacCanh.get(maCanh);
    if (!canh) throw new Error(`Khong ton tai canh ${maCanh}.`);

    const dinhU = this.cacDinh.get(canh.u);
    const dinhV = this.cacDinh.get(canh.v);
    if (!dinhU || !dinhV) throw new Error('Canh khong co dinh dau/cuoi hop le.');

    let danhSachDiem = Array.isArray(canh.geometry) && canh.geometry.length >= 2
      ? canh.geometry.map((diem) => ({ x: diem.x, y: diem.y }))
      : [{ x: dinhU.x, y: dinhU.y }, { x: dinhV.x, y: dinhV.y }];

    // Chuan hoa huong geometry tu u den v de pathFromTree co the dao chieu chinh xac.
    if (khoangCach(danhSachDiem[0], dinhU) > khoangCach(danhSachDiem[danhSachDiem.length - 1], dinhU)) {
      danhSachDiem.reverse();
    }

    const tiLeAnToan = Math.max(0.02, Math.min(0.98, Number(tiLe)));
    const split = tachDuongGhepTheoTiLe(danhSachDiem, tiLeAnToan);
    const tiLeHinhHoc = split.chieuDaiDaTach / split.tongChieuDai;
    const maDinh = this.themDinh(split.diem.x, split.diem.y, label, true);
    this.cacDinh.get(maDinh).hideLabel = true;
    this.cacDinh.get(maDinh).laDiemTaiNanTrenCanh = true;

    const chieuDaiTraiKm = Number(canh.lengthKm || 0) * tiLeHinhHoc;
    const chieuDaiPhaiKm = Number(canh.lengthKm || 0) - chieuDaiTraiKm;
    const thoiGianTrai = Number(canh.timeMin || 0) * tiLeHinhHoc;
    const thoiGianPhai = Number(canh.timeMin || 0) - thoiGianTrai;

    this.xoaCanh(maCanh);
    const maTrai = this.themCanh(canh.u, maDinh, canh.tenLoaiDuong, chieuDaiTraiKm, canh.speedKmh, canh.tenDuong || '');
    const maPhai = this.themCanh(maDinh, canh.v, canh.tenLoaiDuong, chieuDaiPhaiKm, canh.speedKmh, canh.tenDuong || '');

    const canhTrai = this.cacCanh.get(maTrai);
    const canhPhai = this.cacCanh.get(maPhai);
    Object.assign(canhTrai, {
      ...canh,
      id: maTrai,
      u: canh.u,
      v: maDinh,
      lengthKm: chieuDaiTraiKm,
      timeMin: thoiGianTrai,
      geometry: split.left,
    });
    Object.assign(canhPhai, {
      ...canh,
      id: maPhai,
      u: maDinh,
      v: canh.v,
      lengthKm: chieuDaiPhaiKm,
      timeMin: thoiGianPhai,
      geometry: split.right,
    });

    return {
      maDinh,
      diem: split.diem,
      maCanhBenTrai: maTrai,
      maCanhBenPhai: maPhai,
      leftLengthKm: chieuDaiTraiKm,
      rightLengthKm: chieuDaiPhaiKm,
    };
  }
```

*Nguồn: `web/js/core/planar_insert.js`, dòng 248–312.*


Từng bước:

1. Lấy polyline của cạnh (hoặc đoạn thẳng $uv$ nếu không có), rồi **chuẩn hóa chiều** từ `u` sang `v`. Một số polyline trong dữ liệu được lưu ngược chiều.
2. Kẹp tỉ lệ vào $[0{,}02;\ 0{,}98]$ để đỉnh ảo không trùng đầu mút (và không vi phạm quy tắc trùng 0,5 px).
3. Cắt polyline tại tỉ lệ, được `left`, `right` và điểm cắt.
4. Chia $L$ và $T$ theo **cùng** tỉ lệ hình học; nửa phải nhận phần còn lại, nên tổng được bảo toàn (mục 2.8).
5. Xóa cạnh cũ, thêm hai cạnh mới, rồi dùng `Object.assign` chép thuộc tính cũ (tên, loại, tốc độ) và ghi đè `id/u/v/lengthKm/timeMin/geometry`.

Đỉnh ảo có `hideLabel = true` và `laDiemTaiNanTrenCanh = true`, nên renderer không vẽ nhãn cho nó.

### 10.4. Xóa cạnh, tách cạnh tại đỉnh, undo

```javascript
  xoaCanh(maCanh) {
    const e = this.cacCanh.get(maCanh);
    if (!e) return false;
    if (this.danhSachKe.has(e.u)) this.danhSachKe.get(e.u).delete(maCanh);
    if (this.danhSachKe.has(e.v)) this.danhSachKe.get(e.v).delete(maCanh);
    this.cacCanh.delete(maCanh);
    return true;
  }

  tachCanhTaiDinh(maCanh, maDinh, tinhLaiTuToaDo = true) {
    const e = this.cacCanh.get(maCanh);
    if (!e) return [-1, -1];
    if (maDinh === e.u || maDinh === e.v) return [maCanh, -1];

    const c = this.cacDinh.get(e.u);
    const d = this.cacDinh.get(e.v);
    const x = this.cacDinh.get(maDinh);
    const lenCX = khoangCach(c, x);
    const lenXD = khoangCach(x, d);

    let s1;
    let s2;
    if (tinhLaiTuToaDo || lenCX + lenXD < EPS) {
      s1 = Math.max(0.01, doiPixelSangKm(lenCX));
      s2 = Math.max(0.01, doiPixelSangKm(lenXD));
    } else {
      s1 = Math.max(0.005, (e.lengthKm * lenCX) / (lenCX + lenXD));
      s2 = Math.max(0.005, e.lengthKm - s1);
    }

    this.xoaCanh(maCanh);
    const e1 = this.timCanh(e.u, maDinh) === -1
      ? this.themCanh(e.u, maDinh, e.tenLoaiDuong, s1, e.speedKmh, e.tenDuong || '')
      : this.timCanh(e.u, maDinh);
    const e2 = this.timCanh(maDinh, e.v) === -1
      ? this.themCanh(maDinh, e.v, e.tenLoaiDuong, s2, e.speedKmh, e.tenDuong || '')
      : this.timCanh(maDinh, e.v);
    return [e1, e2];
  }

  clear() {
    this.cacDinh.clear();
    this.cacCanh.clear();
    this.danhSachKe.clear();
    this.maDinhTiepTheo = 0;
    this.maCanhTiepTheo = 0;
    this.soThuTuNhanTuDong = 0;
    this.soThuTuGiaoLo = 0;
  }

  dongGoiDuLieu() {
    return {
      maDinhTiepTheo: this.maDinhTiepTheo,
      maCanhTiepTheo: this.maCanhTiepTheo,
      soThuTuNhanTuDong: this.soThuTuNhanTuDong,
      soThuTuGiaoLo: this.soThuTuGiaoLo,
      nodes: this.danhSachDinh().map((n) => ({ ...n })),
      edges: this.danhSachCanh().map((e) => ({ ...e, geometry: Array.isArray(e.geometry) ? e.geometry.map((p) => ({ ...p })) : e.geometry })),
    };
  }

  khoiPhucDuLieu(snap) {
    this.clear();
    this.maDinhTiepTheo = snap.maDinhTiepTheo ?? 0;
    this.maCanhTiepTheo = snap.maCanhTiepTheo ?? 0;
    this.soThuTuNhanTuDong = snap.soThuTuNhanTuDong ?? 0;
    this.soThuTuGiaoLo = snap.soThuTuGiaoLo ?? 0;
    for (const n of snap.nodes || []) {
      this.cacDinh.set(n.id, { ...n });
      this.danhSachKe.set(n.id, new Set());
    }
    for (const e of snap.edges || []) {
      this.cacCanh.set(e.id, { ...e, geometry: Array.isArray(e.geometry) ? e.geometry.map((p) => ({ ...p })) : e.geometry });
      this.danhSachKe.get(e.u)?.add(e.id);
      this.danhSachKe.get(e.v)?.add(e.id);
    }
  }
```

*Nguồn: `web/js/core/planar_insert.js`, dòng 390–466.*


`tachCanhTaiDinh(maCanh, maDinh, true)` dùng khi **chèn đường**: chiều dài hai nửa tính lại từ tọa độ. Khác với `tachCanhTheoTiLe` (dùng khi **đặt tai nạn**): chiều dài và thời gian chia theo tỉ lệ để bảo toàn dữ liệu gốc.

### 10.5. Bắt dính khi thêm đỉnh: `themDinhCoBatCanh`

```javascript
// Tìm điểm chiếu vuông góc trên cạnh gần nhất trong bán kính <= 10px (phục vụ tự tách ngã ba)
export function timCanhGan(doThi, p, banKinhToiDa = BAN_KINH_NGA_BA, banKinhBoQuaDauMut = BAN_KINH_GOP) {
  let best = { daBatDuoc: false, maCanh: -1, diem: { x: p.x, y: p.y }, lambda: 0, khoangCachPx: banKinhToiDa + 1 };
  for (const e of doThi.cacCanh.values()) {
    const a = doThi.dinh(e.u);
    const b = doThi.dinh(e.v);
    if (!a || !b) continue;
    const diemGanNhat = diemGanNhatTrenDoan(a, b, p);
    if (diemGanNhat.dist > banKinhToiDa) continue;
    if (khoangCach(diemGanNhat.diem, a) <= banKinhBoQuaDauMut || khoangCach(diemGanNhat.diem, b) <= banKinhBoQuaDauMut) {
      continue;
    }
    if (diemGanNhat.dist < best.khoangCachPx) {
      best = {
        daBatDuoc: true,
        maCanh: e.id,
        diem: diemGanNhat.diem,
        lambda: diemGanNhat.lambda,
        khoangCachPx: diemGanNhat.dist,
      };
    }
  }
  return best;
}

// Thêm đỉnh mới có tự bắt vào đỉnh gần <= 12px hoặc tách ngã ba khi cách thân cạnh <= 10px
export function themDinhCoBatCanh(doThi, x, y, tuyChon = {}) {
  const banKinhGop = tuyChon.banKinhGop ?? BAN_KINH_GOP;
  const banKinhGiaoChuT = tuyChon.banKinhGiaoChuT ?? BAN_KINH_NGA_BA;
  const tuDongTachDuong = tuyChon.tuDongTachDuong !== false;

  const p = { x, y };
  const maGan = doThi.timDinhGan(p, banKinhGop);
  if (maGan !== -1) {
    return {
      maDinh: maGan,
      created: false,
      dungLaiDinhDaCo: true,
      daBatVaoCanh: false,
      splitEdgeId: -1,
      cacCanhDaTao: [],
    };
  }

  if (tuDongTachDuong) {
    const snap = timCanhGan(doThi, p, banKinhGiaoChuT, banKinhGop);
    if (snap.daBatDuoc) {
      const nid = doThi.themDinh(snap.diem.x, snap.diem.y, null, false);
      const [e1, e2] = doThi.tachCanhTaiDinh(snap.maCanh, nid, true);
      const cacCanhDaTao = [];
      if (e1 !== -1) cacCanhDaTao.push(e1);
      if (e2 !== -1) cacCanhDaTao.push(e2);
      return {
        maDinh: nid,
        created: true,
        dungLaiDinhDaCo: false,
        daBatVaoCanh: true,
        splitEdgeId: snap.maCanh,
        cacCanhDaTao,
      };
    }
  }

  const nid = doThi.themDinh(x, y, null, false);
  return {
    maDinh: nid,
    created: true,
    dungLaiDinhDaCo: false,
    daBatVaoCanh: false,
    splitEdgeId: -1,
    cacCanhDaTao: [],
  };
}
```

*Nguồn: `web/js/core/planar_insert.js`, dòng 469–541.*


Ba khả năng theo thứ tự ưu tiên:

1. Có đỉnh trong 12 px thì **dùng lại** đỉnh đó.
2. Có cạnh trong 10 px (và điểm chiếu không sát đầu mút 12 px) thì **tạo đỉnh trên cạnh và tách cạnh**, tạo thành ngã ba.
3. Không có gì thì tạo đỉnh tự do.

### 10.6. Chèn đường phẳng: `chenDuongPhang(doThi, maA, maB, loai, tuyChon)`

Đây là thuật toán giữ cho bản đồ mẫu luôn **là phép nhúng phẳng** (ĐN 10): mọi chỗ hai đường gặp nhau đều trở thành đỉnh.

```javascript
// Chèn đoạn đường mới trên đồ thị phẳng: tự phát hiện giao điểm, gộp trong BAN_KINH_GOP = 12px & tách cạnh.
// Độ phức tạp: O(V + E + k log k) với k là số giao điểm dọc theo đoạn AB.
export function chenDuongPhang(doThi, maA, maB, khoaLoaiDuong = 'main', tuyChon = {}) {
  if (!doThi.coDinh(maA) || !doThi.coDinh(maB)) {
    throw new Error('Điểm đầu hoặc điểm cuối không tồn tại');
  }
  if (maA === maB) {
    throw new Error('Không thể nối một điểm với chính nó');
  }
  if (doThi.timCanh(maA, maB) !== -1) {
    throw new Error(`Đã có đoạn đường nối ${doThi.dinh(maA).label} – ${doThi.dinh(maB).label}`);
  }

  const tuDongTachDuong = tuyChon.tuDongTachDuong !== false;
  const banKinhGop = Math.max(EPS, tuyChon.banKinhGop ?? BAN_KINH_GOP);
  const spec = layThongSoLoaiDuong(khoaLoaiDuong);
  const tocDo = tuyChon.speedKmh > 0 ? tuyChon.speedKmh : spec.speedKmh;

  const A = doThi.dinh(maA);
  const B = doThi.dinh(maB);

  if (!tuDongTachDuong) {
    const eid = doThi.themCanh(maA, maB, spec.key, 0, tocDo);
    return {
      cacCanhDaTao: [eid],
      cacDinhDaTao: [],
      cacDinhDaGop: [],
      cacCanhDaXoa: [],
      cacDiemNoiBat: [],
    };
  }

  const danhSachDiem = [];
  const cacLanTachTaiDauMut = [];

  // 1) Các đỉnh có sẵn nằm dọc phần trong đoạn AB
  for (const p of doThi.cacDinh.values()) {
    if (p.id === maA || p.id === maB) continue;
    const check = diemNamTrongLongDoan(A, B, p, 2.5);
    if (check.daBatDuoc && khoangCach(A, p) > banKinhGop && khoangCach(B, p) > banKinhGop) {
      danhSachDiem.push({
        lambda: check.lambda,
        maDinh: p.id,
        pos: { x: p.x, y: p.y },
        cacCanhGiaoCat: [],
      });
    }
  }
```

*Nguồn: `web/js/core/planar_insert.js`, dòng 614–662.*


**Giai đoạn 1:** tìm các đỉnh **có sẵn** nằm trong lòng đoạn $AB$ (cách đường thẳng ≤ 2,5 px, cách hai đầu > 12 px), ghi lại tham số $\lambda$ của chúng.

```javascript
  // 2) Dò giao điểm với mọi cạnh đang có
  for (const e of doThi.cacCanh.values()) {
    const C = doThi.dinh(e.u);
    const D = doThi.dinh(e.v);
    const inter = giaoHaiDuongThang(A, B, C, D);

    if (inter.quanHe === 'chongLan') {
      throw new Error(`Đường mới chồng lấn thẳng hàng lên đường ${C.label} – ${D.label}`);
    }

    const chungDinhDauCuoi = e.u === maA || e.u === maB || e.v === maA || e.v === maB;
    if (chungDinhDauCuoi) continue;

    if (inter.quanHe === 'catTrong') {
      if (khoangCach(inter.diem, A) <= banKinhGop) {
        cacLanTachTaiDauMut.push({ maCanh: e.id, maDinh: maA });
        continue;
      }
      if (khoangCach(inter.diem, B) <= banKinhGop) {
        cacLanTachTaiDauMut.push({ maCanh: e.id, maDinh: maB });
        continue;
      }
      const dinhGan = doThi.timDinhGan(inter.diem, banKinhGop);
      if (dinhGan !== -1) {
        const nn = doThi.dinh(dinhGan);
        danhSachDiem.push({
          lambda: Math.max(0, Math.min(1, thamSoHinhChieu(A, B, nn))),
          maDinh: dinhGan,
          pos: { x: nn.x, y: nn.y },
          cacCanhGiaoCat: [e.id],
        });
      } else {
        danhSachDiem.push({
          lambda: inter.lambda,
          maDinh: -1,
          pos: { x: inter.diem.x, y: inter.diem.y },
          cacCanhGiaoCat: [e.id],
        });
      }
    } else if (inter.quanHe === 'chamDauMut') {
      if (diemNamTrongLongDoan(C, D, A, 1.5).daBatDuoc) cacLanTachTaiDauMut.push({ maCanh: e.id, maDinh: maA });
      if (diemNamTrongLongDoan(C, D, B, 1.5).daBatDuoc) cacLanTachTaiDauMut.push({ maCanh: e.id, maDinh: maB });
    }
  }
```

*Nguồn: `web/js/core/planar_insert.js`, dòng 663–706.*


**Giai đoạn 2:** với mỗi cạnh $CD$ hiện có, gọi `giaoHaiDuongThang`:

- `chongLan`: **ném lỗi** ngay (không cho vẽ đè).
- Cạnh có chung đầu mút với $A$ hoặc $B$: bỏ qua.
- `catTrong` gần $A$/$B$ (≤ 12 px): ghi vào `cacLanTachTaiDauMut` (sẽ tách cạnh $CD$ tại chính $A$/$B$). Gần đỉnh có sẵn: dùng lại đỉnh đó. Còn lại: giao điểm mới (`maDinh = -1`).
- `chamDauMut` (chữ T): nếu $A$ hoặc $B$ nằm trong lòng $CD$ (≤ 1,5 px) thì tách $CD$ tại đó.

```javascript
  // 3) Sắp theo lambda & gộp các giao điểm nằm gần nhau <= BAN_KINH_GOP (12px) thành 1 đỉnh giao lộ duy nhất
  danhSachDiem.sort((p, q) => p.lambda - q.lambda);
  const merged = [];
  for (const sp of danhSachDiem) {
    let grouped = false;
    for (const ex of merged) {
      if (khoangCach(ex.pos, sp.pos) <= banKinhGop) {
        if (ex.maDinh === -1 && sp.maDinh !== -1) {
          ex.maDinh = sp.maDinh;
          ex.pos = { ...sp.pos };
          ex.lambda = sp.lambda;
        } else if (ex.maDinh === -1 && sp.maDinh === -1) {
          ex.pos = { x: (ex.pos.x + sp.pos.x) * 0.5, y: (ex.pos.y + sp.pos.y) * 0.5 };
          ex.lambda = Math.max(0, Math.min(1, thamSoHinhChieu(A, B, ex.pos)));
        }
        ex.cacCanhGiaoCat.push(...sp.cacCanhGiaoCat);
        grouped = true;
        break;
      }
    }
    if (!grouped) {
      merged.push({
        lambda: sp.lambda,
        maDinh: sp.maDinh,
        pos: { ...sp.pos },
        cacCanhGiaoCat: [...sp.cacCanhGiaoCat],
      });
    }
  }

  // Sau khi tính trung điểm cụm, kiểm tra lại với đỉnh có sẵn trong bán kính 12px
  for (const sp of merged) {
    if (sp.maDinh === -1) {
      const near = doThi.timDinhGan(sp.pos, banKinhGop);
      if (near !== -1 && near !== maA && near !== maB) {
        const nn = doThi.dinh(near);
        sp.maDinh = near;
        sp.pos = { x: nn.x, y: nn.y };
        sp.lambda = Math.max(0, Math.min(1, thamSoHinhChieu(A, B, sp.pos)));
      }
    }
  }
  merged.sort((p, q) => p.lambda - q.lambda);
```

*Nguồn: `web/js/core/planar_insert.js`, dòng 708–750.*


**Giai đoạn 3:** sắp các điểm theo $\lambda$ (tức theo thứ tự dọc $A \to B$), rồi **gộp cụm** các điểm cách nhau ≤ 12 px. Ưu tiên giữ đỉnh có sẵn; hai giao điểm mới thì lấy trung điểm. Sau khi gộp, kiểm tra lại với đỉnh có sẵn trong 12 px rồi sắp lại.

```javascript
  // 4) Thực thi tạo đỉnh giao lộ, tách cạnh bị cắt và nối chuỗi cạnh mới
  const result = {
    cacCanhDaTao: [],
    cacDinhDaTao: [],
    cacDinhDaGop: [],
    cacCanhDaXoa: [],
    cacDiemNoiBat: [],
  };

  const daTachCanh = new Set();
  for (const sp of merged) {
    if (sp.maDinh === -1) {
      sp.maDinh = doThi.themDinh(sp.pos.x, sp.pos.y, doThi.nhanGiaoLoTiepTheo(), true);
      result.cacDinhDaTao.push(sp.maDinh);
      const nObj = doThi.dinh(sp.maDinh);
      result.cacDiemNoiBat.push({ x: nObj.x, y: nObj.y, label: nObj.label, merged: sp.cacCanhGiaoCat.length > 1 });
    } else if (sp.cacCanhGiaoCat.length > 0) {
      result.cacDinhDaGop.push(sp.maDinh);
      const nObj = doThi.dinh(sp.maDinh);
      result.cacDiemNoiBat.push({ x: nObj.x, y: nObj.y, label: nObj.label, merged: true });
    }

    for (const eid of sp.cacCanhGiaoCat) {
      if (daTachCanh.has(eid) || !doThi.coCanh(eid)) continue;
      const ce = doThi.canh(eid);
      if (sp.maDinh === ce.u || sp.maDinh === ce.v) continue;
      const [e1, e2] = doThi.tachCanhTaiDinh(eid, sp.maDinh, true);
      daTachCanh.add(eid);
      result.cacCanhDaXoa.push(eid);
      if (e1 !== -1) result.cacCanhDaTao.push(e1);
      if (e2 !== -1) result.cacCanhDaTao.push(e2);
    }
  }

  for (const es of cacLanTachTaiDauMut) {
    if (daTachCanh.has(es.maCanh) || !doThi.coCanh(es.maCanh)) continue;
    const ce = doThi.canh(es.maCanh);
    if (es.maDinh === ce.u || es.maDinh === ce.v) continue;
    const [e1, e2] = doThi.tachCanhTaiDinh(es.maCanh, es.maDinh, true);
    daTachCanh.add(es.maCanh);
    result.cacCanhDaXoa.push(es.maCanh);
    result.cacDinhDaGop.push(es.maDinh);
    const nObj = doThi.dinh(es.maDinh);
    result.cacDiemNoiBat.push({ x: nObj.x, y: nObj.y, label: nObj.label, merged: true });
    if (e1 !== -1) result.cacCanhDaTao.push(e1);
    if (e2 !== -1) result.cacCanhDaTao.push(e2);
  }

  // Nối chuỗi aId -> sp_1 -> ... -> sp_m -> bId
  const tenDuong = String(tuyChon.tenDuong || '').trim();
  const chieuDaiKmTuyChinh = Number(tuyChon.lengthKm) > 0 ? Number(tuyChon.lengthKm) : 0;
  const cacCapCanhMoi = [];
  let prev = maA;
  for (const sp of merged) {
    if (sp.maDinh === prev || sp.maDinh === maB) continue;
    if (doThi.timCanh(prev, sp.maDinh) === -1) {
      cacCapCanhMoi.push([prev, sp.maDinh]);
    }
    prev = sp.maDinh;
  }
  if (prev !== maB && doThi.timCanh(prev, maB) === -1) {
    cacCapCanhMoi.push([prev, maB]);
  }

  let tongChieuDaiChuoiPixel = 0;
  if (chieuDaiKmTuyChinh > 0) {
    for (const [u, v] of cacCapCanhMoi) {
      tongChieuDaiChuoiPixel += khoangCach(doThi.dinh(u), doThi.dinh(v));
    }
  }
  for (const [u, v] of cacCapCanhMoi) {
    let chieuDaiDoanKm = 0;
    if (chieuDaiKmTuyChinh > 0 && tongChieuDaiChuoiPixel > EPS) {
      chieuDaiDoanKm = Math.max(0.01, (chieuDaiKmTuyChinh * khoangCach(doThi.dinh(u), doThi.dinh(v))) / tongChieuDaiChuoiPixel);
    }
    const eid = doThi.themCanh(u, v, spec.key, chieuDaiDoanKm, tocDo, tenDuong);
    if (chieuDaiKmTuyChinh > 0 && doThi.coCanh(eid)) {
      doThi.canh(eid).chieuDaiTuyChinh = true;
    }
    result.cacCanhDaTao.push(eid);
  }

  return result;
}
```

*Nguồn: `web/js/core/planar_insert.js`, dòng 752–835.*


**Giai đoạn 4:** tạo đỉnh giao lộ (`I1, I2, ...`), tách các cạnh bị cắt, tách các cạnh chạm đầu mút, rồi **nối chuỗi** $A \to sp_1 \to \cdots \to sp_m \to B$. Nếu người dùng nhập chiều dài tùy chỉnh, chiều dài đó được chia cho từng đoạn theo tỉ lệ độ dài pixel (mục 2.8).

Độ phức tạp: $O(V + E + p\log p)$, với $p$ là số điểm cắt dọc $AB$.

**Lưu ý:** JS **sửa trực tiếp** đồ thị. Nếu ném lỗi giữa chừng (ví dụ phát hiện chồng lấn ở cạnh thứ 5), các thay đổi trước đó **chưa** có, vì việc tạo/tách chỉ diễn ra ở giai đoạn 4, sau khi đã dò xong. `noiCacDinhTuongTac()` trong `state.js` còn `pop()` bản lưu undo khi có lỗi.

**Checkpoint 10:** `node tests/test_planar_insert.mjs` (giao chữ X, chữ T, chồng lấn). Tự thử: tạo 4 đỉnh (0,0), (200,200), (0,200), (200,0), rồi `chenDuongPhang` hai đường chéo. Kết quả phải là 5 đỉnh, 4 cạnh, và đỉnh `I1` tại (100, 100).

## Bước 11. `planar_faces.js` — tìm ô phố (miền khép kín)

**Lý thuyết:** mục 2.7.

```javascript
export function trichXuatMatKhep(doThi) {
  if (!doThi || doThi.cacCanh.size < 3 || doThi.cacDinh.size < 3) return [];

  // 1) Xây dựng danh sách nửa cạnh (half-edges) đi ra từ mỗi đỉnh, sắp theo góc atan2 tăng dần
  const outgoing = new Map(); // nodeId -> Array<{ key, u, v, angle }>
  for (const n of doThi.cacDinh.values()) {
    outgoing.set(n.id, []);
  }

  for (const e of doThi.cacCanh.values()) {
    const nu = doThi.dinh(e.u);
    const nv = doThi.dinh(e.v);
    if (!nu || !nv || e.u === e.v) continue;

    const gocUV = Math.atan2(nv.y - nu.y, nv.x - nu.x);
    const gocVU = Math.atan2(nu.y - nv.y, nu.x - nv.x);
    outgoing.get(e.u).push({ key: `${e.u}->${e.v}`, u: e.u, v: e.v, gocNghieng: gocUV });
    outgoing.get(e.v).push({ key: `${e.v}->${e.u}`, u: e.v, v: e.u, gocNghieng: gocVU });
  }

  // Sắp xếp theo góc tăng dần và lập chỉ mục tra cứu nhanh
  const banDoChiSo = new Map(); // "u->v" -> index trong outgoing.get(u)
  for (const [nid, list] of outgoing.entries()) {
    list.sort((a, b) => a.gocNghieng - b.gocNghieng);
    list.forEach((he, idx) => {
      banDoChiSo.set(he.key, idx);
    });
  }

  // 2) Duyệt mọi nửa cạnh chưa thăm để tìm các chu trình miền (face cycles)
  const visited = new Set();
  const cacMatGoc = [];

  for (const list of outgoing.values()) {
    for (const nuaCanhBatDau of list) {
      if (visited.has(nuaCanhBatDau.key)) continue;

      const danhSachMaDinhChuTrinh = [];
      let cur = nuaCanhBatDau;
      let guard = 0;
      const soBuocToiDa = doThi.cacCanh.size * 2 + 4;
      let closed = false;

      while (cur && guard++ < soBuocToiDa) {
        if (visited.has(cur.key)) {
          if (cur.key === nuaCanhBatDau.key) closed = true;
          break;
        }
        visited.add(cur.key);
        danhSachMaDinhChuTrinh.push(cur.u);

        // Tại đỉnh đích cur.v, tìm cạnh ngược (cur.v -> cur.u) rồi rẽ sang cạnh kế tiếp theo chiều âm
        // (trong hệ tọa độ Canvas Y-hướng-xuống, bước (idx - 1 + deg) % deg bao quanh miền trong với diện tích dương)
        const danhSachCanhXuatPhat = outgoing.get(cur.v);
        if (!danhSachCanhXuatPhat || danhSachCanhXuatPhat.length === 0) break;
        const khoaCanhNguoc = `${cur.v}->${cur.u}`;
        const chiSoCanhNguoc = banDoChiSo.get(khoaCanhNguoc);
        if (chiSoCanhNguoc === undefined) break;

        const chiSoCanhTiepTheo = (chiSoCanhNguoc - 1 + danhSachCanhXuatPhat.length) % danhSachCanhXuatPhat.length;
        cur = danhSachCanhXuatPhat[chiSoCanhTiepTheo];
      }

      if (!closed || danhSachMaDinhChuTrinh.length < 3) continue;

      // Tính diện tích có dấu theo công thức Shoelace
      const pts = [];
      for (const nid of danhSachMaDinhChuTrinh) {
        const n = doThi.dinh(nid);
        if (n) pts.push({ x: n.x, y: n.y, id: nid });
      }
      if (pts.length < 3) continue;

      let haiLanDienTichCoDau = 0;
      let cx = 0;
      let cy = 0;
      for (let i = 0; i < pts.length; i++) {
        const p1 = pts[i];
        const p2 = pts[(i + 1) % pts.length];
        const cross = p1.x * p2.y - p2.x * p1.y;
        haiLanDienTichCoDau += cross;
        cx += (p1.x + p2.x) * cross;
        cy += (p1.y + p2.y) * cross;
      }

      const dienTichCoDau = haiLanDienTichCoDau * 0.5;
      // Loại miền ngoài vô hạn (signedArea <= 0) và các vòng suy biến quá nhỏ
      if (dienTichCoDau <= 120) continue;

      const soLuongDuyNhat = new Set(danhSachMaDinhChuTrinh).size;
      if (soLuongDuyNhat < 3) continue;

      const trongTamX = cx / (3 * haiLanDienTichCoDau);
      const trongTamY = cy / (3 * haiLanDienTichCoDau);
      cacMatGoc.push({
        nodeIds: danhSachMaDinhChuTrinh,
        danhSachDiem: pts,
        area: dienTichCoDau,
        centroid: { x: trongTamX, y: trongTamY },
        color: BANG_MAU_VUNG_KHEP.light,
      });
    }
  }
```

*Nguồn: `web/js/core/planar_faces.js`, dòng 14–116.*


- Chỉ dùng cho **bản đồ mẫu** (tô màu ô phố). Với HCMUE (`mapType === 'schematic'`), renderer **không** vẽ miền, vì nối thẳng các đỉnh biên sẽ sinh "dây cung" giả trông như đường. Thay vào đó, renderer vẽ nhà minh họa dọc hai bên polyline.
- Kết quả được nhớ đệm trong `TrangThaiUngDung.boNhoDemMatKhep` và chỉ tính lại khi đồ thị đổi.

## Bước 12. Adapter WASM — `ambulance_wasm.js`

Đây là **cửa duy nhất** giữa Web và C++.

### 12.1. Nạp module đúng một lần

```javascript
let loiHuaModule = null;
let dichVuLoiCuuThuong = null;
let chuKyDaNap = '';
let maTranCuoi = null;
let chuKyMaTranCuoi = '';

function yeuCauLoiCuuThuong() {
  if (!dichVuLoiCuuThuong) {
    throw new Error('Lõi WASM chưa sẵn sàng. Hãy chờ quá trình nạp hoàn tất.');
  }
  return dichVuLoiCuuThuong;
}

function phanTichPhanHoi(duLieuTho, tenPhuongThuc) {
  let duLieu;
  try {
    duLieu = JSON.parse(duLieuTho);
  } catch (_) {
    throw new Error(`WASM trả về JSON không hợp lệ ở ${tenPhuongThuc}().`);
  }
  if (!duLieu || duLieu.ok !== true) {
    throw new Error(duLieu?.error || `WASM báo lỗi không xác định ở ${tenPhuongThuc}().`);
  }
  return duLieu;
}

// Nạp module Emscripten đúng một lần. Promise được cache để tránh nạp lặp.
export function khoiTaoLoiCuuThuong() {
  if (!loiHuaModule) {
    loiHuaModule = (async () => {
      const moduleDaNhap = await import('../../wasm/ambulance.js');
      const hamTaoModule = moduleDaNhap.default || moduleDaNhap.createAmbulanceModule;
      if (typeof hamTaoModule !== 'function') {
        throw new Error('Không tìm thấy hàm khởi tạo module WASM.');
      }
      const module = await hamTaoModule();
      if (typeof module.CoreApi !== 'function') {
        throw new Error('Module WASM thiếu lớp CoreApi. Hãy build lại web/wasm/ambulance.js.');
      }
      dichVuLoiCuuThuong = new module.CoreApi();
      return dichVuLoiCuuThuong;
    })().catch((loi) => {
      loiHuaModule = null;
      dichVuLoiCuuThuong = null;
      throw loi;
    });
  }
  return loiHuaModule;
}

export function loiDaSanSang() {
  return dichVuLoiCuuThuong !== null;
}

export function nhanNenTang() {
  return dichVuLoiCuuThuong ? 'wasm-cpp' : 'wasm-loading';
}
```

*Nguồn: `web/js/adapters/ambulance_wasm.js`, dòng 9–65.*


- `import('../../wasm/ambulance.js')` là **import động**, tính đường dẫn theo vị trí của chính file adapter. Vì vậy vẫn đúng khi deploy dưới thư mục con.
- Module được build với `-sMODULARIZE=1 -sEXPORT_ES6=1 -sEXPORT_NAME=createAmbulanceModule`, nên `export default` là **hàm factory** trả Promise. Gọi nó mới thực sự tải và biên dịch `.wasm`.
- `loiHuaModule` được nhớ đệm, nên gọi nhiều lần chỉ nạp một lần. Nếu lỗi, `.catch` xóa bộ nhớ đệm để lần sau thử lại.
- `phanTichPhanHoi` biến `{"ok":false,"error":...}` thành `throw new Error(...)`, nên tầng UI chỉ cần một `try/catch`.

### 12.2. Đồng bộ đồ thị sang C++ bằng chữ ký

```javascript
function taoDuLieuDinh(doThi) {
  return doThi.danhSachDinh().map((dinh) => ({
    id: dinh.id,
    x: dinh.x,
    y: dinh.y,
    label: dinh.label || `N${dinh.id}`,
    isIntersection: Boolean(dinh.laGiaoLo),
  }));
}

function taoDuLieuCanh(doThi) {
  return doThi.danhSachCanh().map((canh) => ({
    id: canh.id,
    u: canh.u,
    v: canh.v,
    lengthKm: Number(canh.lengthKm),
    timeMin: Number(canh.timeMin),
    roadType: canh.tenLoaiDuong || 'local',
  }));
}

function taoChuKyDoThi(doThi) {
  const nodes = doThi.danhSachDinh().map((n) => `${n.id}:${n.x.toFixed(6)}:${n.y.toFixed(6)}`).join(',');
  const edges = doThi.danhSachCanh()
    .map((e) => `${e.id}:${e.u}:${e.v}:${Number(e.timeMin).toFixed(9)}:${Number(e.lengthKm).toFixed(9)}`)
    .join(',');
  return `${nodes}|${edges}`;
}

// Đồng bộ đồ thị hiện tại sang C++. Nếu đồ thị đổi (vẽ, xoá, tách cạnh tai nạn),
// lần gọi kế tiếp sẽ nạp lại để tránh kết quả cũ.
export function damBaoDoThiDaNap(doThi) {
  const api = yeuCauLoiCuuThuong();
  const chuKy = taoChuKyDoThi(doThi);
  if (chuKy === chuKyDaNap) return api;
  const duLieuDauVao = JSON.stringify({ nodes: taoDuLieuDinh(doThi), edges: taoDuLieuCanh(doThi) });
  phanTichPhanHoi(api.loadGraph(duLieuDauVao), 'loadGraph');
  chuKyDaNap = chuKy;
  maTranCuoi = null;
  chuKyMaTranCuoi = '';
  return api;
}
```

*Nguồn: `web/js/adapters/ambulance_wasm.js`, dòng 67–108.*


**Chữ ký đồ thị** là một chuỗi gồm ID, tọa độ (6 chữ số), thời gian và độ dài (9 chữ số) của mọi đỉnh và cạnh. Chữ ký không đổi thì không gửi lại; đổi (vẽ đường, xóa đỉnh, tạo đỉnh ảo tai nạn) thì gửi lại **toàn bộ** đồ thị qua `loadGraph`, đồng thời xóa bộ nhớ đệm ma trận. Payload cạnh luôn có `timeMin`, nên C++ luôn dùng `themCanhCoThoiGian`.

### 12.3. Từ danh sách ID của C++ thành tuyến vẽ được

```javascript
function layHinhHocCanh(doThi, canh, maDinhDau) {
  const dinhDau = doThi.dinh(maDinhDau);
  const maDinhCuoi = canh.u === maDinhDau ? canh.v : canh.u;
  const dinhCuoi = doThi.dinh(maDinhCuoi);
  if (!dinhDau || !dinhCuoi) return null;

  let danhSachDiem = Array.isArray(canh.geometry) && canh.geometry.length >= 2
    ? canh.geometry.map((diem) => ({ x: Number(diem.x), y: Number(diem.y) }))
    : [{ x: dinhDau.x, y: dinhDau.y }, { x: dinhCuoi.x, y: dinhCuoi.y }];

  const first = danhSachDiem[0];
  const last = danhSachDiem[danhSachDiem.length - 1];
  const khoangCachTuDiemDau = Math.hypot(first.x - dinhDau.x, first.y - dinhDau.y);
  const khoangCachTuDiemCuoi = Math.hypot(last.x - dinhDau.x, last.y - dinhDau.y);
  if (khoangCachTuDiemCuoi < khoangCachTuDiemDau) danhSachDiem = danhSachDiem.slice().reverse();
  return danhSachDiem;
}

// Chuyển kết quả C++ (nodes/edges/timeMin) thành cấu trúc renderer đang dùng.
export function taoDuongDiDeVe(doThi, duLieuDauVao) {
  if (!duLieuDauVao.reachable) {
    return { reachable: false, timeMin: null, lengthKm: 0, nodes: [], edges: [], path: [], legs: [], geometryPath: [] };
  }

  const danhSachMaDinh = Array.isArray(duLieuDauVao.nodes) ? duLieuDauVao.nodes : [];
  const danhSachMaCanh = Array.isArray(duLieuDauVao.edges) ? duLieuDauVao.edges : [];
  const legs = [];
  const geometryPath = [];
  let tongThoiGianPhutTichLuy = 0;
  let lengthKm = 0;

  for (let i = 0; i < danhSachMaCanh.length; i += 1) {
    const maCanh = danhSachMaCanh[i];
    const canh = doThi.canh(maCanh);
    const maDinhDau = danhSachMaDinh[i];
    const maDinhCuoi = danhSachMaDinh[i + 1];
    if (!canh || maDinhDau === undefined || maDinhCuoi === undefined) continue;

    const danhSachDiem = layHinhHocCanh(doThi, canh, maDinhDau);
    if (!danhSachDiem) continue;
    const thoiGianChang = Number(canh.timeMin);
    tongThoiGianPhutTichLuy += thoiGianChang;
    lengthKm += Number(canh.lengthKm);
    legs.push({
      maCanh,
      timeMin: thoiGianChang,
      tongThoiGianPhutTichLuy,
      geometry: danhSachDiem,
      toaDoDau: danhSachDiem[0],
      toaDoCuoi: danhSachDiem[danhSachDiem.length - 1],
    });
    for (let p = 0; p < danhSachDiem.length; p += 1) {
      if (geometryPath.length > 0 && p === 0) continue;
      geometryPath.push(danhSachDiem[p]);
    }
  }

  const duongDi = danhSachMaDinh
    .map((id) => doThi.dinh(id))
    .filter(Boolean)
    .map((dinh) => ({ x: dinh.x, y: dinh.y }));

  const timeMin = Number(duLieuDauVao.timeMin);
  return {
    reachable: true,
    timeMin,
    lengthKm: Number(duLieuDauVao.lengthKm ?? lengthKm),
    nodes: danhSachMaDinh,
    edges: danhSachMaCanh,
    duongDi,
    legs,
    geometryPath,
  };
}
```

*Nguồn: `web/js/adapters/ambulance_wasm.js`, dòng 110–183.*


C++ chỉ trả **ID** đỉnh và cạnh. Adapter tra lại từng cạnh trong đồ thị JS để lấy polyline. `layHinhHocCanh` tự **đảo polyline** nếu xe đi ngược chiều lưu trữ: so khoảng cách điểm đầu/cuối của polyline tới đỉnh xuất phát. Mỗi chặng (`leg`) lưu `timeMin` và `tongThoiGianPhutTichLuy` (cộng dồn), đây chính là dữ liệu để `dispatch.js` đặt xe đúng vị trí theo thời gian.

### 12.4. Ba hàm bọc thuật toán

```javascript
export async function timDuongDiNganNhat(doThi, maDinhNguon, maDinhDich) {
  const api = damBaoDoThiDaNap(doThi);
  const phanHoi = phanTichPhanHoi(api.shortestPath(maDinhNguon, maDinhDich), 'shortestPath');
  return taoDuongDiDeVe(doThi, phanHoi);
}

export async function lapMaTranKhoangCach(doThi) {
  const api = damBaoDoThiDaNap(doThi);
  const chuKy = taoChuKyDoThi(doThi);
  if (maTranCuoi && chuKyMaTranCuoi === chuKy) return maTranCuoi;

  const phanHoi = phanTichPhanHoi(api.distanceMatrix(), 'distanceMatrix');
  const viTriTheoMaDinh = new Map();
  phanHoi.nodeIds.forEach((id, index) => viTriTheoMaDinh.set(id, index));
  maTranCuoi = {
    nodeIds: phanHoi.nodeIds,
    viTriTheoMaDinh,
    timeMin: phanHoi.timeMin,
    chuKy,
  };
  chuKyMaTranCuoi = chuKy;
  return maTranCuoi;
}

export async function datTramChinhXac(doThi, k) {
  const api = damBaoDoThiDaNap(doThi);
  const phanHoi = phanTichPhanHoi(api.placeStationsExact(k), 'placeStationsExact');
  const phanCongTheoDinh = new Map(
    phanHoi.assignments.map((item) => [
      item.nodeId,
      {
        maTram: item.stationNodeId,
        timeMin: item.timeMin,
      },
    ])
  );
  return {
    exact: true,
    objective: 'k-center',
    k: phanHoi.k,
    danhSachMaTram: phanHoi.stationNodeIds,
    maxTimeMin: phanHoi.maxTimeMin,
    danhSachPhanCong: phanHoi.assignments,
    phanCongTheoDinh,

  };
}
```

*Nguồn: `web/js/adapters/ambulance_wasm.js`, dòng 185–231.*


```javascript
// payload accidents: [{ incident, maDinhLoTrinh, totalPatients, rescuedCount, assignedCount }]
export async function chayDieuPhoiThamLam(doThiDieuPhoi, danhSachTram, danhSachTaiNan) {
  const api = damBaoDoThiDaNap(doThiDieuPhoi);

  const duLieuTram = danhSachTram.map((tram) => ({
    nodeId: tram.maDinh,
    number: tram.number,
    capacity: tram.sucChua,
    available: tram.available,
  }));

  const duLieuTaiNan = danhSachTaiNan.map((item) => ({
    nodeId: item.maDinhLoTrinh,
    totalPatients: item.tongSoBenhNhan,
    rescuedCount: item.soBenhNhanDaCuu,
    assignedCount: item.soBenhNhanDaPhanCong,
  }));

  const phanHoi = phanTichPhanHoi(
    api.runGreedyDispatch(JSON.stringify({ stations: duLieuTram, accidents: duLieuTaiNan })),
    'runGreedyDispatch'
  );

  const danhSachLoTrinh = phanHoi.routes.map((loTrinh) => {
    const taiNanTuongUng = danhSachTaiNan.find(
      (item) => item.maDinhLoTrinh === loTrinh.accidentNodeId
    );

    return {
      maXe: loTrinh.vehicleId,
      maTram: loTrinh.stationNodeId,
      maDinhTaiNan: loTrinh.accidentNodeId,
      taiNan: taiNanTuongUng?.taiNan || null,
      duongDi: taoDuongDiDeVe(doThiDieuPhoi, loTrinh),
    };
  });

  const danhSachKetQuaTaiNan = phanHoi.accidents.map((ketQua, index) => ({
    maDinh: ketQua.nodeId,
    soBenhNhanDuocPhanCong: ketQua.assigned,
    tongSoBenhNhanDaPhanCong: ketQua.assignedTotal,
    soBenhNhanChuaPhucVu: ketQua.unserved,
    trangThai: ketQua.status,
    taiNan: danhSachTaiNan[index]?.taiNan || null,
    maDinhTuyen: danhSachTaiNan[index]?.maDinhLoTrinh ?? ketQua.nodeId,
  }));

  const capNhatTram = phanHoi.stationUpdates.map((capNhat) => ({
    maDinh: capNhat.nodeId,
    available: capNhat.available,
  }));

  return {
    danhSachLoTrinh,
    danhSachTaiNan: danhSachKetQuaTaiNan,
    capNhatTram,
    thieuXe: Boolean(phanHoi.shortage),
    tongSoBenhNhan: phanHoi.totalVictims,
    tongSoXeDuocDieuPhoi: phanHoi.totalDispatched,
    tongThoiGianPhut: phanHoi.totalTimeMin,
    thoiGianLonNhatPhut: phanHoi.maxTimeMin,
    danhSachCanhBao: phanHoi.warnings || [],
  };
}
```

*Nguồn: `web/js/adapters/ambulance_wasm.js`, dòng 233–296.*


- Các hàm khai báo `async` dù lời gọi WASM là đồng bộ. Mục đích là để UI thống nhất dùng `await`, và sau này có thể chuyển sang Web Worker mà không phải sửa chỗ gọi.
- `chayDieuPhoiThamLam` gửi `maDinhLoTrinh` (đỉnh ảo nếu tai nạn nằm trên cạnh) làm `nodeId`, rồi ghép kết quả ngược lại với object tai nạn gốc. Lưu ý **đổi tên khóa**: `stationNodeId → maTram`, `accidentNodeId → maDinhTaiNan`, `shortage → thieuXe`, `warnings → danhSachCanhBao`...
- `datTramChinhXac` trả `phanCongTheoDinh` (một `Map`). Đây là tên mà renderer **phải** dùng (xem lỗi số 5 ở Chương 12).

**Checkpoint 12:** `node tests/test_random_accidents.mjs` (nạp WASM thật, tạo tai nạn ngẫu nhiên trên bản đồ mẫu và HCMUE, kiểm tra tuyến).

## Bước 13. `dispatch.js` — đội xe và hoạt ảnh

JS **không** chọn trạm, không chọn xe, không tìm đường. File này chỉ giữ đội xe để vẽ và nội suy vị trí theo thời gian.

### 13.1. Hằng, trạng thái và tai nạn

```javascript
export const SO_XE_TOI_DA_MOI_TRAM = 2;

export const TRANG_THAI_TAI_NAN = {
  DANG_HOAT_DONG: 'dangHoatDong',
  DA_GIAI_QUYET: 'daGiaiQuyet',
};

export const GIAI_DOAN_XE = {
  SAN_SANG: 'sanSang',
  DANG_DEN_HIEN_TRUONG: 'dangDenHienTruong',
  TAI_HIEN_TRUONG: 'taiHienTruong',
  DANG_QUAY_VE: 'dangQuayVe',
};

export const THOI_GIAN_TAI_HIEN_TRUONG_PHUT = 0.35;

export function taoTaiNan(maDinh, tongSoBenhNhan = 1) {
  const tong = Math.max(1, Math.round(tongSoBenhNhan));
  return dongBoThongSoTaiNan({
    maDinh,
    tongSoBenhNhan: tong,
    soBenhNhanDaCuu: 0,
    soBenhNhanDaPhanCong: 0,
    soBenhNhanConLai: tong,
    soBenhNhanDangCho: tong,
    trangThai: TRANG_THAI_TAI_NAN.DANG_HOAT_DONG,
  });
}

export function dongBoThongSoTaiNan(taiNan) {
  taiNan.tongSoBenhNhan = Math.max(1, Math.round(taiNan.tongSoBenhNhan || 1));
  taiNan.soBenhNhanDaCuu = Math.max(0, Math.min(taiNan.tongSoBenhNhan, Math.round(taiNan.soBenhNhanDaCuu || 0)));
  taiNan.soBenhNhanDaPhanCong = Math.max(
    0,
    Math.min(taiNan.tongSoBenhNhan - taiNan.soBenhNhanDaCuu, Math.round(taiNan.soBenhNhanDaPhanCong || 0))
  );
  taiNan.soBenhNhanConLai = Math.max(0, taiNan.tongSoBenhNhan - taiNan.soBenhNhanDaCuu);
  taiNan.soBenhNhanDangCho = Math.max(0, taiNan.tongSoBenhNhan - taiNan.soBenhNhanDaCuu - taiNan.soBenhNhanDaPhanCong);
  taiNan.trangThai = taiNan.soBenhNhanConLai === 0 ? TRANG_THAI_TAI_NAN.DA_GIAI_QUYET : TRANG_THAI_TAI_NAN.DANG_HOAT_DONG;
  return taiNan;
}

export function taoMaXeCuuThuong(soThuTu) {
  return `AMB-${String(soThuTu).padStart(2, '0')}`;
}

export function nhanTrangThaiXeTiengViet(giaiDoan, nhiemVuHoanTat = false) {
  switch (giaiDoan) {
    case GIAI_DOAN_XE.SAN_SANG:
      return 'Sẵn sàng';
    case GIAI_DOAN_XE.DANG_DEN_HIEN_TRUONG:
      return 'Đang đến hiện trường';
    case GIAI_DOAN_XE.TAI_HIEN_TRUONG:
      return 'Đang tiếp nhận bệnh nhân';
    case GIAI_DOAN_XE.DANG_QUAY_VE:
      return 'Đang đưa bệnh nhân về bệnh viện';
    default:
      return 'Sẵn sàng';
  }
}

export function tinhLaiSoXeSanSangCuaTram(danhSachTram, doiXe) {
  for (const tram of danhSachTram) {
    tram.available = doiXe.filter(
      (xe) => xe.maTramGoc === tram.maDinh && xe.giaiDoan === GIAI_DOAN_XE.SAN_SANG
    ).length;
  }
}
```

*Nguồn: `web/js/core/dispatch.js`, dòng 12–79.*


Vòng đời một xe:

```text
sanSang ──(apDungKeHoachDieuPhoi)──> dangDenHienTruong ──(tới nơi: ghi nhận ĐÃ CỨU)──> taiHienTruong
   ^                                                                                     │ 0,35 phút
   └──────────(về tới trạm gốc: xe SẴN SÀNG lại)────────── dangQuayVe <──(daoNguocLoTrinh)┘
```

`dongBoThongSoTaiNan` kẹp các bộ đếm về miền hợp lệ ($0 \le \text{daCuu} \le \text{tong}$, $0 \le \text{daPhanCong} \le \text{tong} - \text{daCuu}$), rồi tính `conLai`, `dangCho`, `trangThai`.

### 13.2. Tạo đội xe từ danh sách trạm

```javascript
export function taoDoiXeTuDanhSachTram(danhSachTram, doThi) {
  const sorted = [...danhSachTram].sort((a, b) => a.number - b.number);
  const doiXe = [];
  let soThuTu = 1;

  for (const st of sorted) {
    const dinh = doThi.dinh(st.maDinh);
    const pos = dinh ? { x: dinh.x, y: dinh.y } : { x: 0, y: 0 };
    const cap = Math.max(1, Math.min(SO_XE_TOI_DA_MOI_TRAM, st.sucChua));
    for (let slot = 1; slot <= cap; slot += 1) {
      doiXe.push({
        id: taoMaXeCuuThuong(soThuTu++),
        maTramGoc: st.maDinh,
        soThuTuTramGoc: st.number,
        maHienThiTramGoc: `S${st.number}`,
        maTramHienTai: st.maDinh,
        soThuTuTramHienTai: st.number,
        maHienThiTramHienTai: `S${st.number}`,
        chiSoXeTrongTram: slot,
        giaiDoan: GIAI_DOAN_XE.SAN_SANG,
        luotDieuPhoi: 0,
        soChuyenDaHoanTat: 0,
        dangChoBenhNhan: false,
        sanSangQuayVe: false,
        maDinhTaiNanDich: null,
        nhanTaiNanDich: '',
        taiNanDich: null,
        loTrinhDangChay: null,
        thoiDiemBatDauLoTrinhPhut: 0,
        thoiGianDaDiPhut: 0,
        thoiGianTaiHienTruongPhut: 0,
        daGhiNhanTiepNhanBenhNhan: false,
        daGhiNhanCuuBenhNhan: false,
        nhiemVuHoanTat: false,
        x: pos.x,
        y: pos.y,
        gocNghieng: 0,
      });
    }
  }
  return doiXe;
}
```

*Nguồn: `web/js/core/dispatch.js`, dòng 81–122.*


### 13.3. Áp kế hoạch C++ lên đội xe

```javascript
// Áp dụng kế hoạch C++ trả về lên đội xe để hiển thị. Không đổi phân công,
// không đổi station availability (phần đó lấy từ stationUpdates của C++).
export function apDungKeHoachDieuPhoi({ doiXe, danhSachLoTrinh }) {
  const assigned = [];

  for (const loTrinh of danhSachLoTrinh) {
    const xe = doiXe.find((item) =>
      item.giaiDoan === GIAI_DOAN_XE.SAN_SANG && item.maTramGoc === loTrinh.maTram
    );
    if (!xe) continue;

    xe.giaiDoan = GIAI_DOAN_XE.DANG_DEN_HIEN_TRUONG;
    xe.luotDieuPhoi = 1;
    xe.loTrinhDangChay = loTrinh.duongDi;
    xe.thoiGianDaDiPhut = 0;
    xe.thoiGianTaiHienTruongPhut = 0;
    xe.daGhiNhanTiepNhanBenhNhan = false;
    xe.daGhiNhanCuuBenhNhan = false;
    xe.nhiemVuHoanTat = false;
    xe.sanSangQuayVe = false;
    xe.maDinhTaiNanDich = loTrinh.maDinhTaiNan;
    xe.nhanTaiNanDich = loTrinh.taiNan?.label || `Đỉnh ${loTrinh.maDinhTaiNan}`;
    xe.taiNanDich = loTrinh.taiNan || null;
    xe.soBenhNhanDuKienCuu = 1;
    assigned.push(xe);
  }

  return assigned;
}
```

*Nguồn: `web/js/core/dispatch.js`, dòng 124–152.*


Với mỗi lộ trình C++, hàm tìm **xe `sanSang` đầu tiên của đúng trạm đó** và gắn tuyến. Hàm không tự tính khoảng cách hay đổi phân công.

### 13.4. Nội suy vị trí xe và đảo tuyến

```javascript
export function layViTriXeTrenLoTrinh(loTrinh, thoiGianDaTroiPhut) {
  if (!loTrinh || !loTrinh.duongDi || loTrinh.duongDi.length === 0) return null;
  if (!loTrinh.legs || loTrinh.legs.length === 0) {
    const pt = loTrinh.duongDi[loTrinh.duongDi.length - 1];
    return { x: pt.x, y: pt.y, gocNghieng: 0, finished: true, chiSoChang: 0 };
  }

  const duongGhepMau = (danhSachDiem, ratio) => {
    if (!danhSachDiem || danhSachDiem.length < 2) return null;
    const lengths = [];
    let tong = 0;
    for (let i = 1; i < danhSachDiem.length; i += 1) {
      const length = Math.hypot(danhSachDiem[i].x - danhSachDiem[i - 1].x, danhSachDiem[i].y - danhSachDiem[i - 1].y);
      lengths.push(length);
      tong += length;
    }
    if (tong <= 1e-9) {
      return { x: danhSachDiem[0].x, y: danhSachDiem[0].y, gocNghieng: 0 };
    }
    let dich = tong * Math.max(0, Math.min(1, ratio));
    for (let i = 0; i < lengths.length; i += 1) {
      const length = lengths[i];
      if (dich <= length || i === lengths.length - 1) {
        const t = length > 1e-9 ? Math.max(0, Math.min(1, dich / length)) : 1;
        const a = danhSachDiem[i];
        const b = danhSachDiem[i + 1];
        return {
          x: a.x + (b.x - a.x) * t,
          y: a.y + (b.y - a.y) * t,
          gocNghieng: Math.atan2(b.y - a.y, b.x - a.x),
        };
      }
      dich -= length;
    }
    return null;
  };

  for (let i = 0; i < loTrinh.legs.length; i += 1) {
    const leg = loTrinh.legs[i];
    const thoiGianBatDau = leg.tongThoiGianPhutTichLuy - leg.timeMin;
    if (thoiGianDaTroiPhut <= leg.tongThoiGianPhutTichLuy) {
      const ratio = leg.timeMin > 1e-9
        ? Math.max(0, Math.min(1, (thoiGianDaTroiPhut - thoiGianBatDau) / leg.timeMin))
        : 1;
      const danhSachDiem = leg.geometry || [leg.toaDoDau, leg.toaDoCuoi];
      const banDoMau = duongGhepMau(danhSachDiem, ratio);
      if (banDoMau) return { ...banDoMau, finished: false, chiSoChang: i };
    }
  }

  const changCuoi = loTrinh.legs[loTrinh.legs.length - 1];
  const danhSachDiem = changCuoi.geometry || [changCuoi.toaDoDau, changCuoi.toaDoCuoi];
  const end = danhSachDiem[danhSachDiem.length - 1];
  const before = danhSachDiem[Math.max(0, danhSachDiem.length - 2)];
  return {
    x: end.x,
    y: end.y,
    gocNghieng: Math.atan2(end.y - before.y, end.x - before.x),
    finished: true,
    chiSoChang: loTrinh.legs.length - 1,
  };
}

// Đồ thị hiện tại là vô hướng, nên đường về bệnh viện dùng lại đúng tuyến đã đi
// nhưng đảo ngược thứ tự các điểm và các đoạn đường.
export function daoNguocLoTrinh(loTrinh) {
  if (!loTrinh) return null;

  const cacChangDaDaoNguoc = [];
  let tongThoiGianPhutTichLuy = 0;
  const legs = loTrinh.legs || [];

  for (let index = legs.length - 1; index >= 0; index -= 1) {
    const leg = legs[index];
    const hinhHocBanDau = leg.geometry || [leg.toaDoDau, leg.toaDoCuoi];
    const geometry = [...hinhHocBanDau].reverse();
    tongThoiGianPhutTichLuy += leg.timeMin;
    cacChangDaDaoNguoc.push({
      ...leg,
      tongThoiGianPhutTichLuy,
      geometry,
      toaDoDau: geometry[0],
      toaDoCuoi: geometry[geometry.length - 1],
    });
  }

  return {
    ...loTrinh,
    nodes: [...(loTrinh.nodes || [])].reverse(),
    edges: [...(loTrinh.edges || [])].reverse(),
    duongDi: [...(loTrinh.duongDi || [])].reverse(),
    legs: cacChangDaDaoNguoc,
    geometryPath: [...(loTrinh.geometryPath || [])].reverse(),
  };
}

function tinhThoiGianLoTrinhPhut(loTrinh) {
  if (!loTrinh || !loTrinh.legs || loTrinh.legs.length === 0) return 0;
  return loTrinh.legs[loTrinh.legs.length - 1].tongThoiGianPhutTichLuy;
}
```

*Nguồn: `web/js/core/dispatch.js`, dòng 154–253.*


- Tìm chặng $i$ đầu tiên có $\tau \le \text{cum}_i$, tính `ratio` trong chặng, rồi đi dọc polyline của chặng (mục 2.8). Không nội suy thẳng từ đầu tới cuối cả tuyến, vì làm vậy xe sẽ "xuyên" qua đường cong.
- `daoNguocLoTrinh`: đảo thứ tự chặng, đảo polyline từng chặng, **tính lại** thời gian cộng dồn, và đảo `nodes/edges/duongDi/geometryPath`.

### 13.5. Vòng cập nhật một khung hình

```javascript
// Vòng lặp animation thuần trình bày. Không gọi Dijkstra, không phân công lại.
export function capNhatKhungMoPhongMotLuot(buocThoiGianMoPhongPhut, { doiXe, danhSachTaiNan, danhSachTram, moPhong }) {
  moPhong.timeMin += buocThoiGianMoPhongPhut;
  const events = [];

  for (const xe of doiXe) {
    if ((xe.giaiDoan === GIAI_DOAN_XE.DANG_DEN_HIEN_TRUONG ||
         xe.giaiDoan === GIAI_DOAN_XE.DANG_QUAY_VE) && xe.loTrinhDangChay) {
      xe.thoiGianDaDiPhut += buocThoiGianMoPhongPhut;
      const tongPhut = tinhThoiGianLoTrinhPhut(xe.loTrinhDangChay);
      const banDoMau = layViTriXeTrenLoTrinh(xe.loTrinhDangChay, xe.thoiGianDaDiPhut);
      if (banDoMau) {
        xe.x = banDoMau.x;
        xe.y = banDoMau.y;
        xe.gocNghieng = banDoMau.gocNghieng;
      }

      if (xe.thoiGianDaDiPhut >= tongPhut) {
        xe.x = banDoMau?.x ?? xe.x;
        xe.y = banDoMau?.y ?? xe.y;
        const soBenhNhan = xe.soBenhNhanDuKienCuu || 1;

        if (xe.giaiDoan === GIAI_DOAN_XE.DANG_DEN_HIEN_TRUONG) {
          xe.giaiDoan = GIAI_DOAN_XE.TAI_HIEN_TRUONG;
          xe.thoiGianTaiHienTruongPhut = 0;

          // Ghi nhan da cuu ngay khi xe toi hien truong, chi ghi mot lan.
          if (!xe.daGhiNhanCuuBenhNhan) {
            const taiNan = xe.taiNanDich;

            if (taiNan) {
              taiNan.soBenhNhanDaCuu = Math.min(
                taiNan.tongSoBenhNhan,
                taiNan.soBenhNhanDaCuu + soBenhNhan
              );
              taiNan.soBenhNhanDaPhanCong = Math.max(
                0,
                taiNan.soBenhNhanDaPhanCong - soBenhNhan
              );
              dongBoThongSoTaiNan(taiNan);
            }

            moPhong.tongSoBenhNhanDaCuu += soBenhNhan;
            xe.daGhiNhanCuuBenhNhan = true;
          }

          events.push({
            type: 'vehicle_arrived',
            thongBao: `[xe] ${xe.id} đã tới ${xe.nhanTaiNanDich || 'hiện trường'}; đã ghi nhận cứu bệnh nhân.`,
          });
        } else {
          // Xe chi duoc tinh la san sang khi da quay ve benh vien goc.
          xe.soChuyenDaHoanTat += 1;
          xe.maTramHienTai = xe.maTramGoc;
          xe.soThuTuTramHienTai = xe.soThuTuTramGoc;
          xe.maHienThiTramHienTai = xe.maHienThiTramGoc;
          xe.dangChoBenhNhan = false;
          xe.sanSangQuayVe = false;
          xe.nhiemVuHoanTat = true;
          xe.giaiDoan = GIAI_DOAN_XE.SAN_SANG;
          xe.loTrinhDangChay = null;
          xe.thoiGianDaDiPhut = 0;
          xe.thoiGianTaiHienTruongPhut = 0;
          xe.maDinhTaiNanDich = null;
          xe.nhanTaiNanDich = '';
          xe.taiNanDich = null;

          if (danhSachTram) tinhLaiSoXeSanSangCuaTram(danhSachTram, doiXe);
          events.push({
            type: 'rescue_complete',
            thongBao: `[v] ${xe.id} đã đưa ${soBenhNhan} bệnh nhân về bệnh viện gốc S${xe.soThuTuTramGoc} và trở lại sẵn sàng.`,
          });
        }
      }
      continue;
    }

    if (xe.giaiDoan === GIAI_DOAN_XE.TAI_HIEN_TRUONG && !xe.daGhiNhanTiepNhanBenhNhan) {
      xe.thoiGianTaiHienTruongPhut += buocThoiGianMoPhongPhut;
      if (xe.thoiGianTaiHienTruongPhut >= THOI_GIAN_TAI_HIEN_TRUONG_PHUT) {
        xe.daGhiNhanTiepNhanBenhNhan = true;
        xe.dangChoBenhNhan = true;
        xe.nhiemVuHoanTat = false;
        xe.loTrinhDangChay = daoNguocLoTrinh(xe.loTrinhDangChay);
        xe.thoiGianDaDiPhut = 0;
        xe.giaiDoan = GIAI_DOAN_XE.DANG_QUAY_VE;
        events.push({
          type: 'patient_loaded',
          thongBao: `[y] ${xe.id} đã tiếp nhận ${xe.soBenhNhanDuKienCuu || 1} bệnh nhân; đang đưa về bệnh viện gốc S${xe.soThuTuTramGoc}.`,
        });
      }
    }
  }

  const coXeDangHoatDong = doiXe.some((xe) => xe.giaiDoan !== GIAI_DOAN_XE.SAN_SANG);
  if (!moPhong.hoanTat && !coXeDangHoatDong) {
    moPhong.hoanTat = true;
    moPhong.dangChay = false;
    moPhong.thoiDiemKetThucCuuPhut = moPhong.timeMin;
    const soBenhNhanDangCho = danhSachTaiNan.reduce((tong, taiNan) => {
      dongBoThongSoTaiNan(taiNan);
      return tong + taiNan.soBenhNhanDangCho;
    }, 0);
    const thongBaoDangCho = soBenhNhanDangCho > 0
      ? ` Còn ${soBenhNhanDangCho} bệnh nhân chưa được xe tiếp nhận.`
      : '';
    events.push({
      type: 'mission_complete',
      thongBao: `[xong] Các xe đã trở về bệnh viện gốc sau ${moPhong.timeMin.toFixed(2)} phút mô phỏng.${thongBaoDangCho}`,
    });
  }

  return events;
}
```

*Nguồn: `web/js/core/dispatch.js`, dòng 255–368.*


**Hai thời điểm không được gộp làm một:**

1. Xe **tới hiện trường** (`dangDenHienTruong → taiHienTruong`): `soBenhNhanDaCuu += 1`, `soBenhNhanDaPhanCong -= 1`. Cờ `daGhiNhanCuuBenhNhan` bảo đảm chỉ cộng **một lần**.
2. Xe **về tới trạm** (`dangQuayVe → sanSang`): chỉ đặt lại trạng thái xe và tính lại `available` của trạm. **Không** cộng cứu lần hai.

Khi không còn xe nào bận, lượt mô phỏng kết thúc (`moPhong.hoanTat = true`).

**Checkpoint 13:** `node tests/test_vehicle_return.mjs`.

## Bước 14. `state.js` — trạng thái ứng dụng

### 14.1. Các trường chính

```javascript
export class TrangThaiUngDung {
  constructor() {
    this.doThi = new DoThiPhang();
    this.duLieuBanDo = null; // metadata của bộ bản đồ mẫu đang nạp
    this.doThiChiDoc = false; // sơ đồ HCMUE tham chiếu được khóa; mạng lưới demo vẫn chỉnh sửa được
    this.danhSachTram = [];   // { nodeId, number, sucChua, available }
    this.danhSachTaiNan = [];  // Tai nan co the o dinh hoac tai mot vi tri tren canh.
    this.doThiDieuPhoi = null; // Do thi phu co dinh ao tai cac vi tri tai nan tren duong.
    this.maTaiNanTiepTheo = 1;
    this.doiXe = [];
    // Token phiên cho các thao tác tai nạn bất đồng bộ (ví dụ Random):
    // mỗi lần gọi lấy một số tăng dần, lần cũ hơn sẽ tự hủy sau await.
    this.soThuTuTacVuTaiNan = 0;

    this.congCu = 'select';
    this.loaiDuong = 'highway';
    this.chieuDaiDuongTuyChinhKm = 0;
    this.batLuoi = false;
    this.tuDongTachDuong = true;
    this.cheDoNoiTiep = false;

    this.dsMaDinhDangChon = new Set();
    this.maCanhDangChon = -1;
    this.maDinhDangTro = -1;
    this.maCanhDangTro = -1;
    this.viTriConTroTheGioi = { x: 0, y: 0 };
    this.conTroTrongKhungVe = false;
    this.maDinhBatDauDuong = -1;
    this.vungChonKeo = null;

    this.truyVanDuongDi = {
      maDinhNguon: -1,
      maDinhDich: -1,
      result: null,
    };

    this.ketQuaDatTram = null;
    this.hienVungVoronoi = true;

    this.heSoTocDo = 1;


    this.moPhong = {
      dangChay: false,
      tamDung: false,
      hoanTat: false,
      timeMin: 0,
      thoiDiemKetThucCuuPhut: null,
      tongSoBenhNhanDaCuu: 0,
    };

    this.loiThuatToan = null;
    this.boNhoDemKhaNangTiepCan = null;

    // Lưu lịch sử tổng số lần bị thương theo từng điểm qua các đợt (sau khi xóa nhãn Đã cứu cũ khỏi map)
    this.thongKeThuongTichDaLuu = new Map(); // nodeId -> { tongSoBenhNhan, roundsCount }

    this.cacVongNoiBat = [];
    this.nhatKy = [];
    this.lichSuHoanTac = [];
    this.boNhoDemMatKhep = null;

    this.bangBenTraiDaThuGon = false;
    this.giaoDien = 'light';
  }
```

*Nguồn: `web/js/state.js`, dòng 38–102.*


Chú ý: công cụ đang chọn là **`congCu`**, loại đường đang chọn là **`loaiDuong`**. Các file UI phải dùng đúng hai tên này (lỗi số 1 và số 4 ở Chương 12).

### 14.2. Gọi C++ và tính vùng tiếp cận

```javascript
  // Gọi Dijkstra trong C++/WASM. Không fallback sang JavaScript.
  async truyVanDuongDiNganNhat(maDinhNguon, maDinhDich) {
    const result = await loiCuuThuong.timDuongDiNganNhat(this.doThi, maDinhNguon, maDinhDich);
    this.truyVanDuongDi.result = result;
    return result;
  }

  // Ma trận khoảng cách do C++ tính, dùng cho kiểm tra vùng tiếp cận của UI.
  async capNhatKhaNangKetNoi() {
    const matrix = await loiCuuThuong.lapMaTranKhoangCach(this.doThi);
    const danhSachChiSoTram = this.danhSachTram
      .map((tram) => matrix.viTriTheoMaDinh.get(tram.maDinh))
      .filter((index) => index !== undefined);
    const reachable = new Set();
    matrix.nodeIds.forEach((maDinh, chiSoDinh) => {
      if (danhSachChiSoTram.some((chiSoTram) => Number.isFinite(matrix.timeMin[chiSoTram][chiSoDinh]))) {
        reachable.add(maDinh);
      }
    });
    this.boNhoDemKhaNangTiepCan = reachable;
    return reachable;
  }
```

*Nguồn: `web/js/state.js`, dòng 122–143.*


`capNhatKhaNangKetNoi` đọc ma trận C++ và đánh dấu các đỉnh có thời gian hữu hạn từ **ít nhất một trạm** (`null` từ JSON thành `Number.isFinite(null) === false`). Chức năng random tai nạn chỉ chọn cạnh có **hai đầu** đều tiếp cận được.

### 14.3. Đồ thị điều phối có đỉnh ảo

```javascript
  huyHieuLucDoThiDieuPhoi() {
    this.doThiDieuPhoi = null;
  }

  // Tao ban sao do thi chi dung cho tinh duong dieu phoi.
  // Moi tai nan tren canh duoc chuyen thanh mot dinh ao bang cach chia canh thanh hai doan.
  // Dijkstra va cac thuat toan chinh khong can sua doi.
  layDoThiDieuPhoi() {
    if (this.doThiDieuPhoi) return this.doThiDieuPhoi;

    const doThiDieuPhoiTam = new DoThiPhang();
    doThiDieuPhoiTam.khoiPhucDuLieu(this.doThi.dongGoiDuLieu());
    const danhSachTaiNanTrenCanh = this.danhSachTaiNan
      .filter((taiNan) => taiNan.loaiViTri === 'edge')
      .sort((a, b) => a.maCanh - b.maCanh || a.tiLeTrenCanh - b.tiLeTrenCanh || a.id.localeCompare(b.id));

    const maCanhHienTaiTheoCanhGoc = new Map();
    const tiLeTruocTheoCanhGoc = new Map();
    let soThuTuDiemTrungGian = 1;

    for (const taiNan of danhSachTaiNanTrenCanh) {
      if (!doThiDieuPhoiTam.coCanh(maCanhHienTaiTheoCanhGoc.get(taiNan.maCanh) ?? taiNan.maCanh)) {
        throw new Error(`Không thể tạo tuyến đến tai nạn trên cạnh ${taiNan.maCanh}.`);
      }
      const maCanhGoc = taiNan.maCanh;
      const maCanhHienTai = maCanhHienTaiTheoCanhGoc.get(maCanhGoc) ?? maCanhGoc;
      const tiLeTruocDo = tiLeTruocTheoCanhGoc.get(maCanhGoc) ?? 0;
      const tiLeConLai = Math.max(0.02, 1 - tiLeTruocDo);
      const tiLeNoiBo = Math.max(0.02, Math.min(0.98, (taiNan.tiLeTrenCanh - tiLeTruocDo) / tiLeConLai));
      const split = doThiDieuPhoiTam.tachCanhTheoTiLe(
        maCanhHienTai,
        tiLeNoiBo,
        `ACC-${soThuTuDiemTrungGian++}`
      );
      taiNan.maDinhLoTrinh = split.maDinh;
      taiNan.viTriLoTrinh = { ...split.diem };
      maCanhHienTaiTheoCanhGoc.set(maCanhGoc, split.maCanhBenPhai);
      tiLeTruocTheoCanhGoc.set(maCanhGoc, taiNan.tiLeTrenCanh);
    }

    this.doThiDieuPhoi = doThiDieuPhoiTam;
    return this.doThiDieuPhoi;
  }
```

*Nguồn: `web/js/state.js`, dòng 145–187.*


1. Sao chép đồ thị bằng `dongGoiDuLieu()` rồi `khoiPhucDuLieu()`, nên **đồ thị gốc không bị sửa**.
2. Sắp tai nạn trên cạnh theo (mã cạnh, tỉ lệ).
3. Với nhiều tai nạn trên **cùng** một cạnh: sau lần chia đầu, phần còn lại là cạnh "bên phải". Tỉ lệ ở lần chia sau phải đổi sang **tỉ lệ nội bộ** $r' = (t_i - t_{i-1})/(1 - t_{i-1})$ (mục 2.8). `maCanhHienTaiTheoCanhGoc` theo dõi "cạnh bên phải hiện tại".
4. Ghi `taiNan.maDinhLoTrinh` = ID đỉnh ảo để gửi cho C++.

### 14.4. Nạp sơ đồ HCMUE và đặt trạm tự động

```javascript
  napKichBanMangDuong(duLieu) {
    if (!duLieu || !Array.isArray(duLieu.nodes) || !Array.isArray(duLieu.edges)) {
      throw new Error('Dữ liệu sơ đồ HCMUE không đúng định dạng nodes/edges.');
    }
    if (duLieu.nodes.length === 0 || duLieu.edges.length === 0) {
      throw new Error('Sơ đồ HCMUE không có đỉnh hoặc cạnh đường.');
    }

    this.lichSuHoanTac = [];
    this.xoaToanBoDoThi(false);
    this.congCu = 'select';
    this.maDinhBatDauDuong = -1;
    this.dsMaDinhDangChon.clear();
    this.maCanhDangChon = -1;
    this.duLieuBanDo = { ...(duLieu.metadata || {}) };
    this.doThiChiDoc = true;

    const banDoMaDinh = new Map();
    for (const dinhNguonDuLieu of duLieu.nodes) {
      const id = this.doThi.themDinh(
        Number(dinhNguonDuLieu.x),
        Number(dinhNguonDuLieu.y),
        dinhNguonDuLieu.label || null,
        Boolean(dinhNguonDuLieu.isIntersection)
      );
      const dinh = this.doThi.dinh(id);
      dinh.hideLabel = dinhNguonDuLieu.hideLabel !== false;
      dinh.bacNguon = Number(dinhNguonDuLieu.degree || 0);
      banDoMaDinh.set(dinhNguonDuLieu.id, id);
    }

    for (const canhNguonDuLieu of duLieu.edges) {
      const u = banDoMaDinh.get(canhNguonDuLieu.u);
      const v = banDoMaDinh.get(canhNguonDuLieu.v);
      if (u === undefined || v === undefined) continue;
      const maCanh = this.doThi.themCanh(
        u,
        v,
        canhNguonDuLieu.roadType || 'local',
        Number(canhNguonDuLieu.lengthKm || 0),
        Number(canhNguonDuLieu.speedKmh || 0),
        canhNguonDuLieu.name || 'Đường không tên'
      );
      const canh = this.doThi.canh(maCanh);
      // Giữ nguyên trọng số đã được chuẩn bị trong dữ liệu sơ đồ.
      canh.lengthKm = Number(canhNguonDuLieu.lengthKm || canh.lengthKm);
      canh.speedKmh = Number(canhNguonDuLieu.speedKmh || canh.speedKmh);
      canh.timeMin = Number(canhNguonDuLieu.timeMin || canh.timeMin);
      canh.geometry = Array.isArray(canhNguonDuLieu.geometry)
        ? canhNguonDuLieu.geometry.map((diem) => ({ x: Number(diem[0]), y: Number(diem[1]) }))
        : null;
    }

    this.danhSachTram = [];
    this.danhSachTaiNan = [];
    this.doiXe = [];
    this.ketQuaDatTram = null;
    this.hienVungVoronoi = true;
    this.truyVanDuongDi = { maDinhNguon: -1, maDinhDich: -1, result: null };
    this.taoLaiDoiXe();
    this.huyHieuLucPhanTich();
    this.nhatKy = [];
    const title = this.duLieuBanDo.title || 'Quanh HCMUE — sơ đồ giản lược';
    this.themNhatKy(
      `Đã nạp ${title}: Graph có |V|=${this.doThi.cacDinh.size} đỉnh và |E|=${this.doThi.cacCanh.size} tuyến đường.`,
      'success'
    );
  }
```

*Nguồn: `web/js/state.js`, dòng 434–501.*


```javascript
  async tuDongBoTriTram(k, soXeMoiTram = 2) {
    if (this.doThi.cacDinh.size === 0) {
      throw new Error('Bản đồ chưa có đỉnh nào để đặt trạm');
    }
    if (!loiCuuThuong.loiDaSanSang()) {
      throw new Error('Lõi WASM chưa sẵn sàng. Không thể đặt trạm.');
    }
    const cap = Math.max(1, Math.min(SO_XE_TOI_DA_MOI_TRAM, Math.round(soXeMoiTram)));
    const soLuongXeTheoKeHoach = Math.max(0, Math.round(k)) * cap;
    if (this.demBenhNhanDangHoatDong() > soLuongXeTheoKeHoach) {
      throw new Error(`Không thể giảm đội xe xuống ${soLuongXeTheoKeHoach} xe khi còn ${this.demBenhNhanDangHoatDong()} bệnh nhân đang chờ.`);
    }
    this.luuLichSuHoanTac();
    this.dungVaDatLaiTrangThaiMoPhong(true);
    const res = await loiCuuThuong.datTramChinhXac(this.doThi, k);
    this.ketQuaDatTram = res;
    this.danhSachTram = res.danhSachMaTram.map((nid, idx) => ({
      maDinh: nid,
      number: idx + 1,
      sucChua: cap,
      available: cap,
    }));
    this.taoLaiDoiXe();
    this.boNhoDemKhaNangTiepCan = null;
    const labels = res.danhSachMaTram.map((id, i) => `S${i + 1}(${this.doThi.dinh(id)?.label})`).join(', ');
    this.themNhatKy(
      `[tram] K-Center Exact (C++/WASM): ${res.k} trạm ${labels} · Thời gian xa nhất ${res.maxTimeMin.toFixed(2)} phút.`,
      'success'
    );
    return res;
  }
```

*Nguồn: `web/js/state.js`, dòng 677–707.*


- HCMUE được đánh dấu **chỉ đọc** (`doThiChiDoc = true`): không cho thêm/xóa/sửa đỉnh và cạnh, nhưng vẫn cho đặt trạm, tai nạn và chạy thuật toán.
- Sau `themCanh` (tính thời gian theo tốc độ), code **ghi đè** `lengthKm/speedKmh/timeMin` từ JSON để giữ nguyên trọng số đã chuẩn bị, rồi gắn `geometry`.
- `tuDongBoTriTram(k, soXe)` gọi K-Center C++, thay toàn bộ danh sách trạm và tạo lại đội xe.

### 14.5. Giới hạn bệnh nhân và đặt tai nạn trên cạnh

```javascript
  demBenhNhanDangHoatDong() {
    let sum = 0;
    for (const a of this.danhSachTaiNan) {
      dongBoThongSoTaiNan(a);
      if (a.trangThai === TRANG_THAI_TAI_NAN.DANG_HOAT_DONG) sum += a.soBenhNhanConLai;
    }
    return sum;
  }

  layGioiHanBenhNhan() {
    return this.doiXe.length;
  }

  layHanMucChonConLai() {
    return Math.max(0, this.layGioiHanBenhNhan() - this.demBenhNhanDangHoatDong());
  }

  demBenhNhanDangCho() {
    let sum = 0;
    for (const a of this.danhSachTaiNan) {
      dongBoThongSoTaiNan(a);
      if (a.trangThai === TRANG_THAI_TAI_NAN.DANG_HOAT_DONG) sum += a.soBenhNhanDangCho;
    }
    return sum;
  }

  layTaiNanTheoMa(maTaiNan) {
    return this.danhSachTaiNan.find((taiNan) => taiNan.id === maTaiNan) || null;
  }

  themTaiNanTrenCanh(maCanh, diemTheGioi, soBenhNhan = 1, ghiLichSuHoanTac = true) {
    this.kiemTraQuyenChinhSuaTaiNan();
    const canh = this.doThi.canh(maCanh);
    if (!canh) throw new Error('Không tìm thấy đoạn đường được chọn.');

    const dinhU = this.doThi.dinh(canh.u);
    const dinhV = this.doThi.dinh(canh.v);
    const danhSachDiem = layHinhHocCanhTheoChieuUV(this.doThi, canh);
    const projection = diemGanNhatTrenDuongGhep(danhSachDiem, diemTheGioi);
    if (!projection || projection.dist > 18) {
      throw new Error('Hãy chọn gần đường hơn để đặt vị trí tai nạn.');
    }
    if (projection.tiLe < 0.04 || projection.tiLe > 0.96) {
      throw new Error('Vị trí tai nạn cần nằm trên thân đường, không quá sát giao lộ.');
    }

    if (!this.moPhong.dangChay) this.luuTruVaXoaTaiNanDaGiaiQuyet();

    const existing = this.danhSachTaiNan.find((taiNan) =>
      taiNan.loaiViTri === 'edge' && taiNan.maCanh === maCanh &&
      Math.abs(taiNan.tiLeTrenCanh - projection.tiLe) * (canh.lengthKm || 0) < 0.03
    );
    const gioiHanBenhNhan = this.layGioiHanBenhNhan();
    if (gioiHanBenhNhan < 1) {
      throw new Error('Cần có ít nhất một xe cứu thương trước khi đặt hiện trường.');
    }
    const soBenhNhanThem = Math.max(1, Math.round(soBenhNhan));
    const tongSoTiepTheo = existing ? existing.tongSoBenhNhan + soBenhNhanThem : soBenhNhanThem;
    if (this.layHanMucChonConLai() < (existing ? soBenhNhanThem : tongSoTiepTheo)) {
      throw new Error(`Tổng số người bị nạn không được vượt quá ${gioiHanBenhNhan} xe cứu thương hiện có.`);
    }

    if (ghiLichSuHoanTac) this.luuLichSuHoanTac();
    if (existing) {
      existing.tongSoBenhNhan = Math.min(gioiHanBenhNhan, tongSoTiepTheo);
      dongBoThongSoTaiNan(existing);
      this.themNhatKy(`Bổ sung nạn nhân tại ${existing.label}.`, 'warn');
      return existing;
    }

    const taiNan = taoTaiNan(null, Math.min(gioiHanBenhNhan, tongSoTiepTheo));
    const tenDuong = String(canh.tenDuong || '').trim();
    const vanBanDuong = tenDuong || `${dinhU?.label || canh.u} – ${dinhV?.label || canh.v}`;
    taiNan.id = `edge-${this.maTaiNanTiepTheo++}`;
    taiNan.loaiViTri = 'edge';
    taiNan.maCanh = maCanh;
    taiNan.tiLeTrenCanh = projection.tiLe;
    taiNan.position = { ...projection.diem };
    taiNan.label = `Trên ${vanBanDuong}`;
    taiNan.maDinh = null;
    taiNan.nguon = 'manual';
    this.danhSachTaiNan.push(taiNan);
    this.huyHieuLucDoThiDieuPhoi();
    this.themNhatKy(`Tạo hiện trường trên ${vanBanDuong}: ${taiNan.tongSoBenhNhan} người bị nạn.`, 'warn');
    return taiNan;
  }
```

*Nguồn: `web/js/state.js`, dòng 714–799.*


Giới hạn **tổng bệnh nhân đang hoạt động ≤ số xe** (`layGioiHanBenhNhan() = doiXe.length`) được kiểm tra **trước** khi tạo hoặc bổ sung tai nạn. Vị trí phải cách đường ≤ 18 px và nằm trong khoảng tỉ lệ $[0{,}04;\ 0{,}96]$ (không sát giao lộ). Hai lần click gần nhau (< 30 m dọc cạnh) được gộp vào cùng một hiện trường.

### 14.6. Random tai nạn và chống "chạy đua" bất đồng bộ

```javascript
  async taoTaiNanNgauNhien(soTaiNan, tongSoBenhNhan, soTramDuocYeuCau) {
    const count = Math.round(Number(soTaiNan));
    const victims = Math.round(Number(tongSoBenhNhan));
    const soTramBatBuoc = Math.round(Number(soTramDuocYeuCau));

    this.kiemTraQuyenChinhSuaTaiNan();
    if (!Number.isInteger(soTramBatBuoc) || soTramBatBuoc < 1 || soTramBatBuoc > 10) {
      throw new Error('Số trạm yêu cầu phải nằm trong khoảng 1–10.');
    }
    if (this.danhSachTram.length !== soTramBatBuoc) {
      throw new Error(`Cần đặt đúng ${soTramBatBuoc} trạm trước khi random tai nạn (hiện có ${this.danhSachTram.length}).`);
    }
    const gioiHanBenhNhan = this.layGioiHanBenhNhan();
    if (gioiHanBenhNhan < 1) {
      throw new Error('Cần có ít nhất một xe cứu thương trước khi tạo tai nạn.');
    }
    if (!Number.isInteger(count) || count < 1 || count > gioiHanBenhNhan) {
      throw new Error(`Số vị trí tai nạn phải nằm trong khoảng 1–${gioiHanBenhNhan}, theo số xe hiện có.`);
    }
    if (!Number.isInteger(victims) || victims < count || victims > gioiHanBenhNhan) {
      throw new Error(`Tổng số người bị nạn phải từ ${count} đến ${gioiHanBenhNhan}, bằng số xe cứu thương hiện có.`);
    }

    // Lấy token phiên trước khi await để phát hiện lần gọi mới hơn chồng lên.
    const maTacVu = ++this.soThuTuTacVuTaiNan;
    const soLuongXeLucBatDau = this.layGioiHanBenhNhan();

    const danhSachDinhTiepCan = await this.capNhatKhaNangKetNoi();

    // Sau await, trạng thái có thể đã đổi: Demo chuyển RUNNING, hoặc một lần
    // Random mới hơn đã được gọi. Khi đó phải hủy thao tác này trước khi
    // chạm vào sim/fleet/danh sách tai nạn của phiên đang chạy.
    if (maTacVu !== this.soThuTuTacVuTaiNan) {
      throw new Error('Thao tác random tai nạn đã bị thay thế bởi một lần gọi mới hơn.');
    }
    this.kiemTraQuyenChinhSuaTaiNan();
    if (this.layGioiHanBenhNhan() !== soLuongXeLucBatDau) {
      throw new Error('Số xe cứu thương đã thay đổi trong lúc tạo kịch bản. Vui lòng thử lại.');
    }

    const candidates = this.doThi.danhSachCanh().filter((canh) =>
      danhSachDinhTiepCan.has(canh.u) && danhSachDinhTiepCan.has(canh.v) &&
      Number(canh.lengthKm || 0) > 0.02
    );
    if (candidates.length < count) {
      throw new Error(`Chỉ còn ${candidates.length} đoạn đường có thể tiếp cận; không đủ ${count} vị trí tai nạn. Hãy giảm số điểm tai nạn.`);
    }

    const shuffled = [...candidates];
    for (let i = shuffled.length - 1; i > 0; i -= 1) {
      const j = Math.floor(Math.random() * (i + 1));
      [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
    }
    const cacCanhDangChon = shuffled.slice(0, count);

    const soBenhNhanMoiTaiNan = Array(count).fill(1);
    for (let conLai = victims - count; conLai > 0; conLai -= 1) {
      soBenhNhanMoiTaiNan[Math.floor(Math.random() * count)] += 1;
    }
```

*Nguồn: `web/js/state.js`, dòng 982–1040.*


- **Token phiên** `soThuTuTacVuTaiNan`: lấy số tăng dần **trước** `await`, rồi kiểm tra lại **sau** `await`. Nếu người dùng bấm Random hai lần liên tiếp, lần cũ phát hiện mình đã bị thay thế và tự hủy. Đây là kỹ thuật chống race condition (test `test_randomize_accidents_race.mjs`).
- **Chọn cạnh ngẫu nhiên** bằng thuật toán trộn **Fisher–Yates** (mọi hoán vị đồng khả năng), rồi lấy `count` cạnh đầu.
- **Chia bệnh nhân:** mỗi tai nạn nhận trước 1 người, phần dư `victims - count` được rải ngẫu nhiên. Vì vậy tổng luôn đúng bằng `victims` và không tai nạn nào có 0 người.
- Vị trí trên cạnh lấy ngẫu nhiên trong $[0{,}15;\ 0{,}85]$, để tránh sát giao lộ.

### 14.7. Bắt đầu điều phối

```javascript
  async batDauMoPhongDieuPhoi() {
    if (!loiCuuThuong.loiDaSanSang()) {
      throw new Error('Lõi WASM chưa sẵn sàng. Không thể điều phối.');
    }
    if (this.danhSachTram.length === 0) {
      throw new Error('Chưa có trạm cứu thương nào! Hãy đặt trạm (phím S hoặc K-Center) trước.');
    }

    const tongSoBenhNhanDangHoatDong = this.demBenhNhanDangHoatDong();
    if (tongSoBenhNhanDangHoatDong > this.layGioiHanBenhNhan()) {
      throw new Error(`Có ${tongSoBenhNhanDangHoatDong} bệnh nhân nhưng chỉ có ${this.layGioiHanBenhNhan()} xe cứu thương. Hãy giảm số bệnh nhân hoặc tăng số xe.`);
    }
    if (this.danhSachTaiNan.length === 0 || tongSoBenhNhanDangHoatDong === 0) {
      return {
        blocked: true,
        reason: 'no_active_incidents',
        thongBao: '[!] Chưa có điểm bị thương mới! Vui lòng chọn thêm điểm bị thương trên bản đồ (phím A) trước khi xuất kích.',
        soXeDaDieuPhoi: 0,
        soBenhNhanDangCho: 0,
      };
    }

    const soBenhNhanDangChoTruocDo = this.demBenhNhanDangCho();
    if (soBenhNhanDangChoTruocDo === 0) {
      return {
        blocked: false,
        daDuocDieuPhoi: true,
        thongBao: 'Các nạn nhân hiện tại đều đã có xe cứu thương đang di chuyển tới đón.',
        soXeDaDieuPhoi: 0,
        soBenhNhanDangCho: 0,
      };
    }

    const cacXeRanh = this.doiXe.filter((v) => v.giaiDoan === GIAI_DOAN_XE.SAN_SANG);
    if (cacXeRanh.length === 0) {
      return {
        blocked: true,
        reason: 'no_idle_vehicle',
        thongBao: '[!] Hiện không có xe sẵn sàng ở trạm. Hãy chờ các xe đang làm nhiệm vụ đưa bệnh nhân về bệnh viện gốc.',
        soXeDaDieuPhoi: 0,
        soBenhNhanDangCho: soBenhNhanDangChoTruocDo,
      };
    }

    const doThiDieuPhoi = this.layDoThiDieuPhoi();
    const danhSachTaiNanDangHoatDong = this.danhSachTaiNan
      .filter((taiNan) => {
        dongBoThongSoTaiNan(taiNan);
        return taiNan.trangThai === TRANG_THAI_TAI_NAN.DANG_HOAT_DONG && taiNan.soBenhNhanDangCho > 0;
      })
      .map((taiNan) => ({
        taiNan,
        maDinhLoTrinh: taiNan.loaiViTri === 'edge' ? taiNan.maDinhLoTrinh : taiNan.maDinh,
        tongSoBenhNhan: taiNan.tongSoBenhNhan,
        soBenhNhanDaCuu: taiNan.soBenhNhanDaCuu,
        soBenhNhanDaPhanCong: taiNan.soBenhNhanDaPhanCong,
      }));

    if (danhSachTaiNanDangHoatDong.some((item) => !Number.isInteger(item.maDinhLoTrinh))) {
      throw new Error('Không xác định được đỉnh định tuyến cho tai nạn trên cạnh.');
    }

    const plan = await loiCuuThuong.chayDieuPhoiThamLam(doThiDieuPhoi, this.danhSachTram, danhSachTaiNanDangHoatDong);
    const batDauMoi = this.doiXe.every((v) => v.giaiDoan === GIAI_DOAN_XE.SAN_SANG);

    // Áp dụng availability đúng như C++ đã tính và commit.
    for (const update of plan.capNhatTram) {
      const tram = this.layTram(update.maDinh);
      if (tram) tram.available = update.available;
    }
    for (const outcome of plan.danhSachTaiNan) {
      const taiNan = outcome.taiNan;
      if (taiNan) {
        taiNan.soBenhNhanDaPhanCong = outcome.tongSoBenhNhanDaPhanCong;
        dongBoThongSoTaiNan(taiNan);
      }
    }

    const danhSachXeDuocPhanCong = apDungKeHoachDieuPhoi({ doiXe: this.doiXe, danhSachLoTrinh: plan.danhSachLoTrinh });

    if (batDauMoi) {
      this.moPhong.timeMin = 0;
      this.moPhong.thoiDiemKetThucCuuPhut = null;
      this.moPhong.tongSoBenhNhanDaCuu = 0;
    }
    this.moPhong.dangChay = danhSachXeDuocPhanCong.length > 0;
    this.moPhong.tamDung = false;
    this.moPhong.hoanTat = false;

    for (const canhBao of plan.danhSachCanhBao) {
      this.themNhatKy(`[!] ${canhBao}`, 'error');
    }

    plan.danhSachLoTrinh.forEach((loTrinh, index) => {
      const xe = danhSachXeDuocPhanCong[index];
      if (!xe) return;
      const tram = this.layTram(loTrinh.maTram);
      const labels = loTrinh.duongDi.nodes
        .map((id) => doThiDieuPhoi.dinh(id)?.label || `#${id}`)
        .join('→');
      this.themNhatKy(
        `[xe] ${xe.id} xuất kích từ S${tram?.number ?? '?'} → ${loTrinh.taiNan?.label || `đỉnh ${loTrinh.maDinhTaiNan}`} [${labels}] · ${loTrinh.duongDi.lengthKm.toFixed(2)} km · ${loTrinh.duongDi.timeMin.toFixed(2)} phút (Greedy, C++).`,
        'dispatch'
      );
    });

    const soBenhNhanDangCho = this.demBenhNhanDangCho();
    if (soBenhNhanDangCho > 0 && plan.tongSoXeDuocDieuPhoi > 0) {
      this.themNhatKy(
        `[cho] Đã điều ${plan.tongSoXeDuocDieuPhoi} xe (1 xe = 1 người). Còn ${soBenhNhanDangCho} người chưa có xe trong lượt này; bản rút gọn không tạo đợt tiếp theo.`,
        'warn'
      );
    }

    return {
      blocked: false,
      soXeDaDieuPhoi: plan.tongSoXeDuocDieuPhoi,
      soBenhNhanDangCho: soBenhNhanDangCho,
      shortage: plan.thieuXe,
      canhBaoKhongTheDen: plan.danhSachCanhBao,
    };
  }
```

*Nguồn: `web/js/state.js`, dòng 1093–1214.*


Luồng xử lý: kiểm tra (WASM sẵn sàng, có trạm, số người ≤ số xe, có người chờ, có xe rảnh) → `layDoThiDieuPhoi()` → gọi C++ → **áp `capNhatTram` và `tongSoBenhNhanDaPhanCong` từ C++** (đây là bước "xác nhận") → `apDungKeHoachDieuPhoi` → bật `moPhong.dangChay` → ghi nhật ký từng xe.

### 14.8. Undo và khóa thao tác

```javascript
  luuLichSuHoanTac() {
    const snap = {
      doThi: this.doThi.dongGoiDuLieu(),
      danhSachTram: this.danhSachTram.map((s) => ({ ...s })),
      danhSachTaiNan: this.danhSachTaiNan.map((a) => ({ ...a })),
      duLieuBanDo: this.duLieuBanDo,
      doThiChiDoc: this.doThiChiDoc,
      maTaiNanTiepTheo: this.maTaiNanTiepTheo,
    };
    this.lichSuHoanTac.push(snap);
    if (this.lichSuHoanTac.length > SO_LAN_HOAN_TAC_TOI_DA) this.lichSuHoanTac.shift();
  }

  hoanTac() {
    if (this.doThiDangKhoa() || this.lichSuHoanTac.length === 0) return false;
    const snap = this.lichSuHoanTac.pop();
    this.dungVaDatLaiTrangThaiMoPhong(false);
    this.doThi.khoiPhucDuLieu(snap.doThi);
    this.huyHieuLucDoThiDieuPhoi();
    this.duLieuBanDo = snap.duLieuBanDo || null;
    this.doThiChiDoc = Boolean(snap.doThiChiDoc);
    this.danhSachTram = snap.danhSachTram.map((s) => ({ ...s, available: s.sucChua }));
    this.maTaiNanTiepTheo = snap.maTaiNanTiepTheo ?? this.maTaiNanTiepTheo;
    this.danhSachTaiNan = snap.danhSachTaiNan.map((a) =>
      dongBoThongSoTaiNan({
        ...a,
        maDinh: a.maDinh,
        tongSoBenhNhan: a.tongSoBenhNhan,
        soBenhNhanDaCuu: a.soBenhNhanDaCuu || 0,
        soBenhNhanDaPhanCong: 0,
      })
    );
    this.taoLaiDoiXe();
    this.dsMaDinhDangChon.clear();
    this.maDinhBatDauDuong = -1;
    this.ketQuaDatTram = null;
    this.huyHieuLucPhanTich();
    this.themNhatKy('Đã hoàn tác thao tác trước đó (Ctrl+Z).', 'info');
    return true;
  }

  taoLaiDoiXe() {
    this.doiXe = taoDoiXeTuDanhSachTram(this.danhSachTram, this.doThi);
    tinhLaiSoXeSanSangCuaTram(this.danhSachTram, this.doiXe);
  }

  // Khóa mọi thao tác chỉnh sửa đồ thị/trạm khi xe cứu thương đang chạy trên bản đồ
  doThiDangKhoa() {
    return this.moPhong.dangChay || this.doiXe.some((v) => v.giaiDoan !== GIAI_DOAN_XE.SAN_SANG);
  }

  // Danh sách tai nạn là dữ liệu vào cố định của một lượt mô phỏng.
  // Chỉ khóa khi mô phỏng RUNNING (bao gồm cả lúc tạm dừng). Khi tất cả xe đã về
  // trạm gốc và lượt kết thúc, sim.running = false nên người dùng được thiết lập lượt mới.
  dangKhoaChinhSuaTaiNan() {
    return this.moPhong.dangChay;
  }

  kiemTraQuyenChinhSuaTaiNan() {
    if (this.dangKhoaChinhSuaTaiNan()) {
      throw new Error(THONG_BAO_KHOA_CHINH_SUA_TAI_NAN);
    }
  }

  dungVaDatLaiTrangThaiMoPhong(datLaiTaiNanVeBanDau = true) {
    this.moPhong.dangChay = false;
    this.moPhong.tamDung = false;
    this.moPhong.hoanTat = false;
    this.moPhong.timeMin = 0;
    this.moPhong.thoiDiemKetThucCuuPhut = null;
    this.moPhong.tongSoBenhNhanDaCuu = 0;
    if (datLaiTaiNanVeBanDau) {
      for (const a of this.danhSachTaiNan) {
        a.soBenhNhanDaCuu = 0;
        a.soBenhNhanDaPhanCong = 0;
        dongBoThongSoTaiNan(a);
      }
    }
    this.taoLaiDoiXe();
  }
```

*Nguồn: `web/js/state.js`, dòng 258–337.*


- Undo lưu **ảnh chụp** (snapshot) đồ thị, trạm và tai nạn, tối đa 50 lần.
- `doThiDangKhoa()`: đang chạy **hoặc** còn xe chưa về, thì khóa chỉnh sửa đồ thị và trạm.
- `dangKhoaChinhSuaTaiNan()`: khóa danh sách tai nạn khi `moPhong.dangChay` (kể cả lúc tạm dừng).

**Checkpoint 14:** `test_demo_accident_lock.mjs`, `test_random_accidents.mjs`, `test_randomize_accidents_race.mjs`, `test_hcmue_dataset.mjs`.

## Bước 15. `camera.js` và `renderer.js`

### 15.1. Camera

```javascript
  doiToaDoTheGioiSangManHinh(wx, wy) {
    return {
      x: wx * this.scale + this.offsetX,
      y: wy * this.scale + this.offsetY,
    };
  }

  doiToaDoManHinhSangTheGioi(sx, sy) {
    return {
      x: (sx - this.offsetX) / this.scale,
      y: (sy - this.offsetY) / this.scale,
    };
  }

  // Tính biên thế giới từ ma trận nghịch đảo Camera — bảo đảm lưới phủ kín 100% diện tích khung nhìn
  layGioiHanTheGioi() {
    const gocTrenTrai = this.doiToaDoManHinhSangTheGioi(0, 0);
    const gocDuoiPhai = this.doiToaDoManHinhSangTheGioi(this.chieuRongVungHienThi, this.chieuCaoVungHienThi);
    return {
      bienTraiTheGioi: gocTrenTrai.x,
      bienTrenTheGioi: gocTrenTrai.y,
      bienPhaiTheGioi: gocDuoiPhai.x,
      bienDuoiTheGioi: gocDuoiPhai.y,
      width: gocDuoiPhai.x - gocTrenTrai.x,
      height: gocDuoiPhai.y - gocTrenTrai.y,
    };
  }

  phongToTaiViTri(toaDoManHinhX, toaDoManHinhY, heSoPhongTo) {
    const toaDoTheGioiTruoc = this.doiToaDoManHinhSangTheGioi(toaDoManHinhX, toaDoManHinhY);
    const tiLeTiepTheo = Math.max(this.tiLeNhoNhat, Math.min(this.maxScale, this.scale * heSoPhongTo));
    this.scale = tiLeTiepTheo;
    this.offsetX = toaDoManHinhX - toaDoTheGioiTruoc.x * this.scale;
    this.offsetY = toaDoManHinhY - toaDoTheGioiTruoc.y * this.scale;
  }

  datTiLePhong(phanTram) {
    const cx = this.chieuRongVungHienThi * 0.5;
    const cy = this.chieuCaoVungHienThi * 0.5;
    const dich = Math.max(this.tiLeNhoNhat, Math.min(this.maxScale, phanTram / 100));
    this.phongToTaiViTri(cx, cy, dich / this.scale);
  }

  dichChuyenManHinh(dxManHinh, dyManHinh) {
    this.offsetX += dxManHinh;
    this.offsetY += dyManHinh;
  }

  canKhungTheoCacDinh(danhSachDinh, leDemPx = 90) {
    this.dongBoKichThuocKhungVe();
    if (!danhSachDinh || danhSachDinh.length === 0) {
      this.scale = 1.0;
      this.offsetX = 80;
      this.offsetY = 60;
      return;
    }

    let minX = Infinity;
    let minY = Infinity;
    let maxX = -Infinity;
    let maxY = -Infinity;
    for (const n of danhSachDinh) {
      if (n.x < minX) minX = n.x;
      if (n.y < minY) minY = n.y;
      if (n.x > maxX) maxX = n.x;
      if (n.y > maxY) maxY = n.y;
    }

    const chieuRongVung = Math.max(120, maxX - minX);
    const chieuCaoVung = Math.max(120, maxY - minY);
    const chieuRongKhaDung = Math.max(200, this.chieuRongVungHienThi - leDemPx * 2);
    const chieuCaoKhaDung = Math.max(180, this.chieuCaoVungHienThi - leDemPx * 2);

    const tiLeTiepTheo = Math.max(this.tiLeNhoNhat, Math.min(1.6, Math.min(chieuRongKhaDung / chieuRongVung, chieuCaoKhaDung / chieuCaoVung)));
    this.scale = tiLeTiepTheo;

    const tamX = (minX + maxX) * 0.5;
    const tamY = (minY + maxY) * 0.5;
    this.offsetX = this.chieuRongVungHienThi * 0.5 - tamX * this.scale;
    this.offsetY = this.chieuCaoVungHienThi * 0.5 - tamY * this.scale;
  }
```

*Nguồn: `web/js/canvas/camera.js`, dòng 53–133.*


Đối chiếu mục 2.9: `doiToaDo...` là phép affine và nghịch đảo của nó; `phongToTaiViTri` giữ điểm dưới con trỏ đứng yên ($o' = S - W s'$); `canKhungTheoCacDinh` căn hộp bao vào giữa với lề.

### 15.2. Thứ tự vẽ một khung hình

```javascript
  veKhungHinh(trangThai, nowMs = performance.now()) {
    const nguCanhVe = this.nguCanhVe;
    const gocNhin = this.gocNhin;
    const dpr = gocNhin.dpr;

    nguCanhVe.save();
    nguCanhVe.setTransform(dpr, 0, 0, dpr, 0, 0);

    const giaoDienToi = document.documentElement.dataset.theme === 'dark';
    nguCanhVe.fillStyle = giaoDienToi ? '#101827' : '#f3f5f7';
    nguCanhVe.fillRect(0, 0, gocNhin.chieuRongVungHienThi, gocNhin.chieuCaoVungHienThi);

    // Áp ma trận Camera cho các lớp tương tác/thuật toán.
    nguCanhVe.save();
    nguCanhVe.translate(gocNhin.offsetX, gocNhin.offsetY);
    nguCanhVe.scale(gocNhin.scale, gocNhin.scale);

    this.veLuoiToanKhung(nguCanhVe, gocNhin);
    if (trangThai.duLieuBanDo?.mapType === 'schematic') {
      // Sơ đồ HCMUE dùng nhà giản lược dọc hai bên đường; không vẽ face bằng dây cung thẳng.
      this.veToaNhaVenDuong(nguCanhVe, trangThai);
    } else {
      // Bản đồ mẫu vẫn dùng các miền khép kín để minh họa block phố.
      this.veCacMatKhep(nguCanhVe, trangThai);
    }
    if (trangThai.duLieuBanDo?.centerWorld) {
      this.veTamDuLieu(nguCanhVe, trangThai);
    }

    // 4b) Vùng phục vụ của các trạm (nếu bật, dùng màu xanh dương/tím rất nhạt)
    if (trangThai.hienVungVoronoi && trangThai.ketQuaDatTram && trangThai.danhSachTram.length > 0) {
      this.veVungVoronoi(nguCanhVe, trangThai);
    }

    // 5) Các tuyến đường trong sơ đồ, kèm nhãn tên và thời gian di chuyển
    this.veCacCanh(nguCanhVe, gocNhin, trangThai);

    // 6) Đường đi ngắn nhất A -> B (Dijkstra)
    if (trangThai.truyVanDuongDi.result && trangThai.truyVanDuongDi.result.reachable) {
      this.veNoiBatDuongDiNganNhat(nguCanhVe, gocNhin, trangThai.truyVanDuongDi.result, nowMs);
    }

    // 7) Tuyến điều phối và tuyến xe quay về trạm (nét đứt có hướng)
    this.veLoTrinhXeDangHoatDong(nguCanhVe, gocNhin, trangThai, nowMs);

    // 8) Xem trước thao tác chuột (Tách ngã ba <= 10px, Nối đường + Điểm cắt dự kiến)
    this.veXemTruocTuongTac(nguCanhVe, gocNhin, trangThai, nowMs);

    // 9) Đỉnh giao lộ, Trạm cứu thương & Điểm bị thương
    this.veCacDinh(nguCanhVe, gocNhin, trangThai, nowMs);
    this.veTaiNanTrenCanh(nguCanhVe, gocNhin, trangThai, nowMs);

    // 10) Hiệu ứng vòng sáng vàng thông báo tự tách / gộp giao điểm phẳng
    this.veCacVongNoiBat(nguCanhVe, gocNhin, trangThai, nowMs);

    // 11) Đội xe cứu thương chuyển động thời gian thực
    this.veDoiXe(nguCanhVe, gocNhin, trangThai, nowMs);

    // 12) Khung quét chọn nhiều điểm (Shift + Kéo chuột)
    if (trangThai.vungChonKeo) {
      this.veVungChon(nguCanhVe, gocNhin, trangThai.vungChonKeo);
    }

    nguCanhVe.restore();

    // 13) Thanh thước tọa độ gọn nhẹ sát mép trên & trái khung nhìn + Tooltip cạnh
    this.veThuocCanhManHinh(nguCanhVe, gocNhin);
    if (trangThai.maCanhDangTro !== -1 && trangThai.congCu !== 'add_road') {
      this.veThongTinCanhDangTro(nguCanhVe, gocNhin, trangThai);
    }

    nguCanhVe.restore();
  }
```

*Nguồn: `web/js/canvas/renderer.js`, dòng 87–159.*


Thứ tự từ nền lên trên: nền → lưới → (nhà ven đường **hoặc** ô phố) → mốc HCMUE → vùng phục vụ trạm → cạnh + nhãn → tuyến Dijkstra → tuyến xe → xem trước thao tác → đỉnh/trạm/tai nạn → vòng sáng giao lộ mới → xe → khung chọn → thước và tooltip (vẽ ở tọa độ màn hình, sau `restore()`).

Nhà minh họa (`veToaNhaVenDuong`) đặt dọc polyline cách nhau 64 px, lệch theo **pháp tuyến** ±16–18 px. Code loại bỏ nhà sát giao lộ (< 22 px), nhà chồng lên đường (theo khoảng cách điểm–đoạn) và nhà chồng nhau. Vị trí "ngẫu nhiên" được tính từ `seed` dựa trên ID cạnh, nên **ổn định giữa các khung hình** (không nhấp nháy). Nhà **không** thuộc đồ thị và không ảnh hưởng thuật toán.

## Bước 16. `main.js`, toolbar, panel và `index.html`

### 16.1. Khởi động

```javascript
class UngDungMoPhongCapCuu {
  constructor() {
    this.khungVe = document.getElementById('mapCanvas');
    this.vungHienThi = document.getElementById('mapViewport');
    this.trangThai = new TrangThaiUngDung();

    this.gocNhin = new GocNhin(this.khungVe, () => this.capNhatThongTinPhong());
    this.boVe = new CanvasRenderer(this.khungVe, this.gocNhin);

    const hamPhanHoiGiaoDien = {
      khiTrangThaiThayDoi: () => this.capNhatGiaoDien(),
      datCongCu: (tool) => this.thanhCongCu.datCongCu(tool),
      hienThongBao: (thongBao, type = 'info') => this.hienThongBao(thongBao, type),
      moHopChonBanDoMau: () => this.moHopChonBanDoMau(),
      canKhungTheoCacDinh: () => {
        this.gocNhin.canKhungTheoCacDinh(this.trangThai.doThi.danhSachDinh(), 95);
        this.capNhatThongTinPhong();
      },
    };

    this.thanhCongCu = new ToolbarUI(this.trangThai, hamPhanHoiGiaoDien);
    this.bangDieuKhien = new BangDieuKhien(this.trangThai, this.gocNhin, hamPhanHoiGiaoDien);
    this.ganSuKienChonBanDoMau();

    // Trạng thái thao tác chuột
    this.pointer = {
      dangNhan: false,
      cheDo: 'none', // pan | drag_nodes | marquee | click_candidate
      toaDoManHinhBatDau: { x: 0, y: 0 },
      toaDoManHinhCuoi: { x: 0, y: 0 },
      toaDoTheGioiBatDau: { x: 0, y: 0 },
      daDiChuyen: false,
      daLuuHoanTacKhiKeo: false,
      maDinhDuocCham: -1,
      phimCachDangNhan: false,
    };

    this.ganSuKienKhungVe();
    this.ganPhimTat();
    this.ganSuKienNutPhong();

    // Nạp lõi WASM trước, sau đó mới nạp bản đồ và đặt trạm bằng C++.
    this.thoiGianKhungTruocMs = performance.now();
    this.vongLapMoPhong = this.vongLapMoPhong.bind(this);
    requestAnimationFrame(this.vongLapMoPhong);
    this.khoiDong();
  }

  async khoiDong() {
    try {
      await khoiTaoLoiCuuThuong();
      await this.trangThai.napKichBanMoPhong(false);
      this.gocNhin.canKhungTheoCacDinh(this.trangThai.doThi.danhSachDinh(), 95);
      this.capNhatThongTinPhong();
      this.capNhatGiaoDien();
      await this.napDuLieuHCMUE();
    } catch (loi) {
      this.trangThai.loiThuatToan = loi.message;
      this.capNhatGiaoDien();
    }
  }
```

*Nguồn: `web/js/main.js`, dòng 21–81.*


Thứ tự khởi động: tạo trạng thái, camera, renderer, toolbar, panel → gắn sự kiện → bắt đầu `requestAnimationFrame` → `khoiDong()`: **nạp WASM trước** → nạp bản đồ mẫu (không đặt trạm) → nạp HCMUE → K-Center 2 trạm × 2 xe. Có lỗi thì ghi `loiThuatToan` để panel hiển thị.

### 16.2. Vòng lặp mô phỏng

```javascript
  vongLapMoPhong(nowMs) {
    const thoiGianGiay = Math.min(0.08, Math.max(0, (nowMs - this.thoiGianKhungTruocMs) / 1000));
    this.thoiGianKhungTruocMs = nowMs;

    if (this.trangThai.moPhong.dangChay && !this.trangThai.moPhong.tamDung) {
      const buocThoiGianMoPhongPhut = thoiGianGiay * SO_PHUT_MO_PHONG_MOI_GIAY_THUC * this.trangThai.heSoTocDo;
      const events = capNhatKhungMoPhongMotLuot(buocThoiGianMoPhongPhut, this.trangThai);

      if (events.length > 0) {
        for (const suKien of events) {
          let cat = 'info';
          if (suKien.type === 'vehicle_arrived' || suKien.type === 'patient_loaded') {
            cat = 'dispatch';
          } else if (suKien.type === 'rescue_complete') {
            cat = 'success';
            this.hienThongBao(suKien.thongBao, 'success');
          } else if (suKien.type === 'mission_complete') {
            cat = 'success';
            this.hienThongBao(suKien.thongBao, 'success');
          }
          this.trangThai.themNhatKy(suKien.thongBao, cat);
        }
        this.capNhatGiaoDien();
      } else {
        // Cập nhật đồng hồ giải cứu: dừng ngay khi nạn nhân cuối cùng được đưa tới bệnh viện
        this.bangDieuKhien.dongBoChiSoHieuQua();
      }
    }

    this.boVe.veKhungHinh(this.trangThai, nowMs);
    requestAnimationFrame(this.vongLapMoPhong);
  }
```

*Nguồn: `web/js/main.js`, dòng 669–700.*


### 16.3. Công cụ và phím tắt

| Công cụ (`data-tool`) | Phím | Hành vi khi click Canvas | HCMUE |
|---|---|---|---|
| `select` | V | chọn đỉnh/cạnh, kéo thả đỉnh, Shift + kéo để chọn vùng | được |
| `add_node` | N | `taoDinhTuongTac` (bắt dính 12 px / tách ngã ba 10 px) | khóa |
| `add_road` | E | chọn hai đỉnh, gọi `noiCacDinhTuongTac` → `chenDuongPhang` | khóa |
| `delete` | X | `xoaDinhTheoMa` / `xoaCanhTheoMa` | khóa |
| `station` | S | `batTatTram` (đặt/gỡ trạm tại đỉnh) | được |
| `accident` | A | `datTaiNan` (tại đỉnh) / `themTaiNanTrenCanh` (trên cạnh) | được |
| — | F | căn khung toàn đồ thị | — |
| — | Ctrl+Z | hoàn tác | khóa khi xe đang chạy |
| — | Space + kéo | di chuyển bản đồ | — |

Nút trên panel: **K-Center** (`btnAutoPlaceStations` → `tuDongBoTriTram`), **Random** (`btnRandomAccidents` → `taoTaiNanNgauNhien` rồi **tự xuất kích** `batDauMoPhongDieuPhoi`), **Xuất kích** (`btnRunDispatch`), **Tạm dừng** (`btnPauseSim`, chỉ đảo `moPhong.tamDung`), **Đặt lại** (`btnResetSim` → `datLaiMoPhong`), **Xóa hết tai nạn** (`btnClearAllAccidents`).

> `main.js` còn một nhánh `shortest_path` (chọn A rồi B để chạy Dijkstra). Tuy nhiên `index.html` **không có nút** `data-tool="shortest_path"` và không có phím tắt cho nó, nên trên UI hiện tại chức năng này không truy cập được. Dijkstra vẫn được dùng (và vẽ) qua các tuyến xe điều phối.

> `hienThongBao()` trong `main.js` cố ý để rỗng (đã bỏ popup toast). Thông báo được ghi vào **nhật ký** ở panel (`themNhatKy`).

**Checkpoint 16:** 9/9 test Node; mở Web, mở DevTools → Console **không có lỗi đỏ**. Sau đó bấm thử **mọi công cụ** trên bản đồ mẫu và trên HCMUE.


# 9. Build WebAssembly và triển khai

## 9.1. WebAssembly trong dự án

WebAssembly (WASM) cho phép chạy lõi C++ ngay trong trình duyệt. Dự án **không viết lại** Dijkstra/K-Center/Greedy bằng JS. Thay vào đó, nó biên dịch chính các file `src/*.cpp` sang `.wasm` bằng **Emscripten**, và dùng **Embind** để JS gọi được lớp `CoreApi`.

```text
src/*.cpp + include/ambulance/*.hpp
        │  (thư viện ambulance_core)
        ▼
bindings/wasm_bindings.cpp  ── Embind: class_<CoreApi>("CoreApi") ...
        │  emcmake cmake + cmake --build
        ▼
web/wasm/ambulance.js   (glue code ES module, export default createAmbulanceModule)
web/wasm/ambulance.wasm (mã máy ảo)
        ▼
web/js/adapters/ambulance_wasm.js  → new module.CoreApi()
```

## 9.2. Cấu hình CMake cho Emscripten

```cmake
if(EMSCRIPTEN)
  add_executable(ambulance_wasm bindings/wasm_bindings.cpp)
  target_link_libraries(ambulance_wasm PRIVATE ambulance_core)
  target_link_options(ambulance_wasm PRIVATE
    -lembind -sMODULARIZE=1 -sEXPORT_ES6=1 -sEXPORT_NAME=createAmbulanceModule
    -sALLOW_MEMORY_GROWTH=1 -sENVIRONMENT=web,worker,node)
  set_target_properties(ambulance_wasm PROPERTIES
    OUTPUT_NAME "ambulance" SUFFIX ".js"
    RUNTIME_OUTPUT_DIRECTORY ${CMAKE_CURRENT_SOURCE_DIR}/web/wasm)
  return()   # không build test/CLI khi dùng Emscripten
endif()
```

| Cờ | Ý nghĩa |
|---|---|
| `-lembind` | Bật Embind để export class C++ |
| `-sMODULARIZE=1 -sEXPORT_ES6=1` | Xuất **ES module** có hàm factory, thay vì gắn biến toàn cục |
| `-sEXPORT_NAME=createAmbulanceModule` | Tên factory, khớp với `moduleDaNhap.createAmbulanceModule` trong adapter |
| `-sALLOW_MEMORY_GROWTH=1` | Bộ nhớ WASM được tự tăng khi đồ thị lớn |
| `-sENVIRONMENT=web,worker,node` | Chạy được cả trong trình duyệt lẫn Node (để test `.mjs` nạp được) |
| `RUNTIME_OUTPUT_DIRECTORY .../web/wasm` | Ghi thẳng `ambulance.js` + `ambulance.wasm` vào đúng nơi adapter import |

## 9.3. Lệnh build

```bash
git clone https://github.com/emscripten-core/emsdk.git ~/emsdk
cd ~/emsdk && ./emsdk install latest && ./emsdk activate latest
source ~/emsdk/emsdk_env.sh            # mỗi terminal mới đều phải chạy lại
cd <thư mục dự án>
emcmake cmake -S . -B build-wasm -DCMAKE_BUILD_TYPE=Release
cmake --build build-wasm --parallel 2
```

Emscripten cũng cần tìm thấy `nlohmann_json`. Nếu báo không tìm thấy, truyền đường dẫn header: thêm `-Dnlohmann_json_DIR=...`, hoặc cài thư viện vào sysroot của Emscripten.

## 9.4. Native build khác WASM build

- `make test`/CTest chỉ chứng minh **code C++ native** đúng; **không** sinh lại file `.wasm`.
- Ba test Node có gọi thuật toán chạy **file `.wasm` đang có trong repo**. Nếu sửa C++ mà không build lại WASM, Web và test Node vẫn chạy code cũ.
- Vì vậy: **đổi C++ → build lại WASM → chạy lại test Node → mở Web**.
- Hiện trạng: `web/wasm/` được cập nhật trong commit cuối và tương thích hợp đồng JSON (3 test Node dùng WASM thật đều đạt), nhưng môi trường kiểm tra không có Emscripten nên chưa build lại để đối chiếu từng byte. Khi bảo vệ, hãy nói đúng điều này.

## 9.5. Triển khai Web tĩnh

Chỉ cần publish **thư mục `web/`**, giữ nguyên đường dẫn tương đối (`index.html`, `css/`, `js/`, `data/`, `wasm/`).

- `main.js` tải JSON bằng `new URL('../data/...', import.meta.url)`, và adapter import `../../wasm/ambulance.js`. Cả hai đều tính **theo vị trí module**, nên vẫn đúng khi app nằm dưới thư mục con (ví dụ Vercel với root là `web/`).
- Server phải trả `application/wasm` cho `.wasm` (`python3 -m http.server` đã làm đúng).
- Sau khi deploy, kiểm tra theo thứ tự: mở URL → badge backend báo sẵn sàng → nạp HCMUE → đặt trạm K-Center → tạo tai nạn → Xuất kích → xe về trạm → Console không có lỗi.

# 10. Những đoạn code khó và cách giải thích khi vấn đáp

Mục tiêu không phải thuộc lòng code, mà là giải thích được **vì sao đoạn code tồn tại** và **dữ liệu đi qua nó ra sao**.

## 10.1. Vì sao Dijkstra dùng hai vòng `for` mà không dùng `priority_queue`?

Mỗi bước, Dijkstra cần đỉnh chưa xét có `dist` nhỏ nhất. Quét tuyến tính tốn $O(V)$ mỗi bước, tổng $O(V^2)$. Heap tốn $O((V+E)\log V)$. Với $V = 26$, khác biệt không đáng kể, còn bản ma trận thì gần với bài thực hành, không có "phần tử lỗi thời" (stale entry) trong heap, và mỗi bước đều nhìn thấy rõ. **Câu trả lời mẫu:** *"Mạng nhỏ, nên em chọn bản $O(V^2)$ trên ma trận trọng số để dễ kiểm chứng. Nếu mạng lớn và thưa thì em sẽ đổi sang heap."*

## 10.2. Vì sao `dist`/`dinhCha` đánh chỉ số trực tiếp bằng ID?

Vì `DoThi` **không bao giờ xóa vật lý** và cấp ID tăng dần từ 0, nên ID = chỉ số vector. Đỉnh đã xóa vẫn chiếm chỗ trong mảng nhưng bị `coDinh()` loại. Đây là lý do cấp phát `soChiSoDinh()` phần tử chứ không phải `soLuongDinh()`.

## 10.3. Vì sao lưu đỉnh cha mà không lưu cạnh cha?

Trong đơn đồ thị, cặp (đỉnh, đỉnh cha) xác định **duy nhất** một cạnh. Lưu đỉnh cha giúp struct gọn và giống mảng `trade[]` trong bài mẫu. Khi truy vết, `timCanh()` tìm lại ID cạnh để trả cho Web vẽ đúng polyline.

## 10.4. Vì sao truy vết đi từ đích về nguồn rồi mới đảo?

Mảng cha chỉ cho biết "trước $v$ là ai", tức chỉ đi ngược được. Thu thập từ đích về nguồn rồi `reverse` hai vector là cách tự nhiên nhất. Khóa `soBuoc >= soLuongDinh()` chống lặp vô hạn nếu mảng cha hỏng.

## 10.5. `dijkstraTatCaCapDinh` có phải Floyd–Warshall không?

**Không.** Nó chạy Dijkstra $n$ lần, mỗi lần từ một nguồn. Floyd–Warshall dùng ba vòng lặp $k, i, j$ cập nhật trực tiếp trên ma trận. Hai cách cùng độ phức tạp $O(V^3)$ trên ma trận, nhưng source chỉ có cách thứ nhất.

## 10.6. K-Center Exact bằng quay lui

*"Em vét cạn mọi tổ hợp $k$ đỉnh theo thứ tự từ điển. Mỗi khi thêm một trạm, em cập nhật mảng khoảng cách tới trạm gần nhất bằng $\min$, mỗi bước $O(n)$. Đủ $k$ trạm thì lấy max, và giữ tổ hợp có max nhỏ nhất. Vì xét hết mọi tổ hợp nên kết quả là tối ưu, gọi là Exact. Bù lại, chi phí tăng theo $C(n,k)$, nên chỉ dùng cho mạng nhỏ."*

## 10.7. Vì sao Greedy không tối ưu toàn cục?

Dùng phản ví dụ ở mục 2.5.4 (tổng 11 so với 5). Gọi đúng tên: **"Greedy Dispatch một lượt, ưu tiên cặp trạm–hiện trường có thời gian nhỏ nhất"**.

## 10.8. Vì sao Dijkstra trong điều phối chạy từ hiện trường?

Vì $d(s,a) = d(a,s)$ trên đồ thị vô hướng. Chạy một lần từ mỗi tai nạn là có ngay thời gian tới **mọi** trạm. Đường tìm được đi từ hiện trường về trạm, nên code đảo lại (`daoNguocDuongDi`) để có tuyến xuất phát.

## 10.9. Vì sao tách `keHoachDieuPhoi` và `xacNhanDieuPhoi`?

Tách "tính phương án" (hàm thuần, nhận `const&`, không có tác dụng phụ) khỏi "áp dụng phương án". Nhờ vậy có thể xem trước, kiểm thử riêng, và tránh trừ xe hai lần. Trong luồng Web, `CoreApi` chỉ lập kế hoạch; việc áp dụng do JS làm bằng `stationUpdates`/`assignedTotal`.

## 10.10. Vì sao tai nạn giữa đường cần đỉnh ảo?

Dijkstra chỉ làm việc trên đỉnh. Một điểm giữa cạnh chưa phải đỉnh, nên phải **chia cạnh** (ĐN 5) để tạo đỉnh `ACC-*`, với trọng số chia theo tỉ lệ sao cho khoảng cách giữa các đỉnh cũ không đổi. Việc chia làm trên **bản sao** (`doThiDieuPhoi`), nên bản đồ gốc không bị sửa.

## 10.11. Vì sao HCMUE cần 16 nút giao?

Nếu chỉ nối 10 điểm mốc bằng các polyline, những chỗ polyline gặp nhau sẽ không có đỉnh, và xe **không rẽ được** (mục 3.2). 16 giao lộ biến mọi chỗ gặp nhau thành đỉnh dùng chung. Kiểm tra: polyline của 31 cạnh không cắt nhau ngoài đỉnh, tức là phép nhúng phẳng, nên theo Euler có 6 ô phố.

## 10.12. Vì sao có hai cách chia cạnh trong JS?

`tachCanhTaiDinh` (khi **vẽ đường**): tính lại chiều dài từ tọa độ, vì đó là đường người dùng vừa vẽ. `tachCanhTheoTiLe` (khi **đặt tai nạn**): chia theo tỉ lệ để **bảo toàn** chiều dài và thời gian đã có của dữ liệu.

## 10.13. Vì sao kiểm tra dữ liệu ở `CoreApi` mà không kiểm tra trong vòng lặp Dijkstra?

Kiểm tra được đặt **ở biên**: JSON vào `CoreApi`, và mọi thao tác ghi vào `DoThi`. Khi đã vào được `DoThi`, bất biến đã được bảo đảm (thời gian dương, ma trận đối xứng). Vì vậy thuật toán không cần kiểm tra lại, code gọn và nhanh hơn. Kiểm tra vẫn còn, chỉ là đặt đúng tầng.

## 10.14. Luồng từ click đến xe chạy

```text
Click hiện trường (công cụ accident)
  → state.datTaiNan / themTaiNanTrenCanh  (kiểm tra giới hạn số xe)
Bấm "Xuất kích"
  → state.batDauMoPhongDieuPhoi
     → layDoThiDieuPhoi()  (đỉnh ảo ACC-* nếu tai nạn trên cạnh)
     → adapter.chayDieuPhoiThamLam  → (đổi chữ ký? loadGraph) → runGreedyDispatch(JSON)
        → C++: CoreApi::chayDieuPhoiThamLam → keHoachDieuPhoi → Dijkstra từ mỗi tai nạn → sort cặp → giao xe
     → áp stationUpdates + assignedTotal → apDungKeHoachDieuPhoi (xe → dangDenHienTruong)
vongLapMoPhong (mỗi khung hình)
  → capNhatKhungMoPhongMotLuot: tới nơi → +1 đã cứu → 0,35 phút → đảo tuyến → về trạm → sanSang
```

# 11. Bộ test và cách tự viết test

## 11.1. Test C++ (43 test case, 17.037 phép kiểm tra)

| Chương trình | Test case |
|---|---|
| `test_phase1_graph` (11 case, 66 kiểm tra) | `auto_label_A_to_Z_then_AA`, `default_road_speeds_and_scale_match_spec`, `add_edge_uses_default_speed_or_keeps_positive_speed`, `add_edge_rejects_non_finite_speed`, `time_formula_three_road_types`, `invalid_graph_inputs_return_false`, `move_node_returns_false_and_keeps_old_position_when_invalid`, `remove_node_removes_all_incident_edges`, `stress_random_add_remove_keeps_invariants`, `weight_matrix_is_symmetric_and_uses_infinity_without_edge`, `removing_nodes_keeps_old_ids_and_new_ids_do_not_shift` |
| `test_phase3_paths_stations` (9 case, 16.844 kiểm tra) | `dijkstra_prefers_highway_over_local`, `dijkstra_returns_false_for_missing_source`, `k_center_exact_minimax_line_graph`, `k_center_exact_tie_break_prefers_smallest_node_ids`, `k_center_exact_matches_bruteforce_objective`, `place_stations_exact_returns_false_for_invalid_k`, `place_stations_exact_rejects_disconnected_graph`, `stress_all_pairs_dijkstra_matrix_is_symmetric`, `dijkstra_works_with_deleted_node_id_holes` |
| `test_phase4_dispatch` (5 case, 34 kiểm tra) | `greedy_single_shot_assigns_nearest_pairs_within_fleet_limit`, `commit_dispatch_updates_fleet_and_repeat_returns_false`, `new_accident_can_be_planned_after_batch_commit`, `validate_accidents_rejects_duplicates_and_bad_patients`, `resolved_accident_is_ignored_by_plan` |
| `test_core_api` (18 case, 93 kiểm tra) | nạp đồ thị giữ ID dữ liệu (kể cả ID không liên tục), `shortestPath` trả ID cạnh dữ liệu và `reachable:false`, ma trận phút đối xứng có `null`, `placeStationsExact`, Greedy (`routes`, `stationUpdates`, `shortage`, giới hạn theo đội xe, giữ `assignedCount` cũ), từ chối payload sai, `reset`, `backend` |

## 11.2. Test Node.js (9 file)

| File | Kiểm tra |
|---|---|
| `test_planar_insert.mjs` | Giao chữ X, chữ T, chồng lấn trên `DoThiPhang` |
| `test_hcmue_dataset.mjs` | Dataset HCMUE: số đỉnh/cạnh, liên thông, metadata, `geometry` |
| `test_random_accidents.mjs` | Random tai nạn trên cạnh, tuyến tới đỉnh ảo (WASM thật) |
| `test_randomize_accidents_race.mjs` | Hai lần Random chồng nhau: lần cũ tự hủy |
| `test_demo_accident_lock.mjs` | Không sửa tai nạn khi Demo đang chạy |
| `test_vehicle_return.mjs` | Cứu được ghi nhận khi tới hiện trường, xe sẵn sàng khi về trạm, không cộng hai lần |
| `test_sample_canvas_dark_theme.mjs` | Renderer bản đồ mẫu ở theme tối (Canvas giả lập) |
| `test_theme_startup.mjs` | Theme lúc khởi động |
| `test_ui_features.mjs` | Một số tính năng giao diện |

> **Giới hạn của bộ test:** không test nào **click chuột thật** lên Canvas qua `main.js`. Đó là lý do các lỗi ở Chương 12 lọt qua dù 100% test đạt. Bài học: cần thêm ít nhất một test "end-to-end" (ví dụ dùng Playwright để click công cụ Tai nạn rồi kiểm tra `danhSachTaiNan.length`).

## 11.3. Tự viết một test C++ mới

```cpp
// tests/test_cua_toi.cpp
#include "test_framework.hpp"
#include "graph_test_helpers.hpp"
#include "ambulance/shortest_path.hpp"
using namespace std;

TEST_CASE(duong_di_tu_dinh_den_chinh_no_bang_0) {
    DoThi doThi;
    const int a = taoDinhKiemThu(doThi, 0.0, 0.0);
    taoDinhKiemThu(doThi, 60.0, 0.0);
    KetQuaDuongDi duongDi;
    CHECK(timDuongDiNganNhatTrenDoThi(doThi, a, a, duongDi));
    CHECK(duongDi.coDuongDi);
    CHECK_NEAR(duongDi.thoiGianPhut, 0.0, 1e-12);
    CHECK(duongDi.danhSachDinh.size() == 1);
    CHECK(duongDi.danhSachCanh.empty());
}

TEST_MAIN("Test cua toi")
```

Thêm `test_cua_toi` vào danh sách `AMB_TESTS` trong `CMakeLists.txt`, rồi chạy `cmake --build build && ctest --test-dir build`.

## 11.4. Kiểm thử tay

| Nhóm | Thao tác | Kỳ vọng |
|---|---|---|
| Đồ thị (bản đồ mẫu) | Thêm 2 đỉnh, nối đường, vẽ đường thứ hai cắt đường thứ nhất | Xuất hiện đỉnh `I1` + vòng sáng vàng |
| Dijkstra | Xuất kích tới một tai nạn; so tuyến vẽ với kết quả CLI trên cùng dữ liệu | Cùng danh sách cạnh |
| K-Center | Nhập k = 1, 2, 3 trên HCMUE | Trạm và "thời gian xa nhất" khớp bảng mục 2.4.5 |
| Điều phối | 2 trạm × 2 xe, tạo 4 người | Không cho tạo người thứ 5; 4 xe xuất kích |
| Vòng đời xe | Quan sát một xe | "Đã cứu" tăng khi **tới** hiện trường; xe "Sẵn sàng" khi **về** trạm |
| HCMUE chỉ đọc | Chọn công cụ thêm đỉnh/nối/xóa | Bị từ chối; đặt trạm và tai nạn vẫn được |

# 12. Lỗi phát hiện khi rà soát source FINAL (và cách sửa)

Các lỗi dưới đây **không** làm test thất bại, nhưng ảnh hưởng trực tiếp tới **buổi demo**. Tất cả đã được kiểm chứng trên Web thật (Chrome headless + WASM thật trong repo). Nguyên nhân chung: commit `6bf3949 "tên biến Tiếng Việt"` đổi tên ở **một phía** mà không đổi ở phía còn lại.

**Tóm tắt:**

| # | Mức độ | Ảnh hưởng khi demo | Sửa |
|--|-----------|----------------------------------------------|------------------------------|
| 1 | **Nghiêm trọng** | Click bản đồ bằng công cụ không có tác dụng | `st.tool` → `st.congCu` |
| 2 | **Nghiêm trọng** | Click chọn cạnh ném lỗi JS; xóa đỉnh lỗi | `cacCanhLienKe` → `danhSachCanhLienKe` |
| 3 | Trung bình | Gõ chữ trong ô nhập kích hoạt phím tắt | `tenThe` → `tagName` |
| 4 | Trung bình | Chọn loại đường không có tác dụng | `st.roadType` → `st.loaiDuong`, `nguCanhDuong` → `ctxRoad` |
| 5 | Nhẹ | Vùng phục vụ của trạm không được vẽ | `.assignment` → `.phanCongTheoDinh` |
| 6 | Tài liệu | Link/comment trỏ tới file và tham số không tồn tại | sửa `README.md`, comment CLI |
| 7 | Lưu ý | Không có nút cho công cụ Dijkstra A→B | thêm nút (tùy chọn) |

**Lỗi 1: công cụ đọc `st.tool` nhưng state đã đổi thành `congCu` (nghiêm trọng).**
Vị trí: `main.js` (7 chỗ trong `xuLyClickKhungVe`: dòng 431, 440, 457, 474, 511, 545, 581) và `toolbar.js` (dòng 109, 610). `state.js` khai báo `this.congCu = 'select'`, còn `st.tool` luôn là `undefined`. Hệ quả: click bản đồ với công cụ Thêm điểm, Nối đường, Xóa, Trạm hay Tai nạn **không làm gì**. Kiểm chứng: chọn công cụ Tai nạn, click một đỉnh HCMUE, số tai nạn trước/sau là **0 → 0**. Các nút trên panel (K-Center, Random, Xuất kích) vẫn chạy, vì chúng gọi thẳng hàm của state.

**Lỗi 2: gọi `cacCanhLienKe()` không tồn tại (nghiêm trọng).**
Vị trí: `planar_insert.js:369` (trong `layDanhSachMaCanhTheoTuyen`) và `state.js:560` (trong `xoaDinhTheoMa`). Tên đúng là `danhSachCanhLienKe`. Khi **click chọn một cạnh** (kể cả trên HCMUE), `toolbar.js` gọi `layDanhSachMaCanhTheoTuyen()` và ném lỗi; Console hiện `this.cacCanhLienKe is not a function`. Xóa đỉnh trên bản đồ mẫu cũng lỗi tương tự.

**Lỗi 3: `phanTu.tenThe` (trung bình).**
Vị trí: `main.js:665`, trong `laONhapLieu()`. Thuộc tính DOM thật là `tagName`, nên hàm luôn trả `false`. Khi **gõ chữ trong ô nhập** (tên đường...), các phím V/N/S/A/E/X/F vẫn đổi công cụ, và Backspace có thể xóa đỉnh đang chọn.

**Lỗi 4: `st.roadType` và `dataset.nguCanhDuong` (trung bình).**
Vị trí: `toolbar.js` (dòng 115, 186–187, 220) và `panels.js:98`. State dùng `loaiDuong`, nên **chọn loại đường không có tác dụng** (đường mới luôn là cao tốc, giá trị mặc định). Ngoài ra, thuộc tính HTML là `data-ctx-road`, nên dataset tương ứng là `ctxRoad`, không phải `nguCanhDuong`.

**Lỗi 5: `ketQuaDatTram.assignment` (nhẹ).**
Vị trí: `renderer.js:263`. Adapter trả về `phanCongTheoDinh`, nên `veVungVoronoi()` luôn thoát sớm và **vùng phục vụ của trạm không bao giờ được vẽ**.

**Lỗi 6: tài liệu lệch.** `README.md` liên kết tới `docs/THAY_DOI_KIEN_TRUC_SAU_DON_GIAN_HOA.md` (không có trong repo). Comment đầu `ambulance_cli.cpp` ghi `--duongDi` và `hcmue_schematic_10nodes.json`, trong khi tham số thật là `--path` và file dữ liệu hiện tại là `hcmue_schematic_connected_network.json`.

**Lưu ý 7:** `main.js` có nhánh công cụ `shortest_path` (chọn A rồi B để chạy Dijkstra), nhưng `index.html` không có nút `data-tool="shortest_path"` và không có phím tắt, nên trên UI không chọn được công cụ này.

**Bản vá** cho lỗi 1–5 (18 dòng, 6 file) đi kèm tài liệu này: `SUA_LOI_DOI_TEN_UI.patch`. Áp dụng:

```bash
cd <thư mục dự án>
git apply --check SUA_LOI_DOI_TEN_UI.patch   # thử trước, không đổi gì
git apply SUA_LOI_DOI_TEN_UI.patch
for f in tests/*.mjs; do node "$f" || exit 1; done   # 9/9 vẫn phải PASS
```

Sau khi vá, đã kiểm chứng lại: 9/9 test Node đạt; trên Web thật, click công cụ Tai nạn tạo được tai nạn (0 → 1); chọn cạnh không còn lỗi Console.

**Cách tự dò lỗi đổi tên lần sau.** Liệt kê mọi thuộc tính mà `TrangThaiUngDung` khai báo (`this.x =`), rồi tìm mọi chỗ file khác đọc `st.x` / `trangThai.x` với `x` không nằm trong danh sách đó. Lỗi 1 và 4 được tìm ra đúng bằng cách này. Với thuộc tính DOM (`tagName`, `dataset.*`), **tuyệt đối không Việt hóa**.

# 13. Lỗi thường gặp khi tự gõ lại và cách sửa

| Hiện tượng | Nguyên nhân thường gặp | Cách sửa |
|---|---|---|
| `ambulance/graph.hpp: No such file` | Build sai thư mục / thiếu `target_include_directories` | `cd` về thư mục có `CMakeLists.txt`; kiểm tra include path |
| `Could not find nlohmann_json` | Chưa cài thư viện | Mục 4.3 |
| `undefined reference to ...` | Khai báo trong `.hpp` nhưng chưa định nghĩa trong `.cpp`, hoặc chưa thêm `.cpp` vào CMake | So chữ ký hàm; thêm file vào `add_library` |
| Lỗi do `-Werror` (`unused parameter`, `shadow`...) | Biến/tham số chưa dùng, tên biến cục bộ trùng tên thành viên | Xóa hoặc đổi tên; **không** tắt `-Werror` |
| `default argument given for parameter` | Ghi tham số mặc định ở cả `.hpp` lẫn `.cpp` | Chỉ ghi ở `.hpp` |
| Dijkstra trả "không có đường" sai | Chỉ ghi một ô ma trận; đỉnh/cạnh bị đánh dấu xóa; hai đường cắt nhau nhưng không có đỉnh chung | Kiểm tra `kiemTraBatBien()`; xem lại mục 3.2 |
| Đọc ngoài mảng khi có đỉnh bị xóa | Cấp phát theo `soLuongDinh()` | Dùng `soChiSoDinh()` |
| K-Center trả `false` | $k \notin [1, n]$; đồ thị không liên thông | Kiểm tra $k$; thêm cạnh nối |
| Greedy `thieuXe = true` | Không đủ xe rảnh; trạm không có đường tới tai nạn | Xem `warnings` trong JSON |
| JS nhận `ok:false` | Payload sai; ID không khớp | Đọc trường `error` (ví dụ `runGreedyDispatch/accidents[0]/node-reference`) |
| Trang trắng | Mở bằng `file://`; sai đường dẫn WASM/JSON | Dùng `python3 -m http.server`; xem tab Console/Network |
| `Module WASM thiếu lớp CoreApi` | WASM cũ, hoặc build không có `-lembind` | Build lại theo Chương 9 |
| Sửa C++ mà Web không đổi | Chưa build lại WASM | Chương 9.4 |
| Click công cụ không có tác dụng | Lỗi 1 ở Chương 12 | Áp bản vá |
| Xe tới nơi nhưng không về | Tuyến không có `legs`/`geometry` | Kiểm tra `taoDuongDiDeVe`, `daoNguocLoTrinh` |
| Git mất lịch sử sau khi chép ZIP | Xóa nhầm `.git` | Sao lưu thư mục rồi `git init`, `git remote add`, `git fetch`, `git reset --soft origin/main` |

# 14. Giả định và giới hạn phải trình bày trung thực

1. **Đường hai chiều, rẽ tự do** tại mọi giao lộ đã mô hình hóa. Đây là giả định mô hình, không phải mô tả giao thông thật quanh HCMUE.
2. **Sơ đồ giản lược** 26 đỉnh/31 cạnh, nguồn OSM (ODbL). Nhà trên bản đồ là hình minh họa, không phải dữ liệu GIS.
3. **Dijkstra chỉ đúng với trọng số không âm.** Thời gian luôn dương, nên điều kiện thỏa.
4. **Ma trận mọi cặp = Dijkstra × n**, không phải Floyd–Warshall.
5. **K-Center Exact** chỉ khả thi với mạng nhỏ: $C(26,10) \approx 5{,}3$ triệu tổ hợp; bài toán tổng quát NP-khó.
6. **Greedy Dispatch là heuristic**, không bảo đảm tối ưu tổng thời gian hay thời gian lớn nhất (phản ví dụ 2.5.4).
7. **Một lượt, mỗi xe một bệnh nhân**; tổng bệnh nhân ≤ tổng số xe; không có đợt hai tự động.
8. **Thời gian là ước tính** từ tốc độ danh định 30/50/80 km/h; không có đèn đỏ, tắc đường, hay thời gian sơ cứu thật. 0,35 phút tại hiện trường chỉ để hoạt ảnh dễ nhìn.
9. **WASM** trong repo tương thích hợp đồng JSON hiện tại, nhưng chưa được build lại trong môi trường kiểm tra.
10. **Các lỗi UI ở Chương 12** cần được vá trước khi demo các thao tác click.

# 15. Câu hỏi vấn đáp và gợi ý trả lời

1. **Đồ án giải quyết bài toán gì?** Mô hình mạng đường quanh HCMUE thành đơn đồ thị vô hướng có trọng số thời gian; đặt $k$ trạm bằng K-Center Exact (minimax); tìm đường bằng Dijkstra; phân xe bằng Greedy một lượt; mô phỏng xe đi và về.
2. **Đỉnh, cạnh, trọng số là gì?** Đỉnh: giao lộ hoặc điểm mốc. Cạnh: đoạn đường hai chiều giữa hai đỉnh. Trọng số: thời gian đi (phút) $= L/v \times 60$.
3. **Vì sao trọng số là thời gian, không phải km?** Cấp cứu cần đến **nhanh nhất**. Ví dụ test: 3 km đường nhánh mất 6 phút, còn 6,4 km cao tốc chỉ mất 4,8 phút.
4. **Vì sao đồ thị vô hướng?** Giả định mọi tuyến đi được hai chiều. Nhờ đó $d$ đối xứng, có thể đảo tuyến khi xe về.
5. **Biểu diễn đồ thị trong C++?** Ma trận trọng số đối xứng $N \times N$, chéo = 0, không có cạnh = `1e15`. ID ổn định nhờ đánh dấu xóa.
6. **Vì sao JS lại dùng danh sách kề?** Để chỉnh sửa bản đồ (chia cạnh, gộp giao điểm) hiệu quả. Thuật toán chính không chạy ở JS.
7. **Dijkstra chạy thế nào trong source?** Như mã giả 2.3.3; nêu ví dụ tay 2.3.6.
8. **Độ phức tạp?** $O(V^2)$ thời gian, $O(V)$ bộ nhớ; ma trận mọi cặp $O(V^3)$.
9. **Vì sao Dijkstra cần trọng số không âm?** Chứng minh dựa vào việc đỉnh được chốt không thể được cải thiện qua đường dài hơn; trọng số âm phá vỡ điều này (phản ví dụ mục 2.3.4).
10. **`dinhCha` lưu gì?** Đỉnh đứng ngay trước $v$ trên đường ngắn nhất, tức biểu diễn cây đường đi ngắn nhất (ĐN 9).
11. **Khi bằng nhau, Dijkstra chọn đỉnh nào?** Đỉnh có ID nhỏ nhất (so sánh chặt `<`).
12. **Tâm và bán kính đồ thị là gì? Liên quan gì đến đồ án?** ĐN 13; K-Center với $k = 1$ chính là tìm tâm. Tâm HCMUE là J11, bán kính 1,33 phút.
13. **K-Center tối ưu điều gì?** $\min_{|S|=k}\max_v\min_{s\in S} d(s,v)$: người ở xa trạm nhất được phục vụ nhanh nhất có thể.
14. **Vì sao gọi là Exact? Hạn chế?** Vét cạn đủ $C(n,k)$ tổ hợp nên tối ưu; chi phí tăng tổ hợp, bài toán NP-khó.
15. **Khi nhiều phương án hòa nhau?** Giữ phương án đầu tiên theo thứ tự từ điển (ví dụ demo: {A,F} thắng {B,E}, {C,D}).
16. **Greedy Dispatch hoạt động thế nào?** Sắp cặp (trạm, tai nạn) theo thời gian, giao $\min(\text{xe còn}, \text{người chờ})$.
17. **Greedy có tối ưu không?** Không; nêu phản ví dụ 2.5.4. Tối ưu thật cần Hungarian/min-cost flow (không cài).
18. **Vì sao mỗi xe chỉ chở 1 người, và giới hạn số người?** Mô hình một lượt: tổng người ≤ tổng xe để không ai phải chờ đợt sau.
19. **Khi nào tính là "đã cứu"? Khi nào xe sẵn sàng lại?** Đã cứu khi xe **tới** hiện trường; sẵn sàng khi xe **về** trạm gốc. Hai thời điểm tách riêng, có cờ chống cộng hai lần.
20. **Tai nạn giữa đường xử lý thế nào?** Chia cạnh trên bản sao đồ thị (phép chia cạnh), tạo đỉnh ảo `ACC-*`; trọng số chia theo tỉ lệ nên khoảng cách cũ không đổi.
21. **Vì sao polyline cắt nhau không tạo giao lộ?** Kết nối chỉ đến từ đầu mút cạnh; muốn rẽ phải có đỉnh chung.
22. **Chèn đường phẳng làm gì?** Dò giao điểm bằng tích có hướng, gộp điểm trong 12 px, tách cạnh, nối chuỗi. Kết quả giữ bản đồ là phép nhúng phẳng.
23. **Tích vô hướng và tích có hướng dùng ở đâu?** Tích vô hướng: hình chiếu, điểm gần nhất trên đoạn, độ thẳng hàng. Tích có hướng: phía trái/phải, khoảng cách có dấu, giao đoạn, diện tích Shoelace.
24. **Công thức Euler áp dụng thế nào?** HCMUE liên thông, phẳng: $26 - 31 + F = 2$ nên $F = 7$ (6 ô phố + miền ngoài).
25. **Vai trò `CoreApi`?** Mặt tiền duy nhất: nhận/trả JSON, kiểm tra dữ liệu, đổi ID dữ liệu ↔ ID nội bộ, gọi thuật toán.
26. **Vai trò adapter WASM?** Nạp module một lần, đồng bộ đồ thị bằng chữ ký, gọi API, đổi ID cạnh thành polyline để vẽ.
27. **Vì sao không có fallback JS?** Để chỉ có một nguồn tính toán; native CLI và Web luôn ra cùng kết quả.
28. **Test chứng minh được gì?** 43 case / 17.037 kiểm tra C++ cho lõi; 9 test Node cho adapter/state/hoạt ảnh. Không chứng minh UI click, nên mới lọt lỗi Chương 12.
29. **Nếu mạng có 1.000 đỉnh?** Ma trận $10^6$ ô vẫn được, nhưng K-Center Exact không khả thi; cần heuristic (ví dụ Gonzalez, xấp xỉ 2) và Dijkstra dùng heap.
30. **Muốn tối ưu hơn thì mở rộng gì?** Hungarian cho phân công, nhiều lượt điều phối, đường một chiều (đồ thị có hướng), thời gian theo giờ cao điểm.

# Phụ lục A. Chạy trên Windows

| Việc | Ubuntu | Windows |
|---|---|---|
| Biên dịch | `cmake -S . -B build` | thêm `-G "MinGW Makefiles"` hoặc dùng Visual Studio |
| Cờ cảnh báo | `-Wall -Wextra -Wpedantic -Wshadow -Werror` | MSVC: `/W4 /WX /utf-8 /permissive-` (CMake tự chọn) |
| Chạy CLI | `./build/ambulance_cli` | `build\ambulance_cli.exe` (MSVC: `build\Debug\ambulance_cli.exe`) |
| nlohmann/json | `apt install nlohmann-json3-dev` | `vcpkg install nlohmann-json`, rồi truyền toolchain vcpkg cho CMake |
| Emscripten | `source ~/emsdk/emsdk_env.sh` | `emsdk_env.bat` (CMD) / `emsdk_env.ps1` (PowerShell) |
| Web server | `python3 -m http.server 8080 --directory web` | `python -m http.server 8080 --directory web` hoặc `powershell -ExecutionPolicy Bypass -File .\serve_web.ps1` |

Lỗi hay gặp trên Windows: tiếng Việt lỗi trong terminal thì chạy `chcp 65001`; `/W4` của MSVC bắt thêm một số cảnh báo mà g++ không bắt, hãy sửa theo thông báo chứ đừng tắt `/WX`; `serve_web.ps1` bị chặn thì dùng đúng lệnh có `-ExecutionPolicy Bypass`.

# Phụ lục B. Bảng đổi tên: hướng dẫn v2.9 cũ → source FINAL

| Tên cũ (trong hướng dẫn v2.9) | Tên thật trong source FINAL |
|---|---|
| `initAmbulanceCore()` | `khoiTaoLoiCuuThuong()` |
| `isCoreReady()` | `loiDaSanSang()` |
| `ensureGraphLoaded()` | `damBaoDoThiDaNap()` |
| `buildRenderablePath()` / `taoDuongDiDeVe` | `taoDuongDiDeVe()` |
| `shortestPath()` (adapter) | `timDuongDiNganNhat()` |
| `distanceMatrix()` (adapter) | `lapMaTranKhoangCach()` |
| `placeStationsExact()` (adapter) | `datTramChinhXac()` |
| `runGreedyDispatch()` (adapter) | `chayDieuPhoiThamLam()` |
| `edgeGeometry` / `layHinhHocCanh` | `layHinhHocCanh()` |
| `cumulativeMin`, `fromPos`, `toPos` | `tongThoiGianPhutTichLuy`, `toaDoDau`, `toaDoCuoi` |
| `IDLE`, `EN_ROUTE`, `ON_SCENE`, `RETURNING` | `sanSang`, `dangDenHienTruong`, `taiHienTruong`, `dangQuayVe` |
| `tickSingleShotFrame()` | `capNhatKhungMoPhongMotLuot()` |
| `reverseRoute()` | `daoNguocLoTrinh()` |
| `applyDispatchPlan()` | `apDungKeHoachDieuPhoi()` |
| `buildFleetFromStations()` | `taoDoiXeTuDanhSachTram()` |
| `sampleRoutePosition()` | `layViTriXeTrenLoTrinh()` |
| `createIncident()`, `syncIncidentMetrics()` | `taoTaiNan()`, `dongBoThongSoTaiNan()` |
| `tramGoc`, `stage`, `activeRoute`, `routeElapsedMin` | `maTramGoc`, `giaiDoan`, `loTrinhDangChay`, `thoiGianDaDiPhut` |
| `remainingPatients`, `waitingPatients` (JS) | `soBenhNhanConLai`, `soBenhNhanDangCho` |
| `getPatientLimit()` | `layGioiHanBenhNhan()` |
| `startSimulation()` | `batDauMoPhongDieuPhoi()` |
| `resetSimulation()` | `datLaiMoPhong()` |
| `getDispatchGraph()` | `layDoThiDieuPhoi()` |
| `refreshReachability()` | `capNhatKhaNangKetNoi()` |
| `queryShortestPath()` | `truyVanDuongDiNganNhat()` |
| `loadRoadNetworkScenario()` | `napKichBanMangDuong()` |
| `pushUndo()`, `undo()` | `luuLichSuHoanTac()`, `hoanTac()` |
| `createAccidentAtNode/OnEdge()` | `datTaiNan()`, `themTaiNanTrenCanh()` |
| `randomizeAccidents()` | `taoTaiNanNgauNhien()` |
| `findNodeNear()` | `timDinhGan()` |
| `tachCanhTaiDinhFraction()` / `splitEdgeAtFraction` | `tachCanhTheoTiLe()` |
| `closestPointOnPolyline()`, `pointAtPolylineFraction()` | `diemGanNhatTrenDuongGhep()`, `diemTaiTiLeDuongGhep()` |
| `getRoadSpec()` | `layThongSoLoaiDuong()` |
| `insertRoadPlanar()` / `chenDuongPhang` | `chenDuongPhang()` |
| `previewRoadPlanar()` | `xemTruocChenDuongPhang()` |
| `AddRoadResult{createdEdges, createdNodes, mergedNodes, removedEdges, highlightPoints}` | `{cacCanhDaTao, cacDinhDaTao, cacDinhDaGop, cacCanhDaXoa, cacDiemNoiBat}` |
| `serialize()`, `restore()` | `dongGoiDuLieu()`, `khoiPhucDuLieu()` |
| `nodes`, `edges`, `adj` (DoThiPhang) | `cacDinh`, `cacCanh`, `danhSachKe` |
| `typeName`, `name` (cạnh JS) | `tenLoaiDuong`, `tenDuong` |
| `Camera`, `Renderer`, `Panels` | `GocNhin`, `CanvasRenderer`, `BangDieuKhien` |
| `sim`, `fleet`, `stations`, `accidents`, `tool`, `roadType` | `moPhong`, `doiXe`, `danhSachTram`, `danhSachTaiNan`, `congCu`, `loaiDuong` |
| C++ `layDanhSachCanhLienKe()`, `Canh::layDinhConLai()` | **Không còn** (dùng ma trận + `layTrongSo()`) |
| C++ `danhSachKe_`, `map<int, Dinh>` | `maTranTrongSo_`, `vector<Dinh>` |
| C++ `KeHoachDieuPhoi::totalTimeMin` | `tongThoiGianPhut` |
| JSON `maDinhTramId`, `thieuXe`, `tongSoBenhNhan`, `canhBao` | `stationNodeId`, `shortage`, `totalVictims`, `warnings` |

# Phụ lục C. Checklist trước khi nộp và kịch bản demo

## C.1. Mã nguồn

- [ ] Áp bản vá `SUA_LOI_DOI_TEN_UI.patch` (hoặc tự sửa theo Chương 12).
- [ ] CMake build sạch với `-Werror`; `ctest` 4/4; `make test` PASS.
- [ ] `for f in tests/*.mjs; do node "$f" || exit 1; done` → 9/9.
- [ ] Mở Web, Console không có lỗi đỏ; **bấm thử từng công cụ** trên bản đồ mẫu và HCMUE.
- [ ] Nếu có sửa C++: build lại WASM bằng Emscripten, chạy lại test Node.
- [ ] `git diff --check` sạch; không commit `build/`, `build-make/`, `build-wasm/`.
- [ ] Sửa link hỏng trong `README.md` và comment đầu `ambulance_cli.cpp`.

## C.2. Thuật toán (tự kiểm tra bằng cách giải thích to thành tiếng)

- [ ] Định nghĩa đơn đồ thị vô hướng, bậc + bổ đề bắt tay (HCMUE: 62 = 2 × 31), liên thông, ma trận trọng số.
- [ ] Dijkstra: mã giả, nới lỏng, chứng minh ý tưởng, $O(V^2)$, ví dụ tay 2.3.6.
- [ ] Tâm/bán kính đồ thị; K-Center minimax; vét cạn $C(n,k)$; bảng 15 tổ hợp ví dụ.
- [ ] Greedy và phản ví dụ; vì sao chạy Dijkstra từ hiện trường.
- [ ] Tích vô hướng, tích có hướng, giao đoạn thẳng, công thức Euler cho đồ thị phẳng.

## C.3. Kịch bản demo 5 phút

1. **Mở Web** (đã vá lỗi): giới thiệu HCMUE (10 mốc + 16 giao lộ, 31 tuyến hai chiều), dòng ghi nguồn OSM.
2. **Đặt trạm:** chọn $k = 2$ rồi bấm K-Center. Giải thích minimax, "thời gian xa nhất 0,97 phút". Thử $k = 1$ để chỉ ra **tâm đồ thị** (J11, 1,33 phút).
3. **Tạo tai nạn:** click một đỉnh và một điểm giữa đường (giải thích đỉnh ảo `ACC-*`). Thử vượt giới hạn số xe để thấy bị chặn.
4. **Xuất kích:** đọc nhật ký từng xe (trạm → tuyến → km → phút); giải thích Greedy và Dijkstra từ hiện trường.
5. **Theo dõi xe:** "đã cứu" tăng khi xe tới nơi; xe sẵn sàng khi về trạm gốc.
6. **Bản đồ mẫu:** vẽ một đường cắt ngang để thấy giao lộ `I1` tự sinh (chèn đường phẳng).
7. **Nêu giới hạn:** Greedy là heuristic, một lượt, mỗi xe một người, đường hai chiều, không có ùn tắc.

## C.4. Câu kết khi bảo vệ

> Nhóm em mô hình hóa mạng đường quanh HCMUE thành một đơn đồ thị vô hướng, phẳng, liên thông, có trọng số là thời gian di chuyển. Lõi C++ dùng Dijkstra trên ma trận trọng số để tìm đường nhanh nhất, K-Center Exact theo tiêu chí minimax để đặt trạm, và Greedy Dispatch để phân công xe trong một lượt mô phỏng. Phần Web chỉ trình bày: nó gọi lõi C++ qua WebAssembly, tạo đỉnh ảo cho tai nạn giữa đường bằng phép chia cạnh, và mô phỏng xe đi đến hiện trường rồi quay về trạm gốc. Mô hình giả định đường hai chiều, rẽ tự do tại các nút giao và không có ùn tắc. Greedy là heuristic, không bảo đảm tối ưu toàn cục.

