// stations.hpp - Quan ly tram va so xe cuu thuong.
#pragma once

#include <map>
#include <string>
#include <vector>

#include "ambulance/graph.hpp"

using namespace std;


struct Station {
    int nodeId = -1;
    int number = 0;
    int capacity = 2;
    int available = 2;

    string code() const { return "S" + to_string(number); }
    string name() const { return "Trạm " + to_string(number); }
};

class StationRegistry {
public:
    static const int MIN_VEHICLES = 1;
    static const int MAX_VEHICLES = 2;
    static const int DEFAULT_VEHICLES = 2;

    bool addStation(const Graph& graph, int nodeId, int vehicles);
    bool removeStation(int nodeId);
    bool setVehicles(int nodeId, int vehicles);

    bool has(int nodeId) const { return stations_.count(nodeId) > 0; }
    vector<Station> list() const;
    int size() const { return stations_.size(); }

    int totalCapacity() const;
    int totalAvailable() const;
    bool consume(int nodeId, int count);
    void resetAvailability();
    void syncWithGraph(const Graph& graph);
    void clear();

private:
    bool validateVehicles(int vehicles) const;

    map<int, Station> stations_;
    int nextNumber_ = 1;
};
