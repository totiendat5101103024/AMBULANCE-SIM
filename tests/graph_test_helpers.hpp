#pragma once

#include <cstdlib>
#include <iostream>
#include <string>

#include "ambulance/graph.hpp"
#include "ambulance/stations.hpp"
inline int taoDinhKiemThu(DoThi& doThi, double x, double y) {
    int maDinh = -1;
    if (!doThi.themDinh(x, y, maDinh)) {
        std::cerr << "Test setup failed: addNode" << std::endl;
        std::abort();
    }
    return maDinh;
}

inline int taoCanhKiemThu(DoThi& doThi, int dinhDau, int dinhCuoi, LoaiDuong loai,
                       double lengthKm = 0.0, double speedKmh = 0.0) {
    int maCanh = -1;
    if (!doThi.themCanh(dinhDau, dinhCuoi, loai, lengthKm, speedKmh, maCanh)) {
        std::cerr << "Test setup failed: addEdge" << std::endl;
        std::abort();
    }
    return maCanh;
}

inline KetQuaThemDuong taoDuongKiemThu(DoThi& doThi, int dinhDau, int dinhCuoi,
                                      LoaiDuong loai, double lengthKm = 0.0,
                                      double speedKmh = 0.0,
                                      double banKinhGop = BAN_KINH_GOP) {
    KetQuaThemDuong result;
    if (!doThi.themDuong(dinhDau, dinhCuoi, loai, lengthKm, speedKmh, banKinhGop, result)) {
        std::cerr << "Test setup failed: addRoad" << std::endl;
        std::abort();
    }
    return result;
}

inline Dinh layDinhKiemThu(const DoThi& doThi, int maDinh) {
    Dinh result;
    if (!doThi.layDinh(maDinh, result)) {
        std::cerr << "Test setup failed: node does not exist" << std::endl;
        std::abort();
    }
    return result;
}

inline Canh layCanhKiemThu(const DoThi& doThi, int maCanh) {
    Canh result;
    if (!doThi.layCanh(maCanh, result)) {
        std::cerr << "Test setup failed: edge does not exist" << std::endl;
        std::abort();
    }
    return result;
}

inline void xoaDinhKiemThu(DoThi& doThi, int maDinh) {
    if (!doThi.xoaDinh(maDinh)) {
        std::cerr << "Test setup failed: removeNode" << std::endl;
        std::abort();
    }
}

inline void xoaCanhKiemThu(DoThi& doThi, int maCanh) {
    if (!doThi.xoaCanh(maCanh)) {
        std::cerr << "Test setup failed: removeEdge" << std::endl;
        std::abort();
    }
}

inline void taoTramKiemThu(quanLyTram& danhSachTram, const DoThi& doThi,
                           int maDinh, int vehicles) {
    if (!danhSachTram.themTram(doThi, maDinh, vehicles)) {
        std::cerr << "Test setup failed: addStation" << std::endl;
        std::abort();
    }
}
