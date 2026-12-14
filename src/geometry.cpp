#include "ambulance/geometry.hpp"

#include <cmath>

using namespace std;

Diem congDiem(Diem a, Diem b) {
    Diem result;
    result.x = a.x + b.x;
    result.y = a.y + b.y;
    return result;
}

Diem truDiem(Diem a, Diem b) {
    Diem result;
    result.x = a.x - b.x;
    result.y = a.y - b.y;
    return result;
}

Diem nhanDiem(Diem diem, double giaTri) {
    Diem result;
    result.x = diem.x * giaTri;
    result.y = diem.y * giaTri;
    return result;
}

double tichVoHuong(Diem a, Diem b) {
    double tichX = a.x * b.x;
    double tichY = a.y * b.y;
    double result = tichX + tichY;
    return result;
}

double tichCoHuong(Diem a, Diem b) {
    double tichCheoThuNhat = a.x * b.y;
    double tichCheoThuHai = a.y * b.x;
    double result = tichCheoThuNhat - tichCheoThuHai;
    return result;
}

double tichCoHuong(Diem goc, Diem a, Diem b) {
    Diem vectorOA = truDiem(a, goc);
    Diem vectorOB = truDiem(b, goc);
    double result = tichCoHuong(vectorOA, vectorOB);
    return result;
}

double khoangCach(Diem a, Diem b) {
    double dx = a.x - b.x;
    double dy = a.y - b.y;
    double binhPhuongDx = dx * dx;
    double binhPhuongDy = dy * dy;
    double tongBinhPhuong = binhPhuongDx + binhPhuongDy;
    double result = sqrt(tongBinhPhuong);
    return result;
}

bool cungMotDiem(Diem a, Diem b, double eps) {
    double dist = khoangCach(a, b);
    bool result = dist < eps;
    return result;
}

double khoangCachCoDauToiDuongThang(Diem a, Diem b, Diem p) {
    double chieuDaiAB = khoangCach(a, b);
    if (chieuDaiAB < EPS) {
        double result = khoangCach(a, p);
        return result;
    }

    double tichCoHuongAP = tichCoHuong(a, b, p);
    double result = tichCoHuongAP / chieuDaiAB;
    return result;
}

double thamSoHinhChieu(Diem a, Diem b, Diem p) {
    Diem vectorAB = truDiem(b, a);
    Diem vectorAP = truDiem(p, a);
    double doDaiABBinhPhuong = tichVoHuong(vectorAB, vectorAB);

    if (doDaiABBinhPhuong < EPS * EPS) {
        return 0.0;
    }

    double tichChieu = tichVoHuong(vectorAP, vectorAB);
    double result = tichChieu / doDaiABBinhPhuong;
    return result;
}

KetQuaDiemGanNhat diemGanNhatTrenDoan(Diem a, Diem b, Diem p) {
    KetQuaDiemGanNhat result;

    double thamSoChuaKep = thamSoHinhChieu(a, b, p);
    if (thamSoChuaKep < 0.0) {
        result.lambda = 0.0;
    } else if (thamSoChuaKep > 1.0) {
        result.lambda = 1.0;
    } else {
        result.lambda = thamSoChuaKep;
    }

    Diem vectorAB = truDiem(b, a);
    Diem doanTuA = nhanDiem(vectorAB, result.lambda);
    result.diem = congDiem(a, doanTuA);
    result.dist = khoangCach(p, result.diem);

    return result;
}

bool diemNamTrongLongDoan(
    Diem a,
    Diem b,
    Diem p,
    double* lambdaRa,
    double saiSoChoPhep
) {
    double chieuDaiAB = khoangCach(a, b);
    if (chieuDaiAB < EPS) {
        return false;
    }

    double khoangCachCoDau = khoangCachCoDauToiDuongThang(a, b, p);
    double khoangCachTuyetDoi = fabs(khoangCachCoDau);
    if (khoangCachTuyetDoi > saiSoChoPhep) {
        return false;
    }

    double lambda = thamSoHinhChieu(a, b, p);
    double khoangCachTuDauA = lambda * chieuDaiAB;
    double phanConLaiCuaLambda = 1.0 - lambda;
    double khoangCachTuDauB = phanConLaiCuaLambda * chieuDaiAB;

    if (khoangCachTuDauA <= saiSoChoPhep) {
        return false;
    }
    if (khoangCachTuDauB <= saiSoChoPhep) {
        return false;
    }

    if (lambdaRa != nullptr) {
        *lambdaRa = lambda;
    }

    return true;
}

