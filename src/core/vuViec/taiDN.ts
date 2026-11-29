// Kiểm tra tại đơn vị: số ngày dự kiến (N), ngày kết thúc dự kiến, hạn nhật ký iTNK. Hàm thuần.
import type { CuocKiemTra, NgayGio, NgayISO } from '../kieu';
import { congNLV, congNgayThuan, ghepNgayGio, gioSangPhut, laNgayLamViec, type Lich } from '../lich';
import { tongNgayTamDung } from '../quyTac';

/** Hạn ghi nhật ký iTNK của ngày D: 12:00 trưa ngày làm việc kế tiếp. */
export const GIO_HAN_NHAT_KY = '12:00';

export function hanNhatKy(lich: Lich, ngay: NgayISO): { ngay: NgayISO; gio: string; luc: NgayGio } {
  const han = congNLV(lich, ngay, 1);
  return { ngay: han, gio: GIO_HAN_NHAT_KY, luc: ghepNgayGio(han, gioSangPhut(GIO_HAN_NHAT_KY)) };
}

/** Một ngày có làm việc tại đơn vị không (ngày làm việc, không tạm dừng, không nằm trong danh sách đoàn không xuống DN). Chưa xét giới hạn C…K. */
export function laNgayLamTaiDN(cuoc: Pick<CuocKiemTra, 'suKien' | 'ngayKhongLamTaiDN'>, lich: Lich, ngay: NgayISO): boolean {
  if (!laNgayLamViec(lich, ngay)) return false;
  if (cuoc.ngayKhongLamTaiDN.includes(ngay)) return false;
  if (tongNgayTamDung(cuoc.suKien) > 0) {
    for (const s of cuoc.suKien) {
      if (s.loai === 'TAM_DUNG' && ngay >= (s.tuNgay as string) && ngay <= (s.denNgay as string)) return false;
    }
  }
  return true;
}

/**
 * Ngày kết thúc dự kiến = ngày làm việc thứ N tại đơn vị, tính từ ngày công bố (ngày công bố là ngày thứ nhất nếu là ngày làm việc).
 * Trả về undefined nếu chưa có N hợp lệ.
 */
export function ngayKetThucDuKien(cuoc: Pick<CuocKiemTra, 'soNgayTaiDN' | 'suKien' | 'ngayKhongLamTaiDN'>, lich: Lich, ngayCongBo: NgayISO): NgayISO | undefined {
  const n = cuoc.soNgayTaiDN;
  if (!n || n < 1 || !Number.isFinite(n)) return undefined;
  let dem = 0;
  let d = ngayCongBo;
  for (let i = 0; i < 800; i++, d = congNgayThuan(d, 1)) {
    if (laNgayLamTaiDN(cuoc, lich, d) && ++dem === n) return d;
  }
  return undefined;
}
