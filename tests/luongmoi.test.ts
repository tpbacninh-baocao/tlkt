// Luồng theo yêu cầu 29/11/2026: số ngày kiểm tra tại đơn vị, nhật ký hạn 12:00 hôm sau, nhắc trong ngày, điều chỉnh khấu trừ.
import { describe, it, expect } from 'vitest';
import { caiDatMacDinh } from '../src/core/caiDat';
import { lichTronTru, taoLich } from '../src/core/lich';
import { sinhChecklist } from '../src/core/checklist';
import { sinhLichNhac, type DuLieuNhac } from '../src/core/nhacViec';
import { hanNhatKy, laNgayTaiDN, ngayKetThucDuKien, taoCuocRong, timMoc, tinhMoc } from '../src/core/vuViec';
import type { CuocKiemTra } from '../src/core/kieu';

const lich = lichTronTru();
function cuoc(buoc: Record<string, string>, extra: Partial<CuocKiemTra> = {}): CuocKiemTra {
  const c = taoCuocRong({ id: 'c1', ma: 'KT-2026-001', taoLuc: '2026-10-01T08:00', mst: '0100000001', tenNNT: 'Công ty A', truongDoan: 'A', ...extra });
  for (const [ma, ngay] of Object.entries(buoc)) c.buoc[ma] = { xong: true, ngay };
  return c;
}
const nhac = (c: CuocKiemTra, homNay: string, tu: string, den: string) => {
  const caiDat = caiDatMacDinh();
  const d: DuLieuNhac = { homNay, lich, caiDat, cuoc: [c], viec: [], keHoach: [] };
  return sinhLichNhac(d, tu, den);
};

describe('Hạn nhật ký iTNK', () => {
  it('12:00 trưa ngày làm việc kế tiếp (thứ Sáu → thứ Hai)', () => {
    expect(hanNhatKy(lich, '2026-10-13')).toMatchObject({ ngay: '2026-10-14', gio: '12:00', luc: '2026-10-14T12:00' });
    expect(hanNhatKy(lich, '2026-10-16').luc).toBe('2026-10-19T12:00');
  });
  it('bỏ qua ngày nghỉ lễ', () => {
    expect(hanNhatKy(taoLich({ ngayNghiThem: ['2026-10-14'] }), '2026-10-13').ngay).toBe('2026-10-15');
  });
});

