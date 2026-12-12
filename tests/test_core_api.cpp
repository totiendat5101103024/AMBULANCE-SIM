// Test Gate 5: hợp đồng JSON của CoreApi (facade dùng cho WASM).
#include <string>

#include "ambulance/core_api.hpp"
#include "test_framework.hpp"

using namespace amb;

namespace {

bool isOk(const std::string& s) { return s.rfind("{\"ok\":true", 0) == 0; }
bool isErr(const std::string& s) { return s.rfind("{\"ok\":false", 0) == 0; }
bool has(const std::string& s, const std::string& sub) { return s.find(sub) != std::string::npos; }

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

CoreApi makeApi() {
    CoreApi api;
    const std::string loaded = api.loadGraph(kGraph);
    (void)loaded;
    return api;
}

}  // namespace

TEST_CASE(load_graph_keeps_payload_ids) {
    CoreApi api;
    const std::string loaded = api.loadGraph(kGraph);
    CHECK(isOk(loaded));
    CHECK(has(loaded, "\"nodeCount\":4"));
    CHECK(has(loaded, "\"edgeCount\":4"));
    CHECK(has(loaded, "\"nodeIds\":[0,1,2,3]"));
    CHECK(has(loaded, "\"edgeIds\":[10,11,12,13]"));

    const std::string info = api.graphInfo();
    CHECK(isOk(info));
    CHECK(has(info, "\"backend\":\"wasm-cpp\""));
}

TEST_CASE(shortest_path_returns_payload_edge_ids) {
    CoreApi api = makeApi();

    const std::string straight = api.shortestPath(0, 2);
    CHECK(isOk(straight));
    CHECK(has(straight, "\"reachable\":true"));
    CHECK(has(straight, "\"timeMin\":4"));
    CHECK(has(straight, "\"nodes\":[0,1,2]"));
    CHECK(has(straight, "\"edges\":[10,11]"));

    // 0-1-2 (4 phút) rẻ hơn 0-3-1-2 (8 phút) nên phải chọn tuyến đầu.
    CHECK(!has(straight, "\"edges\":[12,13,11]"));
}

TEST_CASE(shortest_path_validates_ids_and_unreachable_result) {
    CoreApi api = makeApi();

    CHECK(isErr(api.shortestPath(0, 999)));
    CHECK(isErr(api.shortestPath(999, 0)));

    CoreApi empty;
    CHECK(isErr(empty.shortestPath(0, 1)));
}

TEST_CASE(distance_matrix_is_minutes_and_symmetric) {
    CoreApi api = makeApi();
    const std::string matrix = api.distanceMatrix();
    CHECK(isOk(matrix));
    CHECK(has(matrix, "\"unit\":\"min\""));
    CHECK(has(matrix, "\"nodeIds\":[0,1,2,3]"));
    CHECK(has(matrix, "[0,2,4,3]"));
    CHECK(has(matrix, "[2,0,2,3]"));
}

TEST_CASE(distance_matrix_writes_null_for_unreachable_pairs) {
    CoreApi api;
    const std::string loaded = api.loadGraph(R"JSON({
      "nodes": [
        {"id": 0, "x": 0,   "y": 0, "label": "A"},
        {"id": 1, "x": 10,  "y": 0, "label": "B"},
        {"id": 2, "x": 100, "y": 0, "label": "C"}
      ],
      "edges": [
        {"id": 10, "u": 0, "v": 1, "lengthKm": 1.0, "timeMin": 1.0, "roadType": "local"}
      ]
    })JSON");
    CHECK(isOk(loaded));

    const std::string matrix = api.distanceMatrix();
    CHECK(isOk(matrix));
    // 0 <-> 1 hữu hạn, 0 <-> 2 và 1 <-> 2 phải là null, không phải Infinity/NaN.
    CHECK(has(matrix, "[0,1,null]"));
    CHECK(has(matrix, "[1,0,null]"));
    CHECK(has(matrix, "[null,null,0]"));
    CHECK(!has(matrix, "Infinity"));
    CHECK(!has(matrix, "NaN"));

    const std::string path = api.shortestPath(0, 2);
    CHECK(isOk(path));
    CHECK(has(path, "\"reachable\":false"));
}

