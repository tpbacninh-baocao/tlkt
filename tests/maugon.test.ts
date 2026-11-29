import { describe, it, expect } from 'vitest';
import { lichTronTru } from '../src/core/lich';
import { caiDatMacDinh } from '../src/core/caiDat';
import { phanTichCuoc } from '../src/core/tomTat';
import { taoDuLieuMauGon } from '../src/data/mauGon';

const lich = lichTronTru();
const HOM_NAY = '2026-11-30'; // thứ Hai
const m = taoDuLieuMauGon(HOM_NAY, lich, `${HOM_NAY}T09:00`);
const d = { homNay: HOM_NAY, lich, caiDat: caiDatMacDinh(), cuoc: m.cuoc, viec: [], keHoach: [] };
const pt = (id: string) => phanTichCuoc(m.cuoc.find((c) => c.id === id)!, d);

describe('Dữ liệu mẫu giao diện gọn', () => {
  it('4 cuộc đã công bố + 2 chờ công bố; MST giả; đều là dữ liệu mẫu theo luồng gọn', () => {
    expect(m.cuoc).toHaveLength(6);
    expect(m.cuoc.every((c) => c.gon && c.laDuLieuMau && c.mst.startsWith('0100000'))).toBe(true);
    expect(m.cuoc.filter((c) => !c.buoc.Q5?.xong).map((c) => c.id)).toEqual(['mau-g5', 'mau-g6']);
  });
  it('cuộc 1: đang kiểm tra tại đơn vị, nhật ký ngày hôm qua (hạn 12:00 hôm nay) và hôm nay chưa nhập, kết thúc dự kiến theo 10 ngày', () => {
    const p = pt('mau-g1');
    expect(p.giaiDoan).toBe('DANG_KIEM_TRA');
    expect(p.ngayThu).toMatchObject({ n: 4, tong: 10, donVi: 'NLV' });
    expect(p.checklist.filter((v) => v.hangNgay && !v.xong).map((v) => v.phatSinh)).toEqual(['2026-11-27', '2026-11-30']);
    expect(p.kq.moc.K?.duKien).toBe(true);
  });
  it('cuộc 2: đã kết thúc, chờ lập biên bản; không còn nhật ký thiếu', () => {
    const p = pt('mau-g2');
    expect(p.tiepTheo?.ma).toBe('B1');
    expect(p.checklist.filter((v) => v.hangNgay && !v.xong)).toHaveLength(0);
  });
  it('cuộc 3: đã lập biên bản và báo cáo, chờ ban hành', () => {
    expect(pt('mau-g3').tiepTheo?.ma).toBe('X');
  });
  it('cuộc 4: đã ban hành QĐ xử phạt, còn phải nộp, có việc theo dõi điều chỉnh khấu trừ', () => {
    const p = pt('mau-g4');
    const ma = p.checklist.filter((v) => !v.xong).map((v) => v.ma);
    expect(ma).toEqual(expect.arrayContaining(['TMS_QDXL', 'TMS_NGAYKL', 'ITNK_HT', 'TTR_NOP', 'DN_DC_YC']));
    expect(ma).not.toContain('TTR_QD');
    expect(p.kq.danhSach.find((x) => x.ma === 'S4')!.trangThai).not.toBe('KHONG_AP_DUNG');
  });
});
