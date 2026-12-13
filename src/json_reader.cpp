#include "ambulance/json_reader.hpp"

#include <cmath>
#include <cstdlib>
#include <limits>

using namespace std;



const int DO_SAU_TOI_DA = 128;

class BoPhanPhanTichJson {
public:
    explicit BoPhanPhanTichJson(const string& chuoi) : vanBan_(chuoi) {}

    bool phanTich(JsonValue& result) {
        boQuaKhoangTrang();
        if (!phanTichGiaTri(result, 0)) {
            return false;
        }
        boQuaKhoangTrang();
        if (viTri_ != doDaiVanBan()) {
            return false;
        }
        return true;
    }

private:
    const string& vanBan_;
    int viTri_ = 0;

    int doDaiVanBan() const {
        const int ketQua = static_cast<int>(vanBan_.size());
        return ketQua;
    }

    bool taiCuoi() const {
        const bool ketQua = viTri_ >= doDaiVanBan();
        return ketQua;
    }

    char xemKyTuHienTai() const {
        if (taiCuoi()) {
            return '\0';
        }
        const char kyTu = vanBan_[viTri_];
        return kyTu;
    }

    void boQuaKhoangTrang() {
        while (!taiCuoi()) {
            const char c = vanBan_[viTri_];
            if (c == ' ' || c == '\t' || c == '\n' || c == '\r') {
                ++viTri_;
            } else {
                break;
            }
        }
    }

    bool baoThatBai() {
        return false;
    }

    bool phanTichGiaTri(JsonValue& result, int doSau) {
        if (doSau > DO_SAU_TOI_DA) {
            return baoThatBai();
        }
        boQuaKhoangTrang();
        if (taiCuoi()) {
            return baoThatBai();
        }

        const char c = xemKyTuHienTai();
        switch (c) {
            case '{': {
                return phanTichDoiTuong(result, doSau);
            }
            case '[': {
                return phanTichMang(result, doSau);
            }
            case '"': {
                string giaTri;
                if (!phanTichChuoi(giaTri)) {
                    return false;
                }
                result = JsonValue::taoChuoi(giaTri);
                return true;
            }
            case 't':
                if (khopChuoiDinhTruoc("true")) {
                    result = JsonValue::taoBoolean(true);
                    return true;
                }
                return baoThatBai();
            case 'f':
                if (khopChuoiDinhTruoc("false")) {
                    result = JsonValue::taoBoolean(false);
                    return true;
                }
                return baoThatBai();
            case 'n':
                if (khopChuoiDinhTruoc("null")) {
                    result = JsonValue();
                    return true;
                }
                return baoThatBai();
            default:
                if (c == '-' || (c >= '0' && c <= '9')) {
                    return phanTichSo(result);
                }
                return baoThatBai();
        }
    }

    bool khopChuoiDinhTruoc(const char* chuoiDacBiet) {
        int doDai = 0;
        while (chuoiDacBiet[doDai] != '\0') {
            doDai = doDai + 1;
        }
        if (vanBan_.compare(viTri_, doDai, chuoiDacBiet) != 0) {
            return false;
        }
        viTri_ += doDai;
        return true;
    }

    bool phanTichDoiTuong(JsonValue& result, int doSau) {
        ++viTri_;  // '{'
        map<string, JsonValue> doiTuong;
        boQuaKhoangTrang();
        if (xemKyTuHienTai() == '}') {
            ++viTri_;
            result = JsonValue::taoDoiTuong(doiTuong);
            return true;
        }

        while (true) {
            boQuaKhoangTrang();
            if (xemKyTuHienTai() != '"') {
                return baoThatBai();
            }
            string khoa;
            if (!phanTichChuoi(khoa)) {
                return false;
            }
            boQuaKhoangTrang();
            if (xemKyTuHienTai() != ':') {
                return baoThatBai();
            }
            ++viTri_;

            JsonValue giaTri;
            if (!phanTichGiaTri(giaTri, doSau + 1)) {
                return false;
            }
            if (doiTuong.count(khoa) != 0) {
                return baoThatBai();
            }
            doiTuong.emplace(khoa, giaTri);

            boQuaKhoangTrang();
            if (xemKyTuHienTai() == ',') {
                ++viTri_;
                continue;
            }
            if (xemKyTuHienTai() == '}') {
                ++viTri_;
                break;
            }
            return baoThatBai();
        }

        result = JsonValue::taoDoiTuong(doiTuong);
        return true;
    }

