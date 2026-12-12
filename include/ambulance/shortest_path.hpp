// shortest_path.hpp - Dijkstra va ma tran khoang cach.
#pragma once

#include <limits>
#include <map>
#include <vector>

#include "ambulance/graph.hpp"

namespace amb {

constexpr double INF = std::numeric_limits<double>::infinity();

struct ShortestPathTree {
    int source = -1;
    std::map<int, double> dist;
    std::map<int, int> parentEdge;

    double distanceTo(int nodeId) const;
    bool reachable(int nodeId) const { return dist.count(nodeId) > 0; }
};

struct PathResult {
    bool reachable = false;
    double timeH = INF;
    double timeMin = INF;
    double lengthKm = 0.0;
    std::vector<int> nodes;
    std::vector<int> edges;
};

struct DistanceMatrix {
    std::vector<int> nodeIds;
    std::vector<std::vector<double>> time;

    int size() const { return nodeIds.size(); }
};


// Dijkstra tim duong di ngan nhat tu mot dinh den tat ca dinh con lai.
bool dijkstra(const Graph& graph, int source, ShortestPathTree& result);

// Truy nguoc duong di tu source den target dua tren ket qua Dijkstra.
bool pathFromTree(const Graph& graph, const ShortestPathTree& tree, int target,
                  PathResult& result);
PathResult reversePath(const PathResult& path);
bool shortestPath(const Graph& graph, int source, int target, PathResult& result);

// Chay Dijkstra tu tung dinh de tao ma tran khoang cach.
bool allPairsDijkstra(const Graph& graph, DistanceMatrix& result);


}  // namespace amb
