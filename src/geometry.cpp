#include "ambulance/geometry.hpp"

#include <algorithm>
#include <cmath>

using namespace std;


Point addPoints(Point a, Point b) {
    return {a.x + b.x, a.y + b.y};
}

Point subtractPoints(Point a, Point b) {
    return {a.x - b.x, a.y - b.y};
}

Point multiplyPoint(Point point, double value) {
    return {point.x * value, point.y * value};
}

double dot(Point a, Point b) { return a.x * b.x + a.y * b.y; }
double cross(Point a, Point b) { return a.x * b.y - a.y * b.x; }
double cross(Point o, Point a, Point b) {
    Point first = subtractPoints(a, o);
    Point second = subtractPoints(b, o);
    return cross(first, second);
}
double distance(Point a, Point b) { return hypot(a.x - b.x, a.y - b.y); }
bool samePoint(Point a, Point b, double eps) { return distance(a, b) < eps; }

double signedDistanceToLine(Point a, Point b, Point p) {
    const double len = distance(a, b);
    if (len < EPS) return distance(a, p);
    return cross(a, b, p) / len;
}

double projectParam(Point a, Point b, Point p) {
    const Point ab = subtractPoints(b, a);
    const double len2 = dot(ab, ab);
    if (len2 < EPS * EPS) return 0.0;
    return dot(subtractPoints(p, a), ab) / len2;
}

ClosestPointResult closestPointOnSegment(Point a, Point b, Point p) {
    ClosestPointResult res;
    const double rawT = projectParam(a, b, p);
    res.lambda = max(0.0, min(1.0, rawT));
    res.point = addPoints(a, multiplyPoint(subtractPoints(b, a), res.lambda));
    res.dist = distance(p, res.point);
    return res;
}

bool pointOnSegmentInterior(Point a, Point b, Point p, double* lambdaOut, double tol) {
    const double len = distance(a, b);
    if (len < EPS) return false;
    if (fabs(signedDistanceToLine(a, b, p)) > tol) return false;
    const double lambda = projectParam(a, b, p);
    if (lambda * len <= tol || (1.0 - lambda) * len <= tol) return false;
    if (lambdaOut != nullptr) *lambdaOut = lambda;
    return true;
}

bool pointOnSegment(Point a, Point b, Point p, double tol) {
    if (samePoint(a, p, tol) || samePoint(b, p, tol)) return true;
    return pointOnSegmentInterior(a, b, p, nullptr, tol);
}

bool strictlyOpposite(double u, double v) {
    return (u > EPS && v < -EPS) || (u < -EPS && v > EPS);
}

SegmentIntersection intersectSegments(Point a, Point b, Point c, Point d) {
    SegmentIntersection res;
    const double lenAB = distance(a, b);
    const double lenCD = distance(c, d);
    if (lenAB < EPS || lenCD < EPS) return res;

    const double d1 = signedDistanceToLine(a, b, c);
    const double d2 = signedDistanceToLine(a, b, d);
    const double d3 = signedDistanceToLine(c, d, a);
    const double d4 = signedDistanceToLine(c, d, b);

    if (fabs(d1) <= EPS && fabs(d2) <= EPS) {
        const double t1 = projectParam(a, b, c);
        const double t2 = projectParam(a, b, d);
        const double lo = max(0.0, min(t1, t2));
        const double hi = min(1.0, max(t1, t2));
        const double overlapLen = (hi - lo) * lenAB;
        if (overlapLen > EPS) {
            res.relation = SegmentRelation::CollinearOverlap;
        } else if (overlapLen >= -EPS) {
            res.relation = SegmentRelation::Touch;
            res.point = addPoints(a, multiplyPoint(subtractPoints(b, a), lo));
            res.lambda = lo;
        }
        return res;
    }

    if (strictlyOpposite(d1, d2) && strictlyOpposite(d3, d4)) {
        res.relation = SegmentRelation::Proper;
        res.mu = d1 / (d1 - d2);
        res.lambda = d3 / (d3 - d4);
        res.point = addPoints(a, multiplyPoint(subtractPoints(b, a), res.lambda));
        return res;
    }

    if (pointOnSegment(a, b, c)) { res.relation = SegmentRelation::Touch; res.point = c; res.lambda = projectParam(a, b, c); return res; }
    if (pointOnSegment(a, b, d)) { res.relation = SegmentRelation::Touch; res.point = d; res.lambda = projectParam(a, b, d); return res; }
    if (pointOnSegment(c, d, a)) { res.relation = SegmentRelation::Touch; res.point = a; res.lambda = 0.0; return res; }
    if (pointOnSegment(c, d, b)) { res.relation = SegmentRelation::Touch; res.point = b; res.lambda = 1.0; return res; }
    return res;
}
