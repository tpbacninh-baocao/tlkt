// Sổ tay trợ lý: ghi chú nhanh · việc cần làm · thói quen · ngày quan trọng · tập trung.
import { signal } from '@preact/signals';
import { useEffect, useState } from 'preact/hooks';
import type { GhiChu, MauGhiChu, NgayQuanTrong, ThoiQuen } from '../../core/kieu';
import { dinhDangNgayNgan, dinhDangNgayThu, tenThu, thuNgan } from '../../core/lich';
import {
  MAU_GHI_CHU, bayNgayGanNhat, chuConLai, chuoiThoiQuen, datThoiQuen, dinhDangDongHo, giayConLai, laGhiChu, laNgayCuaThoiQuen, laNgayQuanTrong, laThoiQuen,
  locGhiChu, sapXepNgayQuanTrong, tachTieuDe, taoGhiChu, taoNgayQuanTrong, taoThoiQuen, tiLeTuan, tienDoViecCon,
} from '../../core/soTay';
import { BieuTuong } from '../bieuTuong';
import { hienNotification, phatAmBao } from '../boPhatNhac';
import { luuSoTay, xoaSoTay } from '../hanhDong';
import { coHoTroGiongNoi, nghe, type PhienGiongNoi } from '../giongNoi';
import { bayGio, caiDat, dongBang, dsCuoc, dsSoTay, homNay, moBang, toast, xacNhan } from '../store';
import { ChonNgay, TrangThaiRong, Truong } from '../thanhPhan';
import { ManViec } from './viec';

type Tab = 'ghi-chu' | 'viec' | 'thoi-quen' | 'ngay-qt' | 'tap-trung';
const CAC_TAB: { ma: Tab; ten: string }[] = [
  { ma: 'ghi-chu', ten: 'Ghi chú' },
  { ma: 'viec', ten: 'Việc' },
  { ma: 'thoi-quen', ten: 'Thói quen' },
  { ma: 'ngay-qt', ten: 'Ngày quan trọng' },
  { ma: 'tap-trung', ten: 'Tập trung' },
];
const MAU_TEN: Record<MauGhiChu, string> = { vang: 'Vàng', xanh: 'Xanh', hong: 'Hồng', tim: 'Tím', xam: 'Xám' };
const id = () => crypto.randomUUID();

