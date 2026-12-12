// test_framework.hpp — bộ test tối giản, không phụ thuộc thư viện ngoài.
// Dung: TEST_CASE(ten) { CHECK(...); CHECK_NEAR(a, b, eps); } roi TEST_MAIN()
#pragma once

#include <cmath>
#include <cstdio>
#include <functional>
#include <string>
#include <vector>

namespace testfw {

struct TestCase {
    std::string name;
    std::function<void()> fn;
};

inline std::vector<TestCase>& registry() {
    static std::vector<TestCase> tests;
    return tests;
}

inline int& currentFailures() {
    static int failures = 0;
    return failures;
}

inline long long& totalChecks() {
    static long long checks = 0;
    return checks;
}

struct Registrar {
    Registrar(const char* name, std::function<void()> fn) { registry().push_back({name, fn}); }
};

inline void reportFailure(const char* file, int line, const std::string& what) {
    ++currentFailures();
    std::printf("    [FAIL] %s:%d  %s\n", file, line, what.c_str());
}

inline int runAll(const char* suiteName) {
    std::printf("=== %s ===\n", suiteName);
    int failedCases = 0;
    for (const auto& tc : registry()) {
        currentFailures() = 0;
        tc.fn();
        if (currentFailures() == 0) {
            std::printf("  [PASS] %s\n", tc.name.c_str());
        } else {
            std::printf("  [FAIL] %s (%d lỗi)\n", tc.name.c_str(), currentFailures());
            ++failedCases;
        }
    }
    const int total = registry().size();
    std::printf("--- %s: %d/%d test case PASS, %lld phép kiểm tra ---\n", suiteName,
                total - failedCases, total, totalChecks());
    return failedCases == 0 ? 0 : 1;
}

}  // namespace testfw

#define TF_CONCAT_INNER(a, b) a##b
#define TF_CONCAT(a, b) TF_CONCAT_INNER(a, b)

#define TEST_CASE(name)                                                       \
    static void name();                                                       \
    static testfw::Registrar TF_CONCAT(registrar_, name)(#name, &name);       \
    static void name()

#define CHECK(cond)                                                           \
    do {                                                                      \
        ++testfw::totalChecks();                                              \
        if (!(cond)) testfw::reportFailure(__FILE__, __LINE__, "CHECK(" #cond ")"); \
    } while (0)

#define CHECK_NEAR(actual, expected, eps)                                     \
    do {                                                                      \
        ++testfw::totalChecks();                                              \
        const double tf_a = actual;                      \
        const double tf_e = expected;                    \
        if (!(std::fabs(tf_a - tf_e) <= (eps))) {                             \
            testfw::reportFailure(__FILE__, __LINE__,                         \
                std::string("CHECK_NEAR(" #actual ", " #expected "): ") +     \
                std::to_string(tf_a) + " != " + std::to_string(tf_e));        \
        }                                                                     \
    } while (0)

#define TEST_MAIN(suite)                                                      \
    int main() { return testfw::runAll(suite); }
