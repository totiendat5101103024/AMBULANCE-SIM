// road_type.hpp - Phan loai duong va tinh thoi gian di chuyen.
#pragma once

#include <string>

using namespace std;


const double PX_PER_KM = 60.0;
const double KM_PER_PX = 1.0 / PX_PER_KM;
const double MINUTES_PER_HOUR = 60.0;

enum class RoadType {
    Local = 0,
    Main = 1,
    Highway = 2
};

double defaultSpeedKmh(RoadType type);
bool roadTypeFromString(const string& name, RoadType& out);

double pixelsToKm(double distPx);
double travelTimeHours(double lengthKm, double speedKmh);
double travelTimeMinutes(double lengthKm, double speedKmh);
