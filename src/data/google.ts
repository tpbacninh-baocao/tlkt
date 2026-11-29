// Đồng bộ nhắc lên Google Lịch của CHÍNH người dùng (Calendar API qua trình duyệt, đăng nhập bằng Google). Không có máy chủ trung gian.
// Tách `fetchFn` để kiểm thử bằng lịch giả.
import { lapKeHoachDongBo, MUI_GIO, THUOC_TINH_RIENG, type SuKienGoogle } from '../core/nhacViec/googleLich';

const GOC_API = 'https://www.googleapis.com/calendar/v3';
export const PHAM_VI_GOOGLE = 'https://www.googleapis.com/auth/calendar.app.created';
export const TEN_LICH_GOOGLE = 'TLKT – Nhắc việc';

export class LoiGoogle extends Error {
  constructor(
    message: string,
    public readonly ma: 'TOKEN_HET_HAN' | 'KHONG_CO_QUYEN' | 'MANG' | 'KHAC',
  ) {
    super(message);
  }
}

type FetchFn = typeof fetch;

async function goi(fetchFn: FetchFn, token: string, phuongThuc: string, duongDan: string, than?: unknown): Promise<{ trangThai: number; du: any }> {
  let r: Response;
  try {
    r = await fetchFn(`${GOC_API}${duongDan}`, {
      method: phuongThuc,
      headers: { Authorization: `Bearer ${token}`, ...(than ? { 'Content-Type': 'application/json' } : {}) },
      body: than ? JSON.stringify(than) : undefined,
    });
  } catch {
    throw new LoiGoogle('Không kết nối được Google. Kiểm tra mạng rồi thử lại.', 'MANG');
  }
  let du: any = null;
  try {
    du = r.status === 204 ? null : await r.json();
  } catch {
    du = null;
  }
  if (r.status === 401) throw new LoiGoogle('Phiên đăng nhập Google đã hết hạn – bấm đồng bộ lại.', 'TOKEN_HET_HAN');
  if (r.status === 403) throw new LoiGoogle(`Google từ chối quyền truy cập lịch${du?.error?.message ? ': ' + du.error.message : ''}. Kiểm tra đã bật Google Calendar API và thêm email của bạn vào danh sách người dùng thử.`, 'KHONG_CO_QUYEN');
  return { trangThai: r.status, du };
}

function tuGoogle(e: any): SuKienGoogle {
  return {
    id: e.id,
    summary: e.summary ?? '',
    description: e.description ?? '',
    start: { dateTime: String(e.start?.dateTime ?? '').slice(0, 19), timeZone: MUI_GIO },
    end: { dateTime: String(e.end?.dateTime ?? '').slice(0, 19), timeZone: MUI_GIO },
    colorId: e.colorId ?? '',
    transparency: 'transparent',
    reminders: { useDefault: false, overrides: [] },
    extendedProperties: { private: e.extendedProperties?.private ?? {} },
  };
}

async function baoDamCoLich(fetchFn: FetchFn, token: string, lichId?: string): Promise<string> {
  if (lichId) {
    const r = await goi(fetchFn, token, 'GET', `/calendars/${encodeURIComponent(lichId)}`);
    if (r.trangThai === 200) return lichId;
  }
  const t = await goi(fetchFn, token, 'POST', '/calendars', { summary: TEN_LICH_GOOGLE, timeZone: MUI_GIO, description: 'Nhắc việc từ ứng dụng Trợ lý Đoàn kiểm tra' });
  if (t.trangThai >= 300 || !t.du?.id) throw new LoiGoogle('Không tạo được lịch “TLKT – Nhắc việc” trên Google.', 'KHAC');
  return t.du.id as string;
}

async function docSuKienHienCo(fetchFn: FetchFn, token: string, lichId: string, tu: string, den: string): Promise<SuKienGoogle[]> {
  const ra: SuKienGoogle[] = [];
  let trang: string | undefined;
  do {
    const q = new URLSearchParams({ privateExtendedProperty: `${THUOC_TINH_RIENG}=1`, timeMin: `${tu}:00+07:00`, timeMax: `${den}:00+07:00`, singleEvents: 'true', maxResults: '2500', showDeleted: 'false' });
    if (trang) q.set('pageToken', trang);
    const r = await goi(fetchFn, token, 'GET', `/calendars/${encodeURIComponent(lichId)}/events?${q}`);
    if (r.trangThai >= 300) throw new LoiGoogle('Không đọc được lịch trên Google.', 'KHAC');
    for (const e of r.du?.items ?? []) if (e.status !== 'cancelled') ra.push(tuGoogle(e));
    trang = r.du?.nextPageToken;
  } while (trang);
  return ra;
}

