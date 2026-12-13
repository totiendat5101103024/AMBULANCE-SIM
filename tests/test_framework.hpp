// test_framework.hpp — bộ test tối giản, không phụ thuộc thư viện ngoài.
// Dung: TEST_CASE(ten) { CHECK(...); CHECK_NEAR(a, b, eps); } roi TEST_MAIN()
#pragma once

#include <cmath>
#include <cstdio>
#include <functional>
#include <string>
#include <vector>
namespace testfw {

struct CaKiemThu {
    std::string layTen;
    std::function<void()> fn;
};

inline std::vector<CaKiemThu>& danhSachKiemThu() {
    static std::vector<CaKiemThu> tests;
    return tests;
}

inline int& soLoiHienTai() {
    static int failures = 0;
    return failures;
}

inline long long& tongSoLanKiemTra() {
    static long long soPhepKiemTra = 0;
    return soPhepKiemTra;
}

struct DangKyKiemThu {
    DangKyKiemThu(const char* layTen, std::function<void()> fn) {
        danhSachKiemThu().push_back({layTen, fn});
    }
};

inline void baoLoiKiemThu(const char* file, int line, const std::string& moTa) {
    ++soLoiHienTai();
    std::printf("    [FAIL] %s:%d  %s\n", file, line, moTa.c_str());
}

inline int chayTatCaKiemThu(const char* tenNhomKiemThu) {
    std::printf("=== %s ===\n", tenNhomKiemThu);
    int soTruongHopThatBai = 0;
    for (const auto& tc : danhSachKiemThu()) {
        soLoiHienTai() = 0;
        tc.fn();
        if (soLoiHienTai() == 0) {
            std::printf("  [PASS] %s\n", tc.layTen.c_str());
        } else {
            std::printf("  [FAIL] %s (%d lỗi)\n", tc.layTen.c_str(), soLoiHienTai());
            ++soTruongHopThatBai;
        }
    }
    const int tong = danhSachKiemThu().size();
    std::printf("--- %s: %d/%d test case PASS, %lld phép kiểm tra ---\n", tenNhomKiemThu,
                tong - soTruongHopThatBai, tong, tongSoLanKiemTra());
    if (soTruongHopThatBai == 0) {
        return 0;
    }
    return 1;
}

}  // namespace testfw

#define TF_CONCAT_INNER(a, b) a##b
#define TF_CONCAT(a, b) TF_CONCAT_INNER(a, b)

#define TEST_CASE(layTen)                                                       \
    static void layTen();                                                       \
    static testfw::DangKyKiemThu TF_CONCAT(registrar_, layTen)(#layTen, &layTen);       \
    static void layTen()

#define CHECK(cond)                                                           \
    do {                                                                      \
        ++testfw::tongSoLanKiemTra();                                              \
        if (!(cond)) testfw::baoLoiKiemThu(__FILE__, __LINE__, "CHECK(" #cond ")"); \
    } while (0)

#define CHECK_NEAR(actual, expected, eps)                                     \
    do {                                                                      \
        ++testfw::tongSoLanKiemTra();                                              \
        const double tf_a = actual;                      \
        const double tf_e = expected;                    \
        if (!(std::fabs(tf_a - tf_e) <= (eps))) {                             \
            testfw::baoLoiKiemThu(__FILE__, __LINE__,                         \
                std::string("CHECK_NEAR(" #actual ", " #expected "): ") +     \
                std::to_string(tf_a) + " != " + std::to_string(tf_e));        \
        }                                                                     \
    } while (0)

#define TEST_MAIN(suite)                    \
    int main() {                             \
        return testfw::chayTatCaKiemThu(suite); \
    }
