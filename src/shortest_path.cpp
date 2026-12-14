#include "ambulance/shortest_path.hpp"

#include <algorithm>

using namespace std;

bool dijkstra(const DoThi& doThi, int dinhNguon,
              CayDuongDiNganNhat& ketQua) {
    ketQua = CayDuongDiNganNhat();

    if (!doThi.coDinh(dinhNguon)) {
        return false;
    }

    const int soChiSoDinh = doThi.soChiSoDinh();
    const int soLuongDinh = doThi.soLuongDinh();

    ketQua.maDinhNguon = dinhNguon;
    ketQua.dist.assign(soChiSoDinh, THOI_GIAN_VO_CUNG);
    ketQua.dinhCha.assign(soChiSoDinh, -1);

    vector<bool> daXet(soChiSoDinh, false);
    ketQua.dist[dinhNguon] = 0.0;

    for (int lap = 0; lap < soLuongDinh; ++lap) {
        int dinhNhoNhat = -1;
        double thoiGianNhoNhat = THOI_GIAN_VO_CUNG;

        for (int i = 0; i < soChiSoDinh; ++i) {
            if (!doThi.coDinh(i)) {
                continue;
            }

            if (daXet[i]) {
                continue;
            }

            if (ketQua.dist[i] < thoiGianNhoNhat) {
                dinhNhoNhat = i;
                thoiGianNhoNhat = ketQua.dist[i];
            }
        }

        if (dinhNhoNhat == -1) {
            break;
        }

        daXet[dinhNhoNhat] = true;

        for (int dinhKe = 0; dinhKe < soChiSoDinh; ++dinhKe) {
            if (!doThi.coDinh(dinhKe) || daXet[dinhKe]) {
                continue;
            }

            const double trongSo = doThi.layTrongSo(dinhNhoNhat, dinhKe);
            if (trongSo >= THOI_GIAN_VO_CUNG) {
                continue;
            }

            const double thoiGianMoi = ketQua.dist[dinhNhoNhat] + trongSo;
            if (thoiGianMoi < ketQua.dist[dinhKe]) {
                ketQua.dist[dinhKe] = thoiGianMoi;
                ketQua.dinhCha[dinhKe] = dinhNhoNhat;
            }
        }
    }

    return true;
}

bool truyVetDuongDi(const DoThi& doThi,
                    const CayDuongDiNganNhat& cayDuongDi,
                    int dinhDich, KetQuaDuongDi& ketQua) {
    ketQua = KetQuaDuongDi();

    if (!doThi.coDinh(dinhDich)) {
        return false;
    }

    const int soGiaTriDist = cayDuongDi.dist.size();
    const int soGiaTriCha = cayDuongDi.dinhCha.size();
    if (dinhDich >= soGiaTriDist || dinhDich >= soGiaTriCha) {
        return false;
    }

    if (cayDuongDi.maDinhNguon < 0 ||
        !doThi.coDinh(cayDuongDi.maDinhNguon)) {
        return false;
    }

    if (cayDuongDi.dist[dinhDich] >= THOI_GIAN_VO_CUNG) {
        return true;
    }

    ketQua.coDuongDi = true;
    ketQua.thoiGianPhut = cayDuongDi.dist[dinhDich];

    int dinhHienTai = dinhDich;
    ketQua.danhSachDinh.push_back(dinhHienTai);

    int soBuoc = 0;
    while (dinhHienTai != cayDuongDi.maDinhNguon) {
        if (soBuoc >= doThi.soLuongDinh()) {
            ketQua = KetQuaDuongDi();
            return false;
        }

        const int dinhCha = cayDuongDi.dinhCha[dinhHienTai];
        if (!doThi.coDinh(dinhCha)) {
            ketQua = KetQuaDuongDi();
            return false;
        }

        const int maCanh = doThi.timCanh(dinhHienTai, dinhCha);
        Canh canh;
        if (!doThi.layCanh(maCanh, canh)) {
            ketQua = KetQuaDuongDi();
            return false;
        }

        ketQua.danhSachCanh.push_back(maCanh);
        ketQua.lengthKm += canh.lengthKm;
        dinhHienTai = dinhCha;
        ketQua.danhSachDinh.push_back(dinhHienTai);
        ++soBuoc;
    }

    reverse(ketQua.danhSachDinh.begin(), ketQua.danhSachDinh.end());
    reverse(ketQua.danhSachCanh.begin(), ketQua.danhSachCanh.end());
    return true;
}

KetQuaDuongDi daoNguocDuongDi(const KetQuaDuongDi& duongDi) {
    KetQuaDuongDi ketQua = duongDi;

    reverse(ketQua.danhSachDinh.begin(), ketQua.danhSachDinh.end());
    reverse(ketQua.danhSachCanh.begin(), ketQua.danhSachCanh.end());
    return ketQua;
}

bool timDuongDiNganNhatTrenDoThi(const DoThi& doThi, int dinhNguon,
                                  int dinhDich, KetQuaDuongDi& ketQua) {
    ketQua = KetQuaDuongDi();

    CayDuongDiNganNhat cayDuongDi;
    const bool daChayDijkstra = dijkstra(doThi, dinhNguon, cayDuongDi);
    if (!daChayDijkstra) {
        return false;
    }

    return truyVetDuongDi(doThi, cayDuongDi, dinhDich, ketQua);
}

bool dijkstraTatCaCapDinh(const DoThi& doThi,
                          MaTranKhoangCach& maTranKetQua) {
    maTranKetQua = MaTranKhoangCach();
    maTranKetQua.danhSachMaDinh = doThi.danhSachMaDinh();

    const int soLuongDinh = maTranKetQua.soLuongDinh();
    maTranKetQua.thoiGian.assign(
        soLuongDinh,
        vector<double>(soLuongDinh, THOI_GIAN_VO_CUNG)
    );

    for (int i = 0; i < soLuongDinh; ++i) {
        const int maDinhNguon = maTranKetQua.danhSachMaDinh[i];

        CayDuongDiNganNhat cayDuongDi;
        const bool daChayDijkstra = dijkstra(doThi, maDinhNguon, cayDuongDi);
        if (!daChayDijkstra) {
            return false;
        }

        for (int j = 0; j < soLuongDinh; ++j) {
            const int maDinhDich = maTranKetQua.danhSachMaDinh[j];
            maTranKetQua.thoiGian[i][j] = cayDuongDi.dist[maDinhDich];
        }
    }

    return true;
}
