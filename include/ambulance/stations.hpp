// danhSachTram.hpp - Quan ly tram va so xe cuu thuong.
#pragma once

#include <map>
#include <string>
#include <vector>

#include "ambulance/graph.hpp"
struct Tram {
    int maDinh = -1;
    int soThuTu = 0;
    int sucChua = 2;
    int xeSanSang = 2;

    std::string layMa() const {
        const std::string result = "S" + std::to_string(soThuTu);
        return result;
    }
    std::string layTen() const {
        const std::string result = "Trạm " + std::to_string(soThuTu);
        return result;
    }
};

class quanLyTram {
public:
    static const int SO_XE_TOI_THIEU = 1;
    static const int SO_XE_TOI_DA = 2;
    static const int SO_XE_MAC_DINH = 2;

    bool themTram(const DoThi& doThi, int maDinh, int soLuongXe);
    bool xoaTram(int maDinh);
    bool datSoXe(int maDinh, int soLuongXe);

    bool coTram(int maDinh) const {
        const bool result = danhSachTram_.count(maDinh) > 0;
        return result;
    }
    std::vector<Tram> layDanhSachTram() const;
    int soLuongTram() const {
        const int result = static_cast<int>(danhSachTram_.size());
        return result;
    }

    int tongSucChua() const;
    int tongXeSanSang() const;
    bool suDungXe(int maDinh, int soLuong);
    void datLaiXeSanSang();
    void dongBoVoiDoThi(const DoThi& doThi);
    void xoaTatCaTram();

private:
    bool kiemTraSoXe(int soLuongXe) const;

    std::map<int, Tram> danhSachTram_;
    int soThuTuTiepTheo_ = 1;
};
