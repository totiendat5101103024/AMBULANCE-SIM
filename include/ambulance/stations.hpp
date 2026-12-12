// stations.hpp - Quan ly tram va so xe cuu thuong.
#pragma once

#include <map>
#include <string>
#include <vector>

#include "ambulance/graph.hpp"
struct Station {
    int nodeId = -1;
    int number = 0;
    int capacity = 2;
    int available = 2;

    std::string code() const { return "S" + std::to_string(number); }
    std::string name() const { return "Trạm " + std::to_string(number); }
};

class StationRegistry {
public:
    static const int MIN_VEHICLES = 1;
    static const int MAX_VEHICLES = 2;
    static const int DEFAULT_VEHICLES = 2;

    bool addStation(const Graph& doThi, int maDinh, int soLuongXe);
    bool removeStation(int maDinh);
    bool setVehicles(int maDinh, int soLuongXe);

    bool has(int maDinh) const { return stations_.count(maDinh) > 0; }
    std::vector<Station> list() const;
    int size() const { return stations_.size(); }

    int totalCapacity() const;
    int totalAvailable() const;
    bool consume(int maDinh, int soLuong);
    void resetAvailability();
    void syncWithGraph(const Graph& doThi);
    void clear();

private:
    bool validateVehicles(int soLuongXe) const;

    std::map<int, Station> stations_;
    int nextNumber_ = 1;
};
