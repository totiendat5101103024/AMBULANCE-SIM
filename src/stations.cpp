#include "ambulance/stations.hpp"

#include <algorithm>

using namespace std;



bool compareStationByNumber(const Station& tramBenTrai, const Station& tramBenPhai) {
    return tramBenTrai.number < tramBenPhai.number;
}


bool StationRegistry::validateVehicles(int soLuongXe) const {
    if (soLuongXe < MIN_VEHICLES || soLuongXe > MAX_VEHICLES) {
        return false;
    }

    return true;
}

bool StationRegistry::addStation(const Graph& doThi, int maDinh, int soLuongXe) {

    if (!doThi.hasNode(maDinh)) {
        return false;
    }

    if (has(maDinh)) {
        return false;
    }

    if (!validateVehicles(soLuongXe)) {
        return false;
    }

    Station tramMoi;
    tramMoi.nodeId = maDinh;
    tramMoi.number = nextNumber_;
    tramMoi.capacity = soLuongXe;
    tramMoi.available = soLuongXe;

    stations_[maDinh] = tramMoi;
    ++nextNumber_;
    return true;
}

bool StationRegistry::removeStation(int maDinh) {

    auto viTriTram = stations_.find(maDinh);
    if (viTriTram == stations_.end()) {
        return false;
    }

    stations_.erase(viTriTram);
    return true;
}

bool StationRegistry::setVehicles(int maDinh, int soLuongXe) {

    if (!validateVehicles(soLuongXe)) {
        return false;
    }

    auto viTriTram = stations_.find(maDinh);
    if (viTriTram == stations_.end()) {
        return false;
    }

    viTriTram->second.capacity = soLuongXe;
    viTriTram->second.available = soLuongXe;
    return true;
}


vector<Station> StationRegistry::list() const {
    vector<Station> ketQua;
    for (const auto& phanTu : stations_) {
        ketQua.push_back(phanTu.second);
    }

    sort(ketQua.begin(), ketQua.end(), compareStationByNumber);
    return ketQua;
}

int StationRegistry::totalCapacity() const {
    int tongSoXe = 0;
    for (const auto& phanTu : stations_) {
        tongSoXe += phanTu.second.capacity;
    }
    return tongSoXe;
}

int StationRegistry::totalAvailable() const {
    int tongSoXe = 0;
    for (const auto& phanTu : stations_) {
        tongSoXe += phanTu.second.available;
    }
    return tongSoXe;
}

bool StationRegistry::consume(int maDinh, int soLuong) {

    auto viTriTram = stations_.find(maDinh);
    if (viTriTram == stations_.end()) {
        return false;
    }

    if (soLuong < 0 || soLuong > viTriTram->second.available) {
        return false;
    }

    viTriTram->second.available -= soLuong;
    return true;
}


void StationRegistry::resetAvailability() {
    for (auto& phanTu : stations_) {
        phanTu.second.available = phanTu.second.capacity;
    }
}

void StationRegistry::syncWithGraph(const Graph& doThi) {
    for (auto viTriTram = stations_.begin(); viTriTram != stations_.end();) {
        if (!doThi.hasNode(viTriTram->first)) {
            viTriTram = stations_.erase(viTriTram);
        } else {
            ++viTriTram;
        }
    }
}

void StationRegistry::clear() {
    stations_.clear();
    nextNumber_ = 1;
}
