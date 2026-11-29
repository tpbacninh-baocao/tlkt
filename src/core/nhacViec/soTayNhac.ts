// Nhắc từ Sổ tay trợ lý: ghi chú có giờ nhắc, thói quen hằng ngày, ngày quan trọng (nhắc trước n ngày).
import type { MucSoTay, NgayISO } from '../kieu';
import { congNgayThuan, dinhDangNgayNgan, ghepNgayGio, gioSangPhut } from '../lich';
import { chuConLai, demNguocNgay, laNgayCuaThoiQuen } from '../soTay';
import type { Nhac } from './sinhNhac';

const cat = (s: string, n = 60) => (s.length > n ? s.slice(0, n - 1) + '…' : s);

export function nhacTuSoTay(ds: MucSoTay[], homNay: NgayISO, tuNgay: NgayISO, denNgay: NgayISO): Nhac[] {
  const ra: Nhac[] = [];
  for (const m of ds) {
    if (m.loai === 'GHI_CHU') {
      if (!m.nhacLuc || m.luuTru) continue;
      const ngay = m.nhacLuc.slice(0, 10);
      if (ngay < tuNgay || ngay > denNgay) continue;
      ra.push({ khoa: `sotay:${m.id}:GC|${m.nhacLuc}`, luc: m.nhacLuc, mucDo: 'CANH_BAO', tieuDe: `Ghi chú: ${cat(m.tieuDe || m.noiDung || 'Nhắc')}`, noiDung: cat(m.noiDung || m.tieuDe, 120), lienKet: '#so-tay' });
    } else if (m.loai === 'THOI_QUEN') {
      if (!m.gioNhac || m.luuTru) continue;
      const da = new Set(m.ngayLam);
      for (let ngay = tuNgay; ngay <= denNgay; ngay = congNgayThuan(ngay, 1)) {
        if (!laNgayCuaThoiQuen(m, ngay) || da.has(ngay)) continue;
        ra.push({ khoa: `sotay:${m.id}:TQ|${ngay}`, luc: ghepNgayGio(ngay, gioSangPhut(m.gioNhac)), mucDo: 'THONG_TIN', tieuDe: `${m.bieuTuong} ${cat(m.ten)}`, noiDung: 'Đến giờ thực hiện thói quen hằng ngày. Làm xong nhớ tích “đã làm” để giữ chuỗi ngày.', lienKet: '#so-tay' });
      }
    } else {
      const { ngay, conLai } = demNguocNgay(m, homNay);
      // chỉ nhắc cho lần diễn ra kế tiếp (hoặc ngày không lặp chưa qua)
      if (conLai < 0) continue;
      for (const truoc of m.nhacTruoc) {
        const ngayNhac = congNgayThuan(ngay, -truoc);
        if (ngayNhac < tuNgay || ngayNhac > denNgay) continue;
        ra.push({ khoa: `sotay:${m.id}:NQT|${ngay}|${truoc}`, luc: ghepNgayGio(ngayNhac, 8 * 60), mucDo: truoc === 0 ? 'KHAN' : 'THONG_TIN', tieuDe: `${m.bieuTuong} ${cat(m.ten)} – ${truoc === 0 ? 'hôm nay' : chuConLai(truoc).toLowerCase()}`, noiDung: `Ngày ${dinhDangNgayNgan(ngay)}.`, lienKet: '#so-tay' });
      }
    }
  }
  return ra;
}
