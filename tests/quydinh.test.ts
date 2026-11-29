// Quy định ghi chú cạnh từng mốc, hộ kinh doanh (20 ngày), kéo dài do thông tin nước ngoài, danh mục tình huống QĐ 1161.
import { describe, it, expect } from 'vitest';
import { lichTronTru } from '../src/core/lich';
import { giaiBoQuyTac, moTaHan, quyDinhBuoc } from '../src/core/quyTac';
import { kiemTraSuKien, taoCuocRong, timMoc, tinhMoc } from '../src/core/vuViec';
import type { CuocKiemTra, SuKien } from '../src/core/kieu';
import tinhHuong from '../rules/tinh-huong-1161.json';

const lich = lichTronTru();
const bo = giaiBoQuyTac('QTKT-1161');
const buoc = (ma: string) => bo.buoc.find((b) => b.ma === ma)!;
function cuoc(buocXong: Record<string, string>, extra: Partial<CuocKiemTra> = {}): CuocKiemTra {
  const c = taoCuocRong({ id: 'c1', ma: 'KT-1', taoLuc: '2026-10-01T08:00', ...extra });
  for (const [ma, ngay] of Object.entries(buocXong)) c.buoc[ma] = { xong: true, ngay };
  return c;
}

describe('Mô tả quy định bằng chữ (ghi chú cạnh mốc)', () => {
  it('đúng ví dụ của người dùng: lập biên bản = 5 ngày làm việc kể từ ngày kết thúc', () => {
    expect(moTaHan(buoc('B1').han, bo)).toBe('5 ngày làm việc kể từ ngày kết thúc kiểm tra tại đơn vị');
    expect(moTaHan(buoc('B4').han, bo)).toBe('3 ngày làm việc kể từ ngày ký biên bản kiểm tra');
    expect(moTaHan(buoc('Q1').han, bo)).toBe('3 ngày làm việc kể từ ngày ban hành quyết định kiểm tra');
    expect(moTaHan(buoc('Q5').han, bo)).toBe('10 ngày làm việc kể từ ngày ban hành quyết định kiểm tra');
    expect(moTaHan(buoc('S1').han, bo)).toBe('3 ngày làm việc kể từ ngày ban hành kết luận/quyết định xử lý');
    expect(moTaHan(buoc('T3').han, bo)).toBe('3 ngày làm việc trước hạn kết thúc kiểm tra tại đơn vị theo luật');
    expect(moTaHan(buoc('S7').han, bo)).toContain('5 ngày làm việc kể từ ngày phát hiện');
  });
  it('hạn kết thúc kiểm tra: 20/40 ngày, tạm dừng, gia hạn', () => {
    const t = moTaHan(buoc('T1').han, bo)!;
    expect(t).toContain('20 ngày (40 ngày nếu có giao dịch liên kết) kể từ ngày công bố quyết định kiểm tra');
    expect(t).toContain('không tính thời gian tạm dừng');
    expect(t).toContain('gia hạn 1 lần, không quá 20 ngày');
  });
  it('ban hành KL/QĐ: nêu đủ 4 trường hợp 7 ngày làm việc / 1 tháng / 2 tháng / kết luận', () => {
    const x = moTaHan(buoc('X').han, bo)!;
    expect(x).toContain('quyết định xử phạt – không giải trình: 7 ngày làm việc kể từ ngày ký biên bản kiểm tra');
    expect(x).toContain('có giải trình hoặc cần xác minh: 1 tháng kể từ ngày ký biên bản kiểm tra');
    expect(x).toContain('đặc biệt nghiêm trọng/phức tạp: 2 tháng');
    expect(x).toContain('kết luận kiểm tra – không truy thu, không xử phạt: 7 ngày làm việc');
  });
  it('hạn nội bộ được ghi rõ là do đơn vị đặt; có ghi chú điều khoản', () => {
    expect(quyDinhBuoc(buoc('P2'), bo)).toContain('hạn nội bộ do đơn vị đặt');
    expect(quyDinhBuoc(buoc('B1'), bo)).toContain('Đ17.3.c');
    expect(quyDinhBuoc(buoc('X'), bo)).toContain('Đ17.4.c.1');
  });
  it('phản ánh tham số người dùng đã sửa', () => {
    const boSua = giaiBoQuyTac('QTKT-1161', { 'QTKT-1161': { buoc: { B1: { so: 7 } } } });
    expect(moTaHan(boSua.buoc.find((b) => b.ma === 'B1')!.han, boSua)).toBe('7 ngày làm việc kể từ ngày kết thúc kiểm tra tại đơn vị');
  });
  it('MocTinh mang sẵn quy định để hiển thị', () => {
    const kq = tinhMoc(cuoc({ P5: '2026-10-05', Q5: '2026-10-12' }), { lich, homNay: '2026-10-13' });
    const b1 = timMoc(kq, 'B1')!;
    expect(b1.thoiHanChu).toBe('5 ngày làm việc kể từ ngày kết thúc kiểm tra tại đơn vị');
    expect(b1.quyDinh).toContain('NNT'.length ? 'Nếu người nộp thuế có ý kiến giải trình' : '');
  });
});

