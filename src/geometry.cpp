// geometry.cpp - Các phép tính hình học phẳng 2D.

#include "ambulance/geometry.hpp"

#include <cmath>

using namespace std;

// ============================================================
// 1. Các phép toán cơ bản với điểm
// ============================================================

Point addPoints(Point a, Point b) {
    Point point;

    point.x = a.x + b.x;
    point.y = a.y + b.y;

    return point;
}

Point subtractPoints(Point a, Point b) {
    Point point;

    point.x = a.x - b.x;
    point.y = a.y - b.y;

    return point;
}

Point multiplyPoint(Point point, double value) {
    Point ketQua;

    ketQua.x = point.x * value;
    ketQua.y = point.y * value;

    return ketQua;
}

double dot(Point a, Point b) {
    double ketQua = a.x * b.x + a.y * b.y;
    return ketQua;
}

double cross(Point a, Point b) {
    double ketQua = a.x * b.y - a.y * b.x;
    return ketQua;
}

double cross(Point o, Point a, Point b) {
    Point vectorOA = subtractPoints(a, o);
    Point vectorOB = subtractPoints(b, o);

    double ketQua = cross(vectorOA, vectorOB);
    return ketQua;
}

double distance(Point a, Point b) {
    double chenhLechX = a.x - b.x;
    double chenhLechY = a.y - b.y;

    double binhPhuongKhoangCach =
        chenhLechX * chenhLechX + chenhLechY * chenhLechY;

    double ketQua = sqrt(binhPhuongKhoangCach);
    return ketQua;
}

bool samePoint(Point a, Point b, double eps) {
    double khoangCach = distance(a, b);

    if (khoangCach < eps) {
        return true;
    }

    return false;
}

// ============================================================
// 2. Khoảng cách có dấu và tham số hình chiếu
// ============================================================

// Tính khoảng cách có dấu từ điểm P đến đường thẳng AB.
double khoangCachCoDauToiDuongThang(Point diemA, Point diemB, Point diemP) {
    double doDaiAB = distance(diemA, diemB);

    // Nếu A và B gần như trùng nhau thì không tạo được đường thẳng.
    if (doDaiAB < EPS) {
        return distance(diemA, diemP);
    }

    double tichCoHuong = cross(diemA, diemB, diemP);
    double ketQua = tichCoHuong / doDaiAB;

    return ketQua;
}

// Tính tham số hình chiếu của P lên đường thẳng AB.
double thamSoHinhChieu(Point diemA, Point diemB, Point diemP) {
    Point vectorAB = subtractPoints(diemB, diemA);
    Point vectorAP = subtractPoints(diemP, diemA);

    double binhPhuongDoDaiAB = dot(vectorAB, vectorAB);

    // Nếu AB gần như không có độ dài thì trả về 0.
    if (binhPhuongDoDaiAB < EPS * EPS) {
        return 0.0;
    }

    double tichVoHuong = dot(vectorAP, vectorAB);
    double ketQua = tichVoHuong / binhPhuongDoDaiAB;

    return ketQua;
}

// ============================================================
// 3. Tìm điểm gần nhất trên một đoạn thẳng
// ============================================================

ClosestPointResult diemGanNhatTrenDoan(Point diemA, Point diemB, Point diemP) {
    ClosestPointResult ketQua;

    // Tìm tham số hình chiếu ban đầu.
    double thamSoBanDau = thamSoHinhChieu(diemA, diemB, diemP);

    // Giới hạn tham số vào đoạn [0, 1].
    if (thamSoBanDau < 0.0) {
        ketQua.lambda = 0.0;
    } else if (thamSoBanDau > 1.0) {
        ketQua.lambda = 1.0;
    } else {
        ketQua.lambda = thamSoBanDau;
    }

    // Tính tọa độ điểm gần nhất trên đoạn AB.
    Point vectorAB = subtractPoints(diemB, diemA);
    Point doDoi = multiplyPoint(vectorAB, ketQua.lambda);

    ketQua.point = addPoints(diemA, doDoi);

    // Tính khoảng cách từ P đến điểm vừa tìm được.
    ketQua.dist = distance(diemP, ketQua.point);

    return ketQua;
}

// ============================================================
// 4. Kiểm tra một điểm có nằm trên đoạn thẳng hay không
// ============================================================