// ======================================================================= GHI CHÚ
function FormGhiChu({ g, idBang }: { g: GhiChu; idBang: string }) {
  const [tieuDe, setTieuDe] = useState(g.tieuDe);
  const [noiDung, setNoiDung] = useState(g.noiDung);
  const [mau, setMau] = useState<MauGhiChu>(g.mau);
  const [muc, setMuc] = useState(g.muc);
  const [mucMoi, setMucMoi] = useState('');
  const [nhacNgay, setNhacNgay] = useState(g.nhacLuc?.slice(0, 10) ?? '');
  const [nhacGio, setNhacGio] = useState(g.nhacLuc?.slice(11, 16) ?? '09:00');
  const [cuocId, setCuocId] = useState(g.cuocId ?? '');
  const themMuc = () => {
    if (!mucMoi.trim()) return;
    setMuc([...muc, { id: id(), chu: mucMoi.trim(), xong: false }]);
    setMucMoi('');
  };
  const luu = async (them: Partial<GhiChu> = {}) => {
    const moi: GhiChu = { ...g, tieuDe: tieuDe.trim(), noiDung, mau, muc, cuocId: cuocId || undefined, nhacLuc: nhacNgay ? `${nhacNgay}T${nhacGio || '09:00'}` : undefined, ...them };
    if (!moi.tieuDe && !moi.noiDung.trim() && moi.muc.length === 0) { dongBang(idBang); return; }
    await luuSoTay(moi);
    dongBang(idBang);
  };
  return (
    <div class={`form-ghi-chu mau-${mau}`}>
      <input class="o-tieu-de" aria-label="Tiêu đề ghi chú" placeholder="Tiêu đề" value={tieuDe} onInput={(e) => setTieuDe((e.target as HTMLInputElement).value)} />
      <textarea aria-label="Nội dung ghi chú" rows={4} placeholder="Nội dung…" value={noiDung} onInput={(e) => setNoiDung((e.target as HTMLTextAreaElement).value)} />
      <ul class="ds-muc">
        {muc.map((m) => (
          <li key={m.id}>
            <input type="checkbox" aria-label={`Xong: ${m.chu}`} checked={m.xong} onChange={() => setMuc(muc.map((x) => (x.id === m.id ? { ...x, xong: !x.xong } : x)))} />
            <span class={m.xong ? 'xong' : ''}>{m.chu}</span>
            <button type="button" class="nut-bieu-tuong" aria-label={`Bỏ mục ${m.chu}`} onClick={() => setMuc(muc.filter((x) => x.id !== m.id))}><BieuTuong ten="xoa" co={18} /></button>
          </li>
        ))}
      </ul>
      <div class="hang-nut">
        <input aria-label="Thêm việc con" placeholder="＋ Thêm mục (danh sách tích)" value={mucMoi} onInput={(e) => setMucMoi((e.target as HTMLInputElement).value)} onKeyDown={(e) => e.key === 'Enter' && (e.preventDefault(), themMuc())} style={{ flex: 1 }} />
        <button type="button" class="nut nut-nho" onClick={themMuc}>Thêm</button>
      </div>
      <div class="chon-mau" role="radiogroup" aria-label="Màu ghi chú">
        {MAU_GHI_CHU.map((m) => (
          <button key={m} type="button" role="radio" aria-checked={mau === m} aria-label={MAU_TEN[m]} class={`cham-mau mau-${m} ${mau === m ? 'chon' : ''}`} onClick={() => setMau(m)} />
        ))}
      </div>
      <div class="hang">
        <ChonNgay id="gc-nhac-ngay" nhan="Nhắc vào ngày" gia={nhacNgay} doi={(v) => setNhacNgay(v ?? '')} canhBaoNghi={false} />
        <Truong nhan="Lúc" id="gc-nhac-gio">
          <input id="gc-nhac-gio" type="time" value={nhacGio} onInput={(e) => setNhacGio((e.target as HTMLInputElement).value)} />
        </Truong>
      </div>
      {nhacNgay && <p class="phu" style={{ margin: '0 0 8px' }}><button type="button" class="nut nut-nho nut-nhe" onClick={() => setNhacNgay('')}>Bỏ nhắc</button></p>}
      <Truong nhan="Gắn với cuộc kiểm tra (không bắt buộc)" id="gc-cuoc">
        <select id="gc-cuoc" value={cuocId} onChange={(e) => setCuocId((e.target as HTMLSelectElement).value)}>
          <option value="">(Không)</option>
          {dsCuoc.value.filter((c) => !c.xoaLuc).map((c) => <option key={c.id} value={c.id}>{c.ma} – {caiDat.value.anDanh ? `…${c.mst.slice(-4)}` : c.tenNNT}</option>)}
        </select>
      </Truong>
      <div class="hang-nut phai">
        <button type="button" class="nut nut-nguy-hiem" onClick={async () => {
          if (!(await xacNhan({ tieuDe: 'Xóa ghi chú?', moTa: 'Ghi chú sẽ bị xóa hẳn.', nutChinh: 'Xóa', nguyHiem: true }))) return;
          await xoaSoTay(g.id); dongBang(idBang); toast('Đã xóa ghi chú');
        }}>Xóa</button>
        <button type="button" class="nut" onClick={() => void luu({ luuTru: !g.luuTru })}>{g.luuTru ? 'Bỏ lưu trữ' : 'Lưu trữ'}</button>
        <button type="button" class="nut" onClick={() => void luu({ ghim: !g.ghim })}>{g.ghim ? 'Bỏ ghim' : 'Ghim'}</button>
        <button type="button" class="nut nut-chinh" onClick={() => void luu()}>Lưu</button>
      </div>
    </div>
  );
}

