// shortest_path.hpp - Dijkstra, ma tran khoang cach va phan tich Euler.
#pragma once

#include <limits>
#include <string>
#include <unordered_map>
#include <vector>

#include "ambulance/graph.hpp"

namespace amb {

constexpr double INF = std::numeric_limits<double>::infinity();

struct ShortestPathTree {
    int source = -1;
    std::unordered_map<int, double> dist;
    std::unordered_map<int, int> parentEdge;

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
    std::unordered_map<int, int> indexOf;
    std::vector<std::vector<double>> time;

    int size() const { return nodeIds.size(); }
    bool getDistance(int fromNodeId, int toNodeId, double& result) const;
};

struct GraphEulerAnalysis {
    int vertices = 0;
    int edges = 0;
    int components = 0;
    int faces = 0;
    int oddDegreeCount = 0;
    double totalLengthKm = 0.0;
    double avgDegree = 0.0;
    bool isConnected = false;
    bool hasEulerCircuit = false;
    bool hasEulerPath = false;
    bool satisfiesPlanarBound = true;
};

bool dijkstra(const Graph& g, int source, ShortestPathTree& result, std::string& errorMessage);
bool pathFromTree(const Graph& g, const ShortestPathTree& tree, int target,
                  PathResult& result, std::string& errorMessage);
PathResult reversePath(const PathResult& path);
bool shortestPath(const Graph& g, int source, int target,
                  PathResult& result, std::string& errorMessage);

bool allPairsDijkstra(const Graph& g, DistanceMatrix& result, std::string& errorMessage);
DistanceMatrix floydWarshall(const Graph& g);
GraphEulerAnalysis analyzeGraph(const Graph& g);

}  // namespace amb
