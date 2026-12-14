// graph.hpp - Bieu dien do thi vo huong bang ma tran trong so.
#pragma once

#include <string>
#include <vector>

#include "ambulance/geometry.hpp"
#include "ambulance/road_type.hpp"

const double THOI_GIAN_VO_CUNG = 1e15;

struct Dinh {
    int id = -1;
    std::string nhan;
    double x = 0.0;
    double y = 0.0;
    bool laGiaoLo = false;
    bool dangHoatDong = true;

    Diem layToaDo() const {
        Diem result;
        result.x = x;
        result.y = y;
        return result;
    }
};

struct Canh {
    int id = -1;
    int u = -1;
    int v = -1;
    LoaiDuong loai = LoaiDuong::DuongNoiBo;
    double speedKmh = 30.0;
    double lengthKm = 0.0;
    double thoiGianPhut = 0.0;
    bool dangHoatDong = true;

};

class DoThi {
private:
    std::string nhanTuDongTiepTheo();

    std::vector<Dinh> danhSachDinh_;
    std::vector<Canh> danhSachCanh_;
    std::vector<std::vector<double>> maTranTrongSo_;

    int soLuongDinh_ = 0;
    int soLuongCanh_ = 0;
    int maDinhTiepTheo_ = 0;
    int maCanhTiepTheo_ = 0;
    int demNhanTuDong_ = 0;

public:
    bool themDinh(double toaDoX, double toaDoY, int& maDinhMoi);
    bool themDinh(double toaDoX, double toaDoY, const std::string& nhan,
                  bool laGiaoLo, int& maDinhMoi);
    bool diChuyenDinh(int maDinh, double toaDoX, double toaDoY,
                      bool tinhLaiCanh);
    bool xoaDinh(int maDinh);

    bool themCanh(int dinhDau, int dinhCuoi, LoaiDuong loaiDuong,
                  double chieuDaiKm, double tocDoKmH, int& maCanhMoi);
    bool themCanhCoThoiGian(int dinhDau, int dinhCuoi, LoaiDuong loaiDuong,
                            double chieuDaiKm, double thoiGianPhut,
                            int& maCanhMoi);
    bool xoaCanh(int maCanh);

    bool layDinh(int maDinh, Dinh& ketQua) const;
    bool layCanh(int maCanh, Canh& ketQua) const;

    bool coDinh(int maDinh) const;
    bool coCanh(int maCanh) const;
    int timCanh(int dinhDau, int dinhCuoi) const;
    double layTrongSo(int dinhDau, int dinhCuoi) const;

    std::vector<int> danhSachMaDinh() const;
    std::vector<int> layDanhSachMaCanh() const;

    int soLuongDinh() const {
        return soLuongDinh_;
    }

    int soLuongCanh() const {
        return soLuongCanh_;
    }

    // So chi so da cap phat, co the lon hon so dinh dang hoat dong khi da xoa dinh.
    int soChiSoDinh() const {
        return maDinhTiepTheo_;
    }

    bool kiemTraBatBien() const;
    void xoaDuLieu();
};

std::string taoNhan(int chiSo);