describe('Ngày kết thúc dự kiến theo số ngày kiểm tra tại đơn vị', () => {
  it('ngày công bố là ngày thứ nhất; N ngày làm việc', () => {
    expect(ngayKetThucDuKien({ soNgayTaiDN: 1, suKien: [], ngayKhongLamTaiDN: [] }, lich, '2026-10-12')).toBe('2026-10-12');
    expect(ngayKetThucDuKien({ soNgayTaiDN: 5, suKien: [], ngayKhongLamTaiDN: [] }, lich, '2026-10-12')).toBe('2026-10-16');
    expect(ngayKetThucDuKien({ soNgayTaiDN: 10, suKien: [], ngayKhongLamTaiDN: [] }, lich, '2026-10-12')).toBe('2026-10-23');
  });
  it('bỏ cuối tuần, ngày nghỉ, ngày đoàn không xuống DN', () => {
    expect(ngayKetThucDuKien({ soNgayTaiDN: 3, suKien: [], ngayKhongLamTaiDN: ['2026-10-13'] }, lich, '2026-10-12')).toBe('2026-10-15');
    expect(ngayKetThucDuKien({ soNgayTaiDN: 2, suKien: [], ngayKhongLamTaiDN: [] }, lich, '2026-10-16')).toBe('2026-10-19');
    // công bố vào thứ Bảy: ngày thứ nhất là thứ Hai kế tiếp
    expect(ngayKetThucDuKien({ soNgayTaiDN: 1, suKien: [], ngayKhongLamTaiDN: [] }, lich, '2026-10-17')).toBe('2026-10-19');
  });
  it('chưa nhập số ngày → không có', () => {
    expect(ngayKetThucDuKien({ suKien: [], ngayKhongLamTaiDN: [] }, lich, '2026-10-12')).toBeUndefined();
    expect(ngayKetThucDuKien({ soNgayTaiDN: 0, suKien: [], ngayKhongLamTaiDN: [] }, lich, '2026-10-12')).toBeUndefined();
  });
  it('K dự kiến kéo theo hạn lập biên bản (K + 5 NLV) và nhật ký chỉ đến ngày kết thúc dự kiến', () => {
    const c = cuoc({ P5: '2026-10-05', Q5: '2026-10-12' }, { soNgayTaiDN: 5 });
    const kq = tinhMoc(c, { lich, homNay: '2026-10-13' });
    expect(kq.moc.K).toEqual({ ngay: '2026-10-16', duKien: true });
    expect(timMoc(kq, 'T7')!.hanMucTieu).toBe('2026-10-16');
    expect(timMoc(kq, 'T7')!.hanPhapLy).toBe('2026-11-02'); // hạn luật định E = C + 20 ngày, rơi Chủ nhật → thứ Hai
    expect(kq.moc.B?.duKien).toBe(true); // biên bản mới ở mức dự kiến
    expect(timMoc(kq, 'B1')!.hanPhapLy).toBe('2026-10-23');
    expect(laNgayTaiDN(c, kq, lich, '2026-10-16')).toBe(true);
    expect(laNgayTaiDN(c, kq, lich, '2026-10-19')).toBe(false);
  });
  it('kết thúc sớm: ngày K thực tế thay cho dự kiến, nhật ký dừng ở K', () => {
    const c = cuoc({ P5: '2026-10-05', Q5: '2026-10-12', T7: '2026-10-14' }, { soNgayTaiDN: 10 });
    const kq = tinhMoc(c, { lich, homNay: '2026-10-15' });
    expect(kq.moc.K).toEqual({ ngay: '2026-10-14', duKien: false });
    expect(timMoc(kq, 'B1')!.hanPhapLy).toBe('2026-10-21');
    expect(laNgayTaiDN(c, kq, lich, '2026-10-14')).toBe(true);
    expect(laNgayTaiDN(c, kq, lich, '2026-10-15')).toBe(false);
  });
  it('số ngày vượt hạn luật định: lấy hạn luật định làm trần', () => {
    const c = cuoc({ P5: '2026-10-05', Q5: '2026-10-12' }, { soNgayTaiDN: 60 });
    const kq = tinhMoc(c, { lich, homNay: '2026-10-13' });
    expect(kq.moc.K!.ngay).toBe(kq.moc.E!.ngay);
  });
  it('không nhập số ngày: giữ cách cũ (K dự kiến = E)', () => {
    const c = cuoc({ P5: '2026-10-05', Q5: '2026-10-12' });
    const kq = tinhMoc(c, { lich, homNay: '2026-10-13' });
    expect(kq.moc.K!.ngay).toBe(kq.moc.E!.ngay);
  });
});

describe('Nhắc theo luồng mới', () => {
  it('nhắc nhập 3 hệ thống ngay trong ngày công bố (15:30)', () => {
    const c = cuoc({ P5: '2026-10-05', Q5: '2026-10-12' }, { soNgayTaiDN: 5 });
    const ds = nhac(c, '2026-10-12', '2026-10-12', '2026-10-12');
    const n = ds.find((x) => x.khoa === 'cuoc:c1:HT|2026-10-12')!;
    expect(n.luc).toBe('2026-10-12T15:30');
    expect(n.noiDung).toContain('TMS');
    expect(n.noiDung).toContain('TTR');
    expect(n.noiDung).toContain('iTNK');
  });
  it('ngày dự kiến kết thúc: nhắc bấm kết thúc; đã kết thúc thì không nhắc', () => {
    const c = cuoc({ P5: '2026-10-05', Q5: '2026-10-12' }, { soNgayTaiDN: 5 });
    expect(nhac(c, '2026-10-12', '2026-10-16', '2026-10-16').some((x) => x.khoa === 'cuoc:c1:KT|2026-10-16')).toBe(true);
    const c2 = cuoc({ P5: '2026-10-05', Q5: '2026-10-12', T7: '2026-10-14' }, { soNgayTaiDN: 5 });
    expect(nhac(c2, '2026-10-14', '2026-10-16', '2026-10-16').some((x) => x.khoa.includes(':KT|'))).toBe(false);
  });
  it('ngày kết thúc: vẫn nhắc nhật ký ngày đó và nhắc kết thúc trên iTNK cùng ngày', () => {
    const c = cuoc({ P5: '2026-10-05', Q5: '2026-10-12', T7: '2026-10-14' }, { soNgayTaiDN: 10 });
    const ds = nhac(c, '2026-10-14', '2026-10-14', '2026-10-14');
    expect(ds.some((x) => x.khoa === 'cuoc:c1:NK|16|2026-10-14')).toBe(true);
    const ht = ds.find((x) => x.khoa === 'cuoc:c1:HT|2026-10-14')!;
    expect(ht.noiDung).toContain('Kết thúc cuộc');
  });
  it('sau kết thúc không còn nhắc nhật ký của ngày sau K', () => {
    const c = cuoc({ P5: '2026-10-05', Q5: '2026-10-12', T7: '2026-10-14' }, { soNgayTaiDN: 10 });
    const ds = nhac(c, '2026-10-15', '2026-10-15', '2026-10-20');
    expect(ds.some((x) => x.khoa.includes(':NK|') && x.khoa.endsWith('2026-10-15'))).toBe(false);
  });
});

