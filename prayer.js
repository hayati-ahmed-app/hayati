// Prayer times: Umm al-Qura (Fajr 18.5deg, Isha 90 min after Maghrib), Shafi Asr. Al Jahra.
const PT = (() => {
  const R = Math.PI / 180, sin = d => Math.sin(d * R), cos = d => Math.cos(d * R), tan = d => Math.tan(d * R);
  const asin = x => Math.asin(x) / R, acos = x => Math.acos(x) / R, atan2 = (y, x) => Math.atan2(y, x) / R;
  const fix = (a, b) => { a = a - b * Math.floor(a / b); return a; };
  function julian(y, m, d) { if (m <= 2) { y -= 1; m += 12; } const A = Math.floor(y / 100), B = 2 - A + Math.floor(A / 4); return Math.floor(365.25 * (y + 4716)) + Math.floor(30.6001 * (m + 1)) + d + B - 1524.5; }
  function sun(jd) { const D = jd - 2451545.0, g = fix(357.529 + 0.98560028 * D, 360), q = fix(280.459 + 0.98564736 * D, 360), L = fix(q + 1.915 * sin(g) + 0.020 * sin(2 * g), 360), e = 23.439 - 0.00000036 * D; const RA = fix(atan2(cos(e) * sin(L), cos(L)) / 15, 24); return { decl: asin(sin(e) * sin(L)), eqt: q / 15 - RA }; }
  function compute(date, lat, lng, tz) {
    const jd = julian(date.getFullYear(), date.getMonth() + 1, date.getDate()) - lng / 360;
    const mid = h => { const s = sun(jd + h / 24); return fix(12 - s.eqt, 24); };
    const angle = (a, base, ccw, h) => { const s = sun(jd + h / 24), t = acos((-sin(a) - sin(s.decl) * sin(lat)) / (cos(s.decl) * cos(lat))) / 15; return base + (ccw ? -t : t); };
    const noon = mid(12), dh = noon;
    const adj = t => t + tz - lng / 15;
    const dhuhr = adj(noon);
    const fajr = adj(angle(18.5, noon, true, 5)) ;
    const sr = adj(angle(0.833, noon, true, 6)), ss = adj(angle(0.833, noon, false, 18));
    const s = sun(jd + 15 / 24), A = -Math.atan(1 / (1 + tan(Math.abs(lat - s.decl)))) / R; // asr shafi
    const asr = adj(angle(A, noon, false, 15)) + 0.6 / 60;
    return { fajr, sunrise: sr, dhuhr, asr, maghrib: ss, isha: ss + 1.5 };
  }
  return { compute };
})();
if (typeof module !== 'undefined') module.exports = PT;
