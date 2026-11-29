// Đồng bộ lịch nhắc lên Google Lịch của người dùng: dựng sự kiện, mã sự kiện ổn định, so sánh để thêm/cập nhật/xóa. Hàm thuần.
// Mỗi nhắc của app = một sự kiện ngắn tại đúng giờ nhắc, có nhắc của Google Lịch ngay lúc đó (thông báo điện thoại + email).
import type { NgayGio } from '../kieu';
import { congPhutNgayGio } from '../lich';
import type { MucDoNhac, Nhac } from './sinhNhac';

export const MUC_DO_GUI_GOOGLE: ReadonlySet<MucDoNhac> = new Set(['CANH_BAO', 'KHAN', 'BAO_THUC', 'QUA_HAN']);
export const MUI_GIO = 'Asia/Ho_Chi_Minh';
export const THUOC_TINH_RIENG = 'tlkt';

export interface SuKienGoogle {
  id: string;
  summary: string;
  description: string;
  start: { dateTime: string; timeZone: string };
  end: { dateTime: string; timeZone: string };
  colorId: string;
  transparency: 'transparent';
  reminders: { useDefault: false; overrides: { method: 'popup' | 'email'; minutes: number }[] };
  extendedProperties: { private: Record<string, string> };
}

/** Băm FNV-1a 32 bit, hai vòng với hạt khác nhau → 16 ký tự hex (đủ để mã sự kiện không trùng trong thực tế). */
function bam(s: string): string {
  const vong = (hat: number) => {
    let h = hat >>> 0;
    for (let i = 0; i < s.length; i++) {
      h ^= s.charCodeAt(i);
      h = Math.imul(h, 16777619) >>> 0;
    }
    return h.toString(16).padStart(8, '0');
  };
  return vong(2166136261) + vong(0x9747b28c);
}

/** Mã sự kiện Google: chỉ gồm a–v, 0–9 (base32hex), 5–1024 ký tự. Ổn định theo khóa nhắc → đồng bộ lại không nhân đôi. */
export function maSuKienGoogle(khoa: string): string {
  return `tlkt${bam(khoa)}`;
}

const MAU: Record<MucDoNhac, string> = { QUA_HAN: '11', BAO_THUC: '11', KHAN: '6', CANH_BAO: '5', THONG_TIN: '2' };

export function suKienTuNhac(n: Nhac, duongDanApp = ''): SuKienGoogle {
  const batDau: NgayGio = n.luc;
  const ketThuc = congPhutNgayGio(batDau, 15);
  const lienKet = duongDanApp ? `\nMở app: ${duongDanApp}${n.lienKet}` : '';
  return {
    id: maSuKienGoogle(n.khoa),
    summary: n.tieuDe.length > 200 ? n.tieuDe.slice(0, 199) + '…' : n.tieuDe,
    description: `${n.noiDung}${lienKet}`,
    start: { dateTime: `${batDau}:00`, timeZone: MUI_GIO },
    end: { dateTime: `${ketThuc}:00`, timeZone: MUI_GIO },
    colorId: MAU[n.mucDo],
    transparency: 'transparent',
    reminders: { useDefault: false, overrides: [{ method: 'popup', minutes: 0 }, { method: 'email', minutes: 0 }] },
    extendedProperties: { private: { [THUOC_TINH_RIENG]: '1', khoa: n.khoa } },
  };
}

/** Chọn các nhắc cần gửi lên Google: từ giờ đến hết `soNgay` ngày, bỏ nhắc thông tin thuần túy, bỏ nhắc đã qua. */
export function chonNhacGuiGoogle(ds: Nhac[], bayGio: NgayGio, duongDanApp = ''): SuKienGoogle[] {
  return ds.filter((n) => MUC_DO_GUI_GOOGLE.has(n.mucDo) && n.luc > bayGio).map((n) => suKienTuNhac(n, duongDanApp));
}

export interface KeHoachDongBo {
  them: SuKienGoogle[];
  capNhat: SuKienGoogle[];
  xoa: string[];
  giuNguyen: number;
}

function khac(a: SuKienGoogle, b: SuKienGoogle): boolean {
  return a.summary !== b.summary || a.description !== b.description || a.start.dateTime !== b.start.dateTime || a.colorId !== b.colorId;
}

/** `hienCo`: các sự kiện app đã tạo trước đó trên Google (đọc lại từ lịch). */
export function lapKeHoachDongBo(mongMuon: SuKienGoogle[], hienCo: SuKienGoogle[]): KeHoachDongBo {
  const co = new Map(hienCo.map((e) => [e.id, e]));
  const muon = new Map(mongMuon.map((e) => [e.id, e]));
  const kq: KeHoachDongBo = { them: [], capNhat: [], xoa: [], giuNguyen: 0 };
  for (const e of mongMuon) {
    const cu = co.get(e.id);
    if (!cu) kq.them.push(e);
    else if (khac(cu, e)) kq.capNhat.push(e);
    else kq.giuNguyen++;
  }
  for (const e of hienCo) if (!muon.has(e.id)) kq.xoa.push(e.id);
  return kq;
}