describe('Nhập liệu sau khi ban hành và điều chỉnh khấu trừ', () => {
  const lamX = (loai: 'QD_XU_PHAT' | 'KET_LUAN', extra: Partial<CuocKiemTra['ketQua']> = {}) => {
    const c = cuoc({ P5: '2026-10-05', Q5: '2026-10-12', T7: '2026-10-16', B1: '2026-10-23', B4: '2026-10-28', X: '2026-11-03' });
    Object.assign(c.ketQua, { loaiVanBanXL: loai, coXuLy: loai === 'QD_XU_PHAT', ...extra });
    const kq = tinhMoc(c, { lich, homNay: '2026-11-04' });
    return sinhChecklist(c, kq, lich, '2026-11-04').filter((v) => !v.hangNgay).map((v) => v.ma);
  };
  it('Quyết định xử phạt: nhập TTR (QĐ xử lý) + TMS (QĐ) + ngày KL + hoàn thành iTNK', () => {
    const ma = lamX('QD_XU_PHAT');
    expect(ma).toEqual(expect.arrayContaining(['TTR_QDXL', 'TMS_QDXL', 'TMS_NGAYKL', 'ITNK_HT']));
    expect(ma).not.toContain('TTR_KL');
  });
  it('Kết luận: nhập kết quả TTR, KHÔNG nhập quyết định trên TMS, vẫn nhập ngày kết luận TMS và hoàn thành iTNK', () => {
    const ma = lamX('KET_LUAN');
    expect(ma).toEqual(expect.arrayContaining(['TTR_KL', 'TMS_NGAYKL', 'ITNK_HT']));
    expect(ma).not.toContain('TMS_QDXL');
    expect(ma).not.toContain('TTR_QDXL');
  });
  it('có giảm khấu trừ/giảm lỗ: thêm hai việc theo dõi điều chỉnh (yêu cầu → xác nhận)', () => {
    expect(lamX('QD_XU_PHAT')).not.toContain('DN_DC_YC');
    const ma = lamX('QD_XU_PHAT', { giamKhauTru: 5_000_000 });
    expect(ma).toEqual(expect.arrayContaining(['DN_DC_YC', 'DN_DC_XN']));
    expect(lamX('KET_LUAN', { giamLo: 1_000_000 })).toEqual(expect.arrayContaining(['DN_DC_YC', 'DN_DC_XN']));
  });
  it('xác nhận điều chỉnh chỉ tích được sau khi đã yêu cầu; hạn 10 NLV', () => {
    const c = cuoc({ P5: '2026-10-05', Q5: '2026-10-12', T7: '2026-10-16', B1: '2026-10-23', B4: '2026-10-28', X: '2026-11-03' });
    Object.assign(c.ketQua, { loaiVanBanXL: 'QD_XU_PHAT', coXuLy: true, giamKhauTru: 1 });
    const kq = tinhMoc(c, { lich, homNay: '2026-11-04' });
    const ds = sinhChecklist(c, kq, lich, '2026-11-04');
    const xn = ds.find((v) => v.ma === 'DN_DC_XN')!;
    expect(xn.chanTick).toContain('Cần xong trước');
    expect(xn.han).toBe('2026-11-17');
    expect(ds.find((v) => v.ma === 'DN_DC_YC')!.heThong).toBe('DN');
  });
});

