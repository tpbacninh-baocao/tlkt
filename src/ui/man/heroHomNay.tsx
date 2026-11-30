// Phần đầu màn Hôm nay (giao diện gọn): lời chào + vòng tiến độ, 3 ô thống kê, dải tuần, ghi nhanh, thói quen hôm nay.
import { useState } from 'preact/hooks';
import type { NgayISO } from '../../core/kieu';
import { congNgayThuan, dinhDangNgay, dinhDangNgayThu, laNgayLamViec, ngayDauTuan, tachNgay, tenNgayNghi, thuNgan } from '../../core/lich';
import { gomMucTheoNgay, type MucViec, type TongHopHomNay } from '../../core/tomTat';
import { chuoiThoiQuen, laGhiChu, laNgayCuaThoiQuen, laNgayQuanTrong, laThoiQuen, demNguocNgay, datThoiQuen, tachTieuDe, taoGhiChu } from '../../core/soTay';
import { BieuTuong, VongTienDo } from '../bieuTuong';
import { luuSoTay } from '../hanhDong';
import { menuMuc, xongMuc } from '../muc';
import { bayGio, caiDat, dsSoTay, homNay, lich, toast } from '../store';
import { TheViec } from '../thanhPhan';

function loiChao(gio: number): string {
  if (gio < 11) return 'Chào buổi sáng';
  if (gio < 13) return 'Chào buổi trưa';
  if (gio < 18) return 'Chào buổi chiều';
  return 'Chào buổi tối';
}

export interface DauVao {
  th: TongHopHomNay;
  /** Số đã tính theo giao diện gọn (chỉ mốc của cuộc) */
  quaHan: number;
  homNay: number;
  sapDen: number;
  nhatKyCho: number;
  nhapHeThong: number;
}

export function HeroHomNay({ d }: { d: DauVao }) {
  const gio = Number(bayGio.value.slice(11, 13));
  const ten = caiDat.value.canBo.hoTen.trim();
  const lv = laNgayLamViec(lich.value, homNay.value);
  const kt = d.th.taiDN[0];
  const tqHomNay = dsSoTay.value.filter(laThoiQuen).filter((t) => !t.luuTru && laNgayCuaThoiQuen(t, homNay.value));
  const tqXong = tqHomNay.filter((t) => t.ngayLam.includes(homNay.value)).length;
  const khan = d.quaHan + d.homNay + d.nhatKyCho + d.nhapHeThong;
  const dau = d.th.tatCa[0];

  let vong;
  if (kt?.ngayThu) vong = <VongTienDo ti={kt.ngayThu.n / kt.ngayThu.tong} nhan={`Đang kiểm tra tại đơn vị, ngày ${kt.ngayThu.n} trên ${kt.ngayThu.tong}`}><b>{kt.ngayThu.n}/{kt.ngayThu.tong}</b><small>ngày tại DN</small></VongTienDo>;
  else if (tqHomNay.length) vong = <VongTienDo ti={tqXong / tqHomNay.length} nhan={`Thói quen hôm nay ${tqXong} trên ${tqHomNay.length}`}><b>{tqXong}/{tqHomNay.length}</b><small>thói quen</small></VongTienDo>;
  else vong = <VongTienDo ti={khan === 0 ? 1 : 0.08} nhan={khan === 0 ? 'Không có việc gấp' : `${khan} việc cần làm`}>{khan === 0 ? <BieuTuong ten="tich" co={36} dam={3} /> : <><b>{khan}</b><small>cần làm</small></>}</VongTienDo>;

  const cau = d.quaHan > 0
    ? `Có ${d.quaHan} mốc quá hạn – xử lý trước nhé.`
    : d.nhatKyCho > 0
      ? `Còn ${d.nhatKyCho} nhật ký iTNK chưa nhập.`
      : dau && dau.han
        ? `Việc tiếp theo: ${dau.tieuDe} (hạn ${dinhDangNgay(dau.han).slice(0, 5)})`
        : 'Không có việc gấp. Chúc bạn một ngày nhẹ nhàng!';

  return (
    <section class="hero" aria-label="Tóm tắt hôm nay">
      <div class="hero-hang">
        <div style={{ minWidth: 0 }}>
          <h2>{loiChao(gio)}{ten ? `, ${ten}` : ''}</h2>
          <p class="ngay-chu">{dinhDangNgayThu(homNay.value)}{!lv ? ` · ${tenNgayNghi(lich.value, homNay.value) ?? 'ngày nghỉ'}` : ''}</p>
        </div>
        {vong}
      </div>
      <p class="cau-nhac">{cau}</p>
      {kt && <p class="ngay-chu" style={{ margin: '6px 0 0' }}>Đang kiểm tra tại đơn vị: {d.th.taiDN.map((t) => `${t.nhanCuoc}${t.ngayThu ? ` (ngày ${t.ngayThu.n}/${t.ngayThu.tong})` : ''}`).join(', ')}</p>}
    </section>
  );
}

