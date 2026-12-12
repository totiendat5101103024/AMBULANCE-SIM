// road_type.hpp - Phan loai duong va tinh thoi gian di chuyen.
#pragma once

#include <string>

namespace amb {

constexpr double PX_PER_KM = 60.0;
constexpr double KM_PER_PX = 1.0 / PX_PER_KM;
constexpr double MINUTES_PER_HOUR = 60.0;

enum class RoadType {
    Local = 0,
    Main = 1,
    Highway = 2
};

double defaultSpeedKmh(RoadType type);
bool roadTypeFromString(const std::string& name, RoadType& out);

double pixelsToKm(double distPx);
double travelTimeHours(double lengthKm, double speedKmh);
double travelTimeMinutes(double lengthKm, double speedKmh);

}  // namespace amb
