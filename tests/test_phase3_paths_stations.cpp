// Test Gate 3: Dijkstra va K-Center Exact.
#include <cmath>
#include <random>
#include <string>

#include "ambulance/shortest_path.hpp"
#include "ambulance/station_placement.hpp"
#include "ambulance/stations.hpp"
#include "graph_test_helpers.hpp"
#include "test_framework.hpp"

using namespace amb;

namespace {

RoadType randomRoadType(std::mt19937& random) {
    const int roadCode = random() % 3;
    if (roadCode == 1) return RoadType::Main;
    if (roadCode == 2) return RoadType::Highway;
    return RoadType::Local;
}

Graph lineGraph(int nodeCount, std::vector<int>& nodeIds) {
    Graph graph;
    nodeIds.clear();

    for (int i = 0; i < nodeCount; ++i) {
        nodeIds.push_back(addTestNode(graph, 60.0 * i, 0.0));
    }

    for (int i = 0; i + 1 < nodeCount; ++i) {
        addTestEdge(graph, nodeIds[i],
                    nodeIds[(i + 1)], RoadType::Local, 3.0);
    }

    return graph;
}

}  // namespace

TEST_CASE(dijkstra_prefers_highway_over_local) {
    Graph graph;
    const int a = addTestNode(graph, 0.0, 0.0);
    const int b = addTestNode(graph, 60.0, 0.0);
    const int c = addTestNode(graph, 30.0, 30.0);

    addTestEdge(graph, a, b, RoadType::Local, 3.0);
    addTestEdge(graph, a, c, RoadType::Highway, 3.2);
    addTestEdge(graph, c, b, RoadType::Highway, 3.2);

    PathResult path;
    const bool calculated = shortestPath(graph, a, b, path);

    CHECK(calculated);
    CHECK(path.reachable);
    CHECK_NEAR(path.timeMin, 4.8, 1e-9);
    CHECK(path.nodes == std::vector<int>({a, c, b}));
}

TEST_CASE(dijkstra_returns_false_for_missing_source) {
    Graph graph;
    addTestNode(graph, 0.0, 0.0);

    ShortestPathTree tree;
    const bool calculated = dijkstra(graph, 999, tree);

    CHECK(!calculated);
}


TEST_CASE(k_center_exact_minimax_line_graph) {
    std::vector<int> nodeIds;
    const Graph graph = lineGraph(7, nodeIds);

    ExactPlacementResult result;
    const bool placed = placeStationsExact(graph, 1, result);

    CHECK(placed);
    CHECK(result.exact);
    CHECK(result.stationNodeIds == std::vector<int>({nodeIds[3]}));
    CHECK_NEAR(result.maxTimeMin, 18.0, 1e-9);
    CHECK(result.assignments.size() == 7);
}

TEST_CASE(k_center_exact_tie_break_prefers_smallest_node_ids) {
    // 4 đỉnh, mỗi cạnh 6 phút: k=1 có hai nghiệm cùng objective 12 phút
    // (đỉnh 1 và đỉnh 2). Vét cạn theo thứ tự tăng dần phải chọn đỉnh 1.
    std::vector<int> nodeIds;
    const Graph graph = lineGraph(4, nodeIds);

    ExactPlacementResult result;
    const bool placed = placeStationsExact(graph, 1, result);

    CHECK(placed);
    CHECK_NEAR(result.maxTimeMin, 12.0, 1e-9);
    CHECK(result.stationNodeIds == std::vector<int>({nodeIds[1]}));
}

TEST_CASE(k_center_exact_matches_bruteforce_objective) {
    // Đối chiếu objective vét cạn với một phép duyệt độc lập trên đồ thị nhỏ.
    std::vector<int> nodeIds;
    const Graph graph = lineGraph(5, nodeIds);
    DistanceMatrix matrix;
    CHECK(allPairsDijkstra(graph, matrix));

    ExactPlacementResult result;
    CHECK(placeStationsExact(graph, 2, result));

    double best = INF;
    const int n = matrix.size();
    for (int i = 0; i < n; ++i) {
        for (int j = i + 1; j < n; ++j) {
            double worst = 0.0;
            for (int v = 0; v < n; ++v) {
                worst = std::max(worst, std::min(matrix.time[i][v],
                                                 matrix.time[j][v]));
            }
            best = std::min(best, worst);
        }
    }
    CHECK_NEAR(result.maxTimeMin, best * MINUTES_PER_HOUR, 1e-9);
}

TEST_CASE(place_stations_exact_returns_false_for_invalid_k) {
    std::vector<int> nodeIds;
    const Graph graph = lineGraph(3, nodeIds);

    ExactPlacementResult result;
    CHECK(!placeStationsExact(graph, 0, result));

    CHECK(!placeStationsExact(graph, 99, result));
}

TEST_CASE(place_stations_exact_rejects_disconnected_graph) {
    Graph graph;
    const int a = addTestNode(graph, 0.0, 0.0);
    const int b = addTestNode(graph, 60.0, 0.0);
    addTestNode(graph, 300.0, 300.0);
    addTestEdge(graph, a, b, RoadType::Main);

    ExactPlacementResult result;
    CHECK(!placeStationsExact(graph, 1, result));
}


TEST_CASE(stress_all_pairs_dijkstra_matrix_is_symmetric) {
    std::mt19937 random(424242);

    for (int iteration = 0; iteration < 100; ++iteration) {
        const int nodeCount = 3 + random() % 18;
        Graph graph;
        std::vector<int> nodeIds;

        for (int i = 0; i < nodeCount; ++i) {
            const double x = i * 30.0;
            const double y = ((i * 19) % 70) * 1.0;
            nodeIds.push_back(addTestNode(graph, x, y));
        }

        // Tao cay lien thong ngau nhien.
        for (int i = 1; i < nodeCount; ++i) {
            const int from = nodeIds[i];
            const int to = nodeIds[random() % i];
            const double length = 0.5 + (random() % 50) / 10.0;
            addTestEdge(graph, from, to, randomRoadType(random), length);
        }

        DistanceMatrix matrix;
        CHECK(allPairsDijkstra(graph, matrix));

        for (int i = 0; i < matrix.size(); ++i) {
            CHECK_NEAR(matrix.time[i][i], 0.0, 1e-12);
            for (int j = 0; j < matrix.size(); ++j) {
                CHECK_NEAR(matrix.time[i][j], matrix.time[j][i], 1e-9);
            }
        }
    }
}

TEST_MAIN("Phase 3 - Dijkstra & Station Placement")