// Kiểm tra P nằm bên trong đoạn AB, không tính hai đầu mút.
bool diemNamTrongDoan(Point diemA, Point diemB, Point diemP,
                      double* thamSo, double saiSo) {
    double doDaiAB = distance(diemA, diemB);

    // Đoạn có độ dài gần bằng 0 thì không hợp lệ.
    if (doDaiAB < EPS) {
        return false;
    }

    // Tính khoảng cách từ P đến đường thẳng AB.
    double khoangCachCoDau =
        khoangCachCoDauToiDuongThang(diemA, diemB, diemP);

    // Lấy độ lớn của khoảng cách, không quan tâm dấu âm hay dương.
    if (khoangCachCoDau < 0.0) {
        khoangCachCoDau = -khoangCachCoDau;
    }

    if (khoangCachCoDau > saiSo) {
        return false;
    }

    // Tìm vị trí hình chiếu của P trên AB.
    double lambda = thamSoHinhChieu(diemA, diemB, diemP);

    // Tính khoảng cách từ hình chiếu đến A và B.
    double khoangCachDenA = lambda * doDaiAB;
    double khoangCachDenB = (1.0 - lambda) * doDaiAB;

    // Không nhận điểm nằm quá gần hai đầu mút.
    if (khoangCachDenA <= saiSo || khoangCachDenB <= saiSo) {
        return false;
    }

    // Nếu bên gọi truyền địa chỉ biến thamSo thì ghi kết quả vào đó.
    if (thamSo != nullptr) {
        *thamSo = lambda;
    }

    return true;
}

// Kiểm tra P nằm trên đoạn AB, bao gồm cả hai đầu mút.
bool diemNamTrenDoan(Point diemA, Point diemB, Point diemP, double saiSo) {
    if (samePoint(diemA, diemP, saiSo)) {
        return true;
    }

    if (samePoint(diemB, diemP, saiSo)) {
        return true;
    }

    return diemNamTrongDoan(diemA, diemB, diemP, nullptr, saiSo);
}

// ============================================================
// 5. Kiểm tra hai giá trị có trái dấu rõ ràng hay không
// ============================================================

bool traiDauRoRang(double giaTri1, double giaTri2) {
    if (giaTri1 > EPS && giaTri2 < -EPS) {
        return true;
    }

    if (giaTri1 < -EPS && giaTri2 > EPS) {
        return true;
    }

    return false;
}

// ============================================================
// 6. Kiểm tra giao nhau giữa hai đoạn thẳng
// ============================================================

