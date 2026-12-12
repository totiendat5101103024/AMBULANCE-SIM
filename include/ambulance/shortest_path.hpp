// shortest_path.hpp - Dijkstra va ma tran khoang cach.
#pragma once

#include <map>
#include <vector>

#include "ambulance/graph.hpp"

// Thoi gian dai dien cho truong hop khong co duong di.
// Day la moc rat lon; cac module khong can lap lai con so nay.
const double INFINITE_TIME = 1e15;

struct ShortestPathTree {
    int source = -1;
    std::map<int, double> dist;
    std::map<int, int> parentNode;
};

struct PathResult {
    bool reachable = false;
    // Neu reachable = false thi timeH va timeMin khong duoc su dung.
    double timeH = INFINITE_TIME;
    double timeMin = INFINITE_TIME;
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
bool dijkstra(const Graph& doThi, int dinhNguon, ShortestPathTree& ketQua);

// Truy nguoc duong di tu dinhNguon den dinhDich dua tren ket qua Dijkstra.
bool pathFromTree(const Graph& doThi, const ShortestPathTree& cayDuongDi,
                  int dinhDich, PathResult& ketQua);
PathResult reversePath(const PathResult& duongDi);
bool findShortestPath(const Graph& doThi, int dinhNguon, int dinhDich,
                      PathResult& ketQua);

// Chay Dijkstra tu tung dinh de tao ma tran khoang cach.
bool allPairsDijkstra(const Graph& doThi, DistanceMatrix& maTranKetQua);
