#include "ambulance/graph.hpp"

#include <algorithm>
#include <cmath>

using namespace std;


string excelStyleLabel(int index) {
    string label;
    int number = index + 1;

    while (number > 0) {
        const int remainder = (number - 1) % 26;
        label.push_back('A' + remainder);
        number = (number - 1) / 26;
    }

    reverse(label.begin(), label.end());
    return label;
}

string Graph::nextAutoLabel() {
    while (true) {
        const string label = excelStyleLabel(autoLabelCounter_++);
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

string Graph::nextIntersectionLabel() {
    ++intersectionCounter_;
    return "I" + to_string(intersectionCounter_);
}

bool Graph::addNode(double x, double y, int& newNodeId) {
    return addNode(x, y, nextAutoLabel(), false, newNodeId);
}

bool Graph::addNode(double x, double y, const string& label, bool isIntersection,
                    int& newNodeId) {
    newNodeId = -1;

    if (!isfinite(x) || !isfinite(y)) {
        return false;
    }

    const Point newPosition{x, y};
    for (const auto& item : nodes_) {
        if (samePoint(item.second.pos(), newPosition)) {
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
    adj_[newNode.id] = set<int>();

    newNodeId = nextNodeId_;
    ++nextNodeId_;
    return true;
}

bool Graph::moveNode(int nodeId, double x, double y, bool recalcEdges) {
    if (!isfinite(x) || !isfinite(y)) {
        return false;
    }

    auto nodeIt = nodes_.find(nodeId);
    auto adjacentIt = adj_.find(nodeId);
    if (nodeIt == nodes_.end() || adjacentIt == adj_.end()) {
        return false;
    }

    const Point newPosition{x, y};
    for (const auto& item : nodes_) {
        if (item.first != nodeId && samePoint(item.second.pos(), newPosition)) {
            return false;
        }
    }

    nodeIt->second.x = x;
    nodeIt->second.y = y;

    if (recalcEdges) {
        for (int edgeId : adjacentIt->second) {
            Edge& edge = edges_.find(edgeId)->second;
            const Node& fromNode = nodes_.find(edge.u)->second;
            const Node& toNode = nodes_.find(edge.v)->second;
            const double distancePx = distance(fromNode.pos(), toNode.pos());

            edge.lengthKm = max(1e-4, pixelsToKm(distancePx));
            edge.timeH = travelTimeHours(edge.lengthKm, edge.speedKmh);
            edge.timeMin = travelTimeMinutes(edge.lengthKm, edge.speedKmh);
        }
    }

    return true;
}

bool Graph::removeNode(int nodeId) {
    auto adjacentIt = adj_.find(nodeId);
    if (adjacentIt == adj_.end()) {
        return false;
    }

    // Copy danh sach canh truoc vi removeEdge se thay doi adj_.
    const vector<int> connectedEdges(adjacentIt->second.begin(), adjacentIt->second.end());
    for (int edgeId : connectedEdges) {
        removeEdge(edgeId);
    }

    adj_.erase(nodeId);
    nodes_.erase(nodeId);
    return true;
}

bool Graph::addEdge(int u, int v, RoadType type, double lengthKm, double speedKmh,
                    int& newEdgeId) {
    newEdgeId = -1;

    auto fromIt = nodes_.find(u);
    auto toIt = nodes_.find(v);
    if (fromIt == nodes_.end() || toIt == nodes_.end() || u == v) {
        return false;
    }

    const double defaultSpeed = defaultSpeedKmh(type);
    if (defaultSpeed <= 0.0) {
        return false;
    }

    if (!isfinite(speedKmh)) {
        return false;
    }

    if (speedKmh <= 0.0) {
        speedKmh = defaultSpeed;
    }

    if (lengthKm <= 0.0) {
        const double distancePx = distance(fromIt->second.pos(), toIt->second.pos());
        lengthKm = pixelsToKm(distancePx);
    }

    if (!isfinite(lengthKm) || lengthKm <= 0.0) {
        return false;
    }

    if (findEdge(u, v) != -1) {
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
                            int& newEdgeId) {
    newEdgeId = -1;

    auto fromIt = nodes_.find(u);
    auto toIt = nodes_.find(v);
    if (fromIt == nodes_.end() || toIt == nodes_.end() || u == v) {
        return false;
    }
    if (!isfinite(lengthKm) || lengthKm <= 0.0) {
        return false;
    }
    if (!isfinite(timeMin) || timeMin <= 0.0) {
        return false;
    }

    if (findEdge(u, v) != -1) {
        return false;
    }

    const double timeH = timeMin / MINUTES_PER_HOUR;
    const double speedKmh = lengthKm / timeH;
    if (!isfinite(speedKmh) || speedKmh <= 0.0) {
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

bool Graph::removeEdge(int edgeId) {

    auto edgeIt = edges_.find(edgeId);
    if (edgeIt == edges_.end()) {
        return false;
    }

    auto fromIt = adj_.find(edgeIt->second.u);
    auto toIt = adj_.find(edgeIt->second.v);
    if (fromIt == adj_.end() || toIt == adj_.end()) {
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

vector<Edge> Graph::getIncidentEdges(int nodeId) const {
    vector<Edge> result;

    auto it = adj_.find(nodeId);
    if (it == adj_.end()) {
        return result;
    }

    for (int edgeId : it->second) {
        auto edgeIt = edges_.find(edgeId);
        if (edgeIt != edges_.end()) {
            result.push_back(edgeIt->second);
        }
    }

    return result;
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

vector<int> Graph::nodeIds() const {
    vector<int> ids;
    ids.reserve(nodes_.size());
    for (const auto& item : nodes_) {
        ids.push_back(item.first);
    }
    return ids;
}

vector<int> Graph::edgeIds() const {
    vector<int> ids;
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

bool Graph::checkInvariants() const {
    if (adj_.size() != nodes_.size()) {
        return false;
    }

    set<pair<int, int>> seenPairs;
    for (const auto& item : edges_) {
        const Edge& currentEdge = item.second;
        if (currentEdge.id != item.first) {
            return false;
        }
        if (!hasNode(currentEdge.u) || !hasNode(currentEdge.v)) {
            return false;
        }
        if (currentEdge.u == currentEdge.v) {
            return false;
        }

        auto fromIt = adj_.find(currentEdge.u);
        auto toIt = adj_.find(currentEdge.v);
        if (fromIt == adj_.end() || toIt == adj_.end() ||
            !fromIt->second.count(currentEdge.id) || !toIt->second.count(currentEdge.id)) {
            return false;
        }

        const auto key = make_pair(min(currentEdge.u, currentEdge.v),
                                        max(currentEdge.u, currentEdge.v));
        if (!seenPairs.insert(key).second) {
            return false;
        }
        if (!(currentEdge.lengthKm > 0.0) || !(currentEdge.timeH > 0.0)) {
            return false;
        }
        if (fabs(currentEdge.timeH - currentEdge.lengthKm / currentEdge.speedKmh) > 1e-12) {
            return false;
        }
    }

    for (const auto& item : adj_) {
        if (!hasNode(item.first)) {
            return false;
        }
        for (int edgeId : item.second) {
            auto edgeIt = edges_.find(edgeId);
            if (edgeIt == edges_.end()) {
                return false;
            }
            if (edgeIt->second.u != item.first && edgeIt->second.v != item.first) {
                return false;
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
