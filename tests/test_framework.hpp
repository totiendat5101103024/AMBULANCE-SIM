// test_framework.hpp — bộ test tối giản, không phụ thuộc thư viện ngoài.
// Dung: TEST_CASE(ten) { CHECK(...); CHECK_NEAR(a, b, eps); } roi TEST_MAIN()
#pragma once

#include <cmath>
#include <cstdio>
#include <functional>
#include <string>
#include <vector>

using namespace std;

namespace testfw {

struct TestCase {
    string name;
    function<void()> fn;
};

inline vector<TestCase>& registry() {
    static vector<TestCase> tests;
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
    Registrar(const char* name, function<void()> fn) { registry().push_back({name, fn}); }
};

inline void reportFailure(const char* file, int line, const string& what) {
    ++currentFailures();
    printf("    [FAIL] %s:%d  %s\n", file, line, what.c_str());
}

inline int runAll(const char* suiteName) {
    printf("=== %s ===\n", suiteName);
    int failedCases = 0;
    for (const auto& tc : registry()) {
        currentFailures() = 0;
        tc.fn();
        if (currentFailures() == 0) {
            printf("  [PASS] %s\n", tc.name.c_str());
        } else {
            printf("  [FAIL] %s (%d lỗi)\n", tc.name.c_str(), currentFailures());
            ++failedCases;
        }
    }
    const int total = registry().size();
    printf("--- %s: %d/%d test case PASS, %lld phép kiểm tra ---\n", suiteName,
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
        if (!(fabs(tf_a - tf_e) <= (eps))) {                             \
            testfw::reportFailure(__FILE__, __LINE__,                         \
                string("CHECK_NEAR(" #actual ", " #expected "): ") +     \
                to_string(tf_a) + " != " + to_string(tf_e));        \
        }                                                                     \
    } while (0)

#define TEST_MAIN(suite)                                                      \
    int main() { return testfw::runAll(suite); }
