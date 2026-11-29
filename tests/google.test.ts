import { describe, it, expect } from 'vitest';
import { caiDatMacDinh } from '../src/core/caiDat';
import { lichTronTru } from '../src/core/lich';
import { chonNhacGuiGoogle, lapKeHoachDongBo, maSuKienGoogle, sinhLichNhac, suKienTuNhac, type DuLieuNhac, type Nhac } from '../src/core/nhacViec';
import { dongBoLenGoogle, LoiGoogle } from '../src/data/google';
import { dungCuocCongBo, nhapCongBoRong } from '../src/core/vuViec';

const nhac = (khoa: string, luc: string, mucDo: Nhac['mucDo'] = 'KHAN', tieuDe = 'KT …0001 – Nhập nhật ký iTNK'): Nhac => ({ khoa, luc, mucDo, tieuDe, noiDung: 'Hạn chót 12:00.', lienKet: '#cuoc-x' });

describe('Sự kiện Google từ nhắc', () => {
  it('mã sự kiện ổn định, hợp lệ với Google (a–v, 0–9), khác nhau theo khóa', () => {
    const a = maSuKienGoogle('cuoc:c1:NK|16|2026-11-27');
    expect(a).toBe(maSuKienGoogle('cuoc:c1:NK|16|2026-11-27'));
    expect(a).not.toBe(maSuKienGoogle('cuoc:c1:NK|16|2026-11-30'));
    expect(a).toMatch(/^[a-v0-9]{5,1024}$/);
  });
  it('đặt đúng giờ, múi giờ Việt Nam, nhắc popup + email ngay lúc đó, đính khóa để đọc lại', () => {
    const e = suKienTuNhac(nhac('k1', '2026-11-27T16:00'), 'https://x.github.io/tlkt/');
    expect(e.start).toEqual({ dateTime: '2026-11-27T16:00:00', timeZone: 'Asia/Ho_Chi_Minh' });
    expect(e.end.dateTime).toBe('2026-11-27T16:15:00');
    expect(e.reminders).toEqual({ useDefault: false, overrides: [{ method: 'popup', minutes: 0 }, { method: 'email', minutes: 0 }] });
    expect(e.extendedProperties.private).toEqual({ tlkt: '1', khoa: 'k1' });
    expect(e.description).toContain('https://x.github.io/tlkt/#cuoc-x');
    expect(e.transparency).toBe('transparent');
  });
  it('chỉ gửi nhắc đủ quan trọng và còn ở tương lai', () => {
    const ds = [nhac('a', '2026-11-27T16:00', 'THONG_TIN'), nhac('b', '2026-11-27T16:00', 'CANH_BAO'), nhac('c', '2026-11-26T08:00', 'KHAN'), nhac('d', '2026-11-28T11:00', 'BAO_THUC')];
    expect(chonNhacGuiGoogle(ds, '2026-11-27T10:00').map((e) => e.extendedProperties.private.khoa)).toEqual(['b', 'd']);
  });
  it('lịch nhắc thật của một cuộc gọn → sự kiện Google đủ nhật ký 16:00, hạn 12:00 hôm sau', () => {
    const c = dungCuocCongBo({ ...nhapCongBoRong('A'), mst: '0100000001', tenNNT: 'A', ngayQD: '2026-11-23', ngayCongBo: '2026-11-26', soNgayTaiDN: 5 }, undefined, { id: 'c1', ma: 'KT-2026-001', taoLuc: '2026-11-26T09:00' });
    const d: DuLieuNhac = { homNay: '2026-11-27', lich: lichTronTru(), caiDat: { ...caiDatMacDinh(), anDanh: true }, cuoc: [c], viec: [], keHoach: [] };
    const ev = chonNhacGuiGoogle(sinhLichNhac(d, '2026-11-27', '2026-12-04'), '2026-11-27T08:00');
    expect(ev.some((e) => e.start.dateTime === '2026-11-27T16:00:00' && e.summary.includes('nhật ký iTNK'))).toBe(true);
    expect(ev.some((e) => e.start.dateTime === '2026-11-30T11:00:00')).toBe(true); // nhật ký thứ Sáu 27/11 → hạn 12:00 thứ Hai 30/11
    expect(JSON.stringify(ev)).not.toContain('0100000001'); // ẩn danh: không lộ MST
  });
});

describe('Kế hoạch đồng bộ', () => {
  const e = (khoa: string, luc: string) => suKienTuNhac(nhac(khoa, luc));
  it('thêm / giữ nguyên / cập nhật / xóa', () => {
    const hienCo = [e('a', '2026-11-27T16:00'), e('b', '2026-11-27T17:00'), e('c', '2026-11-28T08:00')];
    const mong = [e('a', '2026-11-27T16:00'), e('b', '2026-11-27T18:00'), e('d', '2026-11-29T08:00')];
    const kh = lapKeHoachDongBo(mong, hienCo);
    expect(kh.giuNguyen).toBe(1);
    expect(kh.capNhat.map((x) => x.extendedProperties.private.khoa)).toEqual(['b']);
    expect(kh.them.map((x) => x.extendedProperties.private.khoa)).toEqual(['d']);
    expect(kh.xoa).toEqual([maSuKienGoogle('c')]);
  });
});