TEST_CASE(place_stations_exact_returns_k_and_assignments) {
    CoreApi api = makeApi();
    const std::string placed = api.placeStationsExact(2);
    CHECK(isOk(placed));
    CHECK(has(placed, "\"exact\":true"));
    CHECK(has(placed, "\"k\":2"));
    CHECK(has(placed, "\"stationNodeIds\":[1,3]"));
    CHECK(has(placed, "\"maxTimeMin\":2"));
    CHECK(has(placed, "\"assignments\":"));

    CHECK(isErr(api.placeStationsExact(0)));
    CHECK(isErr(api.placeStationsExact(99)));
}

TEST_CASE(greedy_dispatch_returns_routes_and_station_updates) {
    CoreApi api = makeApi();
    const std::string payload = R"JSON({
      "stations": [
        {"nodeId": 0, "capacity": 2, "available": 2},
        {"nodeId": 2, "capacity": 2, "available": 2}
      ],
      "accidents": [
        {"nodeId": 1, "totalPatients": 3}
      ]
    })JSON";

    const std::string result = api.runGreedyDispatch(payload);
    CHECK(isOk(result));
    CHECK(has(result, "\"shortage\":false"));
    CHECK(has(result, "\"totalVictims\":3"));
    CHECK(has(result, "\"totalDispatched\":3"));
    CHECK(has(result, "\"stationNodeId\":0"));
    CHECK(has(result, "\"accidentNodeId\":1"));
    CHECK(has(result, "\"stationUpdates\":[{\"nodeId\":0,\"available\":0},{\"nodeId\":2,\"available\":1}]"));
    CHECK(has(result, "\"unserved\":0"));
}

TEST_CASE(greedy_dispatch_reports_shortage_without_algorithms_fallback) {
    CoreApi api = makeApi();
    const std::string payload = R"JSON({
      "stations": [{"nodeId": 0, "capacity": 2, "available": 1},
                   {"nodeId": 2, "capacity": 2, "available": 0}],
      "accidents": [{"nodeId": 1, "totalPatients": 4}]
    })JSON";

    const std::string result = api.runGreedyDispatch(payload);
    CHECK(isOk(result));
    CHECK(has(result, "\"shortage\":true"));
    CHECK(has(result, "\"totalVictims\":4"));
    CHECK(has(result, "\"totalDispatched\":1"));
    CHECK(has(result, "\"unserved\":3"));
}

TEST_CASE(greedy_dispatch_limits_patients_by_total_station_fleet) {
    CoreApi api = makeApi();
    const std::string payload = R"JSON({
      "stations": [
        {"nodeId": 0, "capacity": 2},
        {"nodeId": 2, "capacity": 2}
      ],
      "accidents": [{"nodeId": 1, "totalPatients": 5}]
    })JSON";

    CHECK(isErr(api.runGreedyDispatch(payload)));
}

TEST_CASE(greedy_dispatch_allows_six_patients_with_six_vehicles) {
    CoreApi api = makeApi();
    const std::string payload = R"JSON({
      "stations": [
        {"nodeId": 0, "capacity": 2},
        {"nodeId": 2, "capacity": 2},
        {"nodeId": 3, "capacity": 2}
      ],
      "accidents": [{"nodeId": 1, "totalPatients": 6}]
    })JSON";

    const std::string result = api.runGreedyDispatch(payload);
    CHECK(isOk(result));
    CHECK(has(result, "\"totalVictims\":6"));
    CHECK(has(result, "\"totalDispatched\":6"));
    CHECK(has(result, "\"unserved\":0"));
}

TEST_CASE(greedy_dispatch_limits_all_active_incidents_by_total_fleet) {
    CoreApi api = makeApi();
    const std::string payload = R"JSON({
      "stations": [
        {"nodeId": 0, "capacity": 2},
        {"nodeId": 2, "capacity": 2}
      ],
      "accidents": [
        {"nodeId": 1, "totalPatients": 3},
        {"nodeId": 3, "totalPatients": 2}
      ]
    })JSON";

    CHECK(isErr(api.runGreedyDispatch(payload)));
}