import { dungCuocCongBo, nhapCongBoRong, xemTruocCongBo, laBuocNoiBoDaQua, BUOC_THEO_DOI_GON } from '../src/core/vuViec';
import { banTinSang, baoCaoTienDoDoan, cacMucViecDangMo, phanTichCuoc, tomTatMotCuoc } from '../src/core/tomTat';

describe('Form Công bố', () => {
  const nhap = { ...nhapCongBoRong('Nguyễn A'), mst: '0100000001', tenNNT: 'Công ty A', ngayQD: '2026-10-05', ngayCongBo: '2026-10-12', soNgayTaiDN: 10 as number | '' };
  it('thiếu thông tin → báo lỗi từng mục', () => {
    const r = xemTruocCongBo(nhapCongBoRong(), lich, '2026-10-12');
    expect(r.loi.length).toBeGreaterThanOrEqual(5);
    expect(xemTruocCongBo({ ...nhap, soNgayTaiDN: 0 }, lich, '2026-10-12').loi.join()).toContain('số ngày');
    expect(xemTruocCongBo({ ...nhap, ngayCongBo: '2026-10-01' }, lich, '2026-10-12').loi.join()).toContain('trước ngày ban hành');
    expect(xemTruocCongBo({ ...nhap, mst: '123' }, lich, '2026-10-12').loi.length).toBe(1);
  });
  it('đủ thông tin → xem trước mốc chính theo quy trình', () => {
    const r = xemTruocCongBo(nhap, lich, '2026-10-12');
    expect(r.loi).toEqual([]);
    expect(r.ketThucDuKien).toBe('2026-10-23'); // ngày thứ 10 (công bố 12/10 là ngày 1)
    expect(r.hanLuatDinh).toBe('2026-11-02');
    expect(r.hanBienBan).toBe('2026-10-30'); // K + 5 NLV
    expect(r.hanBaoCao).toBeDefined();
  });
  it('công bố trễ hơn 10 NLV sau QĐ → cảnh báo, vẫn lưu được', () => {
    const r = xemTruocCongBo({ ...nhap, ngayCongBo: '2026-10-26' }, lich, '2026-10-26');
    expect(r.loi).toEqual([]);
    expect(r.canhBao.join()).toContain('iTNK');
  });
  it('số ngày vượt hạn luật định → cảnh báo', () => {
    expect(xemTruocCongBo({ ...nhap, soNgayTaiDN: 60 }, lich, '2026-10-12').canhBao.join()).toContain('hạn luật định');
  });
  it('dựng cuộc: P5/Q5 đã xong, cờ gọn, MST chuẩn; cập nhật cuộc có sẵn trong kế hoạch', () => {
    const c = dungCuocCongBo(nhap, undefined, { id: 'x', ma: 'KT-2026-001', taoLuc: '2026-10-12T09:00' });
    expect(c).toMatchObject({ gon: true, soNgayTaiDN: 10, mst: '0100000001', tenNNT: 'Công ty A', loai: 'KH', truongDoan: 'Nguyễn A' });
    expect(c.buoc.P5).toMatchObject({ xong: true, ngay: '2026-10-05' });
    expect(c.buoc.Q5).toMatchObject({ xong: true, ngay: '2026-10-12' });
    const trongKH = taoCuocRong({ id: 'kh1', ma: 'KT-2026-007', taoLuc: '2026-01-02T08:00', tenNNT: 'Cty A (KH)', thangDuKien: '2026-10' });
    const c2 = dungCuocCongBo({ ...nhap, loai: 'DOT_XUAT' }, trongKH, { id: 'bo-qua', ma: 'bo-qua', taoLuc: '2026-10-12T09:00' });
    expect(c2.id).toBe('kh1');
    expect(c2.ma).toBe('KT-2026-007');
    expect(c2.loai).toBe('CĐ');
    expect(c2.thangDuKien).toBe('2026-10');
  });
});