SegmentIntersection giaoHaiDoanThang(Point diemA, Point diemB,
                                     Point diemC, Point diemD) {
    SegmentIntersection ketQua;

    // Bước 1: Tính độ dài hai đoạn.
    double doDaiAB = distance(diemA, diemB);
    double doDaiCD = distance(diemC, diemD);

    // Nếu một đoạn gần như không có độ dài thì không xét giao nhau.
    if (doDaiAB < EPS || doDaiCD < EPS) {
        return ketQua;
    }

    // Bước 2: Tính khoảng cách có dấu của các đầu mút.
    // C và D so với đường thẳng AB.
    double d1 = khoangCachCoDauToiDuongThang(diemA, diemB, diemC);
    double d2 = khoangCachCoDauToiDuongThang(diemA, diemB, diemD);

    // A và B so với đường thẳng CD.
    double d3 = khoangCachCoDauToiDuongThang(diemC, diemD, diemA);
    double d4 = khoangCachCoDauToiDuongThang(diemC, diemD, diemB);

    // Bước 3: Kiểm tra trường hợp hai đoạn thẳng hàng.
    double doLonD1 = d1;
    double doLonD2 = d2;

    if (doLonD1 < 0.0) {
        doLonD1 = -doLonD1;
    }

    if (doLonD2 < 0.0) {
        doLonD2 = -doLonD2;
    }

    if (doLonD1 <= EPS && doLonD2 <= EPS) {
        // Tìm vị trí C và D trên đường thẳng AB.
        double viTriC = thamSoHinhChieu(diemA, diemB, diemC);
        double viTriD = thamSoHinhChieu(diemA, diemB, diemD);

        // Tìm phần giao nhau giữa CD và đoạn AB.
        double viTriNho = viTriC;
        if (viTriD < viTriNho) {
            viTriNho = viTriD;
        }

        double viTriLon = viTriC;
        if (viTriD > viTriLon) {
            viTriLon = viTriD;
        }

        double canDuoi = 0.0;
        if (viTriNho > canDuoi) {
            canDuoi = viTriNho;
        }

        double canTren = 1.0;
        if (viTriLon < canTren) {
            canTren = viTriLon;
        }

        // Tính độ dài phần chồng lấn.
        double doDaiChongLan = (canTren - canDuoi) * doDaiAB;

        if (doDaiChongLan > EPS) {
            ketQua.relation = SegmentRelation::CollinearOverlap;
        } else if (doDaiChongLan >= -EPS) {
            ketQua.relation = SegmentRelation::Touch;

            Point vectorAB = subtractPoints(diemB, diemA);
            Point doDoi = multiplyPoint(vectorAB, canDuoi);

            ketQua.point = addPoints(diemA, doDoi);
            ketQua.lambda = canDuoi;
        }

        return ketQua;
    }

    // Bước 4: Kiểm tra hai đoạn có cắt chéo thật sự hay không.
    bool cdKhacPhiaAB = traiDauRoRang(d1, d2);
    bool abKhacPhiaCD = traiDauRoRang(d3, d4);

    if (cdKhacPhiaAB && abKhacPhiaCD) {
        ketQua.relation = SegmentRelation::Proper;

        ketQua.mu = d1 / (d1 - d2);
        ketQua.lambda = d3 / (d3 - d4);

        Point vectorAB = subtractPoints(diemB, diemA);
        Point doDoi = multiplyPoint(vectorAB, ketQua.lambda);

        ketQua.point = addPoints(diemA, doDoi);

        return ketQua;
    }

    // Bước 5: Kiểm tra C có nằm trên đoạn AB không.
    if (diemNamTrenDoan(diemA, diemB, diemC)) {
        ketQua.relation = SegmentRelation::Touch;
        ketQua.point = diemC;
        ketQua.lambda = thamSoHinhChieu(diemA, diemB, diemC);

        return ketQua;
    }

    // Bước 6: Kiểm tra D có nằm trên đoạn AB không.
    if (diemNamTrenDoan(diemA, diemB, diemD)) {
        ketQua.relation = SegmentRelation::Touch;
        ketQua.point = diemD;
        ketQua.lambda = thamSoHinhChieu(diemA, diemB, diemD);

        return ketQua;
    }

    // Bước 7: Kiểm tra A có nằm trên đoạn CD không.
    if (diemNamTrenDoan(diemC, diemD, diemA)) {
        ketQua.relation = SegmentRelation::Touch;
        ketQua.point = diemA;
        ketQua.lambda = 0.0;

        return ketQua;
    }

    // Bước 8: Kiểm tra B có nằm trên đoạn CD không.
    if (diemNamTrenDoan(diemC, diemD, diemB)) {
        ketQua.relation = SegmentRelation::Touch;
        ketQua.point = diemB;
        ketQua.lambda = 1.0;

        return ketQua;
    }

    // Không có trường hợp nào phù hợp: hai đoạn không giao nhau.
    return ketQua;
}

// ============================================================
// 7. Các hàm tương thích với tên tiếng Anh cũ
// ============================================================

double signedDistanceToLine(Point a, Point b, Point p) {
    return khoangCachCoDauToiDuongThang(a, b, p);
}

double projectParam(Point a, Point b, Point p) {
    return thamSoHinhChieu(a, b, p);
}

ClosestPointResult closestPointOnSegment(Point a, Point b, Point p) {
    return diemGanNhatTrenDoan(a, b, p);
}

bool pointOnSegmentInterior(Point a, Point b, Point p,
                            double* lambdaOut, double tol) {
    return diemNamTrongDoan(a, b, p, lambdaOut, tol);
}

bool pointOnSegment(Point a, Point b, Point p, double tol) {
    return diemNamTrenDoan(a, b, p, tol);
}

bool strictlyOpposite(double u, double v) {
    return traiDauRoRang(u, v);
}

SegmentIntersection intersectSegments(Point a, Point b, Point c, Point d) {
    return giaoHaiDoanThang(a, b, c, d);
}
