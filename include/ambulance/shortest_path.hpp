// shortest_path.hpp - Dijkstra va ma tran thoi gian giua cac dinh.
#pragma once

#include <vector>

#include "ambulance/graph.hpp"

struct CayDuongDiNganNhat {
    int maDinhNguon = -1;
    std::vector<double> dist;
    std::vector<int> dinhCha;
};

struct KetQuaDuongDi {
    bool coDuongDi = false;
    double thoiGianPhut = THOI_GIAN_VO_CUNG;
    double lengthKm = 0.0;
    std::vector<int> danhSachDinh;
    std::vector<int> danhSachCanh;
};

struct MaTranKhoangCach {
    std::vector<int> danhSachMaDinh;
    std::vector<std::vector<double>> thoiGian;

    int soLuongDinh() const {
        const int result = danhSachMaDinh.size();
        return result;
    }
};

bool dijkstra(const DoThi& doThi, int dinhNguon,
              CayDuongDiNganNhat& ketQua);
bool truyVetDuongDi(const DoThi& doThi,
                    const CayDuongDiNganNhat& cayDuongDi,
                    int dinhDich, KetQuaDuongDi& ketQua);
KetQuaDuongDi daoNguocDuongDi(const KetQuaDuongDi& duongDi);
bool timDuongDiNganNhatTrenDoThi(const DoThi& doThi, int dinhNguon,
                                  int dinhDich, KetQuaDuongDi& ketQua);
bool dijkstraTatCaCapDinh(const DoThi& doThi,
                          MaTranKhoangCach& maTranKetQua);