function moGhiChu(g: GhiChu): void {
  const idBang = `gc-${g.id}`;
  moBang({ id: idBang, tieuDe: 'Ghi chú', noiDung: () => <FormGhiChu g={g} idBang={idBang} /> });
}

function OGhiNhanh() {
  const [chu, setChu] = useState('');
  const [nghe_, setNghe] = useState<PhienGiongNoi | null>(null);
  const them = async () => {
    if (!chu.trim()) return;
    const { tieuDe, noiDung } = tachTieuDe(chu);
    await luuSoTay(taoGhiChu({ id: id(), bayGio: bayGio.value, tieuDe, noiDung }));
    setChu('');
    toast('Đã lưu ghi chú');
  };
  const bamMic = () => {
    if (nghe_) { nghe_.dung(); setNghe(null); return; }
    const p = nghe((c) => setChu(c), () => setNghe(null));
    setNghe(p);
  };
  return (
    <div class="o-ghi-nhanh">
      <input aria-label="Ghi nhanh" placeholder="Ghi nhanh điều cần nhớ…" value={chu} onInput={(e) => setChu((e.target as HTMLInputElement).value)} onKeyDown={(e) => e.key === 'Enter' && void them()} />
      {coHoTroGiongNoi() && <button type="button" class={`nut-bieu-tuong ${nghe_ ? 'dang-nghe' : ''}`} aria-label={nghe_ ? 'Dừng nghe' : 'Nói để ghi'} onClick={bamMic}><BieuTuong ten="micro" /></button>}
      <button type="button" class="nut nut-chinh" onClick={() => void them()} disabled={!chu.trim()}>Lưu</button>
    </div>
  );
}

const tuKhoaTim = signal('');
const xemLuuTru = signal(false);

