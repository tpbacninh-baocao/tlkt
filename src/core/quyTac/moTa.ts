// Mô tả quy định thời hạn bằng tiếng Việt từ đặc tả `han` trong rules/*.json – để ghi chú ngay cạnh từng mốc,
// ví dụ “5 ngày làm việc kể từ ngày kết thúc kiểm tra tại đơn vị”. Luôn phản ánh số đang dùng (kể cả khi người dùng đã sửa tham số).
import type { BoQuyTac, BuocQuyTac, CheDoX, HanDacTa } from '../kieu';
import { laCheDoX } from './nap';

export const TEN_MOC: Record<string, string> = {
  D0: 'ngày ban hành quyết định kiểm tra',
  C: 'ngày công bố quyết định kiểm tra',
  E: 'hạn kết thúc kiểm tra tại đơn vị theo luật',
  K: 'ngày kết thúc kiểm tra tại đơn vị',
  B: 'ngày ký biên bản kiểm tra',
  HAN_B1: 'hạn ký biên bản kiểm tra',
  R: 'ngày báo cáo kết quả kiểm tra',
  X: 'ngày ban hành kết luận/quyết định xử lý',
  NGAY_GIAO_QD: 'ngày giao quyết định/kết luận cho doanh nghiệp',
  NGAY_PHAT_HIEN: 'ngày phát hiện dấu hiệu tội phạm',
  P1: 'ngày nhận phân công làm trưởng đoàn',
  ngayPheDuyet: 'ngày phê duyệt',
  ngayTongKet: 'ngày tổng kết',
};

const TEN_DON_VI: Record<string, string> = { NLV: 'ngày làm việc', N: 'ngày', THANG: 'tháng', GIO_LV: 'giờ làm việc' };

const tenMoc = (m?: string) => (m ? (TEN_MOC[m] ?? m) : '');

/** Mô tả một đặc tả hạn. Trả về undefined nếu bước không có hạn. */
export function moTaHan(h: HanDacTa | null | undefined, bo: BoQuyTac): string | undefined {
  if (!h) return undefined;
  if (h.truoc) return `trước ${tenMoc(h.truoc)}${h.macDinhNeuChuaCoK ? ` (chưa kết thúc thì lấy ${tenMoc(h.macDinhNeuChuaCoK)})` : ''}`;
  if (h.theoCheDo) {
    const ds = Object.entries(bo.cheDoX).filter((e): e is [string, CheDoX] => laCheDoX(e[1]));
    const ngan = (c: CheDoX) => moTaHan(c.han, bo) ?? '';
    const nhan: Record<string, string> = { X1: 'quyết định xử phạt – không giải trình', X2: 'quyết định xử phạt – có giải trình hoặc cần xác minh', X3: 'quyết định xử phạt – tình tiết đặc biệt nghiêm trọng/phức tạp', X4: 'kết luận kiểm tra – không truy thu, không xử phạt' };
    return ds.map(([k, c]) => `${nhan[k] ?? c.ten}: ${ngan(c)}`).join('; ');
  }
  const so = h.thamSo ? bo.thamSo[h.thamSo] : h.so;
  if (so === undefined) return undefined;
  const dv = TEN_DON_VI[h.donVi ?? 'NLV'] ?? '';
  const gdlk = h.soNeuGDLK !== undefined ? ` (${h.soNeuGDLK} ${dv} nếu có giao dịch liên kết)` : '';
  if (so === 0 && h.huong !== '-') return `chậm nhất vào ${tenMoc(h.tu)}`;
  const huong = h.huong === '-' ? 'trước' : 'kể từ';
  let s = `${so} ${dv}${gdlk} ${huong} ${tenMoc(h.tu)}`.trim();
  if (h.vaTruoc) s += `, và trước ${tenMoc(h.vaTruoc)}`;
  if (h.congTamDung) s += '; không tính thời gian tạm dừng';
  if (h.giaHan) s += `; có thể gia hạn ${h.giaHan.soLan} lần, không quá ${h.giaHan.toiDa} ${TEN_DON_VI[h.giaHan.donVi] ?? ''}${h.giaHan.toiDaGDLK ? ` (${h.giaHan.toiDaGDLK} nếu có giao dịch liên kết)` : ''}`;
  return s;
}

/** Quy định đầy đủ của một bước: thời hạn + ghi chú nghiệp vụ (nếu có trong rules). */
export function quyDinhBuoc(b: BuocQuyTac, bo: BoQuyTac): string | undefined {
  const han = moTaHan(b.han, bo);
  const dau = b.han?.noiBo && han ? `${han} (hạn nội bộ do đơn vị đặt)` : han;
  const ghi = b.ghiChuQuyDinh;
  if (dau && ghi) return `${dau}. ${ghi}`;
  return dau ?? ghi;
}
