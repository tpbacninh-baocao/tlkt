import { describe, it, expect } from 'vitest';
import {
  bayNgayGanNhat, chuConLai, chuoiThoiQuen, datThoiQuen, demNguocNgay, dinhDangDongHo, giayConLai, locGhiChu, sapXepNgayQuanTrong,
  tachTieuDe, taoGhiChu, taoNgayQuanTrong, taoThoiQuen, tiLeTuan, tienDoViecCon,
} from '../src/core/soTay';

const GIO = '2026-11-30T09:00';

describe('Ghi chú', () => {
  const a = { ...taoGhiChu({ id: 'a', bayGio: GIO, tieuDe: 'Mua quà sinh nhật' }), suaLuc: '2026-11-28T08:00' };
  const b = { ...taoGhiChu({ id: 'b', bayGio: GIO, tieuDe: 'Gọi điện cho Đức', noiDung: 'về hồ sơ' }), suaLuc: '2026-11-29T08:00' };
  const c = { ...taoGhiChu({ id: 'c', bayGio: GIO, tieuDe: 'Ý tưởng báo cáo' }), ghim: true, suaLuc: '2026-11-20T08:00' };
  const d = { ...taoGhiChu({ id: 'd', bayGio: GIO, tieuDe: 'Cũ' }), luuTru: true };
  it('ghim lên trước, rồi mới sửa gần nhất; ẩn ghi chú lưu trữ', () => {
    expect(locGhiChu([a, b, c, d]).map((x) => x.id)).toEqual(['c', 'b', 'a']);
    expect(locGhiChu([a, b, c, d], '', true).map((x) => x.id)).toEqual(['d']);
  });
  it('tìm không phân biệt hoa thường và dấu tiếng Việt', () => {
    expect(locGhiChu([a, b, c], 'duc').map((x) => x.id)).toEqual(['b']);
    expect(locGhiChu([a, b, c], 'SINH NHẬT').map((x) => x.id)).toEqual(['a']);
    expect(locGhiChu([a, b, c], 've ho so').map((x) => x.id)).toEqual(['b']);
  });
  it('tách tiêu đề từ ô gõ nhanh', () => {
    expect(tachTieuDe('Họp giao ban\nmang theo báo cáo')).toEqual({ tieuDe: 'Họp giao ban', noiDung: 'mang theo báo cáo' });
    expect(tachTieuDe('x'.repeat(80)).tieuDe.length).toBe(58);
  });
  it('tiến độ việc con', () => {
    const g = { ...a, muc: [{ id: '1', chu: 'x', xong: true }, { id: '2', chu: 'y', xong: false }] };
    expect(tienDoViecCon(g)).toEqual({ xong: 1, tong: 2 });
  });
});

describe('Thói quen', () => {
  const t0 = { ...taoThoiQuen({ id: 't', bayGio: '2026-11-01T07:00', ten: 'Đi bộ 30 phút' }) };
  it('chuỗi ngày liên tiếp; hôm nay chưa làm thì chưa đứt chuỗi', () => {
    const t = { ...t0, ngayLam: ['2026-11-27', '2026-11-28', '2026-11-29'] };
    expect(chuoiThoiQuen(t, '2026-11-30')).toBe(3);
    expect(chuoiThoiQuen({ ...t, ngayLam: [...t.ngayLam, '2026-11-30'] }, '2026-11-30')).toBe(4);
    expect(chuoiThoiQuen({ ...t0, ngayLam: ['2026-11-26', '2026-11-29'] }, '2026-11-30')).toBe(1); // đứt ở 28/11
  });
  it('thói quen theo thứ: ngày không thuộc lịch được bỏ qua, không làm đứt chuỗi', () => {
    // 30/11/2026 thứ Hai; lịch Hai–Tư–Sáu: 27/11 (T6), 25/11 (T4), 23/11 (T2)
    const t = { ...t0, thu: [1, 3, 5], ngayLam: ['2026-11-23', '2026-11-25', '2026-11-27'] };
    expect(chuoiThoiQuen(t, '2026-11-30')).toBe(3);
    expect(chuoiThoiQuen(t, '2026-11-28')).toBe(3); // thứ Bảy không thuộc lịch
  });
  it('không đếm ngày trước ngày bắt đầu', () => {
    expect(chuoiThoiQuen({ ...t0, batDau: '2026-11-29', ngayLam: ['2026-11-20', '2026-11-29'] }, '2026-11-30')).toBe(1);
  });
  it('tỉ lệ 7 ngày và 7 ô gần nhất', () => {
    const t = { ...t0, ngayLam: ['2026-11-26', '2026-11-28', '2026-11-29'] };
    expect(tiLeTuan(t, '2026-11-30')).toEqual({ lam: 3, can: 7 });
    // 24, 25 bỏ · 26 làm · 27 bỏ · 28, 29 làm · 30 chưa làm
    expect(bayNgayGanNhat(t, '2026-11-30').map((x) => x.tt)).toEqual(['BO', 'BO', 'LAM', 'BO', 'LAM', 'LAM', 'CHUA']);
  });
  it('đánh dấu và bỏ đánh dấu một ngày (không sửa bản cũ)', () => {
    const m = datThoiQuen(t0, '2026-11-30', true, GIO);
    expect(m.ngayLam).toEqual(['2026-11-30']);
    expect(t0.ngayLam).toEqual([]);
    expect(datThoiQuen(m, '2026-11-30', false, GIO).ngayLam).toEqual([]);
  });
});