async function chayDongThoi<T>(ds: T[], soLuong: number, f: (x: T) => Promise<void>): Promise<void> {
  let i = 0;
  const cong = async () => {
    while (i < ds.length) {
      const x = ds[i++];
      await f(x);
    }
  };
  await Promise.all(Array.from({ length: Math.min(soLuong, ds.length) }, cong));
}

export interface KetQuaDongBo {
  lichId: string;
  them: number;
  capNhat: number;
  xoa: number;
  giuNguyen: number;
}

/**
 * Đồng bộ: tạo (nếu chưa có) lịch riêng “TLKT – Nhắc việc”, so sánh với các sự kiện app đã tạo trong khoảng [tu, den],
 * rồi thêm/cập nhật/xóa cho khớp `mongMuon`. Chạy lại nhiều lần không nhân đôi.
 */
export async function dongBoLenGoogle(p: { fetchFn: FetchFn; token: string; lichId?: string; mongMuon: SuKienGoogle[]; tu: string; den: string }): Promise<KetQuaDongBo> {
  const lichId = await baoDamCoLich(p.fetchFn, p.token, p.lichId);
  const hienCo = await docSuKienHienCo(p.fetchFn, p.token, lichId, p.tu, p.den);
  const kh = lapKeHoachDongBo(p.mongMuon, hienCo);
  const duongLich = `/calendars/${encodeURIComponent(lichId)}/events`;
  await chayDongThoi(kh.them, 5, async (e) => {
    const r = await goi(p.fetchFn, p.token, 'POST', duongLich, e);
    if (r.trangThai === 409) await goi(p.fetchFn, p.token, 'PUT', `${duongLich}/${e.id}`, { ...e, status: 'confirmed' }); // id từng bị xóa → khôi phục
    else if (r.trangThai >= 300) throw new LoiGoogle('Google không nhận một nhắc: ' + (r.du?.error?.message ?? r.trangThai), 'KHAC');
  });
  await chayDongThoi(kh.capNhat, 5, async (e) => {
    const r = await goi(p.fetchFn, p.token, 'PUT', `${duongLich}/${e.id}`, e);
    if (r.trangThai >= 300) throw new LoiGoogle('Google không cập nhật được một nhắc: ' + (r.du?.error?.message ?? r.trangThai), 'KHAC');
  });
  await chayDongThoi(kh.xoa, 5, async (id) => {
    await goi(p.fetchFn, p.token, 'DELETE', `${duongLich}/${id}`);
  });
  return { lichId, them: kh.them.length, capNhat: kh.capNhat.length, xoa: kh.xoa.length, giuNguyen: kh.giuNguyen };
}

// ---------- Đăng nhập Google (Google Identity Services) – chỉ chạy trong trình duyệt ----------
let nap: Promise<void> | null = null;
function napGsi(): Promise<void> {
  nap ??= new Promise((ok, loi) => {
    const s = document.createElement('script');
    s.src = 'https://accounts.google.com/gsi/client';
    s.async = true;
    s.onload = () => ok();
    s.onerror = () => {
      nap = null;
      loi(new LoiGoogle('Không tải được trang đăng nhập Google. Kiểm tra mạng.', 'MANG'));
    };
    document.head.appendChild(s);
  });
  return nap;
}

/** Tải sẵn thư viện đăng nhập Google (gọi khi màn hình mở) để cửa sổ đăng nhập mở được ngay khi bấm nút – trình duyệt iPhone chặn cửa sổ nếu phải chờ tải. */
export function chuanBiGoogle(): void {
  void napGsi().catch(() => undefined);
}

/** Mở cửa sổ đăng nhập/cho phép của Google và trả về mã truy cập (hiệu lực khoảng 1 giờ, chỉ giữ trong bộ nhớ). */
export async function layTokenGoogle(clientId: string): Promise<string> {
  await napGsi();
  const g = (window as unknown as { google?: { accounts: { oauth2: { initTokenClient: (c: unknown) => { requestAccessToken: (o?: unknown) => void } } } } }).google;
  if (!g) throw new LoiGoogle('Không khởi động được đăng nhập Google.', 'KHAC');
  return new Promise<string>((ok, loi) => {
    const kh = g.accounts.oauth2.initTokenClient({
      client_id: clientId,
      scope: PHAM_VI_GOOGLE,
      callback: (r: { access_token?: string; error?: string; error_description?: string }) => {
        if (r.access_token) ok(r.access_token);
        else loi(new LoiGoogle(`Đăng nhập Google không thành công${r.error_description ? ': ' + r.error_description : r.error ? ': ' + r.error : ''}.`, 'KHONG_CO_QUYEN'));
      },
      error_callback: (e: { type?: string }) => loi(new LoiGoogle(e?.type === 'popup_closed' ? 'Bạn đã đóng cửa sổ đăng nhập Google.' : 'Đăng nhập Google không thành công (trình duyệt có thể đang chặn cửa sổ bật lên).', 'KHAC')),
    });
    kh.requestAccessToken({ prompt: '' });
  });
}
