// Test Gate 1: cau truc do thi va trong so thoi gian di chuyen.
#include <cmath>
#include <limits>
#include <random>
#include <string>

#include "ambulance/graph.hpp"
#include "graph_test_helpers.hpp"
#include "test_framework.hpp"

using namespace amb;

TEST_CASE(auto_label_A_to_Z_then_AA) {
    CHECK(excelStyleLabel(0) == "A");
    CHECK(excelStyleLabel(25) == "Z");
    CHECK(excelStyleLabel(26) == "AA");

    Graph graph;
    const int a = addTestNode(graph, 0, 0);
    const int b = addTestNode(graph, 60, 0);
    const int c = addTestNode(graph, 120, 0);
    CHECK(testNode(graph, a).label == "A");
    CHECK(testNode(graph, b).label == "B");
    CHECK(testNode(graph, c).label == "C");

    int last = -1;
    for (int i = 0; i < 6; ++i) {
        last = addTestNode(graph, 180.0 + i * 20.0, 0);
    }
    CHECK(testNode(graph, last).label == "J");
}

TEST_CASE(default_road_speeds_and_scale_match_spec) {
    CHECK_NEAR(PX_PER_KM, 60.0, 0);
    CHECK_NEAR(defaultSpeedKmh(RoadType::Highway), 80.0, 0);
    CHECK_NEAR(defaultSpeedKmh(RoadType::Main), 50.0, 0);
    CHECK_NEAR(defaultSpeedKmh(RoadType::Local), 30.0, 0);

    RoadType roadType;
    CHECK(roadTypeFromString("highway", roadType) && roadType == RoadType::Highway);
    CHECK(roadTypeFromString("main", roadType) && roadType == RoadType::Main);
    CHECK(roadTypeFromString("local", roadType) && roadType == RoadType::Local);
    CHECK(!roadTypeFromString("residential", roadType));
    CHECK(!roadTypeFromString("arterial", roadType));
    CHECK(!roadTypeFromString("MAIN", roadType));
}

TEST_CASE(add_edge_uses_default_speed_or_keeps_positive_speed) {
    Graph graph;
    const int a = addTestNode(graph, 0.0, 0.0);
    const int b = addTestNode(graph, 60.0, 0.0);
    const int c = addTestNode(graph, 120.0, 0.0);

    int defaultEdgeId = -1;
    int customEdgeId = -1;
    std::string errorMessage;

    CHECK(graph.addEdge(a, b, RoadType::Main, 1.0, 0.0,
                        defaultEdgeId, errorMessage));
    CHECK_NEAR(testEdge(graph, defaultEdgeId).speedKmh, 50.0, 0);
    CHECK_NEAR(testEdge(graph, defaultEdgeId).timeMin, 1.2, 1e-12);

    CHECK(graph.addEdge(b, c, RoadType::Main, 1.0, 90.0,
                        customEdgeId, errorMessage));
    CHECK_NEAR(testEdge(graph, customEdgeId).speedKmh, 90.0, 0);
    CHECK_NEAR(testEdge(graph, customEdgeId).timeMin, 2.0 / 3.0, 1e-12);
}

TEST_CASE(add_edge_rejects_non_finite_speed) {
    Graph graph;
    const int a = addTestNode(graph, 0.0, 0.0);
    const int b = addTestNode(graph, 60.0, 0.0);
    std::string errorMessage;
    const double invalidSpeeds[] = {
        std::numeric_limits<double>::quiet_NaN(),
        std::numeric_limits<double>::infinity(),
        -std::numeric_limits<double>::infinity()
    };

    for (double invalidSpeed : invalidSpeeds) {
        int edgeId = -1;
        CHECK(!graph.addEdge(a, b, RoadType::Main, 1.0, invalidSpeed,
                             edgeId, errorMessage));
        CHECK(!errorMessage.empty());
        CHECK(graph.edgeCount() == 0);
    }
}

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

TEST_CASE(remove_node_removes_all_incident_edges) {
    Graph graph;
    const int center = addTestNode(graph, 0, 0);
    std::vector<int> leaves;
    for (int i = 0; i < 5; ++i) {
        leaves.push_back(addTestNode(graph, 60.0 * (i + 1), 30.0));
    }

    for (int leaf : leaves) {
        addTestEdge(graph, center, leaf, RoadType::Main, 1.0 + leaf);
    }
    addTestEdge(graph, leaves[0], leaves[1], RoadType::Local, 2.0);
    removeTestNode(graph, center);

    CHECK(!graph.hasNode(center));
    CHECK(graph.edgeCount() == 1);
    CHECK(graph.checkInvariants());
}

TEST_CASE(stress_random_add_remove_keeps_invariants) {
    std::mt19937 rng(20261130);
    Graph graph;
    int successfulOperations = 0;

    for (int step = 0; step < 3000; ++step) {
        const int operation = rng() % 10;
        const std::vector<int> nodeIds = graph.nodeIds();
        const int nodeCount = nodeIds.size();
        std::string errorMessage;
        bool succeeded = false;

        if (operation < 4 || nodeCount < 2) {
            int newNodeId = -1;
            succeeded = graph.addNode(rng() % 1000,
                                      rng() % 1000,
                                      newNodeId, errorMessage);
        } else if (operation < 8) {
            const int fromIndex = rng() % nodeCount;
            const int toIndex = rng() % nodeCount;
            const int from = nodeIds[fromIndex];
            const int to = nodeIds[toIndex];
            int newEdgeId = -1;
            const int roadCode = rng() % 3;
            RoadType roadType = RoadType::Local;
            if (roadCode == 1) roadType = RoadType::Main;
            if (roadCode == 2) roadType = RoadType::Highway;
            succeeded = graph.addEdge(from, to, roadType,
                                      0.1 + (rng() % 100) / 10.0, 0.0,
                                      newEdgeId, errorMessage);
        } else if (operation == 8) {
            succeeded = graph.removeNode(nodeIds[rng() % nodeCount], errorMessage);
        } else {
            const std::vector<int> edgeIds = graph.edgeIds();
            const int edgeCount = edgeIds.size();
            if (edgeCount > 0) {
                const int edgeIndex = rng() % edgeCount;
                succeeded = graph.removeEdge(edgeIds[edgeIndex], errorMessage);
            }
        }

        if (succeeded) {
            ++successfulOperations;
        }

        std::string reason;
        if (!graph.checkInvariants(&reason)) {
            CHECK(false);
            return;
        }
    }

    CHECK(successfulOperations > 1000);
}

TEST_MAIN("Phase 1 - Core Graph")
