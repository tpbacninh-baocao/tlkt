// Form “Công bố”: nhập MST, tên DN, ngày QĐ, ngày công bố, số ngày kiểm tra tại đơn vị → dựng cuộc và xem trước các mốc. Hàm thuần.
import type { CuocKiemTra, Id, LoaiCuoc, NgayGio, NgayISO } from '../kieu';
import { congNLV, dinhDangNgay, laNgayISO, type Lich } from '../lich';
import { taoCuocRong } from './khoiTao';
import { tinhMoc } from './tinhMoc';
import { kiemTraMST } from './nhapCuoc';
import type { VaQuyTac } from '../quyTac';

export type LoaiKeHoachGon = 'KH' | 'CD' | 'DOT_XUAT';
export const TEN_LOAI_GON: Record<LoaiKeHoachGon, string> = { KH: 'Kế hoạch năm', CD: 'Chuyên đề', DOT_XUAT: 'Đột xuất' };
const LOAI_CUOC_GON: Record<LoaiKeHoachGon, LoaiCuoc> = { KH: 'KH', CD: 'CD', DOT_XUAT: 'CĐ' };

export interface NhapCongBo {
  mst: string;
  tenNNT: string;
  ngayQD: NgayISO | '';
  ngayCongBo: NgayISO | '';
  soNgayTaiDN: number | '';
  loai: LoaiKeHoachGon;
  soQD: string;
  coGDLK: boolean;
  truongDoan: string;
  /** Tổ chức hoặc hộ, cá nhân kinh doanh (HKD: thời hạn kiểm tra 20 ngày, không có mức 40 ngày) */
  doiTuong: 'TO_CHUC' | 'HKD';
  /** Kiểm tra bằng phương thức điện tử (Điều 32): ngày bắt đầu = ngày ghi trên biên bản xác nhận 01/QTKT-MC */
  dienTu: boolean;
}

export function nhapCongBoRong(truongDoan = ''): NhapCongBo {
  return { mst: '', tenNNT: '', ngayQD: '', ngayCongBo: '', soNgayTaiDN: '', loai: 'KH', soQD: '', coGDLK: false, truongDoan, doiTuong: 'TO_CHUC', dienTu: false };
}

export interface XemTruocCongBo {
  loi: string[];
  canhBao: string[];
  /** Ngày kết thúc dự kiến (ngày thứ N tại đơn vị) */
  ketThucDuKien?: NgayISO;
  /** Hạn luật định kết thúc tại đơn vị (E) */
  hanLuatDinh?: NgayISO;
  hanBienBan?: NgayISO;
  hanBaoCao?: NgayISO;
  hanBanHanh?: NgayISO;
  /** Căn cứ và công thức của từng hạn, hiển thị cạnh ngày để người dùng đối chiếu */
  canCu?: { ketThuc: string; bienBan: string; baoCao: string; banHanh: string; luatDinh: string };
}

/** Dựng cuộc từ form (tạo mới hoặc cập nhật cuộc đang nằm trong kế hoạch). */
export function dungCuocCongBo(n: NhapCongBo, cu: CuocKiemTra | undefined, moi: { id: Id; ma: string; taoLuc: NgayGio }): CuocKiemTra {
  const goc = cu ?? taoCuocRong({ id: moi.id, ma: moi.ma, taoLuc: moi.taoLuc });
  const c: CuocKiemTra = {
    ...goc,
    buoc: { ...goc.buoc },
    mst: kiemTraMST(n.mst).mst || n.mst.trim(),
    tenNNT: n.tenNNT.trim(),
    loai: LOAI_CUOC_GON[n.loai],
    coGDLK: n.doiTuong === 'HKD' ? false : n.coGDLK,
    doiTuong: n.doiTuong,
    kiemTraDienTu: n.dienTu,
    truongDoan: n.truongDoan.trim() || goc.truongDoan,
    soQD: n.soQD.trim() || undefined,
    soNgayTaiDN: typeof n.soNgayTaiDN === 'number' ? n.soNgayTaiDN : undefined,
    gon: true,
    suaLuc: moi.taoLuc,
  };
  if (n.ngayQD) c.buoc.P5 = { ...(c.buoc.P5 ?? {}), xong: true, ngay: n.ngayQD, soVB: n.soQD.trim() || undefined };
  if (n.ngayCongBo) c.buoc.Q5 = { ...(c.buoc.Q5 ?? {}), xong: true, ngay: n.ngayCongBo };
  return c;
}

