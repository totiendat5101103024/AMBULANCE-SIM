// road_type.hpp - Phan loai duong va tinh thoi gian di chuyen.
#pragma once

#include <string>
const double SO_PIXEL_MOI_KM = 60.0;
const double SO_KM_MOI_PIXEL = 1.0 / SO_PIXEL_MOI_KM;
const double SO_PHUT_MOI_GIO = 60.0;

enum class LoaiDuong {
    DuongNoiBo = 0,
    DuongChinh = 1,
    CaoToc = 2
};

double tocDoMacDinhKmH(LoaiDuong loai);
bool docLoaiDuongTuChuoi(const std::string& layTen, LoaiDuong& out);

double doiPixelSangKm(double khoangCachPixel);
double tinhThoiGianDiGio(double lengthKm, double speedKmh);
double tinhThoiGianDiPhut(double lengthKm, double speedKmh);
