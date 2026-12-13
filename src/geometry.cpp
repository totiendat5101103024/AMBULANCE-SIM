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
    const double tichX = a.x * b.x;
    const double tichY = a.y * b.y;
    const double result = tichX + tichY;
    return result;
}

double tichCoHuong(Diem a, Diem b) {
    const double tichCheoThuNhat = a.x * b.y;
    const double tichCheoThuHai = a.y * b.x;
    const double result = tichCheoThuNhat - tichCheoThuHai;
    return result;
}

double tichCoHuong(Diem goc, Diem a, Diem b) {
    const Diem vectorOA = truDiem(a, goc);
    const Diem vectorOB = truDiem(b, goc);
    const double result = tichCoHuong(vectorOA, vectorOB);
    return result;
}

double khoangCach(Diem a, Diem b) {
    const double dx = a.x - b.x;
    const double dy = a.y - b.y;
    const double binhPhuongDx = dx * dx;
    const double binhPhuongDy = dy * dy;
    const double tongBinhPhuong = binhPhuongDx + binhPhuongDy;
    const double result = sqrt(tongBinhPhuong);
    return result;
}

bool cungMotDiem(Diem a, Diem b, double eps) {
    const double dist = khoangCach(a, b);
    const bool result = dist < eps;
    return result;
}

double khoangCachCoDauToiDuongThang(Diem a, Diem b, Diem p) {
    const double chieuDaiAB = khoangCach(a, b);
    if (chieuDaiAB < EPS) {
        const double result = khoangCach(a, p);
        return result;
    }

    const double tichCoHuongAP = tichCoHuong(a, b, p);
    const double result = tichCoHuongAP / chieuDaiAB;
    return result;
}

double thamSoHinhChieu(Diem a, Diem b, Diem p) {
    const Diem vectorAB = truDiem(b, a);
    const Diem vectorAP = truDiem(p, a);
    const double doDaiABBinhPhuong = tichVoHuong(vectorAB, vectorAB);

    if (doDaiABBinhPhuong < EPS * EPS) {
        return 0.0;
    }

    const double tichChieu = tichVoHuong(vectorAP, vectorAB);
    const double result = tichChieu / doDaiABBinhPhuong;
    return result;
}

KetQuaDiemGanNhat diemGanNhatTrenDoan(Diem a, Diem b, Diem p) {
    KetQuaDiemGanNhat result;

    const double thamSoChuaKep = thamSoHinhChieu(a, b, p);
    if (thamSoChuaKep < 0.0) {
        result.lambda = 0.0;
    } else if (thamSoChuaKep > 1.0) {
        result.lambda = 1.0;
    } else {
        result.lambda = thamSoChuaKep;
    }

    const Diem vectorAB = truDiem(b, a);
    const Diem doanTuA = nhanDiem(vectorAB, result.lambda);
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
    const double chieuDaiAB = khoangCach(a, b);
    if (chieuDaiAB < EPS) {
        return false;
    }

    const double khoangCachCoDau = khoangCachCoDauToiDuongThang(a, b, p);
    const double khoangCachTuyetDoi = fabs(khoangCachCoDau);
    if (khoangCachTuyetDoi > saiSoChoPhep) {
        return false;
    }

    const double lambda = thamSoHinhChieu(a, b, p);
    const double khoangCachTuDauA = lambda * chieuDaiAB;
    const double phanConLaiCuaLambda = 1.0 - lambda;
    const double khoangCachTuDauB = phanConLaiCuaLambda * chieuDaiAB;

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
    const bool ganDauA = cungMotDiem(a, p, saiSoChoPhep);
    const bool ganDauB = cungMotDiem(b, p, saiSoChoPhep);

    if (ganDauA || ganDauB) {
        return true;
    }

    const bool namTrongLongDoan = diemNamTrongLongDoan(
        a, b, p, nullptr, saiSoChoPhep
    );
    return namTrongLongDoan;
}

bool traiDauRoRang(double u, double v) {
    const bool truongHopDuongAm = u > EPS && v < -EPS;
    const bool truongHopAmDuong = u < -EPS && v > EPS;
    const bool result = truongHopDuongAm || truongHopAmDuong;
    return result;
}

KetQuaGiaoHaiDoanThang giaoHaiDuongThang(Diem a, Diem b, Diem c, Diem d) {
    KetQuaGiaoHaiDoanThang result;

    const double chieuDaiAB = khoangCach(a, b);
    const double chieuDaiCD = khoangCach(c, d);
    if (chieuDaiAB < EPS || chieuDaiCD < EPS) {
        return result;
    }

    const double d1 = khoangCachCoDauToiDuongThang(a, b, c);
    const double d2 = khoangCachCoDauToiDuongThang(a, b, d);
    const double d3 = khoangCachCoDauToiDuongThang(c, d, a);
    const double d4 = khoangCachCoDauToiDuongThang(c, d, b);

    const double triTuyetDoiD1 = fabs(d1);
    const double triTuyetDoiD2 = fabs(d2);
    const bool haiDiemCungNamTrenDuongThang =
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

        const double doChongLanTheoLambda = hi - lo;
        const double chieuDaiChongLan = doChongLanTheoLambda * chieuDaiAB;

        if (chieuDaiChongLan > EPS) {
            result.quanHe = QuanHeDoanThang::ChongLan;
        } else if (chieuDaiChongLan >= -EPS) {
            result.quanHe = QuanHeDoanThang::ChamDauMut;

            const Diem vectorAB = truDiem(b, a);
            const Diem doanTuA = nhanDiem(vectorAB, lo);
            result.diem = congDiem(a, doanTuA);
            result.lambda = lo;
        }

        return result;
    }

    const bool giaoBenTrongAB = traiDauRoRang(d1, d2);
    const bool giaoBenTrongCD = traiDauRoRang(d3, d4);
    if (giaoBenTrongAB && giaoBenTrongCD) {
        result.quanHe = QuanHeDoanThang::CatTrong;

        const double tuSoLambda = d3;
        const double mauSoLambda = d3 - d4;
        const double tuSoMu = d1;
        const double mauSoMu = d1 - d2;
        result.lambda = tuSoLambda / mauSoLambda;
        result.mu = tuSoMu / mauSoMu;

        const Diem vectorAB = truDiem(b, a);
        const Diem doanTuA = nhanDiem(vectorAB, result.lambda);
        result.diem = congDiem(a, doanTuA);
        return result;
    }

    const bool diemCNamTrenAB = diemNamTrenDoan(a, b, c);
    if (diemCNamTrenAB) {
        result.quanHe = QuanHeDoanThang::ChamDauMut;
        result.diem = c;
        result.lambda = thamSoHinhChieu(a, b, c);
        return result;
    }

    const bool diemDNamTrenAB = diemNamTrenDoan(a, b, d);
    if (diemDNamTrenAB) {
        result.quanHe = QuanHeDoanThang::ChamDauMut;
        result.diem = d;
        result.lambda = thamSoHinhChieu(a, b, d);
        return result;
    }

    const bool diemANamTrenCD = diemNamTrenDoan(c, d, a);
    if (diemANamTrenCD) {
        result.quanHe = QuanHeDoanThang::ChamDauMut;
        result.diem = a;
        result.lambda = 0.0;
        return result;
    }

    const bool diemBNamTrenCD = diemNamTrenDoan(c, d, b);
    if (diemBNamTrenCD) {
        result.quanHe = QuanHeDoanThang::ChamDauMut;
        result.diem = b;
        result.lambda = 1.0;
        return result;
    }

    return result;
}