// ---- Lịch Google giả ----
function lichGia(batDau: Record<string, any>[] = []) {
  const luu = new Map<string, any>(batDau.map((x) => [x.id, x]));
  const da: string[] = [];
  let coLich = batDau.length > 0;
  const fetchFn = (async (url: string, init: any = {}) => {
    const u = new URL(url);
    const duong = u.pathname.replace('/calendar/v3', '');
    const m = init.method ?? 'GET';
    da.push(`${m} ${duong}`);
    const tra = (st: number, du?: any) => new Response(du === undefined ? null : JSON.stringify(du), { status: st });
    if (init.headers?.Authorization !== 'Bearer tok') return tra(401, {});
    if (m === 'POST' && duong === '/calendars') { coLich = true; return tra(200, { id: 'lich1' }); }
    if (m === 'GET' && duong === '/calendars/lich1') return coLich ? tra(200, { id: 'lich1' }) : tra(404, {});
    if (m === 'GET' && duong === '/calendars/lich1/events') return tra(200, { items: [...luu.values()].filter((x) => x.status !== 'cancelled') });
    if (m === 'POST' && duong === '/calendars/lich1/events') {
      const b = JSON.parse(init.body);
      if (luu.has(b.id)) return tra(409, { error: { message: 'exists' } });
      luu.set(b.id, b); return tra(200, b);
    }
    if (m === 'PUT') { const id = duong.split('/').pop()!; luu.set(id, JSON.parse(init.body)); return tra(200, {}); }
    if (m === 'DELETE') { const id = duong.split('/').pop()!; const x = luu.get(id); if (x) luu.set(id, { ...x, status: 'cancelled' }); return tra(204); }
    return tra(404, {});
  }) as unknown as typeof fetch;
  return { fetchFn, luu, da };
}

describe('dongBoLenGoogle (lịch Google giả)', () => {
  const mong = [suKienTuNhac(nhac('a', '2026-11-27T16:00')), suKienTuNhac(nhac('b', '2026-11-28T08:00'))];
  it('lần đầu: tạo lịch riêng và thêm sự kiện; chạy lại không nhân đôi', async () => {
    const g = lichGia();
    const r1 = await dongBoLenGoogle({ fetchFn: g.fetchFn, token: 'tok', mongMuon: mong, tu: '2026-11-27T00:00', den: '2026-12-10T00:00' });
    expect(r1).toMatchObject({ lichId: 'lich1', them: 2, capNhat: 0, xoa: 0 });
    expect(g.luu.size).toBe(2);
    const r2 = await dongBoLenGoogle({ fetchFn: g.fetchFn, token: 'tok', lichId: 'lich1', mongMuon: mong, tu: '2026-11-27T00:00', den: '2026-12-10T00:00' });
    expect(r2).toMatchObject({ them: 0, capNhat: 0, xoa: 0, giuNguyen: 2 });
    expect(g.luu.size).toBe(2);
  });
  it('việc đã xong → nhắc biến mất khỏi lịch Google; nhắc đổi giờ → cập nhật', async () => {
    const g = lichGia();
    await dongBoLenGoogle({ fetchFn: g.fetchFn, token: 'tok', mongMuon: mong, tu: '2026-11-27T00:00', den: '2026-12-10T00:00' });
    const doi = suKienTuNhac(nhac('a', '2026-11-27T17:00'));
    const r = await dongBoLenGoogle({ fetchFn: g.fetchFn, token: 'tok', lichId: 'lich1', mongMuon: [doi], tu: '2026-11-27T00:00', den: '2026-12-10T00:00' });
    expect(r).toMatchObject({ them: 0, capNhat: 1, xoa: 1 });
    expect(g.luu.get(doi.id).start.dateTime).toBe('2026-11-27T17:00:00');
    expect(g.luu.get(maSuKienGoogle('b')).status).toBe('cancelled');
  });
  it('mã sự kiện từng bị xóa (Google báo trùng 409) → khôi phục chứ không lỗi', async () => {
    const cu = { ...mong[0], status: 'cancelled' };
    const g = lichGia([cu]);
    const r = await dongBoLenGoogle({ fetchFn: g.fetchFn, token: 'tok', lichId: 'lich1', mongMuon: [mong[0]], tu: '2026-11-27T00:00', den: '2026-12-10T00:00' });
    expect(r.them).toBe(1);
    expect(g.luu.get(mong[0].id).status).toBe('confirmed');
  });
  it('lịch cũ không còn (404) → tạo lịch mới', async () => {
    const g = lichGia();
    const r = await dongBoLenGoogle({ fetchFn: g.fetchFn, token: 'tok', lichId: 'lich1', mongMuon: mong, tu: '2026-11-27T00:00', den: '2026-12-10T00:00' });
    expect(r.lichId).toBe('lich1');
    expect(g.da[0]).toBe('GET /calendars/lich1');
    expect(g.da).toContain('POST /calendars');
  });
  it('token hết hạn → báo lỗi rõ ràng', async () => {
    const g = lichGia();
    await expect(dongBoLenGoogle({ fetchFn: g.fetchFn, token: 'sai', mongMuon: mong, tu: 'a', den: 'b' })).rejects.toMatchObject({ ma: 'TOKEN_HET_HAN' });
    await expect(dongBoLenGoogle({ fetchFn: (async () => { throw new Error('x'); }) as unknown as typeof fetch, token: 'tok', mongMuon: mong, tu: 'a', den: 'b' })).rejects.toBeInstanceOf(LoiGoogle);
  });
});