    bool phanTichMang(JsonValue& result, int doSau) {
        ++viTri_;  // '['
        vector<JsonValue> mang;
        boQuaKhoangTrang();
        if (xemKyTuHienTai() == ']') {
            ++viTri_;
            result = JsonValue::taoMang(mang);
            return true;
        }

        while (true) {
            JsonValue giaTri;
            if (!phanTichGiaTri(giaTri, doSau + 1)) {
                return false;
            }
            mang.push_back(giaTri);
            boQuaKhoangTrang();
            if (xemKyTuHienTai() == ',') {
                ++viTri_;
                continue;
            }
            if (xemKyTuHienTai() == ']') {
                ++viTri_;
                break;
            }
            return baoThatBai();
        }

        result = JsonValue::taoMang(mang);
        return true;
    }

    static void themMaUtf8(string& noiDungKetQua, unsigned int maUnicode) {
        if (maUnicode <= 0x7F) {
            noiDungKetQua.push_back(static_cast<char>(maUnicode));
        } else if (maUnicode <= 0x7FF) {
            noiDungKetQua.push_back(static_cast<char>(0xC0 | (maUnicode >> 6)));
            noiDungKetQua.push_back(static_cast<char>(0x80 | (maUnicode & 0x3F)));
        } else if (maUnicode <= 0xFFFF) {
            noiDungKetQua.push_back(static_cast<char>(0xE0 | (maUnicode >> 12)));
            noiDungKetQua.push_back(static_cast<char>(0x80 | ((maUnicode >> 6) & 0x3F)));
            noiDungKetQua.push_back(static_cast<char>(0x80 | (maUnicode & 0x3F)));
        } else {
            noiDungKetQua.push_back(static_cast<char>(0xF0 | (maUnicode >> 18)));
            noiDungKetQua.push_back(static_cast<char>(0x80 | ((maUnicode >> 12) & 0x3F)));
            noiDungKetQua.push_back(static_cast<char>(0x80 | ((maUnicode >> 6) & 0x3F)));
            noiDungKetQua.push_back(static_cast<char>(0x80 | (maUnicode & 0x3F)));
        }
    }

    bool phanTichHex4(unsigned int& giaTri) {
        if (viTri_ + 4 > doDaiVanBan()) {
            return baoThatBai();
        }
        giaTri = 0;
        for (int i = 0; i < 4; ++i) {
            const char c = vanBan_[viTri_++];
            giaTri <<= 4;
            if (c >= '0' && c <= '9') {
                giaTri |= static_cast<unsigned int>(c - '0');
            } else if (c >= 'a' && c <= 'f') {
                giaTri |= static_cast<unsigned int>(c - 'a' + 10);
            } else if (c >= 'A' && c <= 'F') {
                giaTri |= static_cast<unsigned int>(c - 'A' + 10);
            } else {
                return baoThatBai();
            }
        }
        return true;
    }

    bool phanTichChuoi(string& noiDungKetQua) {
        ++viTri_;  // '"'
        noiDungKetQua.clear();
        while (!taiCuoi()) {
            const char c = vanBan_[viTri_++];
            if (c == '"') {
                return true;
            }
            if (static_cast<unsigned char>(c) < 0x20) {
                return baoThatBai();
            }
            if (c != '\\') {
                noiDungKetQua.push_back(c);
                continue;
            }
            if (taiCuoi()) {
                return baoThatBai();
            }
            const char esc = vanBan_[viTri_++];
            switch (esc) {
                case '"':
                    noiDungKetQua.push_back('"');
                    break;
                case '\\':
                    noiDungKetQua.push_back('\\');
                    break;
                case '/':
                    noiDungKetQua.push_back('/');
                    break;
                case 'b':
                    noiDungKetQua.push_back('\b');
                    break;
                case 'f':
                    noiDungKetQua.push_back('\f');
                    break;
                case 'n':
                    noiDungKetQua.push_back('\n');
                    break;
                case 'r':
                    noiDungKetQua.push_back('\r');
                    break;
                case 't':
                    noiDungKetQua.push_back('\t');
                    break;
                case 'u': {
                    unsigned int maUnicode = 0;
                    if (!phanTichHex4(maUnicode)) {
                        return false;
                    }
                    if (maUnicode >= 0xD800 && maUnicode <= 0xDBFF) {
                        if (viTri_ + 6 > doDaiVanBan() || vanBan_[viTri_] != '\\' ||
                            vanBan_[viTri_ + 1] != 'u') {
                            return baoThatBai();
                        }
                        viTri_ += 2;
                        unsigned int low = 0;
                        if (!phanTichHex4(low)) {
                            return false;
                        }
                        if (low < 0xDC00 || low > 0xDFFF) {
                            return baoThatBai();
                        }
                        maUnicode = 0x10000 + ((maUnicode - 0xD800) << 10) + (low - 0xDC00);
                    }
                    themMaUtf8(noiDungKetQua, maUnicode);
                    break;
                }
                default:
                    return baoThatBai();
            }
        }
        return baoThatBai();
    }

