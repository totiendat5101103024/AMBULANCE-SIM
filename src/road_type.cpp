#include "ambulance/road_type.hpp"

using namespace std;

double tocDoMacDinhKmH(LoaiDuong loai) {
    double result = 0.0;

    switch (loai) {
        case LoaiDuong::DuongNoiBo:
            result = 30.0;
            break;
        case LoaiDuong::DuongChinh:
            result = 50.0;
            break;
        case LoaiDuong::CaoToc:
            result = 80.0;
            break;
    }

    return result;
}

bool docLoaiDuongTuChuoi(const string& layTen, LoaiDuong& loaiDuongKetQua) {
    if (layTen == "local") {
        loaiDuongKetQua = LoaiDuong::DuongNoiBo;
        return true;
    }

    if (layTen == "main") {
        loaiDuongKetQua = LoaiDuong::DuongChinh;
        return true;
    }

    if (layTen == "highway") {
        loaiDuongKetQua = LoaiDuong::CaoToc;
        return true;
    }

    return false;
}

double doiPixelSangKm(double khoangCachPixel) {
    const double result = khoangCachPixel * SO_KM_MOI_PIXEL;
    return result;
}

double tinhThoiGianDiPhut(double lengthKm, double speedKmh) {
    const double result = (lengthKm / speedKmh) * SO_PHUT_MOI_GIO;
    return result;
}
