#include "ambulance/road_type.hpp"

using namespace std;


double tocDoMacDinhKmH(LoaiDuong loai) {
    switch (loai) {
        case LoaiDuong::DuongNoiBo:
            return 30.0;
        case LoaiDuong::DuongChinh:
            return 50.0;
        case LoaiDuong::CaoToc:
            return 80.0;
    }
    return 0.0;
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
    return khoangCachPixel * SO_KM_MOI_PIXEL;
}

double tinhThoiGianDiGio(double lengthKm, double speedKmh) {
    return lengthKm / speedKmh;
}

double tinhThoiGianDiPhut(double lengthKm, double speedKmh) {
    return (lengthKm / speedKmh) * SO_PHUT_MOI_GIO;
}