    bool phanTichSo(JsonValue& result) {
        const int start = viTri_;
        if (xemKyTuHienTai() == '-') {
            ++viTri_;
        }
        if (taiCuoi()) {
            return baoThatBai();
        }

        if (xemKyTuHienTai() == '0') {
            ++viTri_;
        } else if (xemKyTuHienTai() >= '1' && xemKyTuHienTai() <= '9') {
            while (!taiCuoi() && xemKyTuHienTai() >= '0' && xemKyTuHienTai() <= '9') {
                ++viTri_;
            }
        } else {
            return baoThatBai();
        }

        if (xemKyTuHienTai() == '.') {
            ++viTri_;
            if (taiCuoi() || xemKyTuHienTai() < '0' || xemKyTuHienTai() > '9') {
                return baoThatBai();
            }
            while (!taiCuoi() && xemKyTuHienTai() >= '0' && xemKyTuHienTai() <= '9') {
                ++viTri_;
            }
        }

        if (xemKyTuHienTai() == 'e' || xemKyTuHienTai() == 'E') {
            ++viTri_;
            if (xemKyTuHienTai() == '+' || xemKyTuHienTai() == '-') {
                ++viTri_;
            }
            if (taiCuoi() || xemKyTuHienTai() < '0' || xemKyTuHienTai() > '9') {
                return baoThatBai();
            }
            while (!taiCuoi() && xemKyTuHienTai() >= '0' && xemKyTuHienTai() <= '9') {
                ++viTri_;
            }
        }

        const string token = vanBan_.substr(start, viTri_ - start);
        char* viTriKetThuc = nullptr;
        const double giaTri = strtod(token.c_str(), &viTriKetThuc);
        if (viTriKetThuc == nullptr || *viTriKetThuc != '\0' || !isfinite(giaTri)) {
            return baoThatBai();
        }
        result = JsonValue::taoSo(giaTri);
        return true;
    }
};


int JsonValue::kichThuoc() const {
    switch (loai_) {
        case LoaiGiaTri::Mang: {
            return giaTriMang_.size();
        }
        case LoaiGiaTri::DoiTuong: {
            return giaTriDoiTuong_.size();
        }
        case LoaiGiaTri::Chuoi: {
            return giaTriChuoi_.size();
        }
        default: return 0;
    }
}

bool JsonValue::coKhoa(const string& khoa) const {
    return loai_ == LoaiGiaTri::DoiTuong && giaTriDoiTuong_.count(khoa) != 0;
}

const JsonValue* JsonValue::timGiaTri(const string& khoa) const {
    if (loai_ != LoaiGiaTri::DoiTuong) {
        return nullptr;
    }
    const auto it = giaTriDoiTuong_.find(khoa);
    if (it == giaTriDoiTuong_.end()) {
        return nullptr;
    }

    const JsonValue* ketQua = &it->second;
    return ketQua;
}

const JsonValue* JsonValue::layPhanTu(int chiSo) const {
    if (loai_ != LoaiGiaTri::Mang || chiSo < 0) {
        return nullptr;
    }
    const int soLuongPhanTu = giaTriMang_.size();
    if (chiSo >= soLuongPhanTu) {
        return nullptr;
    }
    return &giaTriMang_[chiSo];
}

JsonValue JsonValue::taoBoolean(bool giaTri) {
    JsonValue result;
    result.loai_ = LoaiGiaTri::Boolean;
    result.giaTriBoolean_ = giaTri;
    return result;
}

JsonValue JsonValue::taoSo(double giaTri) {
    JsonValue result;
    result.loai_ = LoaiGiaTri::So;
    result.giaTriSo_ = giaTri;
    return result;
}

JsonValue JsonValue::taoChuoi(string giaTri) {
    JsonValue result;
    result.loai_ = LoaiGiaTri::Chuoi;
    result.giaTriChuoi_ = giaTri;
    return result;
}

JsonValue JsonValue::taoMang(vector<JsonValue> giaTri) {
    JsonValue result;
    result.loai_ = LoaiGiaTri::Mang;
    result.giaTriMang_ = giaTri;
    return result;
}

JsonValue JsonValue::taoDoiTuong(map<string, JsonValue> giaTri) {
    JsonValue result;
    result.loai_ = LoaiGiaTri::DoiTuong;
    result.giaTriDoiTuong_ = giaTri;
    return result;
}

bool phanTichJson(const string& chuoi, JsonValue& result) {
    result = JsonValue();
    BoPhanPhanTichJson boPhanPhanTichJson(chuoi);
    return boPhanPhanTichJson.phanTich(result);
}
