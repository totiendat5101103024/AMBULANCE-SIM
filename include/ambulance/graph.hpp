// graph.hpp - Bieu dien do thi vo huong G = (V, E) bang danh sach ke.
#pragma once

#include <map>
#include <set>
#include <string>
#include <utility>
#include <vector>

#include "ambulance/geometry.hpp"
#include "ambulance/road_type.hpp"
struct Dinh {
    int id = -1;
    std::string nhan;
    double x = 0.0;
    double y = 0.0;
    bool laGiaoLo = false;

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
    double thoiGianGio = 0.0;
    double thoiGianPhut = 0.0;

    int layDinhConLai(int maDinh) const {
        if (maDinh == u) {
            return v;
        }
        return u;
    }
};

struct KetQuaThemDuong {
    std::vector<int> cacCanhDaTao;
    std::vector<int> cacDinhDaTao;
    std::vector<int> cacDinhDaGop;
    std::vector<int> cacCanhDaXoa;
};

class DoThi {
public:
    // Cac ham thay doi do thi tra ve true neu thanh cong, false neu that bai.
    bool themDinh(double toaDoX, double toaDoY, int& maDinhMoi);
    bool themDinh(double toaDoX, double toaDoY, const std::string& nhan, bool laGiaoLo,
                 int& maDinhMoi);
    bool diChuyenDinh(int maDinh, double toaDoX, double toaDoY, bool tinhLaiCanh);
    bool xoaDinh(int maDinh);

    bool themCanh(int dinhDau, int dinhCuoi, LoaiDuong loaiDuong,
                 double chieuDaiKm, double tocDoKmH, int& maCanhMoi);

    // Dùng cho dữ liệu đã có thoiGianPhut (ví dụ HCMUE). Không kiểm tra dải vận tốc
    // của loại đường; speedKmh được suy ra từ length/thoiGianPhut để giữ invariant
    // t = s/v và trọng số thuật toán đúng bằng thoiGianPhut được cung cấp.
    bool themCanhCoThoiGian(int dinhDau, int dinhCuoi, LoaiDuong loaiDuong,
                         double chieuDaiKm, double thoiGianPhut, int& maCanhMoi);
    bool xoaCanh(int maCanh);

    bool themDuong(int dinhDau, int dinhCuoi, LoaiDuong loaiDuong,
                 double chieuDaiKm, double tocDoKmH, double banKinhGop,
                 KetQuaThemDuong& ketQua);

    // Cac ham doc du lieu cung tra ve bool de tranh truy cap phan tu khong ton tai.
    bool layDinh(int maDinh, Dinh& ketQua) const;
    bool layCanh(int maCanh, Canh& ketQua) const;
    // Lay danh sach cac canh noi truc tiep voi mot node (dung trong Dijkstra).
    std::vector<Canh> layDanhSachCanhLienKe(int maDinh) const;

    bool coDinh(int maDinh) const;
    bool coCanh(int maCanh) const;
    int timCanh(int dinhDau, int dinhCuoi) const;

    std::vector<int> danhSachMaDinh() const;
    std::vector<int> layDanhSachMaCanh() const;
    int soLuongDinh() const {
        const int result = static_cast<int>(danhSachDinh_.size());
        return result;
    }
    int soLuongCanh() const {
        const int result = static_cast<int>(danhSachCanh_.size());
        return result;
    }

    int timDinhGan(Diem diem, double banKinh) const;
    bool tachCanhTaiDinh(int maCanh, int maDinh, std::pair<int, int>& cacCanhMoi,
                     bool tinhLaiTuToaDo);
    std::string nhanGiaoLoTiepTheo();

    bool kiemTraBatBien() const;
    void xoaDuLieu();

private:
    std::string nhanTuDongTiepTheo();

    std::map<int, Dinh> danhSachDinh_;
    std::map<int, Canh> danhSachCanh_;
    std::map<int, std::set<int>> danhSachKe_;
    int maDinhTiepTheo_ = 0;
    int maCanhTiepTheo_ = 0;
    int demNhanTuDong_ = 0;
    int demGiaoLo_ = 0;
};

std::string taoNhanKieuExcel(int chiSo);
