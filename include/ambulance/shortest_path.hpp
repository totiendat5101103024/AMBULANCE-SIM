// shortest_path.hpp - Dijkstra va ma tran khoang cach.
#pragma once

#include <map>
#include <vector>

#include "ambulance/graph.hpp"

// Thoi gian dai dien cho truong hop khong co duong di.
// Day la moc rat lon; cac module khong can lap lai con so nay.
const double THOI_GIAN_VO_CUNG = 1e15;

struct CayDuongDiNganNhat {
    int maDinhNguon = -1;
    std::map<int, double> dist;
    std::map<int, int> dinhCha;
};

struct KetQuaDuongDi {
    bool coDuongDi = false;
    // Neu coDuongDi = false thi thoiGianGio va thoiGianPhut khong duoc su dung.
    double thoiGianGio = THOI_GIAN_VO_CUNG;
    double thoiGianPhut = THOI_GIAN_VO_CUNG;
    double lengthKm = 0.0;
    std::vector<int> danhSachDinh;
    std::vector<int> danhSachCanh;
};

struct MaTranKhoangCach {
    std::vector<int> danhSachMaDinh;
    std::vector<std::vector<double>> thoiGian;

    int soLuongDinh() const {
        const int result = static_cast<int>(danhSachMaDinh.size());
        return result;
    }
};


// Dijkstra tim duong di ngan nhat tu mot dinh den tat ca dinh con lai.
bool dijkstra(const DoThi& doThi, int dinhNguon, CayDuongDiNganNhat& ketQua);

// Truy nguoc duong di tu dinhNguon den dinhDich dua tren ket qua Dijkstra.
bool truyVetDuongDi(const DoThi& doThi, const CayDuongDiNganNhat& cayDuongDi,
                  int dinhDich, KetQuaDuongDi& ketQua);
KetQuaDuongDi daoNguocDuongDi(const KetQuaDuongDi& duongDi);
bool timDuongDiNganNhatTrenDoThi(const DoThi& doThi, int dinhNguon, int dinhDich,
                      KetQuaDuongDi& ketQua);

// Chay Dijkstra tu tung dinh de tao ma tran khoang cach.
bool dijkstraTatCaCapDinh(const DoThi& doThi, MaTranKhoangCach& maTranKetQua);
