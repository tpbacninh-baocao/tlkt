// Sổ tay trợ lý – hàm thuần (không DOM): ghi chú, thói quen có chuỗi ngày, ngày quan trọng đếm ngược.
import type { GhiChu, Id, MucSoTay, NgayGio, NgayISO, NgayQuanTrong, ThoiQuen } from '../kieu';
import { congNgayThuan, soNgayGiua, tachNgay, thuTrongTuan } from '../lich';

export const MAU_GHI_CHU = ['vang', 'xanh', 'hong', 'tim', 'xam'] as const;

export function taoGhiChu(p: { id: Id; bayGio: NgayGio; tieuDe?: string; noiDung?: string; mau?: GhiChu['mau']; cuocId?: Id }): GhiChu {
  return { id: p.id, loai: 'GHI_CHU', tieuDe: p.tieuDe ?? '', noiDung: p.noiDung ?? '', mau: p.mau ?? 'vang', ghim: false, muc: [], cuocId: p.cuocId, taoLuc: p.bayGio, suaLuc: p.bayGio };
}

export function taoThoiQuen(p: { id: Id; bayGio: NgayGio; ten: string; bieuTuong?: string; gioNhac?: string; thu?: number[] }): ThoiQuen {
  return { id: p.id, loai: 'THOI_QUEN', ten: p.ten, bieuTuong: p.bieuTuong ?? '✅', gioNhac: p.gioNhac, thu: p.thu ?? [], batDau: p.bayGio.slice(0, 10), ngayLam: [], taoLuc: p.bayGio, suaLuc: p.bayGio };
}

export function taoNgayQuanTrong(p: { id: Id; bayGio: NgayGio; ten: string; ngay: NgayISO; lapNam?: boolean; bieuTuong?: string; nhacTruoc?: number[] }): NgayQuanTrong {
  return { id: p.id, loai: 'NGAY_QUAN_TRONG', ten: p.ten, bieuTuong: p.bieuTuong ?? '⭐', ngay: p.ngay, lapNam: !!p.lapNam, nhacTruoc: p.nhacTruoc ?? [1, 0], taoLuc: p.bayGio, suaLuc: p.bayGio };
}

export const laGhiChu = (m: MucSoTay): m is GhiChu => m.loai === 'GHI_CHU';
export const laThoiQuen = (m: MucSoTay): m is ThoiQuen => m.loai === 'THOI_QUEN';
export const laNgayQuanTrong = (m: MucSoTay): m is NgayQuanTrong => m.loai === 'NGAY_QUAN_TRONG';

/** Ghim lên trước, rồi mới sửa gần nhất; bỏ ghi chú lưu trữ. Tìm theo tiêu đề, nội dung, việc con (không phân biệt hoa thường/dấu). */
export function locGhiChu(ds: GhiChu[], tuKhoa = '', gomLuuTru = false): GhiChu[] {
  const bo = (s: string) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/đ/g, 'd').replace(/Đ/g, 'D').toLowerCase();
  const k = bo(tuKhoa.trim());
  return ds
    .filter((g) => (gomLuuTru ? !!g.luuTru : !g.luuTru))
    .filter((g) => !k || bo([g.tieuDe, g.noiDung, ...g.muc.map((m) => m.chu)].join(' ')).includes(k))
    .sort((a, b) => Number(b.ghim) - Number(a.ghim) || (a.suaLuc < b.suaLuc ? 1 : a.suaLuc > b.suaLuc ? -1 : 0));
}

/** Tách dòng đầu làm tiêu đề khi người dùng chỉ gõ một ô duy nhất. */
export function tachTieuDe(chu: string): { tieuDe: string; noiDung: string } {
  const dong = chu.trim().split('\n');
  const dau = (dong.shift() ?? '').trim();
  return { tieuDe: dau.length > 60 ? dau.slice(0, 57) + '…' : dau, noiDung: dau.length > 60 ? chu.trim() : dong.join('\n').trim() };
}

export function tienDoViecCon(g: GhiChu): { xong: number; tong: number } {
  return { xong: g.muc.filter((m) => m.xong).length, tong: g.muc.length };
}

// ---------- Thói quen ----------
/** Ngày này có phải ngày phải làm của thói quen không. */
export function laNgayCuaThoiQuen(t: ThoiQuen, ngay: NgayISO): boolean {
  if (ngay < t.batDau) return false;
  return t.thu.length === 0 || t.thu.includes(thuTrongTuan(ngay));
}

/**
 * Chuỗi ngày liên tiếp đã làm, tính lùi từ hôm nay. Hôm nay chưa làm thì chưa bị đứt chuỗi (còn cả ngày để làm);
 * ngày không thuộc lịch của thói quen được bỏ qua.
 */