TEST_CASE(greedy_dispatch_counts_assigned_patients_toward_batch_limit) {
    CoreApi api = makeApi();
    const std::string payload = R"JSON({
      "stations": [
        {"nodeId": 0, "capacity": 2},
        {"nodeId": 2, "capacity": 2}
      ],
      "accidents": [
        {"nodeId": 1, "totalPatients": 2, "assignedCount": 1},
        {"nodeId": 3, "totalPatients": 3}
      ]
    })JSON";

    CHECK(isErr(api.runGreedyDispatch(payload)));
}

TEST_CASE(greedy_dispatch_validates_payload) {
    CoreApi api = makeApi();

    CHECK(isErr(api.runGreedyDispatch("{}")));
    CHECK(isErr(api.runGreedyDispatch("not json")));
    CHECK(isErr(api.runGreedyDispatch(R"({"stations":[],"accidents":[]})")));
    CHECK(isErr(api.runGreedyDispatch(
        R"({"stations":[],"accidents":[{"nodeId":999,"totalPatients":1}]})")));
    CHECK(isErr(api.runGreedyDispatch(
        R"({"stations":[],"accidents":[{"nodeId":1,"totalPatients":0}]})")));
    CHECK(isErr(api.runGreedyDispatch(
        R"({"stations":[],"accidents":[{"nodeId":1,"totalPatients":1},{"nodeId":1,"totalPatients":1}]})")));
    CHECK(isErr(api.runGreedyDispatch(
        R"({"stations":[{"nodeId":0,"capacity":9}],"accidents":[{"nodeId":1,"totalPatients":1}]})")));
}

TEST_CASE(load_graph_rejects_invalid_payloads) {
    CoreApi api;
    CHECK(isErr(api.loadGraph("{")));
    CHECK(isErr(api.loadGraph("[]")));
    CHECK(isErr(api.loadGraph(R"({"nodes":[]})")));
    CHECK(isErr(api.loadGraph(R"({"nodes":[{"id":0,"x":0}],"edges":[]})")));
    CHECK(isErr(api.loadGraph(
        R"({"nodes":[{"id":0,"x":0,"y":0},{"id":0,"x":1,"y":1}],"edges":[]})")));
    CHECK(isErr(api.loadGraph(
        R"({"nodes":[{"id":0,"x":0,"y":0}],"edges":[{"id":1,"u":0,"v":9,"lengthKm":1,"timeMin":1}]})")));
    CHECK(isErr(api.loadGraph(
        R"({"nodes":[{"id":0,"x":0,"y":0},{"id":1,"x":1,"y":0}],"edges":[{"id":1,"u":0,"v":1,"lengthKm":1,"timeMin":0}]})")));
    CHECK(isErr(api.loadGraph(
        R"({"nodes":[{"id":0,"x":0,"y":0},{"id":1,"x":1,"y":0}],"edges":[{"id":1,"u":0,"v":1,"lengthKm":-1,"timeMin":1}]})")));
    CHECK(isErr(api.loadGraph(
        R"({"nodes":[{"id":0,"x":0,"y":0},{"id":1,"x":1,"y":0}],"edges":[{"id":1,"u":0,"v":1,"lengthKm":1,"timeMin":1},{"id":1,"u":0,"v":1,"lengthKm":1,"timeMin":1}]})")));
    CHECK(isErr(api.loadGraph(
        R"({"nodes":[{"id":0,"x":0,"y":0},{"id":1,"x":1,"y":0}],"edges":[{"id":1,"u":0,"v":1,"lengthKm":1,"timeMin":1e999}]})")));
    CHECK(isErr(api.loadGraph(
        R"({"nodes":[{"id":0,"x":0,"y":0},{"id":1,"x":1,"y":0}],"edges":[{"id":1,"u":0,"v":1,"lengthKm":1,"timeMin":1,"roadType":"teleport"}]})")));
}

TEST_CASE(reset_clears_loaded_state) {
    CoreApi api = makeApi();
    CHECK(isOk(api.shortestPath(0, 1)));
    const std::string reset = api.reset();
    CHECK(isOk(reset));
    CHECK(isErr(api.shortestPath(0, 1)));
    CHECK(isErr(api.distanceMatrix()));
    CHECK(isErr(api.placeStationsExact(1)));
}

TEST_CASE(backend_marker_is_wasm_cpp) {
    CHECK(has(CoreApi::backend(), "\"backend\":\"wasm-cpp\""));
}

TEST_MAIN("Core API - JSON contract")