describe('Hộ kinh doanh, cá nhân kinh doanh: 20 ngày, không có mức 40 ngày (Đ27)', () => {
  const E = (extra: Partial<CuocKiemTra>) => tinhMoc(cuoc({ P5: '2026-10-05', Q5: '2026-10-12' }, extra), { lich, homNay: '2026-10-13' }).moc.E!.ngay;
  it('tổ chức có GDLK: 40 ngày; HKD có tích GDLK vẫn 20 ngày', () => {
    expect(E({ coGDLK: true, doiTuong: 'TO_CHUC' })).toBe('2026-11-23'); // C + 40 ngày = 21/11 (T7) → 23/11
    expect(E({ coGDLK: true, doiTuong: 'HKD' })).toBe(E({ coGDLK: false, doiTuong: 'HKD' }));
    expect(E({ coGDLK: false, doiTuong: 'HKD' })).toBe('2026-11-02');
  });
  it('gia hạn HKD tối đa 20 ngày (kể cả khi tích GDLK)', () => {
    const c = cuoc({ P5: '2026-10-05', Q5: '2026-10-12' }, { coGDLK: true, doiTuong: 'HKD' });
    const kq = tinhMoc(c, { lich, homNay: '2026-10-20' });
    const r = kiemTraSuKien(c, kq, { loai: 'GIA_HAN', ngayDeNghi: '2026-10-20', ngayQD: '2026-10-21', soNgay: 30 }, { lich, homNay: '2026-10-21' });
    expect(r.hopLe).toBe(false);
    expect(r.loi.join()).toContain('tối đa 20');
  });
});

