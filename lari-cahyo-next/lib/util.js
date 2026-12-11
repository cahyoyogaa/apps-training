export const DAYN = ['Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab', 'Min'];
export const DAYL = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'];
export const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
export const MONL = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'];

export function pad(n) {
  return n < 10 ? '0' + n : '' + n;
}
export function ymd(d) {
  return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
}
export function parseYmd(s) {
  const p = s.split('-');
  return new Date(+p[0], +p[1] - 1, +p[2]);
}
export function addDays(d, n) {
  return new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);
}
export function dayDiff(a, b) {
  return Math.round(
    (Date.UTC(b.getFullYear(), b.getMonth(), b.getDate()) - Date.UTC(a.getFullYear(), a.getMonth(), a.getDate())) / 86400000
  );
}
export function mondayOf(d) {
  return addDays(d, -((d.getDay() + 6) % 7));
}
export function fmt(n, d) {
  return Number(n).toFixed(d == null ? 1 : d).replace('.', ',');
}
export function kmPlan(n) {
  return n % 1 === 0 ? String(n) : fmt(n, 1);
}
export function dur(sec) {
  sec = Math.round(sec);
  const h = Math.floor(sec / 3600);
  const m = Math.floor((sec % 3600) / 60);
  const s = sec % 60;
  return h ? h + ':' + pad(m) + ':' + pad(s) : m + ':' + pad(s);
}
export function paceStr(sec) {
  let m = Math.floor(sec / 60);
  let s = Math.round(sec % 60);
  if (s === 60) { m++; s = 0; }
  return m + ':' + pad(s);
}
export function hm(min) {
  min = ((min % 1440) + 1440) % 1440;
  return pad(Math.floor(min / 60)) + ':' + pad(min % 60);
}
export function dLabel(d) {
  return d.getDate() + ' ' + MON[d.getMonth()];
}
export function dLabelS(s) {
  return dLabel(parseYmd(s.slice(0, 10)));
}