export function ThongKe({ d }: { d: DauVao }) {
  return (
    <div class="thong-ke">
      <a class={`tk do ${d.quaHan ? 'co' : ''}`} href="#qua-han" onClick={(e) => cuonToi(e, 'qua-han')}><span class="so-lon">{d.quaHan}</span><span class="nhan-tk">Quá hạn</span></a>
      <a class="tk cam" href="#den-han-hom-nay" onClick={(e) => cuonToi(e, 'den-han-hom-nay')}><span class="so-lon">{d.homNay + d.nhatKyCho}</span><span class="nhan-tk">Hôm nay</span></a>
      <a class="tk xanh" href="#ba-ngay-toi" onClick={(e) => cuonToi(e, 'ba-ngay-toi')}><span class="so-lon">{d.sapDen + d.nhapHeThong}</span><span class="nhan-tk">Sắp tới / cần nhập</span></a>
    </div>
  );
}

function cuonToi(e: Event, id: string): void {
  // Neo nội bộ: cuộn tới khối, không đổi hash (hash dùng để điều hướng màn hình)
  e.preventDefault();
  document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
}

export function DaiTuan({ th }: { th: TongHopHomNay }) {
  const [chon, setChon] = useState<NgayISO | null>(null);
  const dau = ngayDauTuan(homNay.value);
  const ngay = Array.from({ length: 7 }, (_, i) => congNgayThuan(dau, i));
  const theoNgay = gomMucTheoNgay(th.tatCa, ngay[0], ngay[6]);
  const soTay = dsSoTay.value;
  const dem = (n: NgayISO) => {
    const ds = theoNgay.get(n) ?? [];
    const nhacGC = soTay.filter(laGhiChu).filter((g) => !g.luuTru && g.nhacLuc?.slice(0, 10) === n).length;
    const nqt = soTay.filter(laNgayQuanTrong).filter((x) => { const k = demNguocNgay(x, homNay.value); return k.ngay === n && k.conLai >= 0; }).length;
    return { n: ds.length + nhacGC + nqt, tre: ds.some((m) => m.trangThai === 'QUA_HAN') };
  };
  const taiDN = (n: NgayISO) => th.taiDN.some((t) => t.ngayThu && t.ketThucDuKien && n >= homNay.value && n <= t.ketThucDuKien && laNgayLamViec(lich.value, n));
  const dsChon = chon ? (theoNgay.get(chon) ?? []) : [];
  const gcChon = chon ? soTay.filter(laGhiChu).filter((g) => !g.luuTru && g.nhacLuc?.slice(0, 10) === chon) : [];
  const nqtChon = chon ? soTay.filter(laNgayQuanTrong).filter((x) => demNguocNgay(x, homNay.value).ngay === chon) : [];
  return (
    <>
      <div class="dai-tuan" role="group" aria-label="Tuần này">
        {ngay.map((n) => {
          const c = dem(n);
          const nghi = !laNgayLamViec(lich.value, n);
          return (
            <button key={n} type="button" class={`ngay-tuan ${n === homNay.value ? 'hom-nay' : ''} ${nghi ? 'nghi' : ''} ${taiDN(n) ? 'dang-kt' : ''}`} aria-pressed={chon === n} title={dinhDangNgayThu(n)} onClick={() => setChon(chon === n ? null : n)}>
              <small>{thuNgan(n)}</small>
              <b>{tachNgay(n).ngay}</b>
              <span class="chi-doc-man-hinh">{`${c.n} việc${taiDN(n) ? ', kiểm tra tại đơn vị' : ''}`}</span>
              <span class="cham-dem" aria-hidden="true">{Array.from({ length: Math.min(c.n, 3) }, (_, i) => <i key={i} class={c.tre ? 'do' : ''} />)}</span>
            </button>
          );
        })}
      </div>
      {chon && (
        <section class="the-ngay-chon" aria-label={`Việc ngày ${dinhDangNgay(chon)}`}>
          <h3>{dinhDangNgayThu(chon)}</h3>
          {dsChon.length + gcChon.length + nqtChon.length === 0 && <p class="phu" style={{ margin: 0 }}>Không có việc nào vào ngày này.</p>}
          {dsChon.map((m: MucViec) => <TheViec key={m.khoa} m={m} onXong={xongMuc} menu={menuMuc(m)} />)}
          {gcChon.map((g) => <p key={g.id} style={{ margin: '6px 0' }}><BieuTuong ten="soTay" co={16} /> {g.nhacLuc!.slice(11, 16)} – {g.tieuDe || g.noiDung}</p>)}
          {nqtChon.map((x) => <p key={x.id} style={{ margin: '6px 0' }}>{x.bieuTuong} {x.ten}</p>)}
        </section>
      )}
    </>
  );
}

