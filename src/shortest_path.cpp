#include "ambulance/shortest_path.hpp"

#include <algorithm>
#include <functional>
#include <queue>
#include <unordered_set>
#include <utility>

namespace amb {

double ShortestPathTree::distanceTo(int nodeId) const {
    auto it = dist.find(nodeId);
    if (it == dist.end()) {
        return INF;
    }
    return it->second;
}

bool DistanceMatrix::getDistance(int fromNodeId, int toNodeId, double& result) const {
    result = INF;
    auto fromIt = indexOf.find(fromNodeId);
    auto toIt = indexOf.find(toNodeId);
    if (fromIt == indexOf.end() || toIt == indexOf.end()) {
        return false;
    }

    const int fromIndex = fromIt->second;
    const int toIndex = toIt->second;
    const int rowCount = time.size();
    if (fromIndex < 0 || fromIndex >= rowCount) {
        return false;
    }
    const int columnCount = time[fromIndex].size();
    if (toIndex < 0 || toIndex >= columnCount) {
        return false;
    }

    result = time[fromIndex][toIndex];
    return true;
}

bool dijkstra(const Graph& graph, int source, ShortestPathTree& result,
              std::string& errorMessage) {
    errorMessage.clear();
    result = ShortestPathTree();

    if (!graph.hasNode(source)) {
        errorMessage = "Không tồn tại điểm nguồn " + std::to_string(source);
        return false;
    }

    result.source = source;
    result.dist[source] = 0.0;

    using QueueItem = std::pair<double, int>;
    std::priority_queue<QueueItem, std::vector<QueueItem>, std::greater<QueueItem>> queue;
    queue.push({0.0, source});

    while (!queue.empty()) {
        const double currentDistance = queue.top().first;
        const int currentNodeId = queue.top().second;
        queue.pop();

        if (currentDistance > result.dist[currentNodeId]) {
            continue;
        }

        std::vector<int> connectedEdges;
        if (!graph.getIncidentEdges(currentNodeId, connectedEdges)) {
            errorMessage = "Không tìm thấy danh sách cạnh kề của điểm " +
                           std::to_string(currentNodeId);
            return false;
        }

        for (int edgeId : connectedEdges) {
            Edge currentEdge;
            if (!graph.getEdge(edgeId, currentEdge)) {
                errorMessage = "Không tìm thấy cạnh " + std::to_string(edgeId);
                return false;
            }

            const int nextNodeId = currentEdge.other(currentNodeId);
            const double newDistance = currentDistance + currentEdge.timeH;
            auto distanceIt = result.dist.find(nextNodeId);

            if (distanceIt == result.dist.end() || newDistance < distanceIt->second) {
                result.dist[nextNodeId] = newDistance;
                result.parentEdge[nextNodeId] = edgeId;
                queue.push({newDistance, nextNodeId});
            }
        }
    }

    return true;
}

bool pathFromTree(const Graph& graph, const ShortestPathTree& tree, int target,
                  PathResult& result, std::string& errorMessage) {
    errorMessage.clear();
    result = PathResult();

    if (!graph.hasNode(target)) {
        errorMessage = "Không tồn tại điểm đích " + std::to_string(target);
        return false;
    }

    if (!tree.reachable(target)) {
        // Khong co duong di la ket qua hop le, khong phai loi chuong trinh.
        result.reachable = false;
        return true;
    }

    result.reachable = true;
    result.timeH = tree.distanceTo(target);
    result.timeMin = result.timeH * MINUTES_PER_HOUR;

    int currentNodeId = target;
    result.nodes.push_back(currentNodeId);

    while (currentNodeId != tree.source) {
        auto parentIt = tree.parentEdge.find(currentNodeId);
        if (parentIt == tree.parentEdge.end()) {
            errorMessage = "Không thể truy vết đường đi ngắn nhất";
            result = PathResult();
            return false;
        }

        const int edgeId = parentIt->second;
        Edge currentEdge;
        if (!graph.getEdge(edgeId, currentEdge)) {
            errorMessage = "Không tìm thấy cạnh khi truy vết đường đi";
            result = PathResult();
            return false;
        }

        result.edges.push_back(edgeId);
        result.lengthKm += currentEdge.lengthKm;
        currentNodeId = currentEdge.other(currentNodeId);
        result.nodes.push_back(currentNodeId);
    }

    std::reverse(result.nodes.begin(), result.nodes.end());
    std::reverse(result.edges.begin(), result.edges.end());
    return true;
}

PathResult reversePath(const PathResult& path) {
    PathResult reversed = path;
    std::reverse(reversed.nodes.begin(), reversed.nodes.end());
    std::reverse(reversed.edges.begin(), reversed.edges.end());
    return reversed;
}

bool shortestPath(const Graph& graph, int source, int target,
                  PathResult& result, std::string& errorMessage) {
    ShortestPathTree tree;
    if (!dijkstra(graph, source, tree, errorMessage)) {
        result = PathResult();
        return false;
    }

    return pathFromTree(graph, tree, target, result, errorMessage);
}

namespace {

DistanceMatrix createEmptyMatrix(const Graph& graph) {
    DistanceMatrix matrix;
    matrix.nodeIds = graph.nodeIds();

    const int count = matrix.nodeIds.size();
    for (int i = 0; i < count; ++i) {
        matrix.indexOf[matrix.nodeIds[i]] = i;
    }
    matrix.time.assign(count, std::vector<double>(count, INF));
    return matrix;
}

}  // namespace

bool allPairsDijkstra(const Graph& graph, DistanceMatrix& result,
                      std::string& errorMessage) {
    errorMessage.clear();
    result = createEmptyMatrix(graph);

    for (int i = 0; i < result.size(); ++i) {
        ShortestPathTree tree;
        if (!dijkstra(graph, result.nodeIds[i], tree, errorMessage)) {
            result = DistanceMatrix();
            return false;
        }

        for (const auto& item : tree.dist) {
            auto indexIt = result.indexOf.find(item.first);
            if (indexIt == result.indexOf.end()) {
                errorMessage = "Không tìm thấy chỉ số đỉnh trong ma trận khoảng cách";
                result = DistanceMatrix();
                return false;
            }

            const int column = indexIt->second;
            const int columnCount = result.time[i].size();
            if (column < 0 || column >= columnCount) {
                errorMessage = "Chỉ số cột trong ma trận khoảng cách không hợp lệ";
                result = DistanceMatrix();
                return false;
            }
            result.time[i][column] = item.second;
        }
    }

    return true;
}

DistanceMatrix floydWarshall(const Graph& graph) {
    DistanceMatrix matrix = createEmptyMatrix(graph);
    const int count = matrix.size();

    for (int i = 0; i < count; ++i) {
        matrix.time[i][i] = 0.0;
    }

    for (int edgeId : graph.edgeIds()) {
        Edge currentEdge;
        if (!graph.getEdge(edgeId, currentEdge)) {
            continue;
        }

        const auto fromIt = matrix.indexOf.find(currentEdge.u);
        const auto toIt = matrix.indexOf.find(currentEdge.v);
        if (fromIt == matrix.indexOf.end() || toIt == matrix.indexOf.end()) {
            continue;
        }

        const int fromIndex = fromIt->second;
        const int toIndex = toIt->second;
        matrix.time[fromIndex][toIndex] = std::min(matrix.time[fromIndex][toIndex], currentEdge.timeH);
        matrix.time[toIndex][fromIndex] = std::min(matrix.time[toIndex][fromIndex], currentEdge.timeH);
    }

    for (int k = 0; k < count; ++k) {
        for (int i = 0; i < count; ++i) {
            for (int j = 0; j < count; ++j) {
                const double throughK = matrix.time[i][k] + matrix.time[k][j];
                if (throughK < matrix.time[i][j]) {
                    matrix.time[i][j] = throughK;
                }
            }
        }
    }

    return matrix;
}

GraphEulerAnalysis analyzeGraph(const Graph& graph) {
    GraphEulerAnalysis analysis;
    const std::vector<int> nodeIds = graph.nodeIds();
    const std::vector<int> edgeIds = graph.edgeIds();

    analysis.vertices = nodeIds.size();
    analysis.edges = edgeIds.size();

    for (int edgeId : edgeIds) {
        Edge currentEdge;
        if (graph.getEdge(edgeId, currentEdge)) {
            analysis.totalLengthKm += currentEdge.lengthKm;
        }
    }

    if (analysis.vertices == 0) {
        analysis.faces = 1;
        return analysis;
    }

    std::unordered_set<int> visited;
    for (int startNodeId : nodeIds) {
        if (visited.count(startNodeId) > 0) {
            continue;
        }

        ++analysis.components;
        std::queue<int> queue;
        queue.push(startNodeId);
        visited.insert(startNodeId);

        while (!queue.empty()) {
            const int currentNodeId = queue.front();
            queue.pop();

            std::vector<int> connectedEdges;
            if (!graph.getIncidentEdges(currentNodeId, connectedEdges)) {
                continue;
            }

            for (int edgeId : connectedEdges) {
                Edge currentEdge;
                if (!graph.getEdge(edgeId, currentEdge)) {
                    continue;
                }

                const int nextNodeId = currentEdge.other(currentNodeId);
                if (visited.insert(nextNodeId).second) {
                    queue.push(nextNodeId);
                }
            }
        }
    }

    for (int nodeId : nodeIds) {
        std::vector<int> connectedEdges;
        if (!graph.getIncidentEdges(nodeId, connectedEdges)) {
            continue;
        }
        if (connectedEdges.size() % 2 != 0) {
            ++analysis.oddDegreeCount;
        }
    }

    analysis.faces = analysis.edges - analysis.vertices + analysis.components + 1;
    analysis.avgDegree = (2.0 * analysis.edges) / analysis.vertices;
    analysis.isConnected = analysis.components == 1;
    analysis.hasEulerCircuit = analysis.isConnected && analysis.edges > 0 && analysis.oddDegreeCount == 0;
    analysis.hasEulerPath = analysis.isConnected && analysis.edges > 0 &&
                            (analysis.oddDegreeCount == 0 || analysis.oddDegreeCount == 2);
    analysis.satisfiesPlanarBound = analysis.vertices < 3 || analysis.edges <= 3 * analysis.vertices - 6;
    return analysis;
}

}  // namespace amb
