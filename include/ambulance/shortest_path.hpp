// shortest_path.hpp - Dijkstra va ma tran khoang cach.
#pragma once

#include <map>
#include <vector>

#include "ambulance/graph.hpp"

using namespace std;


struct ShortestPathTree {
    int source = -1;
    map<int, double> dist;
    map<int, int> parentNode;
};

struct PathResult {
    bool reachable = false;
    // 1e15 la gia tri rat lon, dung khi chua tim thay duong di.
    double timeH = 1e15;
    double timeMin = 1e15;
    double lengthKm = 0.0;
    vector<int> nodes;
    vector<int> edges;
};

struct DistanceMatrix {
    vector<int> nodeIds;
    vector<vector<double>> time;

    int size() const { return nodeIds.size(); }
};


// Dijkstra tim duong di ngan nhat tu mot dinh den tat ca dinh con lai.
bool dijkstra(const Graph& graph, int source, ShortestPathTree& result);

// Truy nguoc duong di tu source den target dua tren ket qua Dijkstra.
bool pathFromTree(const Graph& graph, const ShortestPathTree& tree, int target,
                  PathResult& result);
PathResult reversePath(const PathResult& path);
bool findShortestPath(const Graph& graph, int source, int target, PathResult& result);

// Chay Dijkstra tu tung dinh de tao ma tran khoang cach.
bool allPairsDijkstra(const Graph& graph, DistanceMatrix& result);