describe('Kéo dài do trao đổi thông tin với cơ quan thuế nước ngoài (Đ17.2.b, tối đa 02 năm)', () => {
  const sk = (denNgay: string): SuKien => ({ id: 's1', loai: 'KEO_DAI_NUOC_NGOAI', ngayQD: '2026-10-20', denNgay, lyDo: 'Trao đổi thông tin', taoLuc: '2026-10-20T09:00' });
  it('hạn kết thúc (E) đổi theo ngày người dùng nhập', () => {
    const c = cuoc({ P5: '2026-10-05', Q5: '2026-10-12' });
    c.suKien = [sk('2027-03-15')];
    expect(tinhMoc(c, { lich, homNay: '2026-10-21' }).moc.E!.ngay).toBe('2027-03-15');
  });
  it('không vượt 02 năm kể từ ngày công bố', () => {
    const c = cuoc({ P5: '2026-10-05', Q5: '2026-10-12' });
    c.suKien = [sk('2030-01-01')];
    expect(tinhMoc(c, { lich, homNay: '2026-10-21' }).moc.E!.ngay).toBe('2028-10-12');
    const kq = tinhMoc(cuoc({ P5: '2026-10-05', Q5: '2026-10-12' }), { lich, homNay: '2026-10-21' });
    const r = kiemTraSuKien(cuoc({ P5: '2026-10-05', Q5: '2026-10-12' }), kq, sk('2030-01-01'), { lich, homNay: '2026-10-21' });
    expect(r.hopLe).toBe(false);
    expect(r.loi.join()).toContain('02 năm');
  });
  it('chỉ khi đang kiểm tra tại đơn vị; không áp dụng cho HKD', () => {
    const chua = cuoc({ P5: '2026-10-05' });
    const kq0 = tinhMoc(chua, { lich, homNay: '2026-10-08' });
    expect(kiemTraSuKien(chua, kq0, sk('2027-03-15'), { lich, homNay: '2026-10-08' }).hopLe).toBe(false);
    const hkd = cuoc({ P5: '2026-10-05', Q5: '2026-10-12' }, { doiTuong: 'HKD' });
    const kq1 = tinhMoc(hkd, { lich, homNay: '2026-10-20' });
    expect(kiemTraSuKien(hkd, kq1, sk('2027-03-15'), { lich, homNay: '2026-10-20' }).loi.join()).toContain('hộ, cá nhân kinh doanh');
  });
});

describe('Danh mục tình huống QĐ 1161', () => {
  const muc = (tinhHuong as { nhom: { muc: { id: string; canCu: string; xuLy: string; thoiHan?: string }[] }[] }).nhom.flatMap((n) => n.muc);
  it('đủ các tình huống chính, mỗi mục có xử lý và căn cứ', () => {
    expect(muc.length).toBeGreaterThanOrEqual(35);
    for (const m of muc) {
      expect(m.xuLy.length, m.id).toBeGreaterThan(10);
      expect(typeof m.canCu, m.id).toBe('string');
      expect(m.canCu.length, m.id).toBeGreaterThan(5);
    }
    const ids = muc.map((m) => m.id);
    for (const can of ['QD-GUI', 'CONG-BO', 'HOAN', 'BAI-BO', 'KHONG-NHAN', 'THOI-HAN', 'GIA-HAN', 'TAM-DUNG', 'NUOC-NGOAI', 'DIEU-CHINH', 'YC-TAI-LIEU', 'VUONG-MAC', 'TOI-PHAM', 'DIEN-TU', 'BB-KY', 'BB-KHONG-KY', 'GIAI-TRINH', 'BAO-CAO', 'X1', 'X2', 'X3', 'X4', 'GIAO-QD', 'NOP-TIEN', 'LUU-TRU', 'KIEM-TRA-LAI', 'HKD', 'CHUYEN-TIEP']) expect(ids, can).toContain(can);
    expect(new Set(ids).size).toBe(ids.length);
  });
  it('các con số thời hạn trong danh mục khớp với bộ quy tắc đang dùng', () => {
    const th = (id: string) => muc.find((m) => m.id === id)!.thoiHan ?? '';
    expect(th('BB-KY')).toContain('5 ngày làm việc kể từ ngày kết thúc');
    expect(th('BAO-CAO')).toContain('3 ngày làm việc kể từ ngày ký biên bản');
    expect(th('X1')).toContain('7 ngày làm việc');
    expect(th('X2')).toContain('1 tháng');
    expect(th('X3')).toContain('2 tháng');
    expect(th('YC-TAI-LIEU')).toContain('06 giờ');
    expect(th('GIAO-QD')).toContain('03 ngày làm việc');
    expect(bo.cheDoX.X1 && (bo.cheDoX.X1 as { han: { so: number } }).han.so).toBe(7);
    expect((bo.cheDoX.X2 as { han: { so: number; donVi: string } }).han).toMatchObject({ so: 1, donVi: 'THANG' });
    expect((bo.cheDoX.X3 as { han: { so: number; donVi: string } }).han).toMatchObject({ so: 2, donVi: 'THANG' });
  });
});
