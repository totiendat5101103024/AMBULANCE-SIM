#include "ambulance/core_api.hpp"

#include <algorithm>
#include <cmath>
#include <limits>
#include <set>
#include <utility>

#include "ambulance/dispatch.hpp"
#include "ambulance/json_reader.hpp"
#include "ambulance/json_writer.hpp"
#include "ambulance/road_type.hpp"
#include "ambulance/shortest_path.hpp"
#include "ambulance/station_placement.hpp"
#include "ambulance/stations.hpp"

namespace amb {
namespace {

struct StationInput {
    int payloadNodeId = -1;
    int capacity = 0;
    int available = 0;
};

bool compareStationInputByPayloadNodeId(const StationInput& left,
                                        const StationInput& right) {
    return left.payloadNodeId < right.payloadNodeId;
}

bool readInt(const JsonValue& value, int& result) {
    if (!value.isNumber()) return false;
    const double number = value.asNumber();
    if (!std::isfinite(number) || std::floor(number) != number) return false;
    if (number < std::numeric_limits<int>::min() ||
        number > std::numeric_limits<int>::max()) {
        return false;
    }
    result = number;
    return true;
}

bool readNumber(const JsonValue& value, double& result) {
    if (!value.isNumber()) return false;
    const double number = value.asNumber();
    if (!std::isfinite(number)) return false;
    result = number;
    return true;
}

std::string describeIndex(const char* what, int index) {
    return std::string(what) + "[" + std::to_string(index) + "]";
}

}  // namespace

std::string CoreApi::backend() {
    return "{\"ok\":true,\"backend\":\"wasm-cpp\"}";
}

std::string CoreApi::errorAt(const std::string& location) const {
    JsonWriter writer;
    writer.beginObject();
    writer.field("ok", false);
    writer.field("error", location);
    writer.endObject();
    return writer.str();
}

bool CoreApi::requireLoaded() const {
    return loaded_;
}

bool CoreApi::toInternalNode(int payloadId, int& internalId) const {
    const auto it = nodePayloadToInternal_.find(payloadId);
    if (it == nodePayloadToInternal_.end()) return false;
    internalId = it->second;
    return true;
}

int CoreApi::toPayloadNode(int internalId) const {
    const auto it = nodeInternalToPayload_.find(internalId);
    return it == nodeInternalToPayload_.end() ? internalId : it->second;
}

int CoreApi::toPayloadEdge(int internalId) const {
    const auto it = edgeInternalToPayload_.find(internalId);
    return it == edgeInternalToPayload_.end() ? internalId : it->second;
}

std::string CoreApi::loadGraph(const std::string& payloadJson) {
    JsonValue root;
    if (!parseJson(payloadJson, root)) {
        return errorAt("loadGraph/json");
    }
    if (!root.isObject()) {
        return errorAt("loadGraph/root");
    }

    const JsonValue* nodes = root.find("nodes");
    const JsonValue* edges = root.find("edges");
    if (nodes == nullptr || !nodes->isArray()) {
        return errorAt("loadGraph/nodes");
    }
    if (edges == nullptr || !edges->isArray()) {
        return errorAt("loadGraph/edges");
    }
    if (nodes->empty()) {
        return errorAt("loadGraph/empty");
    }

    // Bắt đầu trạng thái mới; nếu lỗi giữa chừng thì reset sạch.
    graph_.clear();
    loaded_ = false;
    nodePayloadToInternal_.clear();
    nodeInternalToPayload_.clear();
    edgeInternalToPayload_.clear();
    nodeIdsPayloadOrder_.clear();
    edgeIdsPayloadOrder_.clear();
    for (int i = 0; i < nodes->size(); ++i) {
        const JsonValue* node = nodes->at(i);
        if (node == nullptr || !node->isObject()) {
            graph_.clear();
            return errorAt(describeIndex("loadGraph/nodes", i));
        }

        const JsonValue* idValue = node->find("id");
        int payloadId = 0;
        if (idValue == nullptr || !readInt(*idValue, payloadId)) {
            graph_.clear();
            return errorAt(describeIndex("loadGraph/nodes", i) + "/id");
        }
        if (nodePayloadToInternal_.count(payloadId) != 0) {
            graph_.clear();
            return errorAt("loadGraph/duplicate-node-id");
        }

        const JsonValue* xValue = node->find("x");
        const JsonValue* yValue = node->find("y");
        double x = 0.0;
        double y = 0.0;
        if (xValue == nullptr || !readNumber(*xValue, x) ||
            yValue == nullptr || !readNumber(*yValue, y)) {
            graph_.clear();
            return errorAt(describeIndex("loadGraph/nodes", i) + "/position");
        }

        std::string label = "N" + std::to_string(payloadId);
        const JsonValue* labelValue = node->find("label");
        if (labelValue != nullptr && labelValue->isString()) {
            label = labelValue->asString();
        }
        bool isIntersection = false;
        const JsonValue* intersectionValue = node->find("isIntersection");
        if (intersectionValue != nullptr && intersectionValue->isBool()) {
            isIntersection = intersectionValue->asBool();
        }

        int internalId = -1;
        if (!graph_.addNode(x, y, label, isIntersection, internalId)) {
            graph_.clear();
            return errorAt(describeIndex("loadGraph/nodes", i) + "/addNode");
        }
        nodePayloadToInternal_[payloadId] = internalId;
        nodeInternalToPayload_[internalId] = payloadId;
        nodeIdsPayloadOrder_.push_back(payloadId);
    }

    std::set<int> seenEdgeIds;
    for (int i = 0; i < edges->size(); ++i) {
        const JsonValue* edge = edges->at(i);
        if (edge == nullptr || !edge->isObject()) {
            graph_.clear();
            return errorAt(describeIndex("loadGraph/edges", i));
        }

        const JsonValue* idValue = edge->find("id");
        int payloadId = 0;
        if (idValue == nullptr || !readInt(*idValue, payloadId)) {
            graph_.clear();
            return errorAt(describeIndex("loadGraph/edges", i) + "/id");
        }
        if (!seenEdgeIds.insert(payloadId).second) {
            graph_.clear();
            return errorAt("loadGraph/duplicate-edge-id");
        }

        const JsonValue* uValue = edge->find("u");
        const JsonValue* vValue = edge->find("v");
        int payloadU = 0;
        int payloadV = 0;
        if (uValue == nullptr || !readInt(*uValue, payloadU) ||
            vValue == nullptr || !readInt(*vValue, payloadV)) {
            graph_.clear();
            return errorAt(describeIndex("loadGraph/edges", i) + "/endpoints");
        }

        int internalU = -1;
        int internalV = -1;
        if (!toInternalNode(payloadU, internalU) || !toInternalNode(payloadV, internalV)) {
            graph_.clear();
            return errorAt(describeIndex("loadGraph/edges", i) + "/node-reference");
        }

        const JsonValue* lengthValue = edge->find("lengthKm");
        double lengthKm = 0.0;
        if (lengthValue == nullptr || !readNumber(*lengthValue, lengthKm) || lengthKm <= 0.0) {
            graph_.clear();
            return errorAt(describeIndex("loadGraph/edges", i) + "/lengthKm");
        }

        RoadType type = RoadType::Local;
        const JsonValue* typeValue = edge->find("roadType");
        if (typeValue != nullptr && typeValue->isString()) {
            RoadType parsed = RoadType::Local;
            if (!roadTypeFromString(typeValue->asString(), parsed)) {
                graph_.clear();
                return errorAt(describeIndex("loadGraph/edges", i) + "/roadType");
            }
            type = parsed;
        }

        int internalEdge = -1;
        bool added = false;
        const JsonValue* timeValue = edge->find("timeMin");
        if (timeValue != nullptr) {
            double timeMin = 0.0;
            if (!readNumber(*timeValue, timeMin) || timeMin <= 0.0) {
                graph_.clear();
                return errorAt(describeIndex("loadGraph/edges", i) + "/timeMin");
            }
            added = graph_.addEdgeWithTime(internalU, internalV, type, lengthKm, timeMin,
                                           internalEdge);
        } else {
            double speedKmh = 0.0;
            const JsonValue* speedValue = edge->find("speedKmh");
            if (speedValue != nullptr) {
                if (!readNumber(*speedValue, speedKmh) || speedKmh <= 0.0) {
                    graph_.clear();
                    return errorAt(describeIndex("loadGraph/edges", i) + "/speedKmh");
                }
            }
            added = graph_.addEdge(internalU, internalV, type, lengthKm, speedKmh,
                                   internalEdge);
        }

        if (!added) {
            graph_.clear();
            return errorAt(describeIndex("loadGraph/edges", i) + "/addEdge");
        }
        edgeInternalToPayload_[internalEdge] = payloadId;
        edgeIdsPayloadOrder_.push_back(payloadId);
    }

    loaded_ = true;

    JsonWriter writer;
    writer.beginObject();
    writer.field("ok", true);
    writer.field("nodeCount", graph_.nodeCount());
    writer.field("edgeCount", graph_.edgeCount());
    writer.key("nodeIds").beginArray();
    for (int id : nodeIdsPayloadOrder_) writer.value(id);
    writer.endArray();
    writer.key("edgeIds").beginArray();
    for (int id : edgeIdsPayloadOrder_) writer.value(id);
    writer.endArray();
    writer.endObject();
    return writer.str();
}

std::string CoreApi::graphInfo() const {
    JsonWriter writer;
    writer.beginObject();
    writer.field("ok", true);
    writer.field("backend", "wasm-cpp");
    writer.field("loaded", loaded_);
    writer.field("nodeCount", graph_.nodeCount());
    writer.field("edgeCount", graph_.edgeCount());
    writer.key("nodeIds").beginArray();
    for (int id : nodeIdsPayloadOrder_) writer.value(id);
    writer.endArray();
    writer.key("edgeIds").beginArray();
    for (int id : edgeIdsPayloadOrder_) writer.value(id);
    writer.endArray();
    writer.endObject();
    return writer.str();
}

std::string CoreApi::shortestPath(int sourceId, int targetId) const {
    if (!requireLoaded()) return errorAt("graph/not-loaded");

    int source = -1;
    int target = -1;
    if (!toInternalNode(sourceId, source)) {
        return errorAt("shortestPath/source");
    }
    if (!toInternalNode(targetId, target)) {
        return errorAt("shortestPath/target");
    }

    PathResult path;
    if (!amb::shortestPath(graph_, source, target, path)) {
        return errorAt("shortestPath/dijkstra");
    }

    JsonWriter writer;
    writer.beginObject();
    writer.field("ok", true);
    writer.field("reachable", path.reachable);
    writer.field("source", sourceId);
    writer.field("target", targetId);

    if (path.reachable) {
        writer.field("timeMin", path.timeMin);
        writer.field("lengthKm", path.lengthKm);
        writer.key("nodes").beginArray();
        for (int nodeId : path.nodes) writer.value(toPayloadNode(nodeId));
        writer.endArray();
        writer.key("edges").beginArray();
        for (int edgeId : path.edges) writer.value(toPayloadEdge(edgeId));
        writer.endArray();
    }

    writer.endObject();
    return writer.str();
}

std::string CoreApi::distanceMatrix() const {
    if (!requireLoaded()) return errorAt("graph/not-loaded");

    DistanceMatrix matrix;
    if (!allPairsDijkstra(graph_, matrix)) {
        return errorAt("distanceMatrix/dijkstra");
    }

    JsonWriter writer;
    writer.beginObject();
    writer.field("ok", true);
    writer.field("unit", "min");
    writer.key("nodeIds").beginArray();
    for (int internalId : matrix.nodeIds) writer.value(toPayloadNode(internalId));
    writer.endArray();

    writer.key("timeMin").beginArray();
    for (const auto& row : matrix.time) {
        writer.beginArray();
        for (double hours : row) {
            // JsonWriter ghi null cho giá trị không hữu hạn (unreachable).
            writer.value(hours * MINUTES_PER_HOUR);
        }
        writer.endArray();
    }
    writer.endArray();
    writer.endObject();
    return writer.str();
}

std::string CoreApi::placeStationsExact(int k) const {
    if (!requireLoaded()) return errorAt("graph/not-loaded");

    ExactPlacementResult placement;
    if (!amb::placeStationsExact(graph_, k, placement)) {
        return errorAt("placeStationsExact/search");
    }

    JsonWriter writer;
    writer.beginObject();
    writer.field("ok", true);
    writer.field("exact", true);
    writer.field("k", k);
    writer.field("maxTimeMin", placement.maxTimeMin);
    writer.key("stationNodeIds").beginArray();
    for (int nodeId : placement.stationNodeIds) writer.value(toPayloadNode(nodeId));
    writer.endArray();
    writer.key("assignments").beginArray();
    for (const StationAssignment& assignment : placement.assignments) {
        writer.beginObject();
        writer.field("nodeId", toPayloadNode(assignment.nodeId));
        writer.field("stationNodeId", toPayloadNode(assignment.stationNodeId));
        writer.field("timeMin", assignment.timeMin);
        writer.endObject();
    }
    writer.endArray();
    writer.endObject();
    return writer.str();
}

std::string CoreApi::runGreedyDispatch(const std::string& payloadJson) const {
    if (!requireLoaded()) return errorAt("graph/not-loaded");

    JsonValue root;
    if (!parseJson(payloadJson, root)) {
        return errorAt("runGreedyDispatch/json");
    }
    if (!root.isObject()) {
        return errorAt("runGreedyDispatch/root");
    }

    std::vector<StationInput> stationInputs;

    const JsonValue* stationsArray = root.find("stations");
    if (stationsArray != nullptr) {
        if (!stationsArray->isArray()) return errorAt("runGreedyDispatch/stations");
        for (int i = 0; i < stationsArray->size(); ++i) {
            const JsonValue* item = stationsArray->at(i);
            if (item == nullptr || !item->isObject()) {
                return errorAt(describeIndex("runGreedyDispatch/stations", i));
            }
            int payloadNodeId = 0;
            const JsonValue* nodeValue = item->find("nodeId");
            if (nodeValue == nullptr || !readInt(*nodeValue, payloadNodeId)) {
                return errorAt(describeIndex("runGreedyDispatch/stations", i) + "/nodeId");
            }
            int capacity = 2;
            const JsonValue* capacityValue = item->find("capacity");
            if (capacityValue != nullptr) {
                if (!readInt(*capacityValue, capacity) || capacity < 1 || capacity > StationRegistry::MAX_VEHICLES) {
                    return errorAt(describeIndex("runGreedyDispatch/stations", i) + "/capacity");
                }
            }
            int available = capacity;
            const JsonValue* availableValue = item->find("available");
            if (availableValue != nullptr) {
                if (!readInt(*availableValue, available) || available < 0 || available > capacity) {
                    return errorAt(describeIndex("runGreedyDispatch/stations", i) + "/available");
                }
            }
            stationInputs.push_back({payloadNodeId, capacity, available});
        }
    }

    struct AccidentInput {
        int payloadNodeId = -1;
        Accident accident;
    };
    std::vector<AccidentInput> accidentInputs;
    std::vector<Accident> accidents;

    const JsonValue* accidentArray = root.find("accidents");
    if (accidentArray == nullptr || !accidentArray->isArray()) {
        return errorAt("runGreedyDispatch/accidents");
    }
    for (int i = 0; i < accidentArray->size(); ++i) {
        const JsonValue* item = accidentArray->at(i);
        if (item == nullptr || !item->isObject()) {
            return errorAt(describeIndex("runGreedyDispatch/accidents", i));
        }
        int payloadNodeId = 0;
        const JsonValue* nodeValue = item->find("nodeId");
        if (nodeValue == nullptr || !readInt(*nodeValue, payloadNodeId)) {
            return errorAt(describeIndex("runGreedyDispatch/accidents", i) + "/nodeId");
        }
        int internalNode = -1;
        if (!toInternalNode(payloadNodeId, internalNode)) {
            return errorAt(describeIndex("runGreedyDispatch/accidents", i) + "/node-reference");
        }

        int totalPatients = 0;
        const JsonValue* totalValue = item->find("totalPatients");
        if (totalValue == nullptr || !readInt(*totalValue, totalPatients) ||
            totalPatients < 1) {
            return errorAt(describeIndex("runGreedyDispatch/accidents", i) + "/totalPatients");
        }
        int rescuedCount = 0;
        const JsonValue* rescuedValue = item->find("rescuedCount");
        if (rescuedValue != nullptr) {
            if (!readInt(*rescuedValue, rescuedCount) || rescuedCount < 0) {
                return errorAt(describeIndex("runGreedyDispatch/accidents", i) + "/rescuedCount");
            }
        }
        int assignedCount = 0;
        const JsonValue* assignedValue = item->find("assignedCount");
        if (assignedValue != nullptr) {
            if (!readInt(*assignedValue, assignedCount) || assignedCount < 0) {
                return errorAt(describeIndex("runGreedyDispatch/accidents", i) + "/assignedCount");
            }
        }

        accidentInputs.push_back({payloadNodeId,
                                  Accident(internalNode, totalPatients, rescuedCount,
                                           assignedCount)});
        accidents.push_back(Accident(internalNode, totalPatients, rescuedCount, assignedCount));
    }

    StationRegistry stations;
    // Sắp xếp theo node ID để việc cấp số trạm/vehicle ID deterministic.
    std::sort(stationInputs.begin(), stationInputs.end(), compareStationInputByPayloadNodeId);

    for (const StationInput& input : stationInputs) {
        int internalNode = -1;
        if (!toInternalNode(input.payloadNodeId, internalNode)) {
            return errorAt("runGreedyDispatch/stations/node-reference");
        }
        if (!stations.addStation(graph_, internalNode, input.capacity)) {
            return errorAt("runGreedyDispatch/addStation");
        }
        const int used = input.capacity - input.available;
        if (used > 0 && !stations.consume(internalNode, used)) {
            return errorAt("runGreedyDispatch/consume");
        }
    }

    DispatchPlan plan;
    if (!planDispatch(graph_, stations, accidents, plan)) {
        return errorAt("runGreedyDispatch/plan");
    }

    // Thống kê số xe dùng theo từng trạm để trả về availability sau lượt.
    std::map<int, int> usedByStation;
    for (const VehicleRoute& route : plan.routes) {
        usedByStation[route.stationNode] += 1;
    }

    JsonWriter writer;
    writer.beginObject();
    writer.field("ok", true);
    writer.field("shortage", plan.shortage);
    writer.field("totalVictims", plan.totalVictims);
    writer.field("totalDispatched", plan.totalDispatched);
    writer.field("totalTimeMin", plan.totalTimeMin);
    writer.field("maxTimeMin", plan.maxTimeMin);

    writer.key("routes").beginArray();
    for (const VehicleRoute& route : plan.routes) {
        writer.beginObject();
        writer.field("vehicleId", route.vehicleId);
        writer.field("stationNodeId", toPayloadNode(route.stationNode));
        writer.field("accidentNodeId", toPayloadNode(route.accidentNode));
        writer.field("reachable", true);
        writer.field("timeMin", route.path.timeMin);
        writer.field("lengthKm", route.path.lengthKm);
        writer.key("nodes").beginArray();
        for (int nodeId : route.path.nodes) writer.value(toPayloadNode(nodeId));
        writer.endArray();
        writer.key("edges").beginArray();
        for (int edgeId : route.path.edges) writer.value(toPayloadEdge(edgeId));
        writer.endArray();
        writer.endObject();
    }
    writer.endArray();

    writer.key("accidents").beginArray();
    const int accidentCount = plan.accidents.size();
    for (int i = 0; i < accidentCount; ++i) {
        const AccidentOutcome& outcome = plan.accidents[i];
        const int assignedBefore = accidentInputs[i].accident.assignedCount;
        writer.beginObject();
        writer.field("nodeId", accidentInputs[i].payloadNodeId);
        writer.field("assigned", outcome.assigned);
        writer.field("assignedTotal", assignedBefore + outcome.assigned);
        writer.field("unserved", outcome.unserved);
        writer.field("status", incidentStatusName(outcome.status));
        writer.endObject();
    }
    writer.endArray();

    writer.key("stationUpdates").beginArray();
    for (const StationInput& input : stationInputs) {
        int internalNode = -1;
        toInternalNode(input.payloadNodeId, internalNode);
        const auto usedIt = usedByStation.find(internalNode);
        const int used = usedIt == usedByStation.end() ? 0 : usedIt->second;
        writer.beginObject();
        writer.field("nodeId", input.payloadNodeId);
        writer.field("available", std::max(0, input.available - used));
        writer.endObject();
    }
    writer.endArray();

    writer.key("warnings").beginArray();
    for (const std::string& warning : plan.warnings) writer.value(warning);
    writer.endArray();
    writer.endObject();
    return writer.str();
}

std::string CoreApi::reset() {
    graph_.clear();
    loaded_ = false;
    nodePayloadToInternal_.clear();
    nodeInternalToPayload_.clear();
    edgeInternalToPayload_.clear();
    nodeIdsPayloadOrder_.clear();
    edgeIdsPayloadOrder_.clear();

    JsonWriter writer;
    writer.beginObject();
    writer.field("ok", true);
    writer.field("reset", true);
    writer.endObject();
    return writer.str();
}

}  // namespace amb
