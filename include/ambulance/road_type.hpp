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

struct SpeedRange {
    double minKmh;
    double maxKmh;
    double defaultKmh;
};

SpeedRange speedRange(RoadType type);
std::string roadTypeName(RoadType type);
std::string roadTypeLabelVi(RoadType type);

bool roadTypeFromInt(int code, RoadType& out);
bool roadTypeFromString(const std::string& name, RoadType& out);
bool isValidSpeed(RoadType type, double speedKmh);
bool resolveSpeed(RoadType type, double speedKmh, double& resolvedSpeed,
                  std::string& errorMessage);

double pixelsToKm(double distPx);
double travelTimeHours(double lengthKm, double speedKmh);
double travelTimeMinutes(double lengthKm, double speedKmh);

}  // namespace amb
