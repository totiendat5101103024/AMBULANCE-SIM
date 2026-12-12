// geometry.hpp — Hình học phẳng 2D: khoảng cách, hình chiếu vuông góc, giao điểm đoạn thẳng
#pragma once

namespace amb {

constexpr double EPS = 1e-6;
constexpr double MERGE_RADIUS = 12.0;   // Bán kính gộp giao điểm & đỉnh gần nhau (px)
constexpr double TJUNC_RADIUS = 10.0;   // Bán kính bắt ngã ba khi bấm gần thân cạnh (px)

struct Point {
    double x = 0.0;
    double y = 0.0;
};

Point operator+(Point a, Point b);
Point operator-(Point a, Point b);
Point operator*(Point a, double k);

double dot(Point a, Point b);
double cross(Point a, Point b);
double cross(Point o, Point a, Point b);
double distance(Point a, Point b);
bool samePoint(Point a, Point b, double eps = EPS);

double signedDistanceToLine(Point a, Point b, Point p);
double projectParam(Point a, Point b, Point p);

struct ClosestPointResult {
    Point point;
    double lambda = 0.0;  // kẹp trong [0, 1]
    double dist = 0.0;    // khoảng cách Euclid từ P tới hình chiếu vuông góc trên đoạn AB
};

ClosestPointResult closestPointOnSegment(Point a, Point b, Point p);

bool pointOnSegmentInterior(Point a, Point b, Point p, double* lambdaOut = nullptr, double tol = EPS);
bool pointOnSegment(Point a, Point b, Point p, double tol = EPS);

enum class SegmentRelation {
    None,
    Proper,            // Cắt chéo thật sự tại phần trong hai đoạn
    Touch,             // Chạm đầu mút (chữ T / chữ V)
    CollinearOverlap   // Thẳng hàng & chồng lấn
};

struct SegmentIntersection {
    SegmentRelation relation = SegmentRelation::None;
    Point point;
    double lambda = 0.0;
    double mu = 0.0;
};

SegmentIntersection intersectSegments(Point a, Point b, Point c, Point d);

}  // namespace amb