export function GhiNhanhVaThoiQuen() {
  const [chu, setChu] = useState('');
  const hn = homNay.value;
  const tq = dsSoTay.value.filter(laThoiQuen).filter((t) => !t.luuTru && laNgayCuaThoiQuen(t, hn));
  const them = async () => {
    if (!chu.trim()) return;
    const { tieuDe, noiDung } = tachTieuDe(chu);
    await luuSoTay(taoGhiChu({ id: crypto.randomUUID(), bayGio: bayGio.value, tieuDe, noiDung }));
    setChu('');
    toast('Đã lưu vào Sổ tay');
  };
  return (
    <>
      <div class="ghi-nhanh-hn">
        <input aria-label="Ghi nhanh điều cần nhớ" placeholder="Ghi nhanh điều cần nhớ…" value={chu} onInput={(e) => setChu((e.target as HTMLInputElement).value)} onKeyDown={(e) => e.key === 'Enter' && void them()} />
        <button type="button" class="nut nut-chinh" onClick={() => void them()} disabled={!chu.trim()} aria-label="Lưu ghi chú"><BieuTuong ten="tich" co={22} dam={2.6} /></button>
      </div>
      {tq.length > 0 && (
        <div class="dong-tq" role="group" aria-label="Thói quen hôm nay">
          {tq.map((t) => {
            const xong = t.ngayLam.includes(hn);
            return (
              <button key={t.id} type="button" class={`chip-tq ${xong ? 'xong' : ''}`} aria-pressed={xong} onClick={() => void luuSoTay(datThoiQuen(t, hn, !xong, bayGio.value))}>
                <span aria-hidden="true">{xong ? '✓' : t.bieuTuong}</span> {t.ten}
                {chuoiThoiQuen(t, hn) > 1 && <span style={{ opacity: 0.8 }}>· 🔥{chuoiThoiQuen(t, hn)}</span>}
              </button>
            );
          })}
        </div>
      )}
    </>
  );
}
