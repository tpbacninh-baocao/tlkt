// Chi tiết cuộc – giao diện gọn: tiến độ theo luồng thực tế (công bố → kết thúc → biên bản → báo cáo → KL/QĐ → nộp tiền) và việc cần làm.
import { useState } from 'preact/hooks';
import { dinhDangNgay, dinhDangNgayThu } from '../../core/lich';
import { nhanCuoc, linkGoogleLich } from '../../core/nhacViec';
import { hanHienThi, mucSLA, TEN_GIAI_DOAN, hanNhatKy } from '../../core/vuViec';
import type { PhanTichCuoc } from '../../core/tomTat';
import type { CuocKiemTra, MocTinh } from '../../core/kieu';
import { HangNhapLieu } from '../chiTiet/hangNhapLieu';
import { lyDoChuaDanhDau } from '../chiTiet/dongThoiGian';
import { moFormXongBuoc } from '../chiTiet/formXong';
import { TabKetQua } from '../chiTiet/tabKetQua';
import { TabSuKien } from '../chiTiet/tabSuKien';
import { datNhatKy } from '../hanhDongCuoc';
import { luuCuoc, xoaMem } from '../hanhDong';
import { xuatIcs } from '../xuat';
import { caiDat, diDen, dongBang, homNay, lich, moBang, toast, xacNhan } from '../store';
import { MenuNoi, NhanSLA, Truong, chuNgay, conLaiNLVChu } from '../thanhPhan';
import { VongTienDo } from '../bieuTuong';
import { moFormCongBo } from './formCongBo';

const BUOC_TIEN_DO: { ma: string; ten: string; nutXong: string }[] = [
  { ma: 'T7', ten: 'Kết thúc kiểm tra tại đơn vị', nutXong: 'Kết thúc kiểm tra' },
  { ma: 'B1', ten: 'Lập biên bản kiểm tra', nutXong: 'Đã lập biên bản' },
  { ma: 'B4', ten: 'Báo cáo kết quả kiểm tra, tờ trình xử lý', nutXong: 'Đã báo cáo' },
  { ma: 'X', ten: 'Ban hành kết luận / quyết định xử lý', nutXong: 'Đã ban hành' },
  { ma: 'S1', ten: 'Giao kết luận / quyết định cho doanh nghiệp', nutXong: 'Đã giao' },
  { ma: 'S4', ten: 'Theo dõi doanh nghiệp nộp tiền', nutXong: 'Đã nộp đủ' },
];

/** Giai đoạn rút gọn cho người dùng. */
function giaiDoanGon(c: CuocKiemTra, pt: PhanTichCuoc): string {
  if (pt.giaiDoan === 'BAI_BO') return 'Bãi bỏ';
  if (pt.giaiDoan === 'HOAN_THANH') return 'Hoàn thành';
  if (!c.buoc.Q5?.xong) return 'Chờ công bố';
  if (!c.buoc.T7?.xong) return 'Đang kiểm tra tại đơn vị';
  if (!c.buoc.X?.xong) return 'Lập biên bản – báo cáo – ban hành';
  return 'Sau ban hành: nhập hệ thống, nộp tiền';
}

function ketThucDuKien(pt: PhanTichCuoc): string | undefined {
  const k = pt.kq.moc.K;
  return k ? k.ngay : undefined;
}

function FormSoNgay({ c }: { c: CuocKiemTra }) {
  const [so, setSo] = useState<number | ''>(c.soNgayTaiDN ?? '');
  return (
    <div>
      <Truong nhan="Số ngày kiểm tra tại đơn vị (ngày làm việc, ngày công bố là ngày thứ nhất)" id="sn-so" goiY="Đổi số ngày thì ngày kết thúc dự kiến và các hạn sau đó tự tính lại.">
        <input id="sn-so" type="number" min={1} max={90} value={so} onInput={(e) => { const v = (e.target as HTMLInputElement).value; setSo(v === '' ? '' : Math.trunc(Number(v))); }} />
      </Truong>
      <div class="hang-nut phai">
        <button type="button" class="nut" onClick={() => dongBang('so-ngay')}>Hủy</button>
        <button type="button" class="nut nut-chinh" disabled={!(typeof so === 'number' && so >= 1 && so <= 90)} onClick={async () => { await luuCuoc({ ...c, soNgayTaiDN: so as number }); dongBang('so-ngay'); toast('Đã cập nhật số ngày kiểm tra'); }}>Lưu</button>
      </div>
    </div>
  );
}