describe('Cuộc theo luồng gọn chỉ theo dõi các mốc chính', () => {
  const nhap = { ...nhapCongBoRong('A'), mst: '0100000001', tenNNT: 'Công ty A', ngayQD: '2026-10-05', ngayCongBo: '2026-10-12', soNgayTaiDN: 5 as number | '' };
  it('ẩn bước trước công bố; việc nhập hệ thống chỉ từ công bố trở đi', () => {
    const c = dungCuocCongBo(nhap, undefined, { id: 'g', ma: 'KT-2026-001', taoLuc: '2026-10-12T09:00' });
    const caiDat = caiDatMacDinh();
    const d = { homNay: '2026-10-13', lich, caiDat, cuoc: [c], viec: [], keHoach: [] };
    const pt = phanTichCuoc(c, d);
    const mucs = cacMucViecDangMo(d, [pt]);
    const maBuoc = mucs.filter((m) => m.loai === 'BUOC').map((m) => m.maBuoc);
    expect(maBuoc.every((ma) => BUOC_THEO_DOI_GON.has(ma!))).toBe(true);
    expect(maBuoc).toContain('T7');
    const ht = pt.checklist.filter((v) => !v.hangNgay).map((v) => v.ma);
    expect(ht).toEqual(expect.arrayContaining(['TMS_CB', 'TTR_CB', 'ITNK_CB']));
    expect(ht).not.toContain('TTR_QD');
    expect(ht).not.toContain('ITNK_PC');
    const kq = pt.kq;
    expect(laBuocNoiBoDaQua(c, kq.danhSach.find((m) => m.ma === 'Q1')!)).toBe(true);
    expect(laBuocNoiBoDaQua(c, kq.danhSach.find((m) => m.ma === 'B1')!)).toBe(false);
  });
  it('cuộc thường (không gọn) không bị ảnh hưởng', () => {
    const c = cuoc({ P5: '2026-10-05', Q5: '2026-10-12' });
    const kq = tinhMoc(c, { lich, homNay: '2026-10-13' });
    expect(laBuocNoiBoDaQua(c, kq.danhSach.find((m) => m.ma === 'Q1')!)).toBe(false);
  });
});

describe('Nhắc ở giao diện gọn', () => {
  it('cheDoDayDu = false: bỏ nhịp tuần/ngày, giữ nhắc của cuộc và việc cá nhân; undefined/true: như cũ', () => {
    const c = cuoc({ P5: '2026-10-05', Q5: '2026-10-12' }, { soNgayTaiDN: 5 });
    const v = { id: 'v1', tieuDe: 'Việc', nguon: 'TU_DAT' as const, han: '2026-10-14', viecCon: [], taoLuc: '2026-10-01T08:00', suaLuc: '2026-10-01T08:00' };
    const tao = (cheDoDayDu?: boolean) => sinhLichNhac({ homNay: '2026-10-12', lich, caiDat: { ...caiDatMacDinh(), cheDoDayDu }, cuoc: [c], viec: [v], keHoach: [] }, '2026-10-12', '2026-10-16');
    const gon = tao(false);
    expect(gon.some((n) => n.khoa.startsWith('viec:'))).toBe(true); // việc cá nhân luôn được nhắc
    expect(gon.some((n) => n.khoa.startsWith('nhip:BANTIN') || n.khoa.startsWith('nhip:TKNGAY') || n.khoa.startsWith('nhip:RSTUAN'))).toBe(false);
    expect(gon.some((n) => n.khoa.includes(':NK|16|'))).toBe(true);
    expect(gon.some((n) => n.khoa.includes(':HT|'))).toBe(true);
    expect(tao(undefined).some((n) => n.khoa.startsWith('viec:'))).toBe(true);
    expect(tao(true).some((n) => n.khoa.startsWith('nhip:TKNGAY'))).toBe(true);
  });
});

