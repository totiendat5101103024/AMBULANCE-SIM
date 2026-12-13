// dieuPhoi.hpp — Greedy Dispatch một lượt (single-shot) cho xe cứu thương.
//
// Bản rút gọn: mỗi xe khả dụng được phân công tối đa một bệnh nhân trong một lượt.
// C++ lập tuyến từ trạm tới hiện trường; phần Web hoạt ảnh đưa xe về đúng trạm gốc
// sau khi tiếp nhận bệnh nhân. Không tự tạo đợt điều phối thứ hai, không Min-Cost Max-Flow.
// Đây là heuristic theo tiêu chí "cặp (trạm, tai nạn) gần nhất trước",
// không tuyên bố tối ưu toàn cục.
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
    TaiNan(
        int maDinhMoi,
        int tongSoBenhNhanMoi,
        int soBenhNhanDaCuuMoi = 0,
        int soBenhNhanDuocPhanCongMoi = 0
    ) {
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
        const int result = std::max(0, tongSoBenhNhan - soBenhNhanDaCuu - soBenhNhanDaPhanCong);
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
    int chiSoXe = 0;  // 1-based trong biên chế trạm
    int maDinhTaiNan = -1;
    int chiSoTaiNan = -1;  // index trong std::vector danhSachKetQuaTaiNan đầu vào
    KetQuaDuongDi duongDi;         // station -> accident, thoiGianPhut theo phút
};

struct KetQuaTaiNan {
    int maDinh = -1;
    int tongSoBenhNhan = 0;
    int soBenhNhanDaCuuTruocDo = 0;
    int soBenhNhanDuocPhanCong = 0;
    int soBenhNhanChuaPhucVu = 0;
    TrangThaiTaiNan trangThai = TrangThaiTaiNan::DangHoatDong;
};

struct KeHoachDieuPhoi {
    std::vector<LoTrinhXe> danhSachLoTrinh;
    std::vector<KetQuaTaiNan> danhSachKetQuaTaiNan;
    bool thieuXe = false;
    int tongSoBenhNhan = 0;
    int tongSoXeDuocDieuPhoi = 0;
    double tongThoiGianPhut = 0.0;
    double thoiGianLonNhatPhut = 0.0;
    std::vector<std::string> canhBao;
};

// Kiểm tra các tai nạn trước khi lập kế hoạch.
bool kiemTraDanhSachTaiNan(const DoThi& doThi, const std::vector<TaiNan>& danhSachTaiNan);

// Lập kế hoạch phân công, KHÔNG thay đổi danhSachTram/danhSachKetQuaTaiNan.
bool keHoachDieuPhoi(const DoThi& doThi, const quanLyTram& danhSachTram,
                  const std::vector<TaiNan>& danhSachTaiNan, KeHoachDieuPhoi& ketQua);

// Cập nhật số xe và số bệnh nhân theo kế hoạch đã lập.
bool xacNhanDieuPhoi(quanLyTram& danhSachTram, std::vector<TaiNan>& danhSachTaiNan,
                    const KeHoachDieuPhoi& keHoach);

// Lập kế hoạch + commit.
bool dieuPhoi(const DoThi& doThi, quanLyTram& quanLyTram,
              std::vector<TaiNan>& danhSachTaiNan, KeHoachDieuPhoi& ketQua);

std::string layTenTrangThaiTaiNan(TrangThaiTaiNan trangThai);