describe('Ngày quan trọng', () => {
  it('đếm ngược ngày không lặp (âm nếu đã qua)', () => {
    const n = taoNgayQuanTrong({ id: 'n', bayGio: GIO, ten: 'Hạn nộp hồ sơ', ngay: '2026-12-05' });
    expect(demNguocNgay(n, '2026-11-30')).toEqual({ ngay: '2026-12-05', conLai: 5 });
    expect(demNguocNgay(n, '2026-12-07').conLai).toBe(-2);
  });
  it('lặp hằng năm: lấy lần kế tiếp; qua rồi thì sang năm sau', () => {
    const n = taoNgayQuanTrong({ id: 'n', bayGio: GIO, ten: 'Sinh nhật', ngay: '1990-12-02', lapNam: true });
    expect(demNguocNgay(n, '2026-11-30')).toEqual({ ngay: '2026-12-02', conLai: 2 });
    expect(demNguocNgay(n, '2026-12-03')).toEqual({ ngay: '2027-12-02', conLai: 364 });
    expect(demNguocNgay(n, '2026-12-02').conLai).toBe(0);
  });
  it('29/02 lặp năm: năm không nhuận dùng 28/02', () => {
    const n = taoNgayQuanTrong({ id: 'n', bayGio: GIO, ten: 'x', ngay: '2024-02-29', lapNam: true });
    expect(demNguocNgay(n, '2026-11-30').ngay).toBe('2027-02-28');
    expect(demNguocNgay(n, '2027-12-01').ngay).toBe('2028-02-29');
  });
  it('sắp xếp: sắp đến trước, đã qua xuống cuối; chữ còn lại', () => {
    const mk = (id: string, ngay: string) => taoNgayQuanTrong({ id, bayGio: GIO, ten: id, ngay });
    const r = sapXepNgayQuanTrong([mk('qua', '2026-11-20'), mk('xa', '2026-12-30'), mk('gan', '2026-12-01')], '2026-11-30');
    expect(r.map((x) => x.n.id)).toEqual(['gan', 'xa', 'qua']);
    expect([chuConLai(0), chuConLai(1), chuConLai(9), chuConLai(-3)]).toEqual(['Hôm nay', 'Ngày mai', 'Còn 9 ngày', 'Đã qua 3 ngày']);
  });
});

describe('Tập trung', () => {
  it('đồng hồ đếm ngược', () => {
    expect(giayConLai(0, 25, 0)).toBe(1500);
    expect(giayConLai(0, 25, 61_000)).toBe(1439);
    expect(giayConLai(0, 25, 9_999_999)).toBe(0);
    expect(dinhDangDongHo(1500)).toBe('25:00');
    expect(dinhDangDongHo(65)).toBe('01:05');
  });
});

import { sinhLichNhac } from '../src/core/nhacViec';
import { caiDatMacDinh } from '../src/core/caiDat';
import { lichTronTru } from '../src/core/lich';

describe('Nhắc từ Sổ tay', () => {
  const lich = lichTronTru();
  const gc = { ...taoGhiChu({ id: 'g1', bayGio: GIO, tieuDe: 'Nộp báo cáo quý' }), nhacLuc: '2026-12-02T14:30' };
  const tq = { ...taoThoiQuen({ id: 't1', bayGio: '2026-11-01T07:00', ten: 'Uống nước', gioNhac: '10:00' }), ngayLam: ['2026-11-30'] };
  const nq = taoNgayQuanTrong({ id: 'n1', bayGio: GIO, ten: 'Sinh nhật mẹ', ngay: '1960-12-05', lapNam: true, nhacTruoc: [3, 0] });
  const nhac = sinhLichNhac({ homNay: '2026-11-30', lich, caiDat: { ...caiDatMacDinh(), cheDoDayDu: false }, cuoc: [], viec: [], keHoach: [], soTay: [gc, tq, nq] }, '2026-11-30', '2026-12-06');
  it('ghi chú có giờ nhắc → đúng thời điểm', () => {
    expect(nhac.find((n) => n.khoa.startsWith('sotay:g1'))).toMatchObject({ luc: '2026-12-02T14:30', lienKet: '#so-tay' });
  });
  it('thói quen: nhắc mỗi ngày chưa làm, bỏ ngày đã làm', () => {
    const t = nhac.filter((n) => n.khoa.startsWith('sotay:t1')).map((n) => n.luc.slice(0, 10));
    expect(t).not.toContain('2026-11-30');
    expect(t).toContain('2026-12-01');
    expect(t).toHaveLength(6);
  });
  it('ngày quan trọng: nhắc trước 3 ngày và đúng ngày, lúc 08:00', () => {
    const n = nhac.filter((x) => x.khoa.startsWith('sotay:n1')).map((x) => x.luc);
    expect(n).toEqual(['2026-12-02T08:00', '2026-12-05T08:00']);
  });
});
