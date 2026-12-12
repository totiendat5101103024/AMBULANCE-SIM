#include "ambulance/json_reader.hpp"

#include <cmath>
#include <cstdlib>
#include <limits>
#include <sstream>

namespace amb {
namespace {

constexpr int MAX_DEPTH = 128;

class Parser {
public:
    explicit Parser(const std::string& text) : text_(text) {}

    bool parse(JsonValue& result, std::string& errorMessage) {
        skipWhitespace();
        if (!parseValue(result, 0)) {
            errorMessage = error_;
            return false;
        }
        skipWhitespace();
        if (position_ != textLength()) {
            errorMessage = message("Còn ký tự thừa sau JSON");
            return false;
        }
        return true;
    }

private:
    const std::string& text_;
    int position_ = 0;
    std::string error_;

    int textLength() const { return text_.size(); }

    bool atEnd() const { return position_ >= textLength(); }
    char peek() const { return atEnd() ? '\0' : text_[position_]; }

    void skipWhitespace() {
        while (!atEnd()) {
            const char c = text_[position_];
            if (c == ' ' || c == '\t' || c == '\n' || c == '\r') {
                ++position_;
            } else {
                break;
            }
        }
    }

    std::string message(const std::string& what) const {
        std::ostringstream out;
        out << what << " (offset " << position_ << ")";
        return out.str();
    }

    bool fail(const std::string& what) {
        if (error_.empty()) error_ = message(what);
        return false;
    }

    bool parseValue(JsonValue& result, int depth) {
        if (depth > MAX_DEPTH) return fail("JSON lồng quá sâu");
        skipWhitespace();
        if (atEnd()) return fail("JSON kết thúc đột ngột");

        const char c = peek();
        switch (c) {
            case '{': return parseObject(result, depth);
            case '[': return parseArray(result, depth);
            case '"': {
                std::string value;
                if (!parseString(value)) return false;
                result = JsonValue::makeString(value);
                return true;
            }
            case 't':
                if (matchLiteral("true")) {
                    result = JsonValue::makeBool(true);
                    return true;
                }
                return fail("Giá trị 'true' không hợp lệ");
            case 'f':
                if (matchLiteral("false")) {
                    result = JsonValue::makeBool(false);
                    return true;
                }
                return fail("Giá trị 'false' không hợp lệ");
            case 'n':
                if (matchLiteral("null")) {
                    result = JsonValue();
                    return true;
                }
                return fail("Giá trị 'null' không hợp lệ");
            default:
                if (c == '-' || (c >= '0' && c <= '9')) return parseNumber(result);
                return fail("Ký tự không hợp lệ trong JSON");
        }
    }

    bool matchLiteral(const char* literal) {
        int length = 0;
        while (literal[length] != '\0') {
            length = length + 1;
        }
        if (text_.compare(position_, length, literal) != 0) return false;
        position_ += length;
        return true;
    }

    bool parseObject(JsonValue& result, int depth) {
        ++position_;  // '{'
        std::map<std::string, JsonValue> object;
        skipWhitespace();
        if (peek() == '}') {
            ++position_;
            result = JsonValue::makeObject(object);
            return true;
        }

        while (true) {
            skipWhitespace();
            if (peek() != '"') return fail("Tên trường JSON phải là chuỗi");
            std::string key;
            if (!parseString(key)) return false;
            skipWhitespace();
            if (peek() != ':') return fail("Thiếu dấu ':' sau tên trường");
            ++position_;

            JsonValue value;
            if (!parseValue(value, depth + 1)) return false;
            if (object.count(key) != 0) return fail("Trùng tên trường JSON: " + key);
            object.emplace(key, value);

            skipWhitespace();
            if (peek() == ',') {
                ++position_;
                continue;
            }
            if (peek() == '}') {
                ++position_;
                break;
            }
            return fail("Thiếu dấu ',' hoặc '}' trong object");
        }

        result = JsonValue::makeObject(object);
        return true;
    }

    bool parseArray(JsonValue& result, int depth) {
        ++position_;  // '['
        std::vector<JsonValue> array;
        skipWhitespace();
        if (peek() == ']') {
            ++position_;
            result = JsonValue::makeArray(array);
            return true;
        }

        while (true) {
            JsonValue value;
            if (!parseValue(value, depth + 1)) return false;
            array.push_back(value);
            skipWhitespace();
            if (peek() == ',') {
                ++position_;
                continue;
            }
            if (peek() == ']') {
                ++position_;
                break;
            }
            return fail("Thiếu dấu ',' hoặc ']' trong array");
        }

        result = JsonValue::makeArray(array);
        return true;
    }

    static void appendUtf8(std::string& out, unsigned int codePoint) {
        if (codePoint <= 0x7F) {
            out.push_back(static_cast<char>(codePoint));
        } else if (codePoint <= 0x7FF) {
            out.push_back(static_cast<char>(0xC0 | (codePoint >> 6)));
            out.push_back(static_cast<char>(0x80 | (codePoint & 0x3F)));
        } else if (codePoint <= 0xFFFF) {
            out.push_back(static_cast<char>(0xE0 | (codePoint >> 12)));
            out.push_back(static_cast<char>(0x80 | ((codePoint >> 6) & 0x3F)));
            out.push_back(static_cast<char>(0x80 | (codePoint & 0x3F)));
        } else {
            out.push_back(static_cast<char>(0xF0 | (codePoint >> 18)));
            out.push_back(static_cast<char>(0x80 | ((codePoint >> 12) & 0x3F)));
            out.push_back(static_cast<char>(0x80 | ((codePoint >> 6) & 0x3F)));
            out.push_back(static_cast<char>(0x80 | (codePoint & 0x3F)));
        }
    }

