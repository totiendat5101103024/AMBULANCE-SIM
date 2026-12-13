// geometry.hpp - Hinh hoc phang 2D: khoang cach, hinh chieu va giao diem doan thang.
#pragma once


const double EPS = 1e-6;
const double BAN_KINH_GOP = 12.0;   // Bán kính gộp giao điểm & đỉnh gần nhau (px)
const double BAN_KINH_NGA_BA = 10.0;   // Bán kính bắt ngã ba khi bấm gần thân cạnh (px)

struct Diem {
    double x = 0.0;
    double y = 0.0;
};

Diem congDiem(Diem a, Diem b);
Diem truDiem(Diem a, Diem b);
Diem nhanDiem(Diem diem, double giaTri);

double tichVoHuong(Diem a, Diem b);
double tichCoHuong(Diem a, Diem b);
double tichCoHuong(Diem goc, Diem a, Diem b);
double khoangCach(Diem a, Diem b);
bool cungMotDiem(Diem a, Diem b, double eps = EPS);

double khoangCachCoDauToiDuongThang(Diem a, Diem b, Diem p);
double thamSoHinhChieu(Diem a, Diem b, Diem p);

struct KetQuaDiemGanNhat {
    Diem diem;
    double lambda = 0.0;  // kẹp trong [0, 1]
    double dist = 0.0;    // khoảng cách Euclid từ P tới hình chiếu vuông góc trên đoạn AB
};

KetQuaDiemGanNhat diemGanNhatTrenDoan(Diem a, Diem b, Diem p);

bool diemNamTrongLongDoan(Diem a, Diem b, Diem p, double* lambdaRa = nullptr, double saiSoChoPhep = EPS);
bool diemNamTrenDoan(Diem a, Diem b, Diem p, double saiSoChoPhep = EPS);

enum class QuanHeDoanThang {
    KhongGiao,
    CatTrong,            // Cắt chéo thật sự tại phần trong hai đoạn
    ChamDauMut,             // Chạm đầu mút (chữ T / chữ V)
    ChongLan   // Thẳng hàng & chồng lấn
};

struct KetQuaGiaoHaiDoanThang {
    QuanHeDoanThang quanHe = QuanHeDoanThang::KhongGiao;
    Diem diem;
    double lambda = 0.0;
    double mu = 0.0;
};

KetQuaGiaoHaiDoanThang giaoHaiDuongThang(Diem a, Diem b, Diem c, Diem d);