/** Kiểm tra form và tính trước các mốc chính để người dùng xem. */
export function xemTruocCongBo(n: NhapCongBo, lich: Lich, homNay: NgayISO, va?: VaQuyTac): XemTruocCongBo {
  const loi: string[] = [];
  const canhBao: string[] = [];
  const mst = kiemTraMST(n.mst);
  if (!mst.hopLe) loi.push(mst.loi ?? 'Mã số thuế không hợp lệ.');
  if (!n.tenNNT.trim()) loi.push('Nhập tên doanh nghiệp.');
  if (!n.ngayQD || !laNgayISO(n.ngayQD)) loi.push('Nhập ngày ban hành quyết định kiểm tra.');
  if (!n.ngayCongBo || !laNgayISO(n.ngayCongBo)) loi.push('Nhập ngày công bố quyết định.');
  if (!(typeof n.soNgayTaiDN === 'number' && Number.isInteger(n.soNgayTaiDN) && n.soNgayTaiDN >= 1)) loi.push('Nhập số ngày kiểm tra tại đơn vị (số nguyên từ 1).');
  else if (n.soNgayTaiDN > 90) loi.push('Số ngày kiểm tra tại đơn vị quá lớn (tối đa 90).');
  if (n.ngayQD && n.ngayCongBo && laNgayISO(n.ngayQD) && laNgayISO(n.ngayCongBo)) {
    if (n.ngayCongBo < n.ngayQD) loi.push('Ngày công bố không thể trước ngày ban hành quyết định.');
    else if (n.ngayCongBo > congNLV(lich, n.ngayQD, 10)) canhBao.push(`Công bố sau hạn 10 ngày làm việc kể từ ngày ban hành QĐ (hạn ${dinhDangNgay(congNLV(lich, n.ngayQD, 10))}) – hệ thống iTNK yêu cầu ghi lý do giải trình.`);
  }
  if (loi.length) return { loi, canhBao };

  const tam = dungCuocCongBo(n, undefined, { id: 'xem-truoc', ma: 'XEM', taoLuc: `${homNay}T00:00` });
  const kq = tinhMoc(tam, { lich, homNay, va });
  const h = (ma: string) => kq.danhSach.find((m) => m.ma === ma)?.hanPhapLy;
  const ketThuc = kq.moc.K?.ngay;
  const luat = kq.moc.E?.ngay;
  if (luat && ketThuc && ketThuc === luat) {
    const n2 = tam.soNgayTaiDN ?? 0;
    canhBao.push(`Số ngày dự kiến (${n2}) đã chạm hạn luật định kết thúc tại đơn vị (${dinhDangNgay(luat)}) – app lấy hạn luật định làm ngày kết thúc dự kiến. Cần gia hạn nếu kiểm tra lâu hơn.`);
  }
  const qd = (ma: string) => {
    const m = kq.danhSach.find((x) => x.ma === ma);
    return m ? `${m.thoiHanChu ?? ''} – ${m.canCu}` : '';
  };
  return {
    loi,
    canhBao,
    ketThucDuKien: ketThuc,
    hanLuatDinh: luat,
    hanBienBan: h('B1'),
    hanBaoCao: h('B4'),
    hanBanHanh: h('X'),
    canCu: {
      ketThuc: `ngày làm việc thứ ${tam.soNgayTaiDN} kể từ ngày công bố (số ngày bạn nhập)`,
      bienBan: qd('B1'),
      baoCao: qd('B4'),
      banHanh: qd('X'),
      luatDinh: qd('T1'),
    },
  };
}
