// Test Gate 5: hợp đồng JSON của CoreApi (facade dùng cho WASM).
#include <string>

#include "ambulance/core_api.hpp"
#include "test_framework.hpp"

using namespace std;



bool laThanhCong(const string& s) {
    const bool ketQua = s.rfind("{\"ok\":true", 0) == 0;
    return ketQua;
}

bool laLoi(const string& s) {
    const bool ketQua = s.rfind("{\"ok\":false", 0) == 0;
    return ketQua;
}

bool coKhoa(const string& s, const string& sub) {
    const bool ketQua = s.find(sub) != string::npos;
    return ketQua;
}

const char* kGraph = R"JSON({
  "nodes": [
    {"id": 0, "x": 0,   "y": 0,   "label": "A"},
    {"id": 1, "x": 100, "y": 0,   "label": "B"},
    {"id": 2, "x": 200, "y": 0,   "label": "C"},
    {"id": 3, "x": 0,   "y": 100, "label": "D"}
  ],
  "edges": [
    {"id": 10, "u": 0, "v": 1, "lengthKm": 1.0, "timeMin": 2.0, "roadType": "main"},
    {"id": 11, "u": 1, "v": 2, "lengthKm": 1.0, "timeMin": 2.0, "roadType": "main"},
    {"id": 12, "u": 0, "v": 3, "lengthKm": 1.0, "timeMin": 3.0, "roadType": "local"},
    {"id": 13, "u": 3, "v": 1, "lengthKm": 1.0, "timeMin": 3.0, "roadType": "local"}
  ]
})JSON";

CoreApi taoApi() {
    CoreApi api;
    const string loaded = api.napDoThi(kGraph);
    (void)loaded;
    return api;
}


TEST_CASE(load_graph_keeps_payload_ids) {
    CoreApi api;
    const string loaded = api.napDoThi(kGraph);
    CHECK(laThanhCong(loaded));
    CHECK(coKhoa(loaded, "\"nodeCount\":4"));
    CHECK(coKhoa(loaded, "\"edgeCount\":4"));
    CHECK(coKhoa(loaded, "\"nodeIds\":[0,1,2,3]"));
    CHECK(coKhoa(loaded, "\"edgeIds\":[10,11,12,13]"));

    const string info = api.thongTinDoThi();
    CHECK(laThanhCong(info));
    CHECK(coKhoa(info, "\"backend\":\"wasm-cpp\""));
}

TEST_CASE(shortest_path_returns_payload_edge_ids) {
    CoreApi api = taoApi();

    const string straight = api.timDuongDiNganNhat(0, 2);
    CHECK(laThanhCong(straight));
    CHECK(coKhoa(straight, "\"reachable\":true"));
    CHECK(coKhoa(straight, "\"timeMin\":4"));
    CHECK(coKhoa(straight, "\"nodes\":[0,1,2]"));
    CHECK(coKhoa(straight, "\"edges\":[10,11]"));

    // 0-1-2 (4 phút) rẻ hơn 0-3-1-2 (8 phút) nên phải chọn tuyến đầu.
    CHECK(!coKhoa(straight, "\"edges\":[12,13,11]"));
}

TEST_CASE(shortest_path_validates_ids_and_unreachable_result) {
    CoreApi api = taoApi();

    CHECK(laLoi(api.timDuongDiNganNhat(0, 999)));
    CHECK(laLoi(api.timDuongDiNganNhat(999, 0)));

    CoreApi empty;
    CHECK(laLoi(empty.timDuongDiNganNhat(0, 1)));
}

TEST_CASE(distance_matrix_is_minutes_and_symmetric) {
    CoreApi api = taoApi();
    const string maTran = api.maTranKhoangCach();
    CHECK(laThanhCong(maTran));
    CHECK(coKhoa(maTran, "\"unit\":\"min\""));
    CHECK(coKhoa(maTran, "\"nodeIds\":[0,1,2,3]"));
    CHECK(coKhoa(maTran, "[0.0,2.0,4.0,3.0]"));
    CHECK(coKhoa(maTran, "[2.0,0.0,2.0,3.0]"));
}

