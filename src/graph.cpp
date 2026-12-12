#include "ambulance/graph.hpp"

#include <algorithm>
#include <cmath>

namespace amb {
namespace {

bool failInvariant(std::string* why, const std::string& message) {
    if (why != nullptr) {
        *why = message;
    }
    return false;
}

}  // namespace

std::string excelStyleLabel(int index) {
    std::string label;
    int number = index + 1;

    while (number > 0) {
        const int remainder = (number - 1) % 26;
        label.push_back('A' + remainder);
        number = (number - 1) / 26;
    }

    std::reverse(label.begin(), label.end());
    return label;
}

std::string Graph::nextAutoLabel() {
    while (true) {
        const std::string label = excelStyleLabel(autoLabelCounter_++);
        if (label == "I") {
            continue;
        }

        bool labelIsUsed = false;
        for (const auto& item : nodes_) {
            if (item.second.label == label) {
                labelIsUsed = true;
                break;
            }
        }

        if (!labelIsUsed) {
            return label;
        }
    }
}

std::string Graph::nextIntersectionLabel() {
    ++intersectionCounter_;
    return "I" + std::to_string(intersectionCounter_);
}

bool Graph::addNode(double x, double y, int& newNodeId, std::string& errorMessage) {
    return addNode(x, y, nextAutoLabel(), false, newNodeId, errorMessage);
}

bool Graph::addNode(double x, double y, const std::string& label, bool isIntersection,
                    int& newNodeId, std::string& errorMessage) {
    errorMessage.clear();
    newNodeId = -1;

    if (!std::isfinite(x) || !std::isfinite(y)) {
        errorMessage = "Tọa độ không hợp lệ";
        return false;
    }

    const Point newPosition{x, y};
    for (const auto& item : nodes_) {
        if (samePoint(item.second.pos(), newPosition)) {
            errorMessage = "Đã có điểm '" + item.second.label + "' tại vị trí này";
            return false;
        }
    }

    Node newNode;
    newNode.id = nextNodeId_;
    newNode.label = label;
    newNode.x = x;
    newNode.y = y;
    newNode.isIntersection = isIntersection;

    nodes_[newNode.id] = newNode;
    adj_[newNode.id] = std::set<int>();

    newNodeId = nextNodeId_;
    ++nextNodeId_;
    return true;
}

bool Graph::moveNode(int nodeId, double x, double y, bool recalcEdges, std::string& errorMessage) {
    errorMessage.clear();

    if (!std::isfinite(x) || !std::isfinite(y)) {
        errorMessage = "Tọa độ không hợp lệ";
        return false;
    }

    auto nodeIt = nodes_.find(nodeId);
    if (nodeIt == nodes_.end()) {
        errorMessage = "Không tồn tại điểm có id " + std::to_string(nodeId);
        return false;
    }

    const Point newPosition{x, y};
    for (const auto& item : nodes_) {
        if (item.first != nodeId && samePoint(item.second.pos(), newPosition)) {
            errorMessage = "Vị trí mới trùng với điểm '" + item.second.label + "'";
            return false;
        }
    }

    // Kiem tra het canh lien thuoc truoc khi thay doi toa do.
    // Neu cau truc do thi khong hop le, ham tra false va giu nguyen du lieu.
    auto adjacentIt = adj_.find(nodeId);
    if (adjacentIt == adj_.end()) {
        errorMessage = "Không tìm thấy danh sách kề của điểm";
        return false;
    }

    for (int edgeId : adjacentIt->second) {
        auto edgeIt = edges_.find(edgeId);
        if (edgeIt == edges_.end()) {
            errorMessage = "Danh sách kề chứa cạnh không tồn tại";
            return false;
        }

        if (nodes_.find(edgeIt->second.u) == nodes_.end() ||
            nodes_.find(edgeIt->second.v) == nodes_.end()) {
            errorMessage = "Cạnh đang tham chiếu đến điểm không tồn tại";
            return false;
        }
    }

    nodeIt->second.x = x;
    nodeIt->second.y = y;

    if (recalcEdges) {
        for (int edgeId : adjacentIt->second) {
            Edge& currentEdge = edges_.find(edgeId)->second;
            const Node& fromNode = nodes_.find(currentEdge.u)->second;
            const Node& toNode = nodes_.find(currentEdge.v)->second;
            const double distancePx = distance(fromNode.pos(), toNode.pos());

            currentEdge.lengthKm = std::max(1e-4, pixelsToKm(distancePx));
            currentEdge.timeH = travelTimeHours(currentEdge.lengthKm, currentEdge.speedKmh);
            currentEdge.timeMin = travelTimeMinutes(currentEdge.lengthKm, currentEdge.speedKmh);
        }
    }

    return true;
}

bool Graph::removeNode(int nodeId, std::string& errorMessage) {
    errorMessage.clear();

    Graph updatedGraph = *this;
    auto nodeIt = updatedGraph.nodes_.find(nodeId);
    if (nodeIt == updatedGraph.nodes_.end()) {
        errorMessage = "Không tồn tại điểm có id " + std::to_string(nodeId);
        return false;
    }

    auto adjacentIt = updatedGraph.adj_.find(nodeId);
    if (adjacentIt == updatedGraph.adj_.end()) {
        errorMessage = "Không tìm thấy danh sách kề của điểm";
        return false;
    }

    const std::set<int> connectedEdges = adjacentIt->second;
    for (int edgeId : connectedEdges) {
        if (!updatedGraph.removeEdge(edgeId, errorMessage)) {
            return false;
        }
    }

    updatedGraph.adj_.erase(nodeId);
    updatedGraph.nodes_.erase(nodeId);

    // Chi thay do thi goc sau khi tat ca thao tac xoa deu thanh cong.
    *this = updatedGraph;
    return true;
}

bool Graph::addEdge(int u, int v, RoadType type, double lengthKm, double speedKmh,
                    int& newEdgeId, std::string& errorMessage) {
    errorMessage.clear();
    newEdgeId = -1;

    if (!hasNode(u) || !hasNode(v)) {
        errorMessage = "Điểm đầu/cuối của cạnh không tồn tại";
        return false;
    }

    if (u == v) {
        errorMessage = "Không thể nối một điểm với chính nó";
        return false;
    }

    const double defaultSpeed = defaultSpeedKmh(type);
    if (defaultSpeed <= 0.0) {
        errorMessage = "Loại đường không hợp lệ";
        return false;
    }

    if (!std::isfinite(speedKmh)) {
        errorMessage = "Vận tốc phải là số hữu hạn";
        return false;
    }

    if (speedKmh <= 0.0) {
        speedKmh = defaultSpeed;
    }

    Node fromNode;
    Node toNode;
    if (!getNode(u, fromNode) || !getNode(v, toNode)) {
        errorMessage = "Không thể đọc thông tin điểm đầu/cuối";
        return false;
    }

    if (lengthKm <= 0.0) {
        const double distancePx = distance(fromNode.pos(), toNode.pos());
        lengthKm = pixelsToKm(distancePx);
    }

    if (!std::isfinite(lengthKm) || lengthKm <= 0.0) {
        errorMessage = "Quãng đường phải là số dương (km)";
        return false;
    }

    if (findEdge(u, v) != -1) {
        errorMessage = "Đã có đường nối " + fromNode.label + " - " + toNode.label;
        return false;
    }

    Edge newEdge;
    newEdge.id = nextEdgeId_;
    newEdge.u = u;
    newEdge.v = v;
    newEdge.type = type;
    newEdge.speedKmh = speedKmh;
    newEdge.lengthKm = lengthKm;
    newEdge.timeH = travelTimeHours(lengthKm, speedKmh);
    newEdge.timeMin = travelTimeMinutes(lengthKm, speedKmh);

    edges_[newEdge.id] = newEdge;
    adj_[u].insert(newEdge.id);
    adj_[v].insert(newEdge.id);

    newEdgeId = nextEdgeId_;
    ++nextEdgeId_;
    return true;
}

bool Graph::addEdgeWithTime(int u, int v, RoadType type, double lengthKm, double timeMin,
                            int& newEdgeId, std::string& errorMessage) {
    errorMessage.clear();
    newEdgeId = -1;

    if (!hasNode(u) || !hasNode(v)) {
        errorMessage = "Điểm đầu/cuối của cạnh không tồn tại";
        return false;
    }
    if (u == v) {
        errorMessage = "Không thể nối một điểm với chính nó";
        return false;
    }
    if (!std::isfinite(lengthKm) || lengthKm <= 0.0) {
        errorMessage = "Quãng đường phải là số dương (km)";
        return false;
    }
    if (!std::isfinite(timeMin) || timeMin <= 0.0) {
        errorMessage = "Thời gian di chuyển phải là số dương (phút)";
        return false;
    }

    Node fromNode;
    Node toNode;
    if (!getNode(u, fromNode) || !getNode(v, toNode)) {
        errorMessage = "Không thể đọc thông tin điểm đầu/cuối";
        return false;
    }
    if (findEdge(u, v) != -1) {
        errorMessage = "Đã có đường nối " + fromNode.label + " - " + toNode.label;
        return false;
    }

    const double timeH = timeMin / MINUTES_PER_HOUR;
    const double speedKmh = lengthKm / timeH;
    if (!std::isfinite(speedKmh) || speedKmh <= 0.0) {
        errorMessage = "Thời gian di chuyển không hợp lệ";
        return false;
    }

    Edge newEdge;
    newEdge.id = nextEdgeId_;
    newEdge.u = u;
    newEdge.v = v;
    newEdge.type = type;
    newEdge.speedKmh = speedKmh;
    newEdge.lengthKm = lengthKm;
    newEdge.timeH = timeH;
    newEdge.timeMin = timeMin;

    edges_[newEdge.id] = newEdge;
    adj_[u].insert(newEdge.id);
    adj_[v].insert(newEdge.id);

    newEdgeId = nextEdgeId_;
    ++nextEdgeId_;
    return true;
}

bool Graph::removeEdge(int edgeId, std::string& errorMessage) {
    errorMessage.clear();

    auto edgeIt = edges_.find(edgeId);
    if (edgeIt == edges_.end()) {
        errorMessage = "Không tồn tại cạnh có id " + std::to_string(edgeId);
        return false;
    }

    auto fromIt = adj_.find(edgeIt->second.u);
    auto toIt = adj_.find(edgeIt->second.v);
    if (fromIt == adj_.end() || toIt == adj_.end()) {
        errorMessage = "Không tìm thấy danh sách kề của cạnh";
        return false;
    }

    fromIt->second.erase(edgeId);
    toIt->second.erase(edgeId);
    edges_.erase(edgeIt);
    return true;
}

bool Graph::getNode(int nodeId, Node& result) const {
    result = Node();
    auto it = nodes_.find(nodeId);
    if (it == nodes_.end()) {
        return false;
    }

    result = it->second;
    return true;
}

bool Graph::getEdge(int edgeId, Edge& result) const {
    result = Edge();
    auto it = edges_.find(edgeId);
    if (it == edges_.end()) {
        return false;
    }

    result = it->second;
    return true;
}

bool Graph::getIncidentEdges(int nodeId, std::vector<int>& result) const {
    auto it = adj_.find(nodeId);
    if (it == adj_.end()) {
        result.clear();
        return false;
    }

    result.assign(it->second.begin(), it->second.end());
    return true;
}

bool Graph::hasNode(int nodeId) const {
    return nodes_.count(nodeId) > 0;
}

bool Graph::hasEdge(int edgeId) const {
    return edges_.count(edgeId) > 0;
}

int Graph::findEdge(int u, int v) const {
    auto adjacentIt = adj_.find(u);
    if (adjacentIt == adj_.end()) {
        return -1;
    }

    for (int edgeId : adjacentIt->second) {
        auto edgeIt = edges_.find(edgeId);
        if (edgeIt != edges_.end() && edgeIt->second.other(u) == v) {
            return edgeId;
        }
    }

    return -1;
}

std::vector<int> Graph::nodeIds() const {
    std::vector<int> ids;
    ids.reserve(nodes_.size());
    for (const auto& item : nodes_) {
        ids.push_back(item.first);
    }
    return ids;
}

std::vector<int> Graph::edgeIds() const {
    std::vector<int> ids;
    ids.reserve(edges_.size());
    for (const auto& item : edges_) {
        ids.push_back(item.first);
    }
    return ids;
}

int Graph::findNodeNear(Point point, double radius) const {
    int bestId = -1;
    double bestDistance = radius;

    for (const auto& item : nodes_) {
        const double currentDistance = distance(item.second.pos(), point);
        if (currentDistance <= bestDistance) {
            bestDistance = currentDistance;
            bestId = item.first;
        }
    }

    return bestId;
}

bool Graph::checkInvariants(std::string* why) const {
    if (adj_.size() != nodes_.size()) {
        return failInvariant(why, "adj_ và nodes_ lệch kích thước");
    }

    std::set<std::pair<int, int>> seenPairs;
    for (const auto& item : edges_) {
        const Edge& currentEdge = item.second;
        if (currentEdge.id != item.first) {
            return failInvariant(why, "id cạnh không khớp khóa");
        }
        if (!hasNode(currentEdge.u) || !hasNode(currentEdge.v)) {
            return failInvariant(why, "cạnh mồ côi " + std::to_string(currentEdge.id));
        }
        if (currentEdge.u == currentEdge.v) {
            return failInvariant(why, "khuyên tại cạnh " + std::to_string(currentEdge.id));
        }

        auto fromIt = adj_.find(currentEdge.u);
        auto toIt = adj_.find(currentEdge.v);
        if (fromIt == adj_.end() || toIt == adj_.end() ||
            !fromIt->second.count(currentEdge.id) || !toIt->second.count(currentEdge.id)) {
            return failInvariant(why, "cạnh " + std::to_string(currentEdge.id) + " thiếu trong danh sách kề");
        }

        const auto key = std::make_pair(std::min(currentEdge.u, currentEdge.v),
                                        std::max(currentEdge.u, currentEdge.v));
        if (!seenPairs.insert(key).second) {
            return failInvariant(why, "cạnh song song " + std::to_string(currentEdge.id));
        }
        if (!(currentEdge.lengthKm > 0.0) || !(currentEdge.timeH > 0.0)) {
            return failInvariant(why, "trọng số không dương");
        }
        if (std::fabs(currentEdge.timeH - currentEdge.lengthKm / currentEdge.speedKmh) > 1e-12) {
            return failInvariant(why, "t != s/v");
        }
    }

    for (const auto& item : adj_) {
        if (!hasNode(item.first)) {
            return failInvariant(why, "adj_ chứa đỉnh không tồn tại");
        }
        for (int edgeId : item.second) {
            auto edgeIt = edges_.find(edgeId);
            if (edgeIt == edges_.end()) {
                return failInvariant(why, "adj_ trỏ tới cạnh đã xóa");
            }
            if (edgeIt->second.u != item.first && edgeIt->second.v != item.first) {
                return failInvariant(why, "adj_ chứa cạnh không kề");
            }
        }
    }

    return true;
}

void Graph::clear() {
    nodes_.clear();
    edges_.clear();
    adj_.clear();
    nextNodeId_ = 0;
    nextEdgeId_ = 0;
    autoLabelCounter_ = 0;
    intersectionCounter_ = 0;
}

}  // namespace amb
