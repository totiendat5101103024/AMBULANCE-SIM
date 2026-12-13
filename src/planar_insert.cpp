// planar_insert.cpp - Tim giao cat, gop giao diem va tach canh.
#include "ambulance/planar_insert.hpp"

#include <algorithm>
#include <cmath>
#include <set>

using namespace std;



struct DiemTachCanh {
    double lambda = 0.0;
    int maDinh = -1;
    Diem layToaDo;
    vector<int> cacCanhGiaoCat;
};

bool soSanhDiemTachTheoViTri(const DiemTachCanh& benTrai, const DiemTachCanh& benPhai) {
    return benTrai.lambda < benPhai.lambda;
}


bool DoThi::tachCanhTaiDinh(int maCanh, int maDinh, pair<int, int>& cacCanhMoi,
                        bool tinhLaiTuToaDo) {
    cacCanhMoi = {-1, -1};

    Canh canhCu;
    if (!layCanh(maCanh, canhCu)) {
        return false;
    }

    Dinh dinhNguon;
    Dinh dinhDich;
    Dinh dinhTach;
    if (!layDinh(canhCu.u, dinhNguon) ||
        !layDinh(canhCu.v, dinhDich) ||
        !layDinh(maDinh, dinhTach)) {
        return false;
    }

    if (maDinh == canhCu.u || maDinh == canhCu.v) {
        cacCanhMoi = {maCanh, -1};
        return true;
    }

    const double chieuDaiDauPixel = khoangCach(dinhNguon.layToaDo(), dinhTach.layToaDo());
    const double chieuDaiCuoiPixel = khoangCach(dinhTach.layToaDo(), dinhDich.layToaDo());
    double chieuDaiDauKm = 0.0;
    double chieuDaiCuoiKm = 0.0;

    if (tinhLaiTuToaDo || chieuDaiDauPixel + chieuDaiCuoiPixel < EPS) {
        chieuDaiDauKm = max(1e-4, doiPixelSangKm(chieuDaiDauPixel));
        chieuDaiCuoiKm = max(1e-4, doiPixelSangKm(chieuDaiCuoiPixel));
    } else {
        chieuDaiDauKm = canhCu.lengthKm * chieuDaiDauPixel / (chieuDaiDauPixel + chieuDaiCuoiPixel);
        chieuDaiCuoiKm = max(1e-6, canhCu.lengthKm - chieuDaiDauKm);
    }

    if (!xoaCanh(maCanh)) {
        return false;
    }

    int maCanhDau = timCanh(canhCu.u, maDinh);
    if (maCanhDau == -1 &&
        !themCanh(canhCu.u, maDinh, canhCu.loai, chieuDaiDauKm, canhCu.speedKmh,
                 maCanhDau)) {
        return false;
    }

    int maCanhCuoi = timCanh(maDinh, canhCu.v);
    if (maCanhCuoi == -1 &&
        !themCanh(maDinh, canhCu.v, canhCu.loai, chieuDaiCuoiKm, canhCu.speedKmh,
                 maCanhCuoi)) {
        return false;
    }

    cacCanhMoi = {maCanhDau, maCanhCuoi};
    return true;
}

KetQuaBatDinhCanh timCanhGan(const DoThi& doThi, Diem diem, double banKinhToiDa,
                            double banKinhLoaiTruDauMut) {
    KetQuaBatDinhCanh totNhat;
    totNhat.khoangCachPixel = banKinhToiDa + 1.0;

    for (int maCanh : doThi.layDanhSachMaCanh()) {
        Canh canhHienTai;
        Dinh dinhNguon;
        Dinh dinhDich;
        if (!doThi.layCanh(maCanh, canhHienTai) ||
            !doThi.layDinh(canhHienTai.u, dinhNguon) ||
            !doThi.layDinh(canhHienTai.v, dinhDich)) {
            continue;
        }

        const KetQuaDiemGanNhat ketQuaDiemGanNhat = diemGanNhatTrenDoan(dinhNguon.layToaDo(), dinhDich.layToaDo(), diem);
        if (ketQuaDiemGanNhat.dist > banKinhToiDa) {
            continue;
        }

        const bool dauMutGan = khoangCach(ketQuaDiemGanNhat.diem, dinhNguon.layToaDo()) <= banKinhLoaiTruDauMut ||
                                  khoangCach(ketQuaDiemGanNhat.diem, dinhDich.layToaDo()) <= banKinhLoaiTruDauMut;
        if (dauMutGan) {
            continue;
        }

        if (ketQuaDiemGanNhat.dist < totNhat.khoangCachPixel) {
            totNhat.daBatDuoc = true;
            totNhat.maCanh = maCanh;
            totNhat.diem = ketQuaDiemGanNhat.diem;
            totNhat.lambda = ketQuaDiemGanNhat.lambda;
            totNhat.khoangCachPixel = ketQuaDiemGanNhat.dist;
        }
    }

    return totNhat;
}