TEST_CASE(distance_matrix_writes_null_for_unreachable_pairs) {
    CoreApi api;
    const string loaded = api.napDoThi(R"JSON({
      "nodes": [
        {"id": 0, "x": 0,   "y": 0, "label": "A"},
        {"id": 1, "x": 10,  "y": 0, "label": "B"},
        {"id": 2, "x": 100, "y": 0, "label": "C"}
      ],
      "edges": [
        {"id": 10, "u": 0, "v": 1, "lengthKm": 1.0, "timeMin": 1.0, "roadType": "local"}
      ]
    })JSON");
    CHECK(laThanhCong(loaded));

    const string maTran = api.maTranKhoangCach();
    CHECK(laThanhCong(maTran));
    // 0 <-> 1 hữu hạn, 0 <-> 2 và 1 <-> 2 phải là null, không phải Infinity/NaN.
    CHECK(coKhoa(maTran, "[0.0,1.0,null]"));
    CHECK(coKhoa(maTran, "[1.0,0.0,null]"));
    CHECK(coKhoa(maTran, "[null,null,0.0]"));
    CHECK(!coKhoa(maTran, "Infinity"));
    CHECK(!coKhoa(maTran, "NaN"));

    const string duongDi = api.timDuongDiNganNhat(0, 2);
    CHECK(laThanhCong(duongDi));
    CHECK(coKhoa(duongDi, "\"reachable\":false"));
}

TEST_CASE(place_stations_exact_returns_k_and_assignments) {
    CoreApi api = taoApi();
    const string placed = api.datTramChinhXac(2);
    CHECK(laThanhCong(placed));
    CHECK(coKhoa(placed, "\"exact\":true"));
    CHECK(coKhoa(placed, "\"k\":2"));
    CHECK(coKhoa(placed, "\"stationNodeIds\":[1,3]"));
    CHECK(coKhoa(placed, "\"maxTimeMin\":2"));
    CHECK(coKhoa(placed, "\"assignments\":"));

    CHECK(laLoi(api.datTramChinhXac(0)));
    CHECK(laLoi(api.datTramChinhXac(99)));
}

TEST_CASE(greedy_dispatch_returns_routes_and_station_updates) {
    CoreApi api = taoApi();
    const string duLieuDauVao = R"JSON({
      "stations": [
        {"nodeId": 0, "capacity": 2, "available": 2},
        {"nodeId": 2, "capacity": 2, "available": 2}
      ],
      "accidents": [
        {"nodeId": 1, "totalPatients": 3}
      ]
    })JSON";

    const string result = api.chayDieuPhoiThamLam(duLieuDauVao);
    CHECK(laThanhCong(result));
    CHECK(coKhoa(result, "\"shortage\":false"));
    CHECK(coKhoa(result, "\"totalVictims\":3"));
    CHECK(coKhoa(result, "\"totalDispatched\":3"));
    CHECK(coKhoa(result, "\"stationNodeId\":0"));
    CHECK(coKhoa(result, "\"accidentNodeId\":1"));
    CHECK(coKhoa(result, "\"stationUpdates\":[{\"nodeId\":0,\"available\":0},{\"nodeId\":2,\"available\":1}]"));
    CHECK(coKhoa(result, "\"unserved\":0"));
}

TEST_CASE(greedy_dispatch_reports_shortage_without_algorithms_fallback) {
    CoreApi api = taoApi();
    const string duLieuDauVao = R"JSON({
      "stations": [{"nodeId": 0, "capacity": 2, "available": 1},
                   {"nodeId": 2, "capacity": 2, "available": 0}],
      "accidents": [{"nodeId": 1, "totalPatients": 4}]
    })JSON";

    const string result = api.chayDieuPhoiThamLam(duLieuDauVao);
    CHECK(laThanhCong(result));
    CHECK(coKhoa(result, "\"shortage\":true"));
    CHECK(coKhoa(result, "\"totalVictims\":4"));
    CHECK(coKhoa(result, "\"totalDispatched\":1"));
    CHECK(coKhoa(result, "\"unserved\":3"));
}

TEST_CASE(greedy_dispatch_limits_patients_by_total_station_fleet) {
    CoreApi api = taoApi();
    const string duLieuDauVao = R"JSON({
      "stations": [
        {"nodeId": 0, "capacity": 2},
        {"nodeId": 2, "capacity": 2}
      ],
      "accidents": [{"nodeId": 1, "totalPatients": 5}]
    })JSON";

    CHECK(laLoi(api.chayDieuPhoiThamLam(duLieuDauVao)));
}

