#include "ambulance/shortest_path.hpp"

#include <algorithm>
#include <functional>
#include <queue>

#include "ambulance/road_type.hpp"

namespace amb {

double ShortestPathTree::distanceTo(int nodeId) const {
    auto it = dist.find(nodeId);
    if (it == dist.end()) {
        return INF;
    }
    return it->second;
}

// Dijkstra: tim thoi gian ngan nhat tu mot dinh den cac dinh con lai.
bool dijkstra(const Graph& graph, int source, ShortestPathTree& result) {
    result = ShortestPathTree();

    if (!graph.hasNode(source)) {
        return false;
    }

    // Buoc 1: Khoi tao dinh bat dau.
    result.source = source;
    result.dist[source] = 0.0;

    // Buoc 2: Dua dinh co thoi gian nho nhat vao hang doi uu tien.
    using QueueItem = std::pair<double, int>;
    std::priority_queue<QueueItem, std::vector<QueueItem>,
                        std::greater<QueueItem>> pending;
    pending.push({0.0, source});

    // Buoc 3: Lay tung dinh ra va cap nhat cac dinh ke.
    while (!pending.empty()) {
        const QueueItem current = pending.top();
        pending.pop();

        const double currentTime = current.first;
        const int currentNode = current.second;

        // Bo qua ket qua cu neu dinh nay da co thoi gian tot hon.
        if (currentTime > result.distanceTo(currentNode)) {
            continue;
        }

        // Danh sach ke chi chua ID cua cac canh dang ton tai trong Graph.
        std::vector<int> edgeIds;
        graph.getIncidentEdges(currentNode, edgeIds);

        for (int edgeId : edgeIds) {
            Edge edge;
            graph.getEdge(edgeId, edge);

            const int nextNode = edge.other(currentNode);
            const double newTime = currentTime + edge.timeH;

            if (newTime < result.distanceTo(nextNode)) {
                result.dist[nextNode] = newTime;
                result.parentEdge[nextNode] = edgeId;
                pending.push({newTime, nextNode});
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

    if (!tree.reachable(target)) {
        return true;
    }

    result.reachable = true;
    result.timeH = tree.distanceTo(target);
    result.timeMin = result.timeH * MINUTES_PER_HOUR;

    int currentNode = target;
    result.nodes.push_back(currentNode);

    while (currentNode != tree.source) {
        auto parent = tree.parentEdge.find(currentNode);
        if (parent == tree.parentEdge.end()) {
            return false;
        }

        Edge edge;
        graph.getEdge(parent->second, edge);

        result.edges.push_back(edge.id);
        result.lengthKm += edge.lengthKm;
        currentNode = edge.other(currentNode);
        result.nodes.push_back(currentNode);
    }

    std::reverse(result.nodes.begin(), result.nodes.end());
    std::reverse(result.edges.begin(), result.edges.end());
    return true;
}

PathResult reversePath(const PathResult& path) {
    PathResult result = path;
    std::reverse(result.nodes.begin(), result.nodes.end());
    std::reverse(result.edges.begin(), result.edges.end());
    return result;
}

bool shortestPath(const Graph& graph, int source, int target, PathResult& result) {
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
    result.time.assign(count, std::vector<double>(count, INF));

    for (int i = 0; i < count; i++) {
        ShortestPathTree tree;
        if (!dijkstra(graph, result.nodeIds[i], tree)) {
            return false;
        }

        for (int j = 0; j < count; j++) {
            result.time[i][j] = tree.distanceTo(result.nodeIds[j]);
        }
    }

    return true;
}


}  // namespace amb
