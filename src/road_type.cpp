#include "ambulance/road_type.hpp"

namespace amb {

double defaultSpeedKmh(RoadType type) {
    switch (type) {
        case RoadType::Local:
            return 30.0;
        case RoadType::Main:
            return 50.0;
        case RoadType::Highway:
            return 80.0;
    }
    return 0.0;
}

bool roadTypeFromString(const std::string& name, RoadType& out) {
    if (name == "local") {
        out = RoadType::Local;
        return true;
    }

    if (name == "main") {
        out = RoadType::Main;
        return true;
    }

    if (name == "highway") {
        out = RoadType::Highway;
        return true;
    }

    return false;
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