export function ChiTietGon({ c, pt }: { c: CuocKiemTra; pt: PhanTichCuoc }) {
  const an = caiDat.value.anDanh;
  const gd = giaiDoanGon(c, pt);
  const cB = pt.kq.moc.C;
  const dangKT = !!c.buoc.Q5?.xong && !c.buoc.T7?.xong && pt.giaiDoan !== 'BAI_BO';
  const nhatKy = pt.checklist.filter((v) => v.hangNgay);
  const heThong = pt.checklist.filter((v) => !v.hangNgay && v.trangThai !== 'KHONG_AP_DUNG');
  const xong = heThong.filter((v) => v.xong).length;
  const dk = ketThucDuKien(pt);
  const buoc = BUOC_TIEN_DO.map((b) => ({ b, m: pt.kq.danhSach.find((x) => x.ma === b.ma) })).filter((x): x is { b: (typeof BUOC_TIEN_DO)[number]; m: MocTinh } => !!x.m && x.m.trangThai !== 'KHONG_AP_DUNG');

  const tongBuoc = buoc.length + 1;
  const soXong = 1 + buoc.filter(({ b }) => !!c.buoc[b.ma]?.xong).length;
  const tiLeHoanThanh = tongBuoc ? soXong / tongBuoc : 0;

  const xoa = async () => {
    if (!(await xacNhan({ tieuDe: `Xóa ${c.tenNNT}?`, moTa: 'Cuộc được chuyển vào Thùng rác và khôi phục được trong 30 ngày.', nutChinh: 'Xóa', nguyHiem: true }))) return;
    await xoaMem('cuoc', c.id, c.tenNNT);
    diDen('#cuoc');
  };

  return (
    <div class="chi-tiet-gon">
      <header class="dau-cuoc">
        <div class="dong-tren">
          <button type="button" class="nut nut-nhe nut-nho" onClick={() => (history.length > 1 ? history.back() : diDen('#cuoc'))} aria-label="Quay lại">‹ Quay lại</button>
          <h2 style={{ flex: 1, margin: 0 }}>{nanTen(c, an)}</h2>
          <MenuNoi
            nhan="Tùy chọn cuộc"
            hanhDong={[
              { nhan: 'Sửa thông tin công bố', chay: () => moFormCongBo(c.id) },
              { nhan: 'Sửa số ngày kiểm tra tại đơn vị', chay: () => moBang({ id: 'so-ngay', tieuDe: 'Số ngày kiểm tra tại đơn vị', noiDung: () => <FormSoNgay c={c} /> }) },
              { nhan: 'Xuất lịch .ics', chay: () => void xuatIcs({ loai: 'CUOC', cuocId: c.id, ma: c.ma }) },
              { nhan: 'Quy định & tình huống (QĐ 1161)', chay: () => diDen('#tinh-huong') },
              { nhan: 'Xem bản đầy đủ (nâng cao)', chay: () => diDen(`#cuoc-${c.id}/day-du`) },
              { nhan: 'Xóa', chay: () => void xoa() },
            ]}
          />
        </div>
      </header>

      <section class="hero-cuoc" aria-label="Tổng quan cuộc kiểm tra">
        <div class="hang-trong">
          <div style={{ flex: 1, minWidth: 0 }}>
            <span class="the-pill">{gd}</span>
            <p class="phu" style={{ margin: 0 }}>
              {!an && c.mst ? <span>MST {c.mst}</span> : null}
              {c.soNgayTaiDN ? <span>{!an && c.mst ? ' · ' : ''}kiểm tra tại đơn vị {c.soNgayTaiDN} ngày làm việc</span> : null}
            </p>
            {dk && !c.buoc.T7?.xong && <p style={{ margin: '6px 0 0', fontWeight: 700 }}>Kết thúc dự kiến: {dinhDangNgayThu(dk)}</p>}
          </div>
          <VongTienDo ti={tiLeHoanThanh} nhan={`Hoàn thành ${soXong} trên ${tongBuoc} bước`}><b>{soXong}/{tongBuoc}</b><small>bước</small></VongTienDo>
        </div>
        {c.soNgayTaiDN && pt.ngayThu && (
          <>
            <div class="dai-ngay-dn" role="img" aria-label={`Ngày ${pt.ngayThu.n} trên ${pt.ngayThu.tong} tại đơn vị`}>
              {Array.from({ length: Math.min(pt.ngayThu.tong, 31) }, (_, i) => {
                const so = i + 1;
                const cls = c.buoc.T7?.xong || so < pt.ngayThu!.n ? 'qua' : so === pt.ngayThu!.n && dangKT ? 'nay' : '';
                return <span key={so} class={`o-ngay-dn ${cls}`}>{so}</span>;
              })}
            </div>
            <p class="nhan-dai">Ngày công bố là ngày thứ nhất · chỉ tính ngày làm việc</p>
          </>
        )}
      </section>

      <section class="the" aria-label="Tiến độ">
        <h3 style={{ marginBottom: 14 }}>Tiến độ</h3>
        <ol class="tien-do-gon hanh-trinh" style={{ listStyle: 'none', padding: 0, margin: 0 }}>
          <li class="buoc-gon da-xong">
            <span class="nut-so" aria-hidden="true">✓</span>
            <div style={{ flex: 1 }}>
              <div class="ten-moc">Công bố quyết định kiểm tra</div>
              <div class="phu">{cB && !cB.duKien ? `Ngày ${dinhDangNgay(cB.ngay)}` : 'Chưa công bố'}{c.buoc.P5?.ngay ? ` · QĐ ngày ${dinhDangNgay(c.buoc.P5.ngay)}` : ''}</div>
            </div>
          </li>
          {buoc.map(({ b, m }, thuTu) => {
            const hoanTat = !!c.buoc[b.ma]?.xong;
            const dangLam = !hoanTat && buoc.findIndex((x) => !c.buoc[x.b.ma]?.xong) === thuTu;
            const tre = !hoanTat && (m.trangThai === 'QUA_HAN' || m.trangThai === 'QUA_HAN_CHUA_GIAI_TRINH' as never);
            const lyDo = hoanTat ? undefined : lyDoChuaDanhDau(c, pt.kq, m);
            const han = hanHienThi(m);
            return (
              <li key={b.ma} class={`buoc-gon ${hoanTat ? 'da-xong' : ''} ${dangLam ? 'dang-lam' : ''} ${tre ? 'tre' : ''}`}>
                <span class="nut-so" aria-hidden="true">{hoanTat ? '✓' : thuTu + 2}</span>
                <div style={{ flex: 1 }}>
                  <div class="ten-moc">{b.ten}</div>
                  {m.thoiHanChu && <div class="quy-dinh">Quy định: {m.thoiHanChu.length > 90 ? 'tùy từng trường hợp (xem chi tiết)' : m.thoiHanChu} · {m.canCu}</div>}
                  <div class="phu">
                    {hoanTat ? (
                      <>Xong {chuNgay(c.buoc[b.ma].ngay)}{m.trangThai === 'XONG_TRE' ? ' (trễ hạn)' : ''}</>
                    ) : b.ma === 'T7' && dk ? (
                      <><span class="ngay-moc" style={{ display: 'block' }}>{dinhDangNgayThu(dk)}</span>Dự kiến kết thúc{m.nlvConLai !== undefined ? <> <span class="con-lai">{conLaiNLVChu(m.nlvConLai)}</span></> : null}</>
                    ) : han ? (
                      <><span class="ngay-moc" style={{ display: 'block' }}>{chuNgay(han)}</span>{m.duKien ? 'Hạn dự kiến' : 'Hạn'}{!m.duKien && m.nlvConLai !== undefined ? <> <span class="con-lai">{conLaiNLVChu(m.nlvConLai)}</span></> : null}</>
                    ) : (
                      <>Chưa tính được hạn</>
                    )}
                  </div>
                  {!hoanTat && !m.duKien && <NhanSLA muc={mucSLA(m)} />}
                  {lyDo && <div class="phu">{lyDo}</div>}
                  {m.quyDinh && (
                    <details class="phu">
                      <summary>Chi tiết quy định</summary>
                      <p style={{ margin: '4px 0' }}>{m.quyDinh}</p>
                    </details>
                  )}
                </div>
                {!hoanTat && (
                  <button type="button" class="nut nut-nho nut-chinh" disabled={!!lyDo} title={lyDo} onClick={() => moFormXongBuoc(c.id, b.ma)}>
                    {b.nutXong}
                  </button>
                )}
                {hoanTat && (
                  <button type="button" class="nut nut-nho" onClick={() => moFormXongBuoc(c.id, b.ma)}>Sửa</button>
                )}
              </li>
            );
          })}
        </ol>
      </section>

      {nhatKy.length > 0 && (
        <section class="the" aria-label="Nhật ký iTNK">
          <h3>Nhật ký iTNK{dangKT && pt.ngayThu ? ` – ngày ${pt.ngayThu.n}${c.soNgayTaiDN ? '/' + c.soNgayTaiDN : ''}` : ''}</h3>
          <p class="phu">Nhắc 16:00 mỗi ngày làm việc tại đơn vị; hạn chót 12:00 ngày làm việc hôm sau.</p>
          <ul style={{ listStyle: 'none', padding: 0, margin: 0 }}>
            {nhatKy.map((v) => {
              const h = hanNhatKy(lich.value, v.phatSinh);
              return (
                <li key={v.khoa} class="hang-nl">
                  <input type="checkbox" id={`nk-${v.khoa}`} checked={v.xong} onChange={(e) => void datNhatKy(c.id, v.phatSinh, (e.target as HTMLInputElement).checked)} />
                  <label for={`nk-${v.khoa}`} class="noi-dung-nl">
                    <span class="dam">Nhật ký ngày {dinhDangNgay(v.phatSinh)}</span>
                    <span class="phu-dong">{v.xong ? <span>Đã nhập</span> : <span class={v.trangThai === 'QUA_HAN' ? 'sla-do-chu dam' : ''}>{v.trangThai === 'QUA_HAN' ? '✖ Quá hạn · ' : ''}hạn chót {h.gio} {dinhDangNgay(h.ngay)}</span>}</span>
                  </label>
                </li>
              );
            })}
          </ul>
        </section>
      )}

      <section class="the" aria-label="Nhập trên hệ thống">
        <h3>Nhập trên TMS · TTR · iTNK ({xong}/{heThong.length})</h3>
        {heThong.length === 0 ? (
          <p class="phu">Chưa có việc nào – việc nhập hệ thống xuất hiện khi có công bố, kết thúc, ban hành.</p>
        ) : (
          <ul class="ds-nl" style={{ listStyle: 'none', padding: 0, margin: 0 }}>
            {heThong.map((v) => <HangNhapLieu key={v.khoa} pt={pt} v={v} hienHeThong />)}
          </ul>
        )}
      </section>

      {(c.buoc.X?.xong || c.ketQua.coXuLy || c.nopTien.length > 0) && (
        <details class="the" open={!!c.buoc.X?.xong}>
          <summary class="dam">Kết quả, số tiền nộp, điều chỉnh khấu trừ</summary>
          <TabKetQua pt={pt} />
        </details>
      )}

      <details class="the">
        <summary class="dam">Sự kiện khác (gia hạn, tạm dừng, hoãn, bãi bỏ…)</summary>
        <TabSuKien pt={pt} />
      </details>

      <p class="phu" style={{ marginTop: 8 }}>
        <a href={linkGoogleLich({ ngay: dk ?? homNay.value, tieuDe: `${nhanCuoc(c, an)} – kết thúc kiểm tra tại đơn vị`, moTa: '' })} target="_blank" rel="noopener noreferrer">Thêm ngày kết thúc dự kiến vào Google Lịch</a>
      </p>
    </div>
  );
}

function nanTen(c: CuocKiemTra, an: boolean): string {
  return an ? nhanCuoc(c, true) : c.tenNNT || c.ma;
}

void TEN_GIAI_DOAN;
