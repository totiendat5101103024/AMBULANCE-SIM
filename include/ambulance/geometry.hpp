// geometry.hpp - Các phép tính hình học phẳng 2D.
#pragma once

const double EPS = 1e-6;
const double MERGE_RADIUS = 12.0;   // Bán kính gộp giao điểm và đỉnh gần nhau (px)
const double TJUNC_RADIUS = 10.0;   // Bán kính bắt ngã ba khi bấm gần thân cạnh (px)

struct Point {
    double x = 0.0;
    double y = 0.0;
};

// Các phép toán cơ bản với điểm và vector.
Point addPoints(Point a, Point b);
Point subtractPoints(Point a, Point b);
Point multiplyPoint(Point point, double value);

double dot(Point a, Point b);
double cross(Point a, Point b);
double cross(Point o, Point a, Point b);
double distance(Point a, Point b);
bool samePoint(Point a, Point b, double eps = EPS);

// Các hàm hình học chuyên biệt dùng tên tiếng Việt không dấu.
double khoangCachCoDauToiDuongThang(Point diemA, Point diemB, Point diemP);
double thamSoHinhChieu(Point diemA, Point diemB, Point diemP);

struct ClosestPointResult {
    Point point;
    double lambda = 0.0;  // Vị trí trên đoạn AB, nằm trong [0, 1]
    double dist = 0.0;    // Khoảng cách từ P đến điểm gần nhất trên đoạn AB
};

ClosestPointResult diemGanNhatTrenDoan(Point diemA, Point diemB, Point diemP);

bool diemNamTrongDoan(Point diemA, Point diemB, Point diemP,
                      double* thamSo = nullptr, double saiSo = EPS);

bool diemNamTrenDoan(Point diemA, Point diemB, Point diemP,
                     double saiSo = EPS);

enum class SegmentRelation {
    None,
    Proper,            // Cắt chéo thật sự tại phần trong hai đoạn
    Touch,             // Chạm đầu mút (chữ T / chữ V)
    CollinearOverlap   // Thẳng hàng và chồng lấn
};

struct SegmentIntersection {
    SegmentRelation relation = SegmentRelation::None;
    Point point;
    double lambda = 0.0;
    double mu = 0.0;
};

bool traiDauRoRang(double giaTri1, double giaTri2);
SegmentIntersection giaoHaiDoanThang(Point diemA, Point diemB,
                                     Point diemC, Point diemD);

// Giữ các tên tiếng Anh cũ để tương thích với mã bên ngoài hoặc mã cũ.
// Mã C++ bên trong dự án sử dụng các tên tiếng Việt ở phía trên.
double signedDistanceToLine(Point a, Point b, Point p);
double projectParam(Point a, Point b, Point p);
ClosestPointResult closestPointOnSegment(Point a, Point b, Point p);
bool pointOnSegmentInterior(Point a, Point b, Point p,
                            double* lambdaOut = nullptr, double tol = EPS);
bool pointOnSegment(Point a, Point b, Point p, double tol = EPS);
bool strictlyOpposite(double u, double v);
SegmentIntersection intersectSegments(Point a, Point b, Point c, Point d);