bool themDinhCoBatCanh(DoThi& doThi, double x, double y, KetQuaThemDinhBatCanh& result,
                     const TuyChonChenDuongPhang& tuyChon) {
    result = KetQuaThemDinhBatCanh();

    DoThi doThiDangXuLy = doThi;
    Diem diem;
    diem.x = x;
    diem.y = y;
    const int maDinhDaCo = doThiDangXuLy.timDinhGan(diem, tuyChon.banKinhGop);

    if (maDinhDaCo != -1) {
        result.maDinh = maDinhDaCo;
        result.daTao = false;
        return true;
    }

    if (tuyChon.tuDongTach) {
        const KetQuaBatDinhCanh snap = timCanhGan(doThiDangXuLy, diem,
                                                 tuyChon.banKinhNgaBa,
                                                 tuyChon.banKinhGop);
        if (snap.daBatDuoc) {
            int maDinhMoi = -1;
            if (!doThiDangXuLy.themDinh(snap.diem.x, snap.diem.y, maDinhMoi)) {
                return false;
            }

            pair<int, int> cacCanhDuocTach;
            if (!doThiDangXuLy.tachCanhTaiDinh(snap.maCanh, maDinhMoi, cacCanhDuocTach, false)) {
                return false;
            }

            result.maDinh = maDinhMoi;
            result.daTao = true;
            result.daBatVaoCanh = true;
            result.maCanhBiTach = snap.maCanh;
            if (cacCanhDuocTach.first != -1) {
                result.cacCanhDaTao.push_back(cacCanhDuocTach.first);
            }
            if (cacCanhDuocTach.second != -1) {
                result.cacCanhDaTao.push_back(cacCanhDuocTach.second);
            }

            doThi = doThiDangXuLy;
            return true;
        }
    }

    if (!doThiDangXuLy.themDinh(x, y, result.maDinh)) {
        return false;
    }

    result.daTao = true;
    doThi = doThiDangXuLy;
    return true;
}

bool DoThi::themDuong(int a, int b, LoaiDuong loai, double lengthKm, double speedKmh,
                    double banKinhGop, KetQuaThemDuong& result) {
    TuyChonChenDuongPhang tuyChon;
    tuyChon.banKinhGop = banKinhGop;
    return chenDuongPhang(*this, a, b, loai, lengthKm, speedKmh, result, tuyChon);
}

