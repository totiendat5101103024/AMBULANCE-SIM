#include "ambulance/road_type.hpp"

#include <cmath>
#include <sstream>

namespace amb {

SpeedRange speedRange(RoadType type) {
    switch (type) {
        case RoadType::Local:
            return {20.0, 40.0, 30.0};
        case RoadType::Main:
            return {40.0, 65.0, 50.0};
        case RoadType::Highway:
            return {70.0, 100.0, 80.0};
    }
    return {0.0, 0.0, 0.0};
}

std::string roadTypeName(RoadType type) {
    switch (type) {
        case RoadType::Local:
            return "local";
        case RoadType::Main:
            return "main";
        case RoadType::Highway:
            return "highway";
    }
    return "unknown";
}

std::string roadTypeLabelVi(RoadType type) {
    switch (type) {
        case RoadType::Local:
            return "Đường nhánh";
        case RoadType::Main:
            return "Đường chính";
        case RoadType::Highway:
            return "Cao tốc";
    }
    return "Không rõ";
}

bool roadTypeFromInt(int code, RoadType& out) {
    switch (code) {
        case 0:
            out = RoadType::Local;
            return true;
        case 1:
            out = RoadType::Main;
            return true;
        case 2:
            out = RoadType::Highway;
            return true;
        default:
            return false;
    }
}

bool roadTypeFromString(const std::string& name, RoadType& out) {
    std::string lower = name;
    for (char& character : lower) {
        if (character >= 'A' && character <= 'Z') {
            character = character - 'A' + 'a';
        }
    }

    if (lower == "local" || lower == "residential") {
        out = RoadType::Local;
        return true;
    }
    if (lower == "main" || lower == "arterial") {
        out = RoadType::Main;
        return true;
    }
    if (lower == "highway") {
        out = RoadType::Highway;
        return true;
    }

    return false;
}

bool isValidSpeed(RoadType type, double speedKmh) {
    const SpeedRange range = speedRange(type);
    const double tolerance = 1e-9;
    return range.minKmh > 0.0 && std::isfinite(speedKmh) &&
           speedKmh >= range.minKmh - tolerance && speedKmh <= range.maxKmh + tolerance;
}

bool resolveSpeed(RoadType type, double speedKmh, double& resolvedSpeed,
                  std::string& errorMessage) {
    errorMessage.clear();
    resolvedSpeed = 0.0;

    const SpeedRange range = speedRange(type);
    if (range.minKmh <= 0.0) {
        errorMessage = "Loại đường không hợp lệ";
        return false;
    }

    if (speedKmh <= 0.0) {
        resolvedSpeed = range.defaultKmh;
        return true;
    }

    if (!isValidSpeed(type, speedKmh)) {
        std::ostringstream message;
        message << "Vận tốc " << speedKmh << " km/h nằm ngoài dải ["
                << range.minKmh << ", " << range.maxKmh
                << "] của loại đường '" << roadTypeLabelVi(type) << "'";
        errorMessage = message.str();
        return false;
    }

    resolvedSpeed = speedKmh;
    return true;
}

double pixelsToKm(double distPx) {
    return distPx * KM_PER_PX;
}

double travelTimeHours(double lengthKm, double speedKmh) {
    return lengthKm / speedKmh;
}

double travelTimeMinutes(double lengthKm, double speedKmh) {
    return (lengthKm / speedKmh) * MINUTES_PER_HOUR;
}

}  // namespace amb
