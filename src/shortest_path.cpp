#include "ambulance/shortest_path.hpp"

#include <algorithm>
#include <vector>

#include "ambulance/road_type.hpp"

using namespace std;

// Dijkstra: tim thoi gian ngan nhat tu mot dinh den cac dinh con lai.
// Vi do thi cua do an nho, ta tim dinh co khoang cach nho nhat bang vong lap for.
// Cach viet nay khong can priority_queue, pair hay greater.
// Do phuc tap: O(V * V + E).
bool dijkstra(const Graph& doThi, int dinhNguon, ShortestPathTree& ketQua) {
    ketQua = ShortestPathTree();

    if (!doThi.hasNode(dinhNguon)) {
        return false;
    }

    // Lay danh sach ID cac dinh trong do thi.
    vector<int> danhSachMaDinh = doThi.nodeIds();
    int soLuongDinh = doThi.nodeCount();

    // Danh dau cac dinh da duoc chon va xu ly.
    vector<bool> daXet(soLuongDinh, false);

    // Buoc 1: Khoi tao khoang cach va dinh cha cho moi dinh.
    for (int chiSoDinh = 0; chiSoDinh < soLuongDinh; chiSoDinh++) {
        int maDinh = danhSachMaDinh[chiSoDinh];
        ketQua.dist[maDinh] = INFINITE_TIME;
        ketQua.parentNode[maDinh] = -1;
    }

    ketQua.source = dinhNguon;
    ketQua.dist[dinhNguon] = 0.0;

    // Buoc 2: Lap toi da V lan de chon dinh chua xet co khoang cach nho nhat.
    for (int buoc = 0; buoc < soLuongDinh; buoc++) {
        int viTriDinhNhoNhat = -1;
        double thoiGianNhoNhat = INFINITE_TIME;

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
        vector<Edge> danhSachCanhKe = doThi.getIncidentEdges(dinhHienTai);
        int soLuongCanhKe = danhSachCanhKe.size();

        for (int chiSoCanh = 0; chiSoCanh < soLuongCanhKe; chiSoCanh++) {
            Edge canh = danhSachCanhKe[chiSoCanh];
            int dinhKeTiep = canh.other(dinhHienTai);

            // Thu di tu nguon den dinh hien tai, sau do di them mot canh.
            double thoiGianMoi = ketQua.dist[dinhHienTai] + canh.timeH;

            // Neu tim duoc duong ngan hon thi cap nhat ket qua.
            if (thoiGianMoi < ketQua.dist[dinhKeTiep]) {
                ketQua.dist[dinhKeTiep] = thoiGianMoi;
                ketQua.parentNode[dinhKeTiep] = dinhHienTai;
            }
        }
    }

    return true;
}


// Truy nguoc tu dich ve nguon de lay danh sach dinh va canh tren duong di.
bool pathFromTree(const Graph& doThi, const ShortestPathTree& cayDuongDi,
                  int dinhDich, PathResult& ketQua) {
    ketQua = PathResult();

    if (!doThi.hasNode(dinhDich)) {
        return false;
    }

    // Dinh ton tai nhung Dijkstra khong tim thay duong tu nguon den dich.
    if (cayDuongDi.dist.at(dinhDich) >= INFINITE_TIME) {
        return true;
    }

    ketQua.reachable = true;
    ketQua.timeH = cayDuongDi.dist.at(dinhDich);
    ketQua.timeMin = ketQua.timeH * MINUTES_PER_HOUR;

    // Bat dau tu dich va lan nguoc theo dinh cha ve nguon.
    int dinhHienTai = dinhDich;
    ketQua.nodes.push_back(dinhHienTai);

    while (dinhHienTai != cayDuongDi.source) {
        int dinhCha = cayDuongDi.parentNode.at(dinhHienTai);
        int maCanh = doThi.findEdge(dinhHienTai, dinhCha);

        Edge canh;
        if (!doThi.getEdge(maCanh, canh)) {
            return false;
        }

        ketQua.edges.push_back(maCanh);
        ketQua.lengthKm += canh.lengthKm;
        dinhHienTai = dinhCha;
        ketQua.nodes.push_back(dinhHienTai);
    }

    // Dao nguoc danh sach de co thu tu nguon -> dich.
    reverse(ketQua.nodes.begin(), ketQua.nodes.end());
    reverse(ketQua.edges.begin(), ketQua.edges.end());
    return true;
}


PathResult reversePath(const PathResult& duongDi) {
    PathResult ketQua = duongDi;
    reverse(ketQua.nodes.begin(), ketQua.nodes.end());
    reverse(ketQua.edges.begin(), ketQua.edges.end());
    return ketQua;
}


bool findShortestPath(const Graph& doThi, int dinhNguon, int dinhDich,
                      PathResult& ketQua) {
    ketQua = PathResult();

    ShortestPathTree cayDuongDi;
    if (!dijkstra(doThi, dinhNguon, cayDuongDi)) {
        return false;
    }

    return pathFromTree(doThi, cayDuongDi, dinhDich, ketQua);
}


// Tao ma tran thoi gian bang cach chay Dijkstra tu tung dinh.
bool allPairsDijkstra(const Graph& doThi, DistanceMatrix& maTranKetQua) {
    maTranKetQua = DistanceMatrix();
    maTranKetQua.nodeIds = doThi.nodeIds();

    const int soLuongDinh = maTranKetQua.size();
    maTranKetQua.time.assign(
        soLuongDinh, vector<double>(soLuongDinh, INFINITE_TIME));

    for (int chiSoNguon = 0; chiSoNguon < soLuongDinh; chiSoNguon++) {
        ShortestPathTree cayDuongDi;
        int maDinhNguon = maTranKetQua.nodeIds[chiSoNguon];

        if (!dijkstra(doThi, maDinhNguon, cayDuongDi)) {
            return false;
        }

        for (int chiSoDich = 0; chiSoDich < soLuongDinh; chiSoDich++) {
            int maDinhDich = maTranKetQua.nodeIds[chiSoDich];
            maTranKetQua.time[chiSoNguon][chiSoDich] =
                cayDuongDi.dist[maDinhDich];
        }
    }

    return true;
}
