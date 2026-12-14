#include "ambulance/geometry.hpp"

#include <cmath>

using namespace std;

double khoangCach(Diem a, Diem b) {
    const double dx = a.x - b.x;
    const double dy = a.y - b.y;
    const double dist = sqrt(dx * dx + dy * dy);
    return dist;
}

bool cungMotDiem(Diem a, Diem b, double eps) {
    const double dist = khoangCach(a, b);
    return dist < eps;
}
