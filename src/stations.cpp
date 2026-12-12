#include "ambulance/stations.hpp"

#include <algorithm>

namespace amb {
namespace {

bool compareStationByNumber(const Station& left, const Station& right) {
    return left.number < right.number;
}

}  // namespace

bool StationRegistry::validateVehicles(int vehicles, std::string& errorMessage) const {
    if (vehicles < MIN_VEHICLES || vehicles > MAX_VEHICLES) {
        errorMessage = "Số xe mỗi trạm phải từ " + std::to_string(MIN_VEHICLES) +
                       " đến " + std::to_string(MAX_VEHICLES);
        return false;
    }

    return true;
}

bool StationRegistry::addStation(const Graph& graph, int nodeId, int vehicles,
                                 std::string& errorMessage) {
    errorMessage.clear();

    if (!graph.hasNode(nodeId)) {
        errorMessage = "Không tồn tại điểm có id " + std::to_string(nodeId);
        return false;
    }

    if (has(nodeId)) {
        Node node;
        if (graph.getNode(nodeId, node)) {
            errorMessage = "Điểm " + node.label + " đã là trạm";
        } else {
            errorMessage = "Điểm này đã là trạm";
        }
        return false;
    }

    if (!validateVehicles(vehicles, errorMessage)) {
        return false;
    }

    Station newStation;
    newStation.nodeId = nodeId;
    newStation.number = nextNumber_;
    newStation.capacity = vehicles;
    newStation.available = vehicles;

    stations_[nodeId] = newStation;
    ++nextNumber_;
    return true;
}

bool StationRegistry::removeStation(int nodeId, std::string& errorMessage) {
    errorMessage.clear();

    auto stationIt = stations_.find(nodeId);
    if (stationIt == stations_.end()) {
        errorMessage = "Điểm " + std::to_string(nodeId) + " không phải trạm";
        return false;
    }

    stations_.erase(stationIt);
    return true;
}

bool StationRegistry::setVehicles(int nodeId, int vehicles, std::string& errorMessage) {
    errorMessage.clear();

    if (!validateVehicles(vehicles, errorMessage)) {
        return false;
    }

    auto stationIt = stations_.find(nodeId);
    if (stationIt == stations_.end()) {
        errorMessage = "Điểm " + std::to_string(nodeId) + " không phải trạm";
        return false;
    }

    stationIt->second.capacity = vehicles;
    stationIt->second.available = vehicles;
    return true;
}

bool StationRegistry::getStation(int nodeId, Station& result) const {
    result = Station();
    auto stationIt = stations_.find(nodeId);
    if (stationIt == stations_.end()) {
        return false;
    }

    result = stationIt->second;
    return true;
}

std::vector<Station> StationRegistry::list() const {
    std::vector<Station> result;
    for (const auto& item : stations_) {
        result.push_back(item.second);
    }

    std::sort(result.begin(), result.end(), compareStationByNumber);
    return result;
}

int StationRegistry::totalCapacity() const {
    int total = 0;
    for (const auto& item : stations_) {
        total += item.second.capacity;
    }
    return total;
}

int StationRegistry::totalAvailable() const {
    int total = 0;
    for (const auto& item : stations_) {
        total += item.second.available;
    }
    return total;
}

bool StationRegistry::consume(int nodeId, int count, std::string& errorMessage) {
    errorMessage.clear();

    auto stationIt = stations_.find(nodeId);
    if (stationIt == stations_.end()) {
        errorMessage = "Điểm " + std::to_string(nodeId) + " không phải trạm";
        return false;
    }

    if (count < 0 || count > stationIt->second.available) {
        errorMessage = stationIt->second.name() + " không đủ xe";
        return false;
    }

    stationIt->second.available -= count;
    return true;
}

bool StationRegistry::release(int nodeId, int count, std::string& errorMessage) {
    errorMessage.clear();

    auto stationIt = stations_.find(nodeId);
    if (stationIt == stations_.end()) {
        errorMessage = "Điểm " + std::to_string(nodeId) + " không phải trạm";
        return false;
    }

    if (count < 0) {
        errorMessage = "Số xe trả về không hợp lệ";
        return false;
    }

    stationIt->second.available = std::min(stationIt->second.capacity,
                                           stationIt->second.available + count);
    return true;
}

void StationRegistry::resetAvailability() {
    for (auto& item : stations_) {
        item.second.available = item.second.capacity;
    }
}

void StationRegistry::syncWithGraph(const Graph& graph) {
    for (auto stationIt = stations_.begin(); stationIt != stations_.end();) {
        if (!graph.hasNode(stationIt->first)) {
            stationIt = stations_.erase(stationIt);
        } else {
            ++stationIt;
        }
    }
}

void StationRegistry::clear() {
    stations_.clear();
    nextNumber_ = 1;
}

}  // namespace amb
