// planar_insert.hpp - Chen canh phang va tu dong tach giao diem.
#pragma once

#include <vector>

#include "ambulance/geometry.hpp"
#include "ambulance/graph.hpp"
struct TuyChonChenDuongPhang {
    double banKinhGop = BAN_KINH_GOP;
    double banKinhNgaBa = BAN_KINH_NGA_BA;
    bool tuDongTach = true;
};

struct KetQuaBatDinhCanh {
    bool daBatDuoc = false;
    int maCanh = -1;
    Diem diem;
    double lambda = 0.0;
    double khoangCachPixel = 0.0;
};

struct KetQuaThemDinhBatCanh {
    int maDinh = -1;
    bool daTao = false;
    bool daBatVaoCanh = false;
    int maCanhBiTach = -1;
    std::vector<int> cacCanhDaTao;
};

KetQuaBatDinhCanh timCanhGan(const DoThi& doThi, Diem diem, double banKinhToiDa = BAN_KINH_NGA_BA,
                            double banKinhLoaiTruDauMut = BAN_KINH_GOP);
bool themDinhCoBatCanh(DoThi& doThi, double x, double y, KetQuaThemDinhBatCanh& result,
                     const TuyChonChenDuongPhang& tuyChon = {});
bool chenDuongPhang(DoThi& doThi, int a, int b, LoaiDuong loai, double lengthKm, double speedKmh,
                      KetQuaThemDuong& result, const TuyChonChenDuongPhang& tuyChon = {});