function TabGhiChu() {
  const ds = dsSoTay.value.filter(laGhiChu);
  const hien = locGhiChu(ds, tuKhoaTim.value, xemLuuTru.value);
  const soLuuTru = ds.filter((g) => g.luuTru).length;
  return (
    <div>
      <OGhiNhanh />
      <div class="thanh-loc">
        <input type="search" aria-label="Tìm ghi chú" placeholder="Tìm ghi chú…" value={tuKhoaTim.value} onInput={(e) => (tuKhoaTim.value = (e.target as HTMLInputElement).value)} />
        <button type="button" class="nut nut-nho" onClick={() => moGhiChu(taoGhiChu({ id: id(), bayGio: bayGio.value }))}>＋ Ghi chú chi tiết</button>
        {soLuuTru > 0 && <button type="button" class="nut nut-nho nut-nhe" aria-pressed={xemLuuTru.value} onClick={() => (xemLuuTru.value = !xemLuuTru.value)}>{xemLuuTru.value ? 'Xem ghi chú đang dùng' : `Lưu trữ (${soLuuTru})`}</button>}
      </div>
      {hien.length === 0 ? (
        <TrangThaiRong tieuDe={tuKhoaTim.value ? 'Không tìm thấy' : 'Chưa có ghi chú'} moTa={tuKhoaTim.value ? 'Thử từ khóa khác (không cần gõ dấu).' : 'Gõ vào ô trên để ghi nhanh. Có thể đặt giờ nhắc, đổi màu, thêm danh sách tích.'} />
      ) : (
        <div class="luoi-ghi-chu">
          {hien.map((g) => {
            const td = tienDoViecCon(g);
            return (
              <button key={g.id} type="button" class={`ghi-chu mau-${g.mau}`} onClick={() => moGhiChu(g)} aria-label={`Mở ghi chú: ${g.tieuDe || g.noiDung.slice(0, 30)}`}>
                {g.ghim && <span class="ghim" aria-label="Đã ghim"><BieuTuong ten="ghim" co={16} /></span>}
                {g.tieuDe && <b>{g.tieuDe}</b>}
                {g.noiDung && <span class="nd">{g.noiDung.length > 140 ? g.noiDung.slice(0, 140) + '…' : g.noiDung}</span>}
                {td.tong > 0 && <span class="tien-do-muc"><BieuTuong ten="tich" co={14} /> {td.xong}/{td.tong}</span>}
                {g.nhacLuc && <span class="nhac-gc"><BieuTuong ten="chuong" co={14} /> {dinhDangNgayNgan(g.nhacLuc.slice(0, 10))} {g.nhacLuc.slice(11, 16)}</span>}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}

// ======================================================================= THÓI QUEN
const BIEU_TUONG_TQ = ['💧', '🚶', '🏃', '📖', '🧘', '💊', '😴', '🥗', '✍️', '🧹', '📞', '🎯'];
const THU = [[1, 'T2'], [2, 'T3'], [3, 'T4'], [4, 'T5'], [5, 'T6'], [6, 'T7'], [7, 'CN']] as const;

function FormThoiQuen({ t, idBang }: { t: ThoiQuen; idBang: string }) {
  const [ten, setTen] = useState(t.ten);
  const [bt, setBt] = useState(t.bieuTuong);
  const [gio, setGio] = useState(t.gioNhac ?? '');
  const [thu, setThu] = useState<number[]>(t.thu);
  const moi = !dsSoTay.value.some((m) => m.id === t.id);
  const luu = async () => {
    if (!ten.trim()) return;
    await luuSoTay({ ...t, ten: ten.trim(), bieuTuong: bt, gioNhac: gio || undefined, thu });
    dongBang(idBang);
    toast(moi ? 'Đã thêm thói quen' : 'Đã lưu');
  };
  return (
    <div>
      <Truong nhan="Tên thói quen" id="tq-ten" batBuoc><input id="tq-ten" value={ten} placeholder="Ví dụ: Uống đủ 2 lít nước" onInput={(e) => setTen((e.target as HTMLInputElement).value)} /></Truong>
      <div class="truong"><span class="nhan-truong">Biểu tượng</span>
        <div class="hang-nut" role="radiogroup" aria-label="Biểu tượng">
          {BIEU_TUONG_TQ.map((b) => <button key={b} type="button" role="radio" aria-checked={bt === b} class={`nut-cam ${bt === b ? 'chon' : ''}`} onClick={() => setBt(b)}>{b}</button>)}
        </div>
      </div>
      <div class="truong"><span class="nhan-truong">Làm vào các ngày</span>
        <div class="hang-nut" role="group" aria-label="Các thứ trong tuần">
          {THU.map(([so, nhan]) => <button key={so} type="button" aria-pressed={thu.length === 0 || thu.includes(so)} class={`chip-thu ${thu.length === 0 || thu.includes(so) ? 'chon' : ''}`} onClick={() => {
            const dang = thu.length === 0 ? [1, 2, 3, 4, 5, 6, 7] : thu;
            const kq = dang.includes(so) ? dang.filter((x) => x !== so) : [...dang, so];
            setThu(kq.length === 7 || kq.length === 0 ? [] : kq.sort());
          }}>{nhan}</button>)}
        </div>
        <span class="goi-y">Mặc định: mỗi ngày.</span>
      </div>
      <Truong nhan="Giờ nhắc mỗi ngày (không bắt buộc)" id="tq-gio"><input id="tq-gio" type="time" value={gio} onInput={(e) => setGio((e.target as HTMLInputElement).value)} /></Truong>
      <div class="hang-nut phai">
        {!moi && <button type="button" class="nut nut-nguy-hiem" onClick={async () => {
          if (!(await xacNhan({ tieuDe: `Xóa “${t.ten}”?`, moTa: 'Mất cả lịch sử chuỗi ngày.', nutChinh: 'Xóa', nguyHiem: true }))) return;
          await xoaSoTay(t.id); dongBang(idBang);
        }}>Xóa</button>}
        <button type="button" class="nut" onClick={() => dongBang(idBang)}>Hủy</button>
        <button type="button" class="nut nut-chinh" disabled={!ten.trim()} onClick={() => void luu()}>Lưu</button>
      </div>
    </div>
  );
}

function moThoiQuen(t: ThoiQuen): void {
  const idBang = `tq-${t.id}`;
  moBang({ id: idBang, tieuDe: dsSoTay.value.some((m) => m.id === t.id) ? 'Sửa thói quen' : 'Thêm thói quen', noiDung: () => <FormThoiQuen t={t} idBang={idBang} /> });
}

function TheThoiQuen({ t }: { t: ThoiQuen }) {
  const hn = homNay.value;
  const phaiLamHomNay = laNgayCuaThoiQuen(t, hn);
  const daLam = t.ngayLam.includes(hn);
  const chuoi = chuoiThoiQuen(t, hn);
  const tl = tiLeTuan(t, hn);
  const [vua, setVua] = useState(false);
  const bam = async () => {
    await luuSoTay(datThoiQuen(t, hn, !daLam, bayGio.value));
    if (!daLam) { setVua(true); setTimeout(() => setVua(false), 700); try { navigator.vibrate?.(30); } catch { /* bỏ qua */ } }
  };
  return (
    <article class={`the-tq ${daLam ? 'da-lam' : ''}`}>
      <button type="button" class={`nut-tich ${daLam ? 'xong' : ''} ${vua ? 'bung' : ''}`} aria-pressed={daLam} aria-label={`${daLam ? 'Bỏ đánh dấu' : 'Đánh dấu đã làm'}: ${t.ten}`} disabled={!phaiLamHomNay} onClick={() => void bam()}>
        {daLam ? <BieuTuong ten="tich" co={30} dam={3} /> : <span class="bt-tq" aria-hidden="true">{t.bieuTuong}</span>}
      </button>
      <div class="than-tq">
        <b>{t.ten}</b>
        <span class="phu">{phaiLamHomNay ? (daLam ? 'Hôm nay đã xong' : 'Hôm nay chưa làm') : 'Hôm nay nghỉ'}{t.gioNhac ? ` · nhắc ${t.gioNhac}` : ''} · {tl.lam}/{tl.can} ngày gần đây</span>
      </div>
      <div class="chuoi-ngay" title="Chuỗi ngày liên tiếp"><BieuTuong ten="ngon" co={20} /><b>{chuoi}</b><span class="phu">ngày</span></div>
      <button type="button" class="nut-bieu-tuong" aria-label={`Sửa ${t.ten}`} onClick={() => moThoiQuen(t)}><BieuTuong ten="sua" co={18} /></button>
      <div class="bay-ngay" aria-label={`7 ngày gần nhất: làm ${tl.lam}/${tl.can}`}>
        {bayNgayGanNhat(t, hn).map((o) => (
            <span key={o.ngay} class={`o-ngay tt-${o.tt.toLowerCase()}`} title={dinhDangNgayThu(o.ngay)}>{thuNgan(o.ngay)}</span>
          ))}
      </div>
    </article>
  );
}

function TabThoiQuen() {
  const ds = dsSoTay.value.filter(laThoiQuen).filter((t) => !t.luuTru);
  const hn = homNay.value;
  const phai = ds.filter((t) => laNgayCuaThoiQuen(t, hn));
  const xong = phai.filter((t) => t.ngayLam.includes(hn)).length;
  return (
    <div>
      <div class="hang-nut" style={{ marginBottom: 12, justifyContent: 'space-between' }}>
        <span class="dam">{phai.length ? `Hôm nay: ${xong}/${phai.length} thói quen` : 'Thói quen hằng ngày'}</span>
        <button type="button" class="nut nut-chinh nut-nho" onClick={() => moThoiQuen(taoThoiQuen({ id: id(), bayGio: bayGio.value, ten: '' }))}>＋ Thêm thói quen</button>
      </div>
      {ds.length === 0 ? (
        <TrangThaiRong tieuDe="Chưa có thói quen nào" moTa="Thêm vài việc nhỏ làm mỗi ngày (uống nước, đi bộ, đọc sách…). App đếm chuỗi ngày liên tiếp và nhắc đúng giờ bạn chọn.">
          {['💧 Uống đủ nước', '🚶 Đi bộ 30 phút', '📖 Đọc sách 15 phút'].map((m) => (
            <button key={m} type="button" class="nut" onClick={() => void luuSoTay(taoThoiQuen({ id: id(), bayGio: bayGio.value, ten: m.slice(3), bieuTuong: m.slice(0, 2) }))}>{m}</button>
          ))}
        </TrangThaiRong>
      ) : ds.map((t) => <TheThoiQuen key={t.id} t={t} />)}
    </div>
  );
}

// ======================================================================= NGÀY QUAN TRỌNG
const BIEU_TUONG_NQT = ['⭐', '🎂', '💍', '🎓', '✈️', '🏥', '📝', '🎉'];
function FormNgayQT({ n, idBang }: { n: NgayQuanTrong; idBang: string }) {
  const [ten, setTen] = useState(n.ten);
  const [ngay, setNgay] = useState(n.ngay);
  const [bt, setBt] = useState(n.bieuTuong);
  const [lap, setLap] = useState(n.lapNam);
  const [truoc, setTruoc] = useState<number[]>(n.nhacTruoc);
  const moi = !dsSoTay.value.some((m) => m.id === n.id);
  const loi = !ten.trim() ? 'Nhập tên.' : !ngay ? 'Chọn ngày.' : '';
  return (
    <div>
      <Truong nhan="Tên sự kiện" id="nq-ten" batBuoc><input id="nq-ten" value={ten} placeholder="Ví dụ: Sinh nhật con, Hạn đóng học phí" onInput={(e) => setTen((e.target as HTMLInputElement).value)} /></Truong>
      <ChonNgay id="nq-ngay" nhan="Ngày" gia={ngay} doi={(v) => setNgay(v ?? '')} canhBaoNghi={false} />
      <div class="truong"><span class="nhan-truong">Biểu tượng</span>
        <div class="hang-nut" role="radiogroup" aria-label="Biểu tượng">{BIEU_TUONG_NQT.map((b) => <button key={b} type="button" role="radio" aria-checked={bt === b} class={`nut-cam ${bt === b ? 'chon' : ''}`} onClick={() => setBt(b)}>{b}</button>)}</div>
      </div>
      <label class="o-tich"><input type="checkbox" checked={lap} onChange={(e) => setLap((e.target as HTMLInputElement).checked)} /><span>Lặp lại hằng năm (sinh nhật, kỷ niệm)</span></label>
      <div class="truong"><span class="nhan-truong">Nhắc trước (lúc 08:00)</span>
        <div class="hang-nut" role="group" aria-label="Nhắc trước">{[[30, '30 ngày'], [7, '7 ngày'], [3, '3 ngày'], [1, '1 ngày'], [0, 'Đúng ngày']].map(([so, nhan]) => (
          <button key={so} type="button" aria-pressed={truoc.includes(so as number)} class={`chip-thu ${truoc.includes(so as number) ? 'chon' : ''}`} onClick={() => setTruoc(truoc.includes(so as number) ? truoc.filter((x) => x !== so) : [...truoc, so as number])}>{nhan}</button>
        ))}</div>
      </div>
      {loi && <p class="loi-truong">{loi}</p>}
      <div class="hang-nut phai">
        {!moi && <button type="button" class="nut nut-nguy-hiem" onClick={async () => { if (!(await xacNhan({ tieuDe: `Xóa “${n.ten}”?`, moTa: '', nutChinh: 'Xóa', nguyHiem: true }))) return; await xoaSoTay(n.id); dongBang(idBang); }}>Xóa</button>}
        <button type="button" class="nut" onClick={() => dongBang(idBang)}>Hủy</button>
        <button type="button" class="nut nut-chinh" disabled={!!loi} onClick={async () => { await luuSoTay({ ...n, ten: ten.trim(), ngay, bieuTuong: bt, lapNam: lap, nhacTruoc: truoc.sort((a, b) => b - a) }); dongBang(idBang); toast('Đã lưu'); }}>Lưu</button>
      </div>
    </div>
  );
}
function moNgayQT(n: NgayQuanTrong): void {
  const idBang = `nq-${n.id}`;
  moBang({ id: idBang, tieuDe: dsSoTay.value.some((m) => m.id === n.id) ? 'Sửa ngày quan trọng' : 'Thêm ngày quan trọng', noiDung: () => <FormNgayQT n={n} idBang={idBang} /> });
}

function TabNgayQT() {
  const ds = sapXepNgayQuanTrong(dsSoTay.value.filter(laNgayQuanTrong), homNay.value);
  return (
    <div>
      <div class="hang-nut" style={{ marginBottom: 12, justifyContent: 'flex-end' }}>
        <button type="button" class="nut nut-chinh nut-nho" onClick={() => moNgayQT(taoNgayQuanTrong({ id: id(), bayGio: bayGio.value, ten: '', ngay: homNay.value }))}>＋ Thêm ngày quan trọng</button>
      </div>
      {ds.length === 0 ? <TrangThaiRong tieuDe="Chưa có ngày quan trọng" moTa="Sinh nhật, kỷ niệm, hạn đóng học phí, lịch khám… App đếm ngược và nhắc trước cho bạn." /> : (
        <div class="luoi-nqt">
          {ds.map(({ n, ngay, conLai }) => (
            <button key={n.id} type="button" class={`the-nqt ${conLai < 0 ? 'qua' : conLai <= 3 ? 'gan' : ''}`} onClick={() => moNgayQT(n)} aria-label={`${n.ten}: ${chuConLai(conLai)}. Bấm để sửa.`}>
              <span class="bt-nqt" aria-hidden="true">{n.bieuTuong}</span>
              <span class="so-nqt">{conLai === 0 ? '0' : Math.abs(conLai)}</span>
              <span class="don-vi-nqt">{conLai === 0 ? 'hôm nay' : conLai > 0 ? 'ngày nữa' : 'ngày trước'}</span>
              <b>{n.ten}</b>
              <span class="phu">{dinhDangNgayThu(ngay)}{n.lapNam ? ' · hằng năm' : ''}</span>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

// ======================================================================= TẬP TRUNG (Pomodoro)
interface PhienTT { batDau: number; phut: number; loai: 'LAM' | 'NGHI'; }
const phienTT = signal<PhienTT | null>(null);
let hen: ReturnType<typeof setTimeout> | undefined;

function soPhienHomNay(): number {
  try { return Number(localStorage.getItem(`tlkt.tt.${homNay.value}`) ?? 0); } catch { return 0; }
}
function tangPhien(): void {
  try { localStorage.setItem(`tlkt.tt.${homNay.value}`, String(soPhienHomNay() + 1)); } catch { /* bỏ qua */ }
}

function ketThucPhien(p: PhienTT): void {
  phienTT.value = null;
  if (p.loai === 'LAM') tangPhien();
  const noi = p.loai === 'LAM' ? 'Hết giờ tập trung – nghỉ một chút nhé.' : 'Hết giờ nghỉ – sẵn sàng làm tiếp.';
  toast(noi, 'thongTin');
  hienNotification(p.loai === 'LAM' ? 'Xong một phiên tập trung' : 'Hết giờ nghỉ', noi, 'tlkt-tap-trung', false);
  if (caiDat.value.nhac.amThanh) phatAmBao(2);
  try { if (!navigator.userActivation || navigator.userActivation.hasBeenActive) navigator.vibrate?.([200, 100, 200]); } catch { /* bỏ qua */ }
}

function batDauPhien(phut: number, loai: PhienTT['loai']): void {
  if (hen) clearTimeout(hen);
  const p = { batDau: Date.now(), phut, loai };
  phienTT.value = p;
  hen = setTimeout(() => ketThucPhien(p), phut * 60_000 + 50);
}
function huyPhien(): void {
  if (hen) clearTimeout(hen);
  phienTT.value = null;
}

function TabTapTrung() {
  const [, setNhip] = useState(0);
  useEffect(() => {
    const t = setInterval(() => setNhip((n) => n + 1), 500);
    return () => clearInterval(t);
  }, []);
  const p = phienTT.value;
  const giay = p ? giayConLai(p.batDau, p.phut, Date.now()) : 0;
  const tong = p ? p.phut * 60 : 25 * 60;
  const ti = p ? 1 - giay / tong : 0;
  const r = 90;
  const chu = 2 * Math.PI * r;
  return (
    <div class="tap-trung">
      <div class="dong-ho-tt" role="timer" aria-live="off" aria-label={p ? `Còn ${dinhDangDongHo(giay)}` : 'Chưa bắt đầu'}>
        <svg viewBox="0 0 200 200" aria-hidden="true">
          <circle cx="100" cy="100" r={r} fill="none" stroke="var(--vong-nen)" stroke-width="12" />
          <circle cx="100" cy="100" r={r} fill="none" stroke="var(--vong-mau)" stroke-width="12" stroke-linecap="round" stroke-dasharray={chu} stroke-dashoffset={chu * (1 - ti)} transform="rotate(-90 100 100)" />
        </svg>
        <div class="so-gio">{dinhDangDongHo(p ? giay : 25 * 60)}</div>
        <div class="phu">{p ? (p.loai === 'LAM' ? 'Đang tập trung' : 'Đang nghỉ') : 'Sẵn sàng'}</div>
      </div>
      <div class="hang-nut" style={{ justifyContent: 'center' }}>
        {!p ? (
          <>
            <button type="button" class="nut nut-chinh nut-lon" onClick={() => batDauPhien(25, 'LAM')}><BieuTuong ten="phat" co={20} /> Tập trung 25 phút</button>
            <button type="button" class="nut" onClick={() => batDauPhien(15, 'LAM')}>15 phút</button>
            <button type="button" class="nut" onClick={() => batDauPhien(5, 'NGHI')}>Nghỉ 5 phút</button>
          </>
        ) : (
          <button type="button" class="nut nut-lon" onClick={huyPhien}><BieuTuong ten="dung" co={20} /> Dừng</button>
        )}
      </div>
      <p class="can-giua phu" style={{ marginTop: 12 }}>Hôm nay đã hoàn thành <b>{soPhienHomNay()}</b> phiên tập trung. Giữ màn hình sáng để đồng hồ chạy; hết giờ app rung và báo.</p>
    </div>
  );
}

// ======================================================================= MÀN CHÍNH
export function ManSoTay({ muc }: { muc?: string }) {
  const tab: Tab = (CAC_TAB.find((t) => t.ma === muc)?.ma as Tab | undefined) ?? 'ghi-chu';
  return (
    <div class="so-tay">
      <nav class="tab-vien" role="tablist" aria-label="Sổ tay">
        {CAC_TAB.map((t) => (
          <a key={t.ma} role="tab" href={`#so-tay/${t.ma}`} aria-selected={tab === t.ma}>{t.ten}</a>
        ))}
      </nav>
      {tab === 'ghi-chu' && <TabGhiChu />}
      {tab === 'viec' && <ManViec />}
      {tab === 'thoi-quen' && <TabThoiQuen />}
      {tab === 'ngay-qt' && <TabNgayQT />}
      {tab === 'tap-trung' && <TabTapTrung />}
    </div>
  );
}

void tenThu;