TEST_CASE(greedy_dispatch_allows_six_patients_with_six_vehicles) {
    CoreApi api = taoApi();
    const string duLieuDauVao = R"JSON({
      "stations": [
        {"nodeId": 0, "capacity": 2},
        {"nodeId": 2, "capacity": 2},
        {"nodeId": 3, "capacity": 2}
      ],
      "accidents": [{"nodeId": 1, "totalPatients": 6}]
    })JSON";

    const string result = api.chayDieuPhoiThamLam(duLieuDauVao);
    CHECK(laThanhCong(result));
    CHECK(coKhoa(result, "\"totalVictims\":6"));
    CHECK(coKhoa(result, "\"totalDispatched\":6"));
    CHECK(coKhoa(result, "\"unserved\":0"));
}

TEST_CASE(greedy_dispatch_limits_all_active_incidents_by_total_fleet) {
    CoreApi api = taoApi();
    const string duLieuDauVao = R"JSON({
      "stations": [
        {"nodeId": 0, "capacity": 2},
        {"nodeId": 2, "capacity": 2}
      ],
      "accidents": [
        {"nodeId": 1, "totalPatients": 3},
        {"nodeId": 3, "totalPatients": 2}
      ]
    })JSON";

    CHECK(laLoi(api.chayDieuPhoiThamLam(duLieuDauVao)));
}

TEST_CASE(greedy_dispatch_counts_assigned_patients_toward_batch_limit) {
    CoreApi api = taoApi();
    const string duLieuDauVao = R"JSON({
      "stations": [
        {"nodeId": 0, "capacity": 2},
        {"nodeId": 2, "capacity": 2}
      ],
      "accidents": [
        {"nodeId": 1, "totalPatients": 2, "assignedCount": 1},
        {"nodeId": 3, "totalPatients": 3}
      ]
    })JSON";

    CHECK(laLoi(api.chayDieuPhoiThamLam(duLieuDauVao)));
}

TEST_CASE(greedy_dispatch_validates_payload) {
    CoreApi api = taoApi();

    CHECK(laLoi(api.chayDieuPhoiThamLam("{}")));
    CHECK(laLoi(api.chayDieuPhoiThamLam("not json")));
    CHECK(laLoi(api.chayDieuPhoiThamLam(R"({"stations":[],"accidents":[]})")));
    CHECK(laLoi(api.chayDieuPhoiThamLam(
        R"({"stations":[],"accidents":[{"nodeId":999,"totalPatients":1}]})")));
    CHECK(laLoi(api.chayDieuPhoiThamLam(
        R"({"stations":[],"accidents":[{"nodeId":1,"totalPatients":0}]})")));
    CHECK(laLoi(api.chayDieuPhoiThamLam(
        R"({"stations":[],"accidents":[{"nodeId":1,"totalPatients":1},{"nodeId":1,"totalPatients":1}]})")));
    CHECK(laLoi(api.chayDieuPhoiThamLam(
        R"({"stations":[{"nodeId":0,"capacity":9}],"accidents":[{"nodeId":1,"totalPatients":1}]})")));
}

