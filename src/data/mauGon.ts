// Dữ liệu mẫu cho giao diện gọn: 4 cuộc đã công bố ở các giai đoạn khác nhau + 2 doanh nghiệp đang chờ công bố trong kế hoạch.
// Ngày tính tương đối theo hôm nay. MST giả 0100000xxx. Mọi bản ghi có cờ laDuLieuMau.
import type { CaiDat, CuocKiemTra, NgayGio, NgayISO } from '../core/kieu';
import { congNLV, tachNgay, type Lich } from '../core/lich';
import { ngayKetThucDuKien, taoCuocRong } from '../core/vuViec';
import type { DuLieuMau } from './mau';

export function taoDuLieuMauGon(homNay: NgayISO, lich: Lich, bayGio: NgayGio, caiDat?: Pick<CaiDat, 'canBo'>): DuLieuMau {
  const nam = tachNgay(homNay).nam;
  const truongDoan = caiDat?.canBo.hoTen.trim() || 'Nguyễn Văn A';
  const lui = (n: number) => congNLV(lich, homNay, -n);
  const cong = (d: NgayISO, n: number) => congNLV(lich, d, n);
  const co = (id: string, stt: number, mst: string, ten: string, extra: Partial<CuocKiemTra>): CuocKiemTra =>
    taoCuocRong({ id, ma: `KT-${nam}-${String(stt).padStart(3, '0')}`, mst, tenNNT: ten, gon: true, laDuLieuMau: true, taoLuc: bayGio, truongDoan, loai: 'KH', ...extra });
  const dat = (c: CuocKiemTra, ma: string, ngay: NgayISO, soVB?: string) => {
    c.buoc[ma] = { xong: true, ngay, ...(soVB ? { soVB } : {}) };
  };
  const nhatKyDen = (c: CuocKiemTra, tu: NgayISO, den: NgayISO, boQua: NgayISO[] = []) => {
    for (let d = tu; d <= den; d = cong(d, 1)) {
      if (!boQua.includes(d)) c.nhatKy[d] = { daGhiITNK: true };
    }
  };

  // 1. Đang kiểm tra tại đơn vị: công bố 3 ngày làm việc trước, dự kiến 10 ngày; nhật ký hôm qua chưa nhập
  const C1 = lui(3);
  const c1 = co('mau-g1', 1, '0100000001', 'Công ty TNHH Mẫu Một', { soNgayTaiDN: 10, soQD: '101/QĐ-CT' });
  dat(c1, 'P5', cong(C1, -3), '101/QĐ-CT');
  dat(c1, 'Q5', C1);
  nhatKyDen(c1, C1, lui(2));
  c1.checklist = { TMS_CB: C1, TTR_CB: C1, ITNK_CB: C1 };

  // 2. Đã kết thúc tại đơn vị 3 ngày làm việc trước (dự kiến 5 ngày nhưng kết thúc sớm): chờ lập biên bản
  const K2 = lui(3);
  const C2 = lui(6);
  const c2 = co('mau-g2', 2, '0100000002', 'Công ty CP Mẫu Hai', { soNgayTaiDN: 5, soQD: '102/QĐ-CT' });
  dat(c2, 'P5', cong(C2, -3), '102/QĐ-CT');
  dat(c2, 'Q5', C2);
  dat(c2, 'T7', K2);
  nhatKyDen(c2, C2, K2);
  c2.checklist = { TMS_CB: C2, TTR_CB: C2, ITNK_CB: C2, ITNK_KT: K2, TTR_NLV: K2 };

  // 3. Đã lập biên bản và báo cáo: chờ ban hành kết luận/quyết định
  const K3 = lui(14);
  const C3 = lui(19);
  const c3 = co('mau-g3', 3, '0100000003', 'Công ty TNHH Mẫu Ba', { soNgayTaiDN: 10, soQD: '103/QĐ-CT' });
  dat(c3, 'P5', cong(C3, -3), '103/QĐ-CT');
  dat(c3, 'Q5', C3);
  dat(c3, 'T7', K3);
  dat(c3, 'B1', cong(K3, 3));
  dat(c3, 'B4', cong(K3, 5));
  nhatKyDen(c3, C3, K3);
  c3.checklist = { TMS_CB: C3, TTR_CB: C3, ITNK_CB: C3, ITNK_KT: K3, TTR_NLV: K3, TTR_BB: cong(K3, 4), ITNK_BCKQ: cong(K3, 6) };

  // 4. Đã ban hành QĐ xử phạt: nhập kết quả, nộp một phần, có giảm khấu trừ cần theo dõi điều chỉnh
  const K4 = lui(30);
  const C4 = lui(37);
  const X4 = lui(8);
  const c4 = co('mau-g4', 4, '0100000004', 'Công ty TNHH Mẫu Bốn', { soNgayTaiDN: 5, soQD: '104/QĐ-CT' });
  dat(c4, 'P5', cong(C4, -3), '104/QĐ-CT');
  dat(c4, 'Q5', C4);
  dat(c4, 'T7', K4);
  dat(c4, 'B1', cong(K4, 3));
  dat(c4, 'B4', cong(K4, 6));
  dat(c4, 'X', X4, '88/QĐ-XPVPHC');
  dat(c4, 'S1', cong(X4, 2));
  nhatKyDen(c4, C4, K4);
  c4.ketQua = { coXuLy: true, loaiVanBanXL: 'QD_XU_PHAT', soQDXL: '88/QĐ-XPVPHC', truyThu: 120_000_000, phat: 24_000_000, chamNop: 3_000_000, giamKhauTru: 50_000_000, giamLo: 0, thuHoiHoan: 0, hanhViViPham: 'Khai sai số thuế phải nộp' };
  c4.nopTien = [{ id: 'mau-g4-n1', ngay: cong(X4, 4), soTien: 60_000_000, daNhapTTR: false }];
  c4.checklist = { TMS_CB: C4, TTR_CB: C4, ITNK_CB: C4, ITNK_KT: K4, TTR_NLV: K4, TTR_BB: cong(K4, 4), ITNK_BCKQ: cong(K4, 7), TTR_QDXL: X4 };

  // 5–6. Đang chờ công bố trong kế hoạch
  const thang = homNay.slice(0, 7);
  const c5 = co('mau-g5', 5, '0100000005', 'Công ty TNHH Mẫu Năm', { thangDuKien: thang });
  const c6 = co('mau-g6', 6, '0100000006', 'Công ty CP Mẫu Sáu (đột xuất)', { loai: 'CĐ' });

  void ngayKetThucDuKien;
  return { keHoach: [], cuoc: [c1, c2, c3, c4, c5, c6], viec: [], khoiThoiGian: [] };
}
