#include "ambulance/shortest_path.hpp"

#include <algorithm>
#include <vector>

#include "ambulance/road_type.hpp"

using namespace std;

// Dijkstra: tim thoi gian ngan nhat tu mot dinh den cac dinh con lai.
// Vi do thi cua do an nho, ta tim dinh co khoang cach nho nhat bang vong lap for.
// Cach viet nay khong can priority_queue, pair hay greater.
// Do phuc tap: O(V * V + E).
bool dijkstra(const DoThi& doThi, int dinhNguon, CayDuongDiNganNhat& ketQua) {
    ketQua = CayDuongDiNganNhat();

    if (!doThi.coDinh(dinhNguon)) {
        return false;
    }

    // Lay danh sach ID cac dinh trong do thi.
    vector<int> danhSachMaDinh = doThi.danhSachMaDinh();
    int soLuongDinh = doThi.soLuongDinh();

    // Danh dau cac dinh da duoc chon va xu ly.
    vector<bool> daXet(soLuongDinh, false);

    // Buoc 1: Khoi tao khoang cach va dinh cha cho moi dinh.
    for (int chiSoDinh = 0; chiSoDinh < soLuongDinh; chiSoDinh++) {
        int maDinh = danhSachMaDinh[chiSoDinh];
        ketQua.dist[maDinh] = THOI_GIAN_VO_CUNG;
        ketQua.dinhCha[maDinh] = -1;
    }

    ketQua.maDinhNguon = dinhNguon;
    ketQua.dist[dinhNguon] = 0.0;

    // Buoc 2: Lap toi da V lan de chon dinh chua xet co khoang cach nho nhat.
    for (int buoc = 0; buoc < soLuongDinh; buoc++) {
        int viTriDinhNhoNhat = -1;
        double thoiGianNhoNhat = THOI_GIAN_VO_CUNG;

        // Tim vi tri cua dinh co thoi gian den nho nhat.
        for (int chiSoDinh = 0; chiSoDinh < soLuongDinh; chiSoDinh++) {
            int maDinh = danhSachMaDinh[chiSoDinh];

            if (daXet[chiSoDinh] == false &&
                ketQua.dist[maDinh] < thoiGianNhoNhat) {
                thoiGianNhoNhat = ketQua.dist[maDinh];
                viTriDinhNhoNhat = chiSoDinh;
            }
        }

        // Khong con dinh nao co the di toi tu dinh nguon.
        if (viTriDinhNhoNhat == -1) {
            break;
        }

        // Danh dau dinh vua chon la da xet.
        daXet[viTriDinhNhoNhat] = true;
        int dinhHienTai = danhSachMaDinh[viTriDinhNhoNhat];

        // Buoc 3: Duyet cac canh noi truc tiep voi dinh hien tai.
        vector<Canh> danhSachCanhKe = doThi.layDanhSachCanhLienKe(dinhHienTai);
        int soLuongCanhKe = danhSachCanhKe.size();

        for (int chiSoCanh = 0; chiSoCanh < soLuongCanhKe; chiSoCanh++) {
            Canh canh = danhSachCanhKe[chiSoCanh];
            int dinhKeTiep = canh.layDinhConLai(dinhHienTai);

            // Thu di tu nguon den dinh hien tai, sau do di them mot canh.
            double thoiGianMoi = ketQua.dist[dinhHienTai] + canh.thoiGianGio;

            // Neu tim duoc duong ngan hon thi cap nhat ket qua.
            if (thoiGianMoi < ketQua.dist[dinhKeTiep]) {
                ketQua.dist[dinhKeTiep] = thoiGianMoi;
                ketQua.dinhCha[dinhKeTiep] = dinhHienTai;
            }
        }
    }

    return true;
}


// Truy nguoc tu dich ve nguon de lay danh sach dinh va canh tren duong di.
bool truyVetDuongDi(const DoThi& doThi, const CayDuongDiNganNhat& cayDuongDi,
                  int dinhDich, KetQuaDuongDi& ketQua) {
    ketQua = KetQuaDuongDi();

    if (!doThi.coDinh(dinhDich)) {
        return false;
    }

    // Dinh ton tai nhung Dijkstra khong tim thay duong tu nguon den dich.
    if (cayDuongDi.dist.at(dinhDich) >= THOI_GIAN_VO_CUNG) {
        return true;
    }

    ketQua.coDuongDi = true;
    ketQua.thoiGianGio = cayDuongDi.dist.at(dinhDich);
    ketQua.thoiGianPhut = ketQua.thoiGianGio * SO_PHUT_MOI_GIO;

    // Bat dau tu dich va lan nguoc theo dinh cha ve nguon.
    int dinhHienTai = dinhDich;
    ketQua.danhSachDinh.push_back(dinhHienTai);

    while (dinhHienTai != cayDuongDi.maDinhNguon) {
        int dinhCha = cayDuongDi.dinhCha.at(dinhHienTai);
        int maCanh = doThi.timCanh(dinhHienTai, dinhCha);

        Canh canh;
        if (!doThi.layCanh(maCanh, canh)) {
            return false;
        }

        ketQua.danhSachCanh.push_back(maCanh);
        ketQua.lengthKm += canh.lengthKm;
        dinhHienTai = dinhCha;
        ketQua.danhSachDinh.push_back(dinhHienTai);
    }

    // Dao nguoc danh sach de co thu tu nguon -> dich.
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


bool timDuongDiNganNhatTrenDoThi(const DoThi& doThi, int dinhNguon, int dinhDich,
                      KetQuaDuongDi& ketQua) {
    ketQua = KetQuaDuongDi();

    CayDuongDiNganNhat cayDuongDi;
    if (!dijkstra(doThi, dinhNguon, cayDuongDi)) {
        return false;
    }

    return truyVetDuongDi(doThi, cayDuongDi, dinhDich, ketQua);
}


// Tao ma tran thoi gian bang cach chay Dijkstra tu tung dinh.
bool dijkstraTatCaCapDinh(const DoThi& doThi, MaTranKhoangCach& maTranKetQua) {
    maTranKetQua = MaTranKhoangCach();
    maTranKetQua.danhSachMaDinh = doThi.danhSachMaDinh();

    const int soLuongDinh = maTranKetQua.soLuongDinh();
    maTranKetQua.thoiGian.assign(
        soLuongDinh, vector<double>(soLuongDinh, THOI_GIAN_VO_CUNG));

    for (int chiSoNguon = 0; chiSoNguon < soLuongDinh; chiSoNguon++) {
        CayDuongDiNganNhat cayDuongDi;
        int maDinhNguon = maTranKetQua.danhSachMaDinh[chiSoNguon];

        if (!dijkstra(doThi, maDinhNguon, cayDuongDi)) {
            return false;
        }

        for (int chiSoDich = 0; chiSoDich < soLuongDinh; chiSoDich++) {
            int maDinhDich = maTranKetQua.danhSachMaDinh[chiSoDich];
            maTranKetQua.thoiGian[chiSoNguon][chiSoDich] =
                cayDuongDi.dist[maDinhDich];
        }
    }

    return true;
}
