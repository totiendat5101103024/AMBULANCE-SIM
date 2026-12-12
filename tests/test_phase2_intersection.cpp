// Test Gate 2: giao cat phang, tu dong tach canh chu X va chu T.
#include <random>
#include <string>

#include "ambulance/planar_insert.hpp"
#include "graph_test_helpers.hpp"
#include "test_framework.hpp"

using namespace amb;

namespace {

double totalLength(const Graph& graph) {
    double total = 0.0;
    for (int edgeId : graph.edgeIds()) {
        total += testEdge(graph, edgeId).lengthKm;
    }
    return total;
}

int countIntersections(const Graph& graph) {
    int count = 0;
    for (int nodeId : graph.nodeIds()) {
        if (testNode(graph, nodeId).isIntersection) {
            ++count;
        }
    }
    return count;
}

bool isPlanarEmbedding(const Graph& graph, std::string& reason) {
    const std::vector<int> edgeIds = graph.edgeIds();
    const int edgeCount = edgeIds.size();

    for (int i = 0; i < edgeCount; ++i) {
        const Edge edgeA = testEdge(graph, edgeIds[i]);
        const Node fromA = testNode(graph, edgeA.u);
        const Node toA = testNode(graph, edgeA.v);

        for (int j = i + 1; j < edgeCount; ++j) {
            const Edge edgeB = testEdge(graph, edgeIds[j]);
            const Node fromB = testNode(graph, edgeB.u);
            const Node toB = testNode(graph, edgeB.v);

            const SegmentIntersection result = intersectSegments(
                fromA.pos(), toA.pos(), fromB.pos(), toB.pos());

            if (result.relation == SegmentRelation::Proper ||
                result.relation == SegmentRelation::CollinearOverlap) {
                reason = "Hai canh van giao nhau: " + std::to_string(edgeA.id) +
                         " va " + std::to_string(edgeB.id);
                return false;
            }
        }
    }

    return true;
}

}  // namespace

TEST_CASE(x_crossing_creates_one_intersection_and_four_edges) {
    Graph graph;
    const int a = addTestNode(graph, 0.0, 0.0);
    const int b = addTestNode(graph, 200.0, 200.0);
    const int c = addTestNode(graph, 0.0, 200.0);
    const int d = addTestNode(graph, 200.0, 0.0);

    addTestRoad(graph, a, b, RoadType::Main, 10.0);

    AddRoadResult result;
    std::string errorMessage;
    const bool added = graph.addRoad(c, d, RoadType::Highway, 4.0, 0.0,
                                     MERGE_RADIUS, result, errorMessage);

    CHECK(added);
    CHECK(graph.nodeCount() == 5);
    CHECK(graph.edgeCount() == 4);
    CHECK(result.createdNodes.size() == 1);

    const int intersectionId = result.createdNodes[0];
    const Node intersection = testNode(graph, intersectionId);
    CHECK(intersection.isIntersection);
    CHECK(intersection.label == "I1");
    CHECK_NEAR(intersection.x, 100.0, 1e-9);
    CHECK_NEAR(intersection.y, 100.0, 1e-9);
    CHECK_NEAR(totalLength(graph), 14.0, 1e-9);
    CHECK(graph.checkInvariants());
}

TEST_CASE(merge_radius_12px_clusters_nearby_intersections) {
    Graph graph;
    const int a = addTestNode(graph, 0.0, 100.0);
    const int b = addTestNode(graph, 300.0, 100.0);
    const int c = addTestNode(graph, 150.0, 0.0);
    const int d = addTestNode(graph, 150.0, 200.0);

    addTestRoad(graph, a, b, RoadType::Main);
    addTestRoad(graph, c, d, RoadType::Local);
    CHECK(countIntersections(graph) == 1);

    const int e = addTestNode(graph, 0.0, 20.0);
    const int f = addTestNode(graph, 300.0, 182.0);

    AddRoadResult result;
    std::string errorMessage;
    const bool added = graph.addRoad(e, f, RoadType::Highway, 0.0, 0.0,
                                     MERGE_RADIUS, result, errorMessage);

    CHECK(added);
    CHECK(result.createdNodes.empty());
    CHECK(!result.mergedNodes.empty());
    CHECK(graph.nodeCount() == 7);
    CHECK(graph.checkInvariants());
}

TEST_CASE(t_junction_snap_within_10px_splits_edge) {
    Graph graph;
    const int a = addTestNode(graph, 0.0, 100.0);
    const int b = addTestNode(graph, 240.0, 100.0);
    const int edgeId = addTestEdge(graph, a, b, RoadType::Main);

    AddNodeSnapResult result;
    std::string errorMessage;
    const bool added = addNodeWithSnap(graph, 120.0, 106.0, result, errorMessage);

    CHECK(added);
    CHECK(result.created);
    CHECK(result.snappedToEdge);
    CHECK(result.splitEdgeId == edgeId);
    CHECK(graph.edgeCount() == 2);
    CHECK_NEAR(testNode(graph, result.nodeId).y, 100.0, 1e-9);
    CHECK(graph.checkInvariants());
}

TEST_CASE(stress_random_roads_keep_planarity) {
    std::mt19937 random(12345);
    Graph graph;
    std::string errorMessage;

    for (int i = 0; i < 20; ++i) {
        const double x = (random() % 20) * 40.0;
        const double y = (random() % 15) * 40.0;
        int newNodeId = -1;
        graph.addNode(x, y, newNodeId, errorMessage);
    }

    int acceptedRoads = 0;
    for (int step = 0; step < 60; ++step) {
        const std::vector<int> nodeIds = graph.nodeIds();
        const int from = nodeIds[random() % nodeIds.size()];
        const int to = nodeIds[random() % nodeIds.size()];

        AddRoadResult result;
        const int roadCode = random() % 3;
        RoadType roadType = RoadType::Local;
        if (roadCode == 1) roadType = RoadType::Main;
        if (roadCode == 2) roadType = RoadType::Highway;
        if (graph.addRoad(from, to, roadType, 0.0, 0.0, MERGE_RADIUS,
                          result, errorMessage)) {
            ++acceptedRoads;
        }

        std::string reason;
        if (!graph.checkInvariants(&reason)) {
            CHECK(false);
            return;
        }
        if (!isPlanarEmbedding(graph, reason)) {
            CHECK(false);
            return;
        }
    }

    CHECK(acceptedRoads > 20);
}

TEST_MAIN("Phase 2 - Planar Intersection")
