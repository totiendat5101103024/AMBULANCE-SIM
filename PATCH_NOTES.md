# Patch: đơn giản hóa Graph và Dijkstra theo tài liệu môn học

Dựa trên source mới nhất do người dùng cung cấp. Đây là ZIP overlay, không phải toàn bộ dự án.

## Thay đổi chính

- `DoThi` chuyển từ `map`/`set` danh sách kề sang `vector<Dinh>`, `vector<Canh>` và ma trận trọng số `vector<vector<double>>`.
- Ma trận lưu thời gian trực tiếp bằng phút; ô không có cạnh dùng `THOI_GIAN_VO_CUNG`; đồ thị vô hướng nên ma trận đối xứng.
- ID nội bộ giữ ổn định: khi xóa đỉnh/cạnh chỉ đánh dấu `dangHoatDong = false`, không xóa vật lý phần tử vector.
- Dijkstra dùng `vector<double> dist`, `vector<int> dinhCha`, `vector<bool> daXet`, tìm đỉnh chưa xét nhỏ nhất bằng vòng lặp. Không dùng `priority_queue`, `queue` hoặc `stack`.
- `quanLyTram` lưu bằng `vector<Tram>`.
- Greedy sắp xếp các cặp trạm–tai nạn một lần và tạo lộ trình ngay trong lượt phân công; không còn ma trận phân công xe trung gian.
- K-Center Exact giữ cách duyệt tổ hợp bằng đệ quy.
- Các file C++ được trình bày theo phong cách `geometry.cpp`: dấu ngoặc rõ ràng, biến trung gian, câu lệnh tách bước, `return result` khi phù hợp; không dùng `static_cast`, `size_t` hoặc `auto` trong source C++ của dự án.
- `CoreApi` vẫn giữ `map` ở ranh giới JSON để chuyển ID đầu vào không liên tục sang ID nội bộ. JSON tiếp tục dùng `nlohmann::ordered_json` và giữ nguyên khóa công khai.
- JavaScript tiếp tục ghi nhận bệnh nhân đã cứu khi xe tới hiện trường; xe chỉ trở lại trạng thái sẵn sàng khi về trạm. Hành vi này đã có trong source mới nhất và được kiểm tra bằng `test_vehicle_return.mjs`.

## File trong overlay

- `README.md`
- `docs/HUONG_DAN_AMBULANCE_v2.9.md`
- `docs/THAY_DOI_KIEN_TRUC_SAU_DON_GIAN_HOA.md`
- `include/ambulance/dispatch.hpp`
- `include/ambulance/graph.hpp`
- `include/ambulance/shortest_path.hpp`
- `include/ambulance/stations.hpp`
- `src/core_api.cpp`
- `src/dispatch.cpp`
- `src/graph.cpp`
- `src/road_type.cpp`
- `src/shortest_path.cpp`
- `src/station_placement.cpp`
- `src/stations.cpp`
- `tests/test_phase1_graph.cpp`
- `tests/test_phase3_paths_stations.cpp`

## Kiểm tra đã thực hiện trong môi trường đóng gói

- Biên dịch các module C++ không phụ thuộc `nlohmann/json.hpp` với `-Wall -Wextra -Wpedantic -Wshadow -Werror`: PASS.
- Phase 1 Graph: 11/11 test case, 66 phép kiểm tra: PASS.
- Phase 3 Dijkstra/K-Center: 9/9 test case, 16.844 phép kiểm tra: PASS.
- Phase 4 Greedy: 5/5 test case, 34 phép kiểm tra: PASS.
- 9/9 bài test JavaScript: PASS.
- `git diff --check`: PASS.
- Rà soát `static_cast`, `size_t`, `auto` trong cây mã nguồn C++: không còn kết quả.

## Giới hạn xác minh

Môi trường đóng gói không có `nlohmann/json.hpp`, không có mạng để cài package. Vì vậy chưa thể chạy `test_core_api`, full Make/CMake build hoặc biên dịch lại WASM trong môi trường này. Trên Ubuntu của người dùng, cài `nlohmann-json3-dev` rồi chạy lại `make test` và CMake/CTest. Emscripten cần được cài để build WASM.

PDF hướng dẫn cũ không được tạo lại trong patch này; bản Markdown mới là tài liệu tham chiếu cập nhật.