    bool parseHex4(unsigned int& value) {
        if (position_ + 4 > textLength()) return fail("Escape \\u thiếu 4 chữ số hex");
        value = 0;
        for (int i = 0; i < 4; ++i) {
            const char c = text_[position_++];
            value <<= 4;
            if (c >= '0' && c <= '9') {
                value |= static_cast<unsigned int>(c - '0');
            } else if (c >= 'a' && c <= 'f') {
                value |= static_cast<unsigned int>(c - 'a' + 10);
            } else if (c >= 'A' && c <= 'F') {
                value |= static_cast<unsigned int>(c - 'A' + 10);
            } else {
                return fail("Escape \\u chứa ký tự không phải hex");
            }
        }
        return true;
    }

    bool parseString(std::string& out) {
        ++position_;  // '"'
        out.clear();
        while (!atEnd()) {
            const char c = text_[position_++];
            if (c == '"') return true;
            if (static_cast<unsigned char>(c) < 0x20) {
                return fail("Chuỗi JSON chứa ký tự điều khiển");
            }
            if (c != '\\') {
                out.push_back(c);
                continue;
            }
            if (atEnd()) return fail("Escape ở cuối chuỗi");
            const char esc = text_[position_++];
            switch (esc) {
                case '"': out.push_back('"'); break;
                case '\\': out.push_back('\\'); break;
                case '/': out.push_back('/'); break;
                case 'b': out.push_back('\b'); break;
                case 'f': out.push_back('\f'); break;
                case 'n': out.push_back('\n'); break;
                case 'r': out.push_back('\r'); break;
                case 't': out.push_back('\t'); break;
                case 'u': {
                    unsigned int codePoint = 0;
                    if (!parseHex4(codePoint)) return false;
                    if (codePoint >= 0xD800 && codePoint <= 0xDBFF) {
                        if (position_ + 6 > textLength() || text_[position_] != '\\' ||
                            text_[position_ + 1] != 'u') {
                            return fail("Surrogate \\u thiếu cặp thấp");
                        }
                        position_ += 2;
                        unsigned int low = 0;
                        if (!parseHex4(low)) return false;
                        if (low < 0xDC00 || low > 0xDFFF) {
                            return fail("Surrogate \\u không hợp lệ");
                        }
                        codePoint = 0x10000 + ((codePoint - 0xD800) << 10) + (low - 0xDC00);
                    }
                    appendUtf8(out, codePoint);
                    break;
                }
                default:
                    return fail("Escape không hợp lệ trong chuỗi JSON");
            }
        }
        return fail("Chuỗi JSON chưa đóng");
    }

    bool parseNumber(JsonValue& result) {
        const int start = position_;
        if (peek() == '-') ++position_;
        if (atEnd()) return fail("Số JSON thiếu chữ số");

        if (peek() == '0') {
            ++position_;
        } else if (peek() >= '1' && peek() <= '9') {
            while (!atEnd() && peek() >= '0' && peek() <= '9') ++position_;
        } else {
            return fail("Số JSON không hợp lệ");
        }

        if (peek() == '.') {
            ++position_;
            if (atEnd() || peek() < '0' || peek() > '9') return fail("Phần thập phân không hợp lệ");
            while (!atEnd() && peek() >= '0' && peek() <= '9') ++position_;
        }

        if (peek() == 'e' || peek() == 'E') {
            ++position_;
            if (peek() == '+' || peek() == '-') ++position_;
            if (atEnd() || peek() < '0' || peek() > '9') return fail("Phần mũ không hợp lệ");
            while (!atEnd() && peek() >= '0' && peek() <= '9') ++position_;
        }

        const std::string token = text_.substr(start, position_ - start);
        char* end = nullptr;
        const double value = std::strtod(token.c_str(), &end);
        if (end == nullptr || *end != '\0' || !std::isfinite(value)) {
            return fail("Số JSON không hữu hạn hoặc không đọc được");
        }
        result = JsonValue::makeNumber(value);
        return true;
    }
};

}  // namespace

int JsonValue::size() const {
    switch (type_) {
        case Type::Array: return array_.size();
        case Type::Object: return object_.size();
        case Type::String: return string_.size();
        default: return 0;
    }
}

bool JsonValue::has(const std::string& key) const {
    return type_ == Type::Object && object_.count(key) != 0;
}

const JsonValue* JsonValue::find(const std::string& key) const {
    if (type_ != Type::Object) return nullptr;
    const auto it = object_.find(key);
    return it == object_.end() ? nullptr : &it->second;
}

const JsonValue* JsonValue::at(int index) const {
    if (type_ != Type::Array || index < 0) return nullptr;
    const int arrayCount = array_.size();
    if (index >= arrayCount) return nullptr;
    return &array_[index];
}

JsonValue JsonValue::makeBool(bool value) {
    JsonValue result;
    result.type_ = Type::Bool;
    result.bool_ = value;
    return result;
}

JsonValue JsonValue::makeNumber(double value) {
    JsonValue result;
    result.type_ = Type::Number;
    result.number_ = value;
    return result;
}

JsonValue JsonValue::makeString(std::string value) {
    JsonValue result;
    result.type_ = Type::String;
    result.string_ = value;
    return result;
}

JsonValue JsonValue::makeArray(std::vector<JsonValue> value) {
    JsonValue result;
    result.type_ = Type::Array;
    result.array_ = value;
    return result;
}

JsonValue JsonValue::makeObject(std::map<std::string, JsonValue> value) {
    JsonValue result;
    result.type_ = Type::Object;
    result.object_ = value;
    return result;
}

bool parseJson(const std::string& text, JsonValue& result, std::string& errorMessage) {
    errorMessage.clear();
    result = JsonValue();
    Parser parser(text);
    return parser.parse(result, errorMessage);
}

}  // namespace amb
