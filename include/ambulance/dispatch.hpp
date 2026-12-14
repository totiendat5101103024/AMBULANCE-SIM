// dispatch.hpp - Greedy Dispatch mot luot cho xe cuu thuong.
#pragma once

#include <algorithm>
#include <string>
#include <vector>

#include "ambulance/graph.hpp"
#include "ambulance/shortest_path.hpp"
#include "ambulance/stations.hpp"

enum class TrangThaiTaiNan {
    DangHoatDong = 0,
    DaGiaiQuyet = 1
};

struct TaiNan {
    int maDinh = -1;
    int tongSoBenhNhan = 1;
    int soBenhNhanDaCuu = 0;
    int soBenhNhanDaPhanCong = 0;

    TaiNan() = default;

    TaiNan(int maDinhMoi, int tongSoBenhNhanMoi,
           int soBenhNhanDaCuuMoi = 0,
           int soBenhNhanDuocPhanCongMoi = 0) {
        maDinh = maDinhMoi;
        tongSoBenhNhan = tongSoBenhNhanMoi;
        soBenhNhanDaCuu = soBenhNhanDaCuuMoi;
        soBenhNhanDaPhanCong = soBenhNhanDuocPhanCongMoi;
    }

    int soBenhNhanConLai() const {
        const int result = std::max(0, tongSoBenhNhan - soBenhNhanDaCuu);
        return result;
    }

    int soBenhNhanDangCho() const {
        const int result = std::max(
            0,
            tongSoBenhNhan - soBenhNhanDaCuu - soBenhNhanDaPhanCong
        );
        return result;
    }

    TrangThaiTaiNan trangThai() const {
        TrangThaiTaiNan result;

        if (soBenhNhanConLai() == 0) {
            result = TrangThaiTaiNan::DaGiaiQuyet;
        } else {
            result = TrangThaiTaiNan::DangHoatDong;
        }

        return result;
    }
};

struct LoTrinhXe {
    std::string maXe;
    int maDinhTram = -1;
    int soThuTuTram = 0;
    int chiSoXe = 0;
    int maDinhTaiNan = -1;
    int chiSoTaiNan = -1;
    KetQuaDuongDi duongDi;
};

struct KeHoachDieuPhoi {
    std::vector<LoTrinhXe> danhSachLoTrinh;
    bool thieuXe = false;
    int tongSoBenhNhan = 0;
    int tongSoXeDuocDieuPhoi = 0;
    double tongThoiGianPhut = 0.0;
    double thoiGianLonNhatPhut = 0.0;
    std::vector<std::string> canhBao;
};

bool kiemTraDanhSachTaiNan(const DoThi& doThi,
                           const std::vector<TaiNan>& danhSachTaiNan);
bool keHoachDieuPhoi(const DoThi& doThi, const quanLyTram& quanLyTram,
                     const std::vector<TaiNan>& danhSachTaiNan,
                     KeHoachDieuPhoi& ketQua);
bool xacNhanDieuPhoi(quanLyTram& danhSachTram,
                     std::vector<TaiNan>& danhSachTaiNan,
                     const KeHoachDieuPhoi& keHoach);
bool dieuPhoi(const DoThi& doThi, quanLyTram& quanLyTram,
              std::vector<TaiNan>& danhSachTaiNan,
              KeHoachDieuPhoi& ketQua);

std::string layTenTrangThaiTaiNan(TrangThaiTaiNan trangThai);
