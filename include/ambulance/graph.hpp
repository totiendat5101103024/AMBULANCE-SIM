// graph.hpp - Bieu dien do thi vo huong G = (V, E) bang danh sach ke.
#pragma once

#include <map>
#include <set>
#include <string>
#include <utility>
#include <vector>

#include "ambulance/geometry.hpp"
#include "ambulance/road_type.hpp"
struct Node {
    int id = -1;
    std::string label;
    double x = 0.0;
    double y = 0.0;
    bool isIntersection = false;

    Point pos() const { return {x, y}; }
};

struct Edge {
    int id = -1;
    int u = -1;
    int v = -1;
    RoadType type = RoadType::Local;
    double speedKmh = 30.0;
    double lengthKm = 0.0;
    double timeH = 0.0;
    double timeMin = 0.0;

    int other(int maDinh) const { return maDinh == u ? v : u; }
};

struct AddRoadResult {
    std::vector<int> createdEdges;
    std::vector<int> createdNodes;
    std::vector<int> mergedNodes;
    std::vector<int> removedEdges;
};

class Graph {
public:
    // Cac ham thay doi do thi tra ve true neu thanh cong, false neu that bai.
    bool addNode(double toaDoX, double toaDoY, int& maDinhMoi);
    bool addNode(double toaDoX, double toaDoY, const std::string& nhan, bool laGiaoLo,
                 int& maDinhMoi);
    bool moveNode(int maDinh, double toaDoX, double toaDoY, bool tinhLaiCanh);
    bool removeNode(int maDinh);

    bool addEdge(int dinhDau, int dinhCuoi, RoadType loaiDuong,
                 double chieuDaiKm, double tocDoKmH, int& maCanhMoi);

    // Dùng cho dữ liệu đã có timeMin (ví dụ HCMUE). Không kiểm tra dải vận tốc
    // của loại đường; speedKmh được suy ra từ length/timeMin để giữ invariant
    // t = s/v và trọng số thuật toán đúng bằng timeMin được cung cấp.
    bool addEdgeWithTime(int dinhDau, int dinhCuoi, RoadType loaiDuong,
                         double chieuDaiKm, double thoiGianPhut, int& maCanhMoi);
    bool removeEdge(int maCanh);

    bool addRoad(int dinhDau, int dinhCuoi, RoadType loaiDuong,
                 double chieuDaiKm, double tocDoKmH, double banKinhGop,
                 AddRoadResult& ketQua);

    // Cac ham doc du lieu cung tra ve bool de tranh truy cap phan tu khong ton tai.
    bool getNode(int maDinh, Node& ketQua) const;
    bool getEdge(int maCanh, Edge& ketQua) const;
    // Lay danh sach cac canh noi truc tiep voi mot node (dung trong Dijkstra).
    std::vector<Edge> getIncidentEdges(int maDinh) const;

    bool hasNode(int maDinh) const;
    bool hasEdge(int maCanh) const;
    int findEdge(int dinhDau, int dinhCuoi) const;

    std::vector<int> nodeIds() const;
    std::vector<int> edgeIds() const;
    int nodeCount() const { return nodes_.size(); }
    int edgeCount() const { return edges_.size(); }

    int findNodeNear(Point diem, double banKinh) const;
    bool splitEdgeAt(int maCanh, int maDinh, std::pair<int, int>& cacCanhMoi,
                     bool tinhLaiTuToaDo);
    std::string nextIntersectionLabel();

    bool checkInvariants() const;
    void clear();

private:
    std::string nextAutoLabel();

    std::map<int, Node> nodes_;
    std::map<int, Edge> edges_;
    std::map<int, std::set<int>> adj_;
    int nextNodeId_ = 0;
    int nextEdgeId_ = 0;
    int autoLabelCounter_ = 0;
    int intersectionCounter_ = 0;
};

std::string excelStyleLabel(int chiSo);
