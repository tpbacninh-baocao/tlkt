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
