#include "ambulance/stations.hpp"

#include <algorithm>

namespace amb {
namespace {

bool compareStationByNumber(const Station& left, const Station& right) {
    return left.number < right.number;
}

}  // namespace

bool StationRegistry::validateVehicles(int vehicles) const {
    if (vehicles < MIN_VEHICLES || vehicles > MAX_VEHICLES) {
        return false;
    }

    return true;
}

bool StationRegistry::addStation(const Graph& graph, int nodeId, int vehicles) {

    if (!graph.hasNode(nodeId)) {
        return false;
    }

    if (has(nodeId)) {
        return false;
    }

    if (!validateVehicles(vehicles)) {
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

bool StationRegistry::removeStation(int nodeId) {

    auto stationIt = stations_.find(nodeId);
    if (stationIt == stations_.end()) {
        return false;
    }

    stations_.erase(stationIt);
    return true;
}

bool StationRegistry::setVehicles(int nodeId, int vehicles) {

    if (!validateVehicles(vehicles)) {
        return false;
    }

    auto stationIt = stations_.find(nodeId);
    if (stationIt == stations_.end()) {
        return false;
    }

    stationIt->second.capacity = vehicles;
    stationIt->second.available = vehicles;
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

bool StationRegistry::consume(int nodeId, int count) {

    auto stationIt = stations_.find(nodeId);
    if (stationIt == stations_.end()) {
        return false;
    }

    if (count < 0 || count > stationIt->second.available) {
        return false;
    }

    stationIt->second.available -= count;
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