describe('Chuỗi hạn tính từ ngày kết thúc dự kiến (công bố 26/11/2026, kiểm tra 5 ngày)', () => {
  const c = cuoc({ P5: '2026-11-23', Q5: '2026-11-26' }, { soNgayTaiDN: 5 });
  const kq = tinhMoc(c, { lich, homNay: '2026-11-29' });
  it('K = ngày thứ 5 (02/12) → biên bản K+5 NLV (09/12) → báo cáo B+3 NLV (14/12) → ban hành B+7 NLV (18/12)', () => {
    expect(kq.moc.K).toEqual({ ngay: '2026-12-02', duKien: true });
    expect(timMoc(kq, 'B1')!.hanPhapLy).toBe('2026-12-09');
    expect(kq.moc.B).toEqual({ ngay: '2026-12-09', duKien: true });
    expect(timMoc(kq, 'B4')!.hanPhapLy).toBe('2026-12-14');
    expect(timMoc(kq, 'X')!.hanPhapLy).toBe('2026-12-18');
  });
  it('xem trước ở form Công bố khớp', () => {
    const r = xemTruocCongBo({ ...nhapCongBoRong('A'), mst: '0100000001', tenNNT: 'A', ngayQD: '2026-11-23', ngayCongBo: '2026-11-26', soNgayTaiDN: 5 }, lich, '2026-11-29');
    expect([r.ketThucDuKien, r.hanBienBan, r.hanBaoCao, r.hanBanHanh]).toEqual(['2026-12-02', '2026-12-09', '2026-12-14', '2026-12-18']);
  });
  it('kết thúc thực tế sớm hơn dự kiến: mọi hạn sau dịch theo ngày kết thúc thực tế', () => {
    const c2 = cuoc({ P5: '2026-11-23', Q5: '2026-11-26', T7: '2026-11-30' }, { soNgayTaiDN: 5 });
    const k2 = tinhMoc(c2, { lich, homNay: '2026-11-30' });
    expect([timMoc(k2, 'B1')!.hanPhapLy, timMoc(k2, 'B4')!.hanPhapLy, timMoc(k2, 'X')!.hanPhapLy]).toEqual(['2026-12-07', '2026-12-10', '2026-12-16']);
  });
});

describe('Hạn kết thúc: ngày dự kiến theo số ngày nhập là mốc chính, hạn luật là hạn tối đa', () => {
  const homNay = '2026-11-30';
  const c = dungCuocCongBo(
    { ...nhapCongBoRong('A'), mst: '0100000001', tenNNT: 'Công ty A', ngayQD: '2026-11-23', ngayCongBo: '2026-11-30', soNgayTaiDN: 5 },
    undefined,
    { id: 'k5', ma: 'KT-2026-005', taoLuc: '2026-11-30T09:00' },
  );
  const d = { homNay, lich, caiDat: caiDatMacDinh(), cuoc: [c], viec: [], keHoach: [] };
  const pt = phanTichCuoc(c, d);
  it('công bố 30/11/2026, 5 ngày: kết thúc 04/12; hạn luật 21/12 chỉ giữ trong lõi, không hiển thị', () => {
    expect(pt.kq.moc.K?.ngay).toBe('2026-12-04');
    expect(pt.kq.moc.E?.ngay).toBe('2026-12-21');
  });
  it('việc tiếp theo (kết thúc) tính theo ngày dự kiến 04/12, không phải 21/12', () => {
    const t7 = pt.kq.danhSach.find((x) => x.ma === 'T7')!;
    expect(t7.hanKeHoach).toBe('2026-12-04');
    expect(t7.hanPhapLy).toBe('2026-12-21');
    const mv = cacMucViecDangMo(d, [pt]).find((m) => m.khoa === 'cuoc:k5:T7');
    expect(mv?.han).toBe('2026-12-04');
  });
  it('văn bản tóm tắt, bản tin, báo cáo tiến độ: chỉ nêu 04/12, không nêu hạn luật 21/12', () => {
    const s = tomTatMotCuoc(c, d, pt);
    expect(s).toContain('dự kiến kết thúc tại trụ sở 04/12/2026');
    expect(s).not.toContain('21/12');
    expect(s).not.toContain('theo luật');
    const b = banTinSang(d);
    expect(b).toContain('04/12');
    expect(b).not.toContain('21/12');
    const t = baoCaoTienDoDoan(c, d, pt);
    expect(t).toContain('04/12');
    expect(t).not.toContain('21/12');
    expect(t).not.toContain('Hạn tối đa');
    expect(pt.kq.danhSach.find((x) => x.ma === 'T7')!.quyDinh).not.toContain('luật');
  });
});
