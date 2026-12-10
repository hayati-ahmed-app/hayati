// Prayer times. Methods: Umm al-Qura (default), Kuwait, Egyptian, MWL. Shafi Asr.
const PT = (() => {
  const R = Math.PI / 180, sin = d => Math.sin(d * R), cos = d => Math.cos(d * R), tan = d => Math.tan(d * R);
  const asin = x => Math.asin(x) / R, acos = x => Math.acos(Math.max(-1, Math.min(1, x))) / R, atan2 = (y, x) => Math.atan2(y, x) / R;
  const fix = (a, b) => a - b * Math.floor(a / b);
  const METHODS = {
    ummalqura: { name: 'أم القرى', fajr: 18.5, ishaMin: 90 },
    kuwait: { name: 'الكويت', fajr: 18, isha: 17.5 },
    egypt: { name: 'الهيئة المصرية', fajr: 19.5, isha: 17.5 },
    mwl: { name: 'رابطة العالم الإسلامي', fajr: 18, isha: 17 }
  };
  function julian(y, m, d) { if (m <= 2) { y -= 1; m += 12; } const A = Math.floor(y / 100), B = 2 - A + Math.floor(A / 4); return Math.floor(365.25 * (y + 4716)) + Math.floor(30.6001 * (m + 1)) + d + B - 1524.5; }
  function sun(jd) { const D = jd - 2451545.0, g = fix(357.529 + 0.98560028 * D, 360), q = fix(280.459 + 0.98564736 * D, 360), L = fix(q + 1.915 * sin(g) + 0.020 * sin(2 * g), 360), e = 23.439 - 0.00000036 * D; const RA = fix(atan2(cos(e) * sin(L), cos(L)) / 15, 24); return { decl: asin(sin(e) * sin(L)), eqt: q / 15 - RA }; }
  function compute(date, lat, lng, tz, method, ramadan) {
    const M = METHODS[method] || METHODS.ummalqura;
    const jd = julian(date.getFullYear(), date.getMonth() + 1, date.getDate()) - lng / 360;
    const noon = fix(12 - sun(jd + 0.5).eqt, 24);
    const angle = (a, ccw, h) => { const s = sun(jd + h / 24), t = acos((-sin(a) - sin(s.decl) * sin(lat)) / (cos(s.decl) * cos(lat))) / 15; return noon + (ccw ? -t : t); };
    const adj = t => t + tz - lng / 15;
    const s = sun(jd + 15 / 24), A = -Math.atan(1 / (1 + tan(Math.abs(lat - s.decl)))) / R;
    const sunset = adj(angle(0.833, false, 18));
    const r = {
      fajr: adj(angle(M.fajr, true, 5)),
      sunrise: adj(angle(0.833, true, 6)),
      dhuhr: adj(noon),
      asr: adj(angle(A, false, 15)) + 0.6 / 60,
      maghrib: sunset
    };
    r.isha = M.ishaMin ? sunset + (ramadan ? 120 : M.ishaMin) / 60 : adj(angle(M.isha, false, 18));
    return r;
  }
  return { compute, METHODS };
})();
if (typeof module !== 'undefined') module.exports = PT;