bool chenDuongPhang(DoThi& doThi, int a, int b, LoaiDuong loai, double lengthKm,
                      double speedKmh, KetQuaThemDuong& result,
                      const TuyChonChenDuongPhang& tuyChon) {
    result = KetQuaThemDuong();

    if (!doThi.coDinh(a) || !doThi.coDinh(b)) {
        return false;
    }
    if (a == b) {
        return false;
    }

    Dinh dinhDauTien;
    Dinh dinhThuHai;
    if (!doThi.layDinh(a, dinhDauTien) ||
        !doThi.layDinh(b, dinhThuHai)) {
        return false;
    }

    const Diem diemDau = dinhDauTien.layToaDo();
    const Diem diemCuoi = dinhThuHai.layToaDo();
    const double chieuDaiDuongPixel = khoangCach(diemDau, diemCuoi);
    if (lengthKm <= 0.0) {
        lengthKm = doiPixelSangKm(chieuDaiDuongPixel);
    }
    if (!isfinite(lengthKm) || lengthKm <= 0.0) {
        return false;
    }
    if (doThi.timCanh(a, b) != -1) {
        return false;
    }

    // Lam tren ban sao de neu co loi thi do thi goc khong bi thay doi nua chung.
    DoThi doThiDangXuLy = doThi;

    if (!tuyChon.tuDongTach) {
        int maCanhMoi = -1;
        if (!doThiDangXuLy.themCanh(a, b, loai, lengthKm, speedKmh, maCanhMoi)) {
            return false;
        }
        result.cacCanhDaTao.push_back(maCanhMoi);
        doThi = doThiDangXuLy;
        return true;
    }

    const double banKinhGop = max(EPS, tuyChon.banKinhGop);
    vector<DiemTachCanh> danhSachDiem;
    vector<pair<int, int>> cacLanTachTaiDauMut;

    for (int maDinh : doThiDangXuLy.danhSachMaDinh()) {
        if (maDinh == a || maDinh == b) {
            continue;
        }

        Dinh maDinhHienTai;
        if (!doThiDangXuLy.layDinh(maDinh, maDinhHienTai)) {
            return false;
        }

        double lambda = 0.0;
        if (diemNamTrongLongDoan(diemDau, diemCuoi, maDinhHienTai.layToaDo(), &lambda, EPS)) {
            DiemTachCanh diemTach;
            diemTach.lambda = lambda;
            diemTach.maDinh = maDinh;
            diemTach.layToaDo = maDinhHienTai.layToaDo();
            danhSachDiem.push_back(diemTach);
        }
    }

    for (int maCanh : doThiDangXuLy.layDanhSachMaCanh()) {
        Canh canhHienTai;
        Dinh dinhNguon;
        Dinh dinhDich;
        if (!doThiDangXuLy.layCanh(maCanh, canhHienTai) ||
            !doThiDangXuLy.layDinh(canhHienTai.u, dinhNguon) ||
            !doThiDangXuLy.layDinh(canhHienTai.v, dinhDich)) {
            return false;
        }

        const Diem diemC = dinhNguon.layToaDo();
        const Diem diemD = dinhDich.layToaDo();
        const KetQuaGiaoHaiDoanThang ketQuaGiao = giaoHaiDuongThang(diemDau, diemCuoi,
                                                                   diemC, diemD);

        if (ketQuaGiao.quanHe == QuanHeDoanThang::ChongLan) {
            return false;
        }

        const bool chungDauMut = canhHienTai.u == a || canhHienTai.u == b ||
                                    canhHienTai.v == a || canhHienTai.v == b;
        if (chungDauMut) {
            continue;
        }

        if (ketQuaGiao.quanHe == QuanHeDoanThang::CatTrong) {
            if (khoangCach(ketQuaGiao.diem, diemDau) <= banKinhGop) {
                cacLanTachTaiDauMut.push_back({maCanh, a});
                continue;
            }
            if (khoangCach(ketQuaGiao.diem, diemCuoi) <= banKinhGop) {
                cacLanTachTaiDauMut.push_back({maCanh, b});
                continue;
            }

            const int maDinhGan = doThiDangXuLy.timDinhGan(ketQuaGiao.diem, banKinhGop);
            DiemTachCanh diemTach;
            if (maDinhGan != -1) {
                Dinh dinhGan;
                if (!doThiDangXuLy.layDinh(maDinhGan, dinhGan)) {
                    return false;
                }
                diemTach.maDinh = maDinhGan;
                diemTach.layToaDo = dinhGan.layToaDo();
                diemTach.lambda = max(0.0, min(1.0,
                    thamSoHinhChieu(diemDau, diemCuoi, diemTach.layToaDo)));
            } else {
                diemTach.maDinh = -1;
                diemTach.layToaDo = ketQuaGiao.diem;
                diemTach.lambda = ketQuaGiao.lambda;
            }
            diemTach.cacCanhGiaoCat.push_back(maCanh);
            danhSachDiem.push_back(diemTach);
        } else if (ketQuaGiao.quanHe == QuanHeDoanThang::ChamDauMut) {
            if (diemNamTrongLongDoan(diemC, diemD, diemDau, nullptr, EPS)) {
                cacLanTachTaiDauMut.push_back({maCanh, a});
            }
            if (diemNamTrongLongDoan(diemC, diemD, diemCuoi, nullptr, EPS)) {
                cacLanTachTaiDauMut.push_back({maCanh, b});
            }
        }
    }

    sort(danhSachDiem.begin(), danhSachDiem.end(), soSanhDiemTachTheoViTri);

    vector<DiemTachCanh> cacDiemDaGop;
    for (const DiemTachCanh& diemHienTai : danhSachDiem) {
        bool daGop = false;

        for (DiemTachCanh& diemDaCo : cacDiemDaGop) {
            if (khoangCach(diemDaCo.layToaDo, diemHienTai.layToaDo) > banKinhGop) {
                continue;
            }

            if (diemDaCo.maDinh == -1 && diemHienTai.maDinh != -1) {
                diemDaCo.maDinh = diemHienTai.maDinh;
                diemDaCo.layToaDo = diemHienTai.layToaDo;
                diemDaCo.lambda = diemHienTai.lambda;
            } else if (diemDaCo.maDinh == -1 && diemHienTai.maDinh == -1) {
                diemDaCo.layToaDo = nhanDiem(congDiem(diemDaCo.layToaDo, diemHienTai.layToaDo), 0.5);
                diemDaCo.lambda = max(0.0, min(1.0,
                    thamSoHinhChieu(diemDau, diemCuoi, diemDaCo.layToaDo)));
            }

            diemDaCo.cacCanhGiaoCat.insert(diemDaCo.cacCanhGiaoCat.end(),
                                              diemHienTai.cacCanhGiaoCat.begin(),
                                              diemHienTai.cacCanhGiaoCat.end());
            daGop = true;
            break;
        }

        if (!daGop) {
            cacDiemDaGop.push_back(diemHienTai);
        }
    }

    for (DiemTachCanh& diemTach : cacDiemDaGop) {
        if (diemTach.maDinh != -1) {
            continue;
        }

        const int maDinhGan = doThiDangXuLy.timDinhGan(diemTach.layToaDo, banKinhGop);
        if (maDinhGan != -1 && maDinhGan != a && maDinhGan != b) {
            Dinh dinhGan;
            if (!doThiDangXuLy.layDinh(maDinhGan, dinhGan)) {
                return false;
            }
            diemTach.maDinh = maDinhGan;
            diemTach.layToaDo = dinhGan.layToaDo();
            diemTach.lambda = max(0.0, min(1.0,
                thamSoHinhChieu(diemDau, diemCuoi, diemTach.layToaDo)));
        }
    }

    sort(cacDiemDaGop.begin(), cacDiemDaGop.end(), soSanhDiemTachTheoViTri);

    set<int> cacCanhCanXoa;
    for (const DiemTachCanh& diemTach : cacDiemDaGop) {
        for (int maCanh : diemTach.cacCanhGiaoCat) {
            cacCanhCanXoa.insert(maCanh);
        }
    }
    for (const auto& tachTaiDauMut : cacLanTachTaiDauMut) {
        cacCanhCanXoa.insert(tachTaiDauMut.first);
    }

    int maDinhTruoc = a;
    for (const DiemTachCanh& diemTach : cacDiemDaGop) {
        if (diemTach.maDinh == -1 || diemTach.maDinh == maDinhTruoc) {
            continue;
        }

        const int maCanhDaCo = doThiDangXuLy.timCanh(maDinhTruoc, diemTach.maDinh);
        if (maCanhDaCo != -1 && cacCanhCanXoa.count(maCanhDaCo) == 0) {
            return false;
        }
        maDinhTruoc = diemTach.maDinh;
    }

    if (maDinhTruoc != -1 && maDinhTruoc != b) {
        const int maCanhDaCo = doThiDangXuLy.timCanh(maDinhTruoc, b);
        if (maCanhDaCo != -1 && cacCanhCanXoa.count(maCanhDaCo) == 0) {
            return false;
        }
    }

    set<int> cacCanhDaTach;
    for (DiemTachCanh& diemTach : cacDiemDaGop) {
        if (diemTach.maDinh == -1) {
            if (!doThiDangXuLy.themDinh(diemTach.layToaDo.x, diemTach.layToaDo.y,
                                      doThiDangXuLy.nhanGiaoLoTiepTheo(), true,
                                      diemTach.maDinh)) {
                return false;
            }
            result.cacDinhDaTao.push_back(diemTach.maDinh);
        } else if (!diemTach.cacCanhGiaoCat.empty()) {
            result.cacDinhDaGop.push_back(diemTach.maDinh);
        }

        for (int maCanhGiaoCat : diemTach.cacCanhGiaoCat) {
            if (cacCanhDaTach.count(maCanhGiaoCat) > 0 || !doThiDangXuLy.coCanh(maCanhGiaoCat)) {
                continue;
            }

            Canh canhGiaoCat;
            Dinh dinhGiaoCatDau;
            Dinh dinhGiaoCatCuoi;
            if (!doThiDangXuLy.layCanh(maCanhGiaoCat, canhGiaoCat) ||
                !doThiDangXuLy.layDinh(canhGiaoCat.u, dinhGiaoCatDau) ||
                !doThiDangXuLy.layDinh(canhGiaoCat.v, dinhGiaoCatCuoi)) {
                return false;
            }

            if (diemTach.maDinh == canhGiaoCat.u || diemTach.maDinh == canhGiaoCat.v) {
                continue;
            }

            const bool tinhLaiTuToaDo = !diemNamTrongLongDoan(
                dinhGiaoCatDau.layToaDo(), dinhGiaoCatCuoi.layToaDo(), diemTach.layToaDo, nullptr, 0.5);
            pair<int, int> cacCanhDuocTach;
            if (!doThiDangXuLy.tachCanhTaiDinh(maCanhGiaoCat, diemTach.maDinh,
                                          cacCanhDuocTach, tinhLaiTuToaDo)) {
                return false;
            }

            cacCanhDaTach.insert(maCanhGiaoCat);
            result.cacCanhDaXoa.push_back(maCanhGiaoCat);
            if (cacCanhDuocTach.first != -1) {
                result.cacCanhDaTao.push_back(cacCanhDuocTach.first);
            }
            if (cacCanhDuocTach.second != -1) {
                result.cacCanhDaTao.push_back(cacCanhDuocTach.second);
            }
        }
    }

    for (const auto& tachTaiDauMut : cacLanTachTaiDauMut) {
        const int maCanhGiaoCat = tachTaiDauMut.first;
        const int maDinhDauMut = tachTaiDauMut.second;
        if (cacCanhDaTach.count(maCanhGiaoCat) > 0 || !doThiDangXuLy.coCanh(maCanhGiaoCat)) {
            continue;
        }

        Canh canhGiaoCat;
        if (!doThiDangXuLy.layCanh(maCanhGiaoCat, canhGiaoCat)) {
            return false;
        }
        if (maDinhDauMut == canhGiaoCat.u || maDinhDauMut == canhGiaoCat.v) {
            continue;
        }

        pair<int, int> cacCanhDuocTach;
        if (!doThiDangXuLy.tachCanhTaiDinh(maCanhGiaoCat, maDinhDauMut,
                                      cacCanhDuocTach, true)) {
            return false;
        }

        cacCanhDaTach.insert(maCanhGiaoCat);
        result.cacCanhDaXoa.push_back(maCanhGiaoCat);
        result.cacDinhDaGop.push_back(maDinhDauMut);
        if (cacCanhDuocTach.first != -1) {
            result.cacCanhDaTao.push_back(cacCanhDuocTach.first);
        }
        if (cacCanhDuocTach.second != -1) {
            result.cacCanhDaTao.push_back(cacCanhDuocTach.second);
        }
    }

    int maDinhDoanTruoc = a;
    double lambdaTruoc = 0.0;
    double chieuDaiDaDungKm = 0.0;

    for (const DiemTachCanh& diemTach : cacDiemDaGop) {
        if (diemTach.maDinh == maDinhDoanTruoc || diemTach.maDinh == b) {
            continue;
        }

        const double portion = max(1e-6, lengthKm *
            max(0.0, diemTach.lambda - lambdaTruoc));
        if (doThiDangXuLy.timCanh(maDinhDoanTruoc, diemTach.maDinh) == -1) {
            int maCanhMoi = -1;
            if (!doThiDangXuLy.themCanh(maDinhDoanTruoc, diemTach.maDinh, loai,
                                      portion, speedKmh, maCanhMoi)) {
                return false;
            }
            result.cacCanhDaTao.push_back(maCanhMoi);
        }

        chieuDaiDaDungKm += portion;
        maDinhDoanTruoc = diemTach.maDinh;
        lambdaTruoc = diemTach.lambda;
    }

    if (maDinhDoanTruoc != b && doThiDangXuLy.timCanh(maDinhDoanTruoc, b) == -1) {
        const double chieuDaiConLaiKm = max(1e-6, lengthKm - chieuDaiDaDungKm);
        int maCanhMoi = -1;
        if (!doThiDangXuLy.themCanh(maDinhDoanTruoc, b, loai, chieuDaiConLaiKm,
                                  speedKmh, maCanhMoi)) {
            return false;
        }
        result.cacCanhDaTao.push_back(maCanhMoi);
    }

    doThi = doThiDangXuLy;
    return true;
}
