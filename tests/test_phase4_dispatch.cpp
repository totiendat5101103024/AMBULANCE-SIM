// Test Gate 4: Greedy Dispatch một lượt (single-shot).
//
// Bản rút gọn chỉ còn allocateGreedy + commit nguyên tử. Không multi-wave,
// không quay về trạm, không Min-Cost Max-Flow.
#include <string>
#include <vector>

#include "ambulance/dispatch.hpp"
#include "graph_test_helpers.hpp"
#include "test_framework.hpp"

using namespace amb;

TEST_CASE(greedy_single_shot_assigns_nearest_pairs_then_shortage) {
    Graph graph;
    const int stationOne = addTestNode(graph, 0.0, 0.0);
    const int stationTwo = addTestNode(graph, 240.0, 0.0);
    const int accidentNode = addTestNode(graph, 60.0, 0.0);

    addTestEdge(graph, stationOne, accidentNode, RoadType::Main, 1.0);
    addTestEdge(graph, stationTwo, accidentNode, RoadType::Main, 3.0);

    StationRegistry stations;
    addTestStation(stations, graph, stationOne, 2);
    addTestStation(stations, graph, stationTwo, 2);

    std::vector<Accident> accidents{Accident(accidentNode, 5)};
    DispatchPlan plan;
    std::string errorMessage;
    const bool planned = planDispatch(graph, stations, accidents, plan, errorMessage);

    CHECK(planned);
    CHECK(plan.totalDispatched == 4);
    CHECK(plan.shortage);
    CHECK(plan.accidents.size() == 1);
    CHECK(plan.accidents[0].assigned == 4);
    CHECK(plan.accidents[0].unserved == 1);

    // Greedy toàn cục: cặp gần nhất được lấp đầy trước.
    CHECK(plan.routes.size() == 4);
    CHECK(plan.routes[0].stationNode == stationOne);
    CHECK_NEAR(plan.routes[0].path.timeMin, 1.2, 1e-9);
    CHECK(!plan.routes[0].vehicleId.empty());

    // Trạm/accident không bị mutate bởi planDispatch.
    CHECK(stations.totalAvailable() == 4);
    CHECK(accidents[0].assignedCount == 0);
}

TEST_CASE(commit_dispatch_is_atomic_and_repeat_returns_false) {
    Graph graph;
    const int stationNode = addTestNode(graph, 0.0, 0.0);
    const int accidentNode = addTestNode(graph, 60.0, 0.0);
    addTestEdge(graph, stationNode, accidentNode, RoadType::Main, 1.0);

    StationRegistry stations;
    addTestStation(stations, graph, stationNode, 2);
    std::vector<Accident> accidents{Accident(accidentNode, 1)};

    DispatchPlan plan;
    std::string errorMessage;
    CHECK(dispatch(graph, stations, accidents, plan, errorMessage));
    CHECK(plan.totalDispatched == 1);
    CHECK(stations.totalAvailable() == 1);
    CHECK(accidents[0].assignedCount == 1);

    DispatchPlan repeated;
    CHECK(!planDispatch(graph, stations, accidents, repeated, errorMessage));
    CHECK(!errorMessage.empty());
    CHECK(stations.totalAvailable() == 1);
    CHECK(accidents[0].assignedCount == 1);
}

TEST_CASE(commit_dispatch_rolls_back_when_station_is_exhausted) {
    Graph graph;
    const int stationNode = addTestNode(graph, 0.0, 0.0);
    const int accidentNode = addTestNode(graph, 60.0, 0.0);
    addTestEdge(graph, stationNode, accidentNode, RoadType::Main, 1.0);

    StationRegistry stations;
    addTestStation(stations, graph, stationNode, 1);
    std::vector<Accident> accidents{Accident(accidentNode, 1)};

    DispatchPlan plan;
    plan.totalDispatched = 2;
    VehicleRoute route;
    route.stationNode = stationNode;
    route.accidentNode = accidentNode;
    route.accidentIndex = 0;
    plan.routes = {route, route};

    std::string errorMessage;
    CHECK(!commitDispatch(stations, accidents, plan, errorMessage));
    CHECK(!errorMessage.empty());
    CHECK(stations.totalAvailable() == 1);
    CHECK(accidents[0].assignedCount == 0);
}

TEST_CASE(new_accident_can_be_planned_after_batch_commit) {
    Graph graph;
    const int stationOne = addTestNode(graph, 0.0, 0.0);
    const int accidentNode = addTestNode(graph, 60.0, 0.0);
    addTestEdge(graph, stationOne, accidentNode, RoadType::Main, 1.0);

    StationRegistry stations;
    addTestStation(stations, graph, stationOne, 2);
    std::vector<Accident> accidents{Accident(accidentNode, 1)};

    DispatchPlan first;
    std::string errorMessage;
    CHECK(dispatch(graph, stations, accidents, first, errorMessage));

    const int newAccidentNode = addTestNode(graph, 120.0, 0.0);
    addTestEdge(graph, accidentNode, newAccidentNode, RoadType::Main, 1.0);
    accidents.push_back(Accident(newAccidentNode, 1));

    DispatchPlan second;
    CHECK(planDispatch(graph, stations, accidents, second, errorMessage));
    CHECK(second.totalDispatched == 1);
    CHECK(second.routes[0].accidentNode == newAccidentNode);
}

TEST_CASE(validate_accidents_rejects_duplicates_and_bad_patients) {
    Graph graph;
    const int a = addTestNode(graph, 0.0, 0.0);
    const int b = addTestNode(graph, 60.0, 0.0);
    addTestEdge(graph, a, b, RoadType::Main, 1.0);

    std::string errorMessage;

    std::vector<Accident> duplicated{Accident(a, 1), Accident(a, 2)};
    CHECK(!validateAccidents(graph, duplicated, errorMessage));
    CHECK(!errorMessage.empty());

    std::vector<Accident> zeroPatients{Accident(b, 0)};
    CHECK(!validateAccidents(graph, zeroPatients, errorMessage));

    std::vector<Accident> tooMany{Accident(b, MAX_VICTIMS_PER_ACCIDENT + 1)};
    CHECK(!validateAccidents(graph, tooMany, errorMessage));

    std::vector<Accident> missing{Accident(999, 1)};
    CHECK(!validateAccidents(graph, missing, errorMessage));
}

TEST_CASE(resolved_accident_is_ignored_by_plan) {
    Graph graph;
    const int stationNode = addTestNode(graph, 0.0, 0.0);
    const int accidentNode = addTestNode(graph, 60.0, 0.0);
    addTestEdge(graph, stationNode, accidentNode, RoadType::Main, 1.0);

    StationRegistry stations;
    addTestStation(stations, graph, stationNode, 2);

    // rescuedCount == totalPatients: không còn nạn nhân chờ.
    std::vector<Accident> accidents{Accident(accidentNode, 2, 2, 0)};
    DispatchPlan plan;
    std::string errorMessage;
    CHECK(!planDispatch(graph, stations, accidents, plan, errorMessage));
    CHECK(!errorMessage.empty());
}

TEST_MAIN("Phase 4 - Greedy Single-shot Dispatch")
