// Test Gate 4: Greedy Dispatch một lượt (single-shot).
// Bản rút gọn chỉ còn allocateGreedy + cập nhật số xe được phân công.
#include <string>
#include <vector>

#include "ambulance/dispatch.hpp"
#include "graph_test_helpers.hpp"
#include "test_framework.hpp"

using namespace amb;

TEST_CASE(greedy_single_shot_assigns_nearest_pairs_within_fleet_limit) {
    Graph graph;
    const int stationOne = addTestNode(graph, 0.0, 0.0);
    const int stationTwo = addTestNode(graph, 240.0, 0.0);
    const int accidentNode = addTestNode(graph, 60.0, 0.0);

    addTestEdge(graph, stationOne, accidentNode, RoadType::Main, 1.0);
    addTestEdge(graph, stationTwo, accidentNode, RoadType::Main, 3.0);

    StationRegistry stations;
    addTestStation(stations, graph, stationOne, 2);
    addTestStation(stations, graph, stationTwo, 2);

    std::vector<Accident> accidents{Accident(accidentNode, 4)};
    DispatchPlan plan;
    const bool planned = planDispatch(graph, stations, accidents, plan);

    CHECK(planned);
    CHECK(plan.totalDispatched == 4);
    CHECK(!plan.shortage);
    CHECK(plan.accidents.size() == 1);
    CHECK(plan.accidents[0].assigned == 4);
    CHECK(plan.accidents[0].unserved == 0);

    // Greedy toàn cục: cặp gần nhất được lấp đầy trước.
    CHECK(plan.routes.size() == 4);
    CHECK(plan.routes[0].stationNode == stationOne);
    CHECK_NEAR(plan.routes[0].path.timeMin, 1.2, 1e-9);
    CHECK(!plan.routes[0].vehicleId.empty());

    // Trạm/accident không bị mutate bởi planDispatch.
    CHECK(stations.totalAvailable() == 4);
    CHECK(accidents[0].assignedCount == 0);
}

TEST_CASE(commit_dispatch_updates_fleet_and_repeat_returns_false) {
    Graph graph;
    const int stationNode = addTestNode(graph, 0.0, 0.0);
    const int accidentNode = addTestNode(graph, 60.0, 0.0);
    addTestEdge(graph, stationNode, accidentNode, RoadType::Main, 1.0);

    StationRegistry stations;
    addTestStation(stations, graph, stationNode, 2);
    std::vector<Accident> accidents{Accident(accidentNode, 1)};

    DispatchPlan plan;
    CHECK(dispatch(graph, stations, accidents, plan));
    CHECK(plan.totalDispatched == 1);
    CHECK(stations.totalAvailable() == 1);
    CHECK(accidents[0].assignedCount == 1);

    DispatchPlan repeated;
    CHECK(!planDispatch(graph, stations, accidents, repeated));
    CHECK(stations.totalAvailable() == 1);
    CHECK(accidents[0].assignedCount == 1);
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
    CHECK(dispatch(graph, stations, accidents, first));

    const int newAccidentNode = addTestNode(graph, 120.0, 0.0);
    addTestEdge(graph, accidentNode, newAccidentNode, RoadType::Main, 1.0);
    accidents.push_back(Accident(newAccidentNode, 1));

    DispatchPlan second;
    CHECK(planDispatch(graph, stations, accidents, second));
    CHECK(second.totalDispatched == 1);
    CHECK(second.routes[0].accidentNode == newAccidentNode);
}

TEST_CASE(validate_accidents_rejects_duplicates_and_bad_patients) {
    Graph graph;
    const int a = addTestNode(graph, 0.0, 0.0);
    const int b = addTestNode(graph, 60.0, 0.0);
    addTestEdge(graph, a, b, RoadType::Main, 1.0);
    std::vector<Accident> duplicated{Accident(a, 1), Accident(a, 2)};
    CHECK(!validateAccidents(graph, duplicated));

    std::vector<Accident> zeroPatients{Accident(b, 0)};
    CHECK(!validateAccidents(graph, zeroPatients));

    std::vector<Accident> sixPatients{Accident(b, 6)};
    CHECK(validateAccidents(graph, sixPatients));

    StationRegistry smallFleet;
    addTestStation(smallFleet, graph, a, 2);
    DispatchPlan tooLargePlan;
    CHECK(!planDispatch(graph, smallFleet, sixPatients, tooLargePlan));

    std::vector<Accident> missing{Accident(999, 1)};
    CHECK(!validateAccidents(graph, missing));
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
    CHECK(!planDispatch(graph, stations, accidents, plan));
}

TEST_MAIN("Phase 4 - Greedy Single-shot Dispatch")
