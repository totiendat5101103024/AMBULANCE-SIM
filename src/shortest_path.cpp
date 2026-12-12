#include "ambulance/shortest_path.hpp"

#include <algorithm>
#include <functional>
#include <queue>

#include "ambulance/road_type.hpp"

using namespace std;

// Dijkstra: tim thoi gian ngan nhat tu mot dinh den cac dinh con lai.
bool dijkstra(const Graph& graph, int source, ShortestPathTree& result) {
    result = ShortestPathTree();

    if (!graph.hasNode(source)) {
        return false;
    }

    // Buoc 1: Gan tat ca dinh gia tri rat lon (chua tim thay duong).
    vector<int> nodeIds = graph.nodeIds();
    int nodeCount = graph.nodeCount();
    for (int i = 0; i < nodeCount; i++) {
        result.dist[nodeIds[i]] = 1e15;
    }

    result.source = source;
    result.dist[source] = 0.0;

    // Buoc 2: Dua dinh bat dau vao hang doi uu tien.
    priority_queue<pair<double, int>, vector<pair<double, int>>, greater<pair<double, int>>> pq;
    pq.push({0.0, source});

    // Buoc 3: Lay dinh co thoi gian nho nhat va duyet cac canh ke.
    while (!pq.empty()) {
        pair<double, int> current = pq.top();
        pq.pop();

        int currentNode = current.second;
        double currentTime = current.first;

        for (auto edge : graph.getIncidentEdges(currentNode)) {
            int nextNode = edge.other(currentNode);
            double newTime = currentTime + edge.timeH;

            if (newTime < result.dist[nextNode]) {
                result.dist[nextNode] = newTime;
                result.parentNode[nextNode] = currentNode;
                pq.push({newTime, nextNode});
            }
        }
    }

    return true;
}

// Truy nguoc tu dich ve nguon de lay danh sach dinh va canh tren duong di.
bool pathFromTree(const Graph& graph, const ShortestPathTree& tree, int target,
                  PathResult& result) {
    result = PathResult();

    if (!graph.hasNode(target)) {
        return false;
    }

    if (tree.dist.at(target) >= 1e15) {
        return true;
    }

    result.reachable = true;
    result.timeH = tree.dist.at(target);
    result.timeMin = result.timeH * MINUTES_PER_HOUR;

    int currentNode = target;
    result.nodes.push_back(currentNode);

    while (currentNode != tree.source) {
        int parentNode = tree.parentNode.at(currentNode);
        int edgeId = graph.findEdge(currentNode, parentNode);

        Edge edge;
        if (!graph.getEdge(edgeId, edge)) {
            return false;
        }

        result.edges.push_back(edgeId);
        result.lengthKm += edge.lengthKm;
        currentNode = parentNode;
        result.nodes.push_back(currentNode);
    }

    reverse(result.nodes.begin(), result.nodes.end());
    reverse(result.edges.begin(), result.edges.end());
    return true;
}

PathResult reversePath(const PathResult& path) {
    PathResult result = path;
    reverse(result.nodes.begin(), result.nodes.end());
    reverse(result.edges.begin(), result.edges.end());
    return result;
}

bool findShortestPath(const Graph& graph, int source, int target, PathResult& result) {
    result = PathResult();
    ShortestPathTree tree;
    if (!dijkstra(graph, source, tree)) {
        return false;
    }
    return pathFromTree(graph, tree, target, result);
}

// Tao ma tran thoi gian bang cach chay Dijkstra tu tung dinh.
bool allPairsDijkstra(const Graph& graph, DistanceMatrix& result) {
    result = DistanceMatrix();
    result.nodeIds = graph.nodeIds();

    const int count = result.size();
    result.time.assign(count, vector<double>(count, 1e15));

    for (int i = 0; i < count; i++) {
        ShortestPathTree tree;
        if (!dijkstra(graph, result.nodeIds[i], tree)) {
            return false;
        }

        for (int j = 0; j < count; j++) {
            result.time[i][j] = tree.dist[result.nodeIds[j]];
        }
    }

    return true;
}