bool diemNamTrenDoan(Diem a, Diem b, Diem p, double saiSoChoPhep) {
    bool ganDauA = cungMotDiem(a, p, saiSoChoPhep);
    bool ganDauB = cungMotDiem(b, p, saiSoChoPhep);

    if (ganDauA || ganDauB) {
        return true;
    }

    bool namTrongLongDoan = diemNamTrongLongDoan(
        a, b, p, nullptr, saiSoChoPhep
    );
    return namTrongLongDoan;
}

bool traiDauRoRang(double u, double v) {
    bool truongHopDuongAm = u > EPS && v < -EPS;
    bool truongHopAmDuong = u < -EPS && v > EPS;
    bool result = truongHopDuongAm || truongHopAmDuong;
    return result;
}

KetQuaGiaoHaiDoanThang giaoHaiDuongThang(Diem a, Diem b, Diem c, Diem d) {
    KetQuaGiaoHaiDoanThang result;

    double chieuDaiAB = khoangCach(a, b);
    double chieuDaiCD = khoangCach(c, d);
    if (chieuDaiAB < EPS || chieuDaiCD < EPS) {
        return result;
    }

    double d1 = khoangCachCoDauToiDuongThang(a, b, c);
    double d2 = khoangCachCoDauToiDuongThang(a, b, d);
    double d3 = khoangCachCoDauToiDuongThang(c, d, a);
    double d4 = khoangCachCoDauToiDuongThang(c, d, b);

    double triTuyetDoiD1 = fabs(d1);
    double triTuyetDoiD2 = fabs(d2);
    bool haiDiemCungNamTrenDuongThang =
        triTuyetDoiD1 <= EPS && triTuyetDoiD2 <= EPS;

    if (haiDiemCungNamTrenDuongThang) {
        const double t1 = thamSoHinhChieu(a, b, c);
        const double t2 = thamSoHinhChieu(a, b, d);

        double giaTriNho = t1;
        if (t2 < giaTriNho) {
            giaTriNho = t2;
        }

        double giaTriLon = t1;
        if (t2 > giaTriLon) {
            giaTriLon = t2;
        }

        double lo = giaTriNho;
        if (lo < 0.0) {
            lo = 0.0;
        }

        double hi = giaTriLon;
        if (hi > 1.0) {
            hi = 1.0;
        }

        double doChongLanTheoLambda = hi - lo;
        double chieuDaiChongLan = doChongLanTheoLambda * chieuDaiAB;

        if (chieuDaiChongLan > EPS) {
            result.quanHe = QuanHeDoanThang::ChongLan;
        } else if (chieuDaiChongLan >= -EPS) {
            result.quanHe = QuanHeDoanThang::ChamDauMut;

            Diem vectorAB = truDiem(b, a);
            Diem doanTuA = nhanDiem(vectorAB, lo);
            result.diem = congDiem(a, doanTuA);
            result.lambda = lo;
        }

        return result;
    }

    bool giaoBenTrongAB = traiDauRoRang(d1, d2);
    bool giaoBenTrongCD = traiDauRoRang(d3, d4);
    if (giaoBenTrongAB && giaoBenTrongCD) {
        result.quanHe = QuanHeDoanThang::CatTrong;

        double tuSoLambda = d3;
        double mauSoLambda = d3 - d4;
        double tuSoMu = d1;
        double mauSoMu = d1 - d2;
        result.lambda = tuSoLambda / mauSoLambda;
        result.mu = tuSoMu / mauSoMu;

        Diem vectorAB = truDiem(b, a);
        Diem doanTuA = nhanDiem(vectorAB, result.lambda);
        result.diem = congDiem(a, doanTuA);
        return result;
    }

    bool diemCNamTrenAB = diemNamTrenDoan(a, b, c);
    if (diemCNamTrenAB) {
        result.quanHe = QuanHeDoanThang::ChamDauMut;
        result.diem = c;
        result.lambda = thamSoHinhChieu(a, b, c);
        return result;
    }

    bool diemDNamTrenAB = diemNamTrenDoan(a, b, d);
    if (diemDNamTrenAB) {
        result.quanHe = QuanHeDoanThang::ChamDauMut;
        result.diem = d;
        result.lambda = thamSoHinhChieu(a, b, d);
        return result;
    }

    bool diemANamTrenCD = diemNamTrenDoan(c, d, a);
    if (diemANamTrenCD) {
        result.quanHe = QuanHeDoanThang::ChamDauMut;
        result.diem = a;
        result.lambda = 0.0;
        return result;
    }

    bool diemBNamTrenCD = diemNamTrenDoan(c, d, b);
    if (diemBNamTrenCD) {
        result.quanHe = QuanHeDoanThang::ChamDauMut;
        result.diem = b;
        result.lambda = 1.0;
        return result;
    }

    return result;
}