TEST_CASE(load_graph_rejects_invalid_payloads) {
    CoreApi api;
    CHECK(laLoi(api.napDoThi("{")));
    CHECK(laLoi(api.napDoThi("[]")));
    CHECK(laLoi(api.napDoThi(R"({"nodes":[]})")));
    CHECK(laLoi(api.napDoThi(R"({"nodes":[{"id":0,"x":0}],"edges":[]})")));
    CHECK(laLoi(api.napDoThi(
        R"({"nodes":[{"id":0,"x":0,"y":0},{"id":0,"x":1,"y":1}],"edges":[]})")));
    CHECK(laLoi(api.napDoThi(
        R"({"nodes":[{"id":0,"x":0,"y":0}],"edges":[{"id":1,"u":0,"v":9,"lengthKm":1,"timeMin":1}]})")));
    CHECK(laLoi(api.napDoThi(
        R"({"nodes":[{"id":0,"x":0,"y":0},{"id":1,"x":1,"y":0}],"edges":[{"id":1,"u":0,"v":1,"lengthKm":1,"timeMin":0}]})")));
    CHECK(laLoi(api.napDoThi(
        R"({"nodes":[{"id":0,"x":0,"y":0},{"id":1,"x":1,"y":0}],"edges":[{"id":1,"u":0,"v":1,"lengthKm":-1,"timeMin":1}]})")));
    CHECK(laLoi(api.napDoThi(
        R"({"nodes":[{"id":0,"x":0,"y":0},{"id":1,"x":1,"y":0}],"edges":[{"id":1,"u":0,"v":1,"lengthKm":1,"timeMin":1},{"id":1,"u":0,"v":1,"lengthKm":1,"timeMin":1}]})")));
    CHECK(laLoi(api.napDoThi(
        R"({"nodes":[{"id":0,"x":0,"y":0},{"id":1,"x":1,"y":0}],"edges":[{"id":1,"u":0,"v":1,"lengthKm":1,"timeMin":1e999}]})")));
    CHECK(laLoi(api.napDoThi(
        R"({"nodes":[{"id":0,"x":0,"y":0},{"id":1,"x":1,"y":0}],"edges":[{"id":1,"u":0,"v":1,"lengthKm":1,"timeMin":1,"roadType":"teleport"}]})")));
}

TEST_CASE(reset_clears_loaded_state) {
    CoreApi api = taoApi();
    CHECK(laThanhCong(api.timDuongDiNganNhat(0, 1)));
    const string datLai = api.datLai();
    CHECK(laThanhCong(datLai));
    CHECK(laLoi(api.timDuongDiNganNhat(0, 1)));
    CHECK(laLoi(api.maTranKhoangCach()));
    CHECK(laLoi(api.datTramChinhXac(1)));
}

TEST_CASE(backend_marker_is_wasm_cpp) {
    CHECK(coKhoa(CoreApi::layNenTang(), "\"backend\":\"wasm-cpp\""));
}


TEST_CASE(load_graph_preserves_non_contiguous_payload_ids) {
    CoreApi api;
    const string duLieu = R"JSON({
      "nodes": [
        {"id": 100, "x": 0, "y": 0, "label": "A"},
        {"id": 5, "x": 10, "y": 0, "label": "B"},
        {"id": 42, "x": 20, "y": 0, "label": "C"}
      ],
      "edges": [
        {"id": 700, "u": 100, "v": 5, "lengthKm": 1.0, "timeMin": 1.5, "roadType": "main"},
        {"id": 900, "u": 5, "v": 42, "lengthKm": 1.0, "timeMin": 2.5, "roadType": "main"}
      ]
    })JSON";

    const string loaded = api.napDoThi(duLieu);
    CHECK(laThanhCong(loaded));
    CHECK(coKhoa(loaded, "\"nodeIds\":[100,5,42]"));
    CHECK(coKhoa(loaded, "\"edgeIds\":[700,900]"));

    const string duongDi = api.timDuongDiNganNhat(100, 42);
    CHECK(laThanhCong(duongDi));
    CHECK(coKhoa(duongDi, "\"timeMin\":4"));
    CHECK(coKhoa(duongDi, "\"nodes\":[100,5,42]"));
    CHECK(coKhoa(duongDi, "\"edges\":[700,900]"));
}

TEST_CASE(greedy_dispatch_keeps_existing_assigned_patient_count) {
    CoreApi api = taoApi();
    const string duLieuDauVao = R"JSON({
      "stations": [
        {"nodeId": 0, "capacity": 2, "available": 1},
        {"nodeId": 2, "capacity": 1, "available": 0}
      ],
      "accidents": [
        {"nodeId": 1, "totalPatients": 3, "rescuedCount": 1, "assignedCount": 1}
      ]
    })JSON";

    const string result = api.chayDieuPhoiThamLam(duLieuDauVao);
    CHECK(laThanhCong(result));
    CHECK(coKhoa(result, "\"assigned\":1"));
    CHECK(coKhoa(result, "\"assignedTotal\":2"));
    CHECK(coKhoa(result, "\"unserved\":0"));
}

TEST_MAIN("Core API - JSON contract")
