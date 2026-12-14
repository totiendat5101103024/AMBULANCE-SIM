// geometry.hpp - Cac phep hinh hoc co ban ma DoThi su dung.
#pragma once

struct Diem {
    double x = 0.0;
    double y = 0.0;
};

double khoangCach(Diem a, Diem b);
bool cungMotDiem(Diem a, Diem b, double eps = 1e-6);