export function chuoiThoiQuen(t: ThoiQuen, homNay: NgayISO): number {
  const da = new Set(t.ngayLam);
  let chuoi = 0;
  let ngay = homNay;
  for (let i = 0; i < 400 && ngay >= t.batDau; i++, ngay = congNgayThuan(ngay, -1)) {
    if (!laNgayCuaThoiQuen(t, ngay)) continue;
    if (da.has(ngay)) chuoi++;
    else if (ngay !== homNay) break;
  }
  return chuoi;
}

/** Số ngày đã làm / số ngày phải làm trong 7 ngày gần nhất (kết thúc hôm nay). */
export function tiLeTuan(t: ThoiQuen, homNay: NgayISO): { lam: number; can: number } {
  const da = new Set(t.ngayLam);
  let lam = 0;
  let can = 0;
  for (let i = 0; i < 7; i++) {
    const ngay = congNgayThuan(homNay, -i);
    if (!laNgayCuaThoiQuen(t, ngay)) continue;
    can++;
    if (da.has(ngay)) lam++;
  }
  return { lam, can };
}

/** Bật/tắt “đã làm” cho một ngày; trả bản mới (không sửa bản cũ). */
export function datThoiQuen(t: ThoiQuen, ngay: NgayISO, daLam: boolean, bayGio: NgayGio): ThoiQuen {
  const tap = new Set(t.ngayLam);
  if (daLam) tap.add(ngay);
  else tap.delete(ngay);
  // chỉ giữ 400 ngày gần nhất để bản ghi không phình
  const ngayLam = [...tap].sort().slice(-400);
  return { ...t, ngayLam, suaLuc: bayGio };
}

/** 7 ô gần nhất (cũ → mới): 'LAM' | 'BO' | 'KHONG_PHAI' (không thuộc lịch) | 'CHUA' (hôm nay chưa làm). */
export function bayNgayGanNhat(t: ThoiQuen, homNay: NgayISO): { ngay: NgayISO; tt: 'LAM' | 'BO' | 'KHONG_PHAI' | 'CHUA' }[] {
  const da = new Set(t.ngayLam);
  const kq: { ngay: NgayISO; tt: 'LAM' | 'BO' | 'KHONG_PHAI' | 'CHUA' }[] = [];
  for (let i = 6; i >= 0; i--) {
    const ngay = congNgayThuan(homNay, -i);
    kq.push({ ngay, tt: !laNgayCuaThoiQuen(t, ngay) ? 'KHONG_PHAI' : da.has(ngay) ? 'LAM' : ngay === homNay ? 'CHUA' : 'BO' });
  }
  return kq;
}

// ---------- Ngày quan trọng ----------
/** Lần diễn ra kế tiếp (≥ hôm nay) và số ngày còn lại. Ngày không lặp đã qua → còn lại âm. 29/02 lặp năm: dùng 28/02 ở năm không nhuận. */
export function demNguocNgay(n: NgayQuanTrong, homNay: NgayISO): { ngay: NgayISO; conLai: number } {
  if (!n.lapNam) return { ngay: n.ngay, conLai: soNgayGiua(homNay, n.ngay) };
  const { thang, ngay } = tachNgay(n.ngay);
  const { nam } = tachNgay(homNay);
  const dung = (y: number): NgayISO => {
    const nhuan = (y % 4 === 0 && y % 100 !== 0) || y % 400 === 0;
    const d = thang === 2 && ngay === 29 && !nhuan ? 28 : ngay;
    return `${y}-${String(thang).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
  };
  let kq = dung(nam);
  if (kq < homNay) kq = dung(nam + 1);
  return { ngay: kq, conLai: soNgayGiua(homNay, kq) };
}

export function chuConLai(conLai: number): string {
  if (conLai === 0) return 'Hôm nay';
  if (conLai === 1) return 'Ngày mai';
  if (conLai > 1) return `Còn ${conLai} ngày`;
  return `Đã qua ${-conLai} ngày`;
}

export function sapXepNgayQuanTrong(ds: NgayQuanTrong[], homNay: NgayISO): { n: NgayQuanTrong; ngay: NgayISO; conLai: number }[] {
  return ds
    .map((n) => ({ n, ...demNguocNgay(n, homNay) }))
    .sort((a, b) => (a.conLai < 0) !== (b.conLai < 0) ? (a.conLai < 0 ? 1 : -1) : a.conLai - b.conLai);
}

// ---------- Tập trung (Pomodoro) ----------
/** Số giây còn lại của phiên tập trung bắt đầu lúc `batDauMs` kéo dài `phut`. */
export function giayConLai(batDauMs: number, phut: number, bayGioMs: number): number {
  return Math.max(0, Math.ceil((batDauMs + phut * 60_000 - bayGioMs) / 1000));
}
export function dinhDangDongHo(giay: number): string {
  const p = (n: number) => String(n).padStart(2, '0');
  return `${p(Math.floor(giay / 60))}:${p(giay % 60)}`;
}
