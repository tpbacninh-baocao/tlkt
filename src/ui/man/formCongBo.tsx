// Form “Công bố”: MST, tên DN, ngày QĐ, ngày công bố, số ngày kiểm tra tại đơn vị. Tạo cuộc mới hoặc công bố một cuộc trong kế hoạch.
import { useState } from 'preact/hooks';
import { dinhDangNgay, dinhDangNgayThu } from '../../core/lich';
import { dungCuocCongBo, nhapCongBoRong, TEN_LOAI_GON, xemTruocCongBo, taoMaCuoc, type LoaiKeHoachGon, type NhapCongBo } from '../../core/vuViec';
import { chayBoPhat } from '../boPhatNhac';
import { luuCuoc } from '../hanhDong';
import { bayGio, caiDat, diDen, dongBang, dsCuoc, homNay, lich, moBang, toast } from '../store';
import { ChonNgay, Truong } from '../thanhPhan';

const ID_BANG = 'cong-bo';

function nhapTuCuoc(cuocId: string | undefined): NhapCongBo {
  const td = caiDat.value.canBo.hoTen.trim();
  const c = cuocId ? dsCuoc.value.find((x) => x.id === cuocId) : undefined;
  const n = nhapCongBoRong(td);
  n.ngayCongBo = homNay.value;
  if (!c) return n;
  return {
    ...n,
    mst: c.mst,
    tenNNT: c.tenNNT,
    loai: c.loai === 'CD' ? 'CD' : c.loai === 'KH' ? 'KH' : 'DOT_XUAT',
    coGDLK: c.coGDLK,
    soQD: c.soQD ?? '',
    truongDoan: c.truongDoan || td,
    ngayQD: c.buoc.P5?.xong ? (c.buoc.P5.ngay ?? '') : '',
    ngayCongBo: c.buoc.Q5?.xong ? (c.buoc.Q5.ngay ?? homNay.value) : homNay.value,
    soNgayTaiDN: c.soNgayTaiDN ?? '',
    doiTuong: c.doiTuong,
    dienTu: c.kiemTraDienTu,
  };
}

function FormCongBo({ cuocId }: { cuocId?: string }) {
  const [n, setN] = useState<NhapCongBo>(() => nhapTuCuoc(cuocId));
  const [dang, setDang] = useState(false);
  const [daBam, setDaBam] = useState(false);
  const dat = (t: Partial<NhapCongBo>) => setN({ ...n, ...t });
  const xt = xemTruocCongBo(n, lich.value, homNay.value, caiDat.value.vaQuyTac as never);
  const coThe = xt.loi.length === 0;
  const cu = cuocId ? dsCuoc.value.find((x) => x.id === cuocId) : undefined;

  const luu = async () => {
    setDaBam(true);
    if (!coThe) return;
    setDang(true);
    try {
      const nam = Number((n.ngayQD || homNay.value).slice(0, 4));
      const c = dungCuocCongBo(n, cu, { id: crypto.randomUUID(), ma: cu?.ma ?? taoMaCuoc(dsCuoc.value, nam), taoLuc: bayGio.value });
      const luuXong = await luuCuoc(c);
      dongBang(ID_BANG);
      toast(`Đã công bố ${luuXong.tenNNT}. Hôm nay cần nhập công bố trên TMS, TTR và iTNK.`);
      diDen(`#cuoc-${luuXong.id}`);
      void chayBoPhat();
    } catch (e) {
      toast(e instanceof Error ? e.message : 'Không lưu được', 'loi');
    } finally {
      setDang(false);
    }
  };
  const loiHien = (khoa: string) => (daBam ? xt.loi.find((l) => l.toLowerCase().includes(khoa)) : undefined);

  return (
    <div>
      <Truong nhan="Mã số thuế" id="cb-mst" batBuoc loi={n.mst || daBam ? loiHien('thuế') : undefined}>
        <input id="cb-mst" type="text" inputMode="numeric" autoComplete="off" value={n.mst} onInput={(e) => dat({ mst: (e.target as HTMLInputElement).value })} />
      </Truong>
      <Truong nhan="Tên doanh nghiệp" id="cb-ten" batBuoc loi={loiHien('tên')}>
        <input id="cb-ten" type="text" value={n.tenNNT} onInput={(e) => dat({ tenNNT: (e.target as HTMLInputElement).value })} />
      </Truong>
      <div class="luoi-2">
        <ChonNgay id="cb-qd" nhan="Ngày ban hành quyết định" gia={n.ngayQD} doi={(v) => dat({ ngayQD: v })} batBuoc loi={loiHien('ban hành')} canhBaoNghi={false} />
        <ChonNgay id="cb-cb" nhan={n.dienTu ? 'Ngày ghi trên biên bản xác nhận đã nhận, hiểu và chấp hành QĐ (01/QTKT-MC)' : 'Ngày công bố quyết định'} gia={n.ngayCongBo} doi={(v) => dat({ ngayCongBo: v })} batBuoc loi={loiHien('công bố')} />
      </div>
      <Truong nhan="Số ngày kiểm tra tại đơn vị (ngày làm việc)" id="cb-so" batBuoc loi={loiHien('số ngày')} goiY="Ngày công bố là ngày thứ nhất. Ví dụ 10 ngày: đến ngày thứ 5 xong thì bấm “Kết thúc kiểm tra” trong cuộc.">
        <input id="cb-so" type="number" min={1} max={90} inputMode="numeric" value={n.soNgayTaiDN} onInput={(e) => { const v = (e.target as HTMLInputElement).value; dat({ soNgayTaiDN: v === '' ? '' : Math.trunc(Number(v)) }); }} />
      </Truong>
      <Truong nhan="Đối tượng được kiểm tra" id="cb-dt" goiY={n.doiTuong === 'HKD' ? 'Hộ, cá nhân kinh doanh: thời hạn kiểm tra không quá 20 ngày, gia hạn 01 lần không quá 20 ngày (Đ27 QĐ 1161).' : undefined}>
        <select id="cb-dt" value={n.doiTuong} onChange={(e) => dat({ doiTuong: (e.target as HTMLSelectElement).value as 'TO_CHUC' | 'HKD' })}>
          <option value="TO_CHUC">Tổ chức</option>
          <option value="HKD">Hộ kinh doanh, cá nhân kinh doanh</option>
        </select>
      </Truong>
      <Truong nhan="Loại" id="cb-loai">
        <select id="cb-loai" value={n.loai} onChange={(e) => dat({ loai: (e.target as HTMLSelectElement).value as LoaiKeHoachGon })}>
          {(Object.keys(TEN_LOAI_GON) as LoaiKeHoachGon[]).map((k) => <option key={k} value={k}>{TEN_LOAI_GON[k]}</option>)}
        </select>
      </Truong>
      <details>
        <summary class="dam">Thông tin thêm (không bắt buộc)</summary>
        <Truong nhan="Số quyết định" id="cb-soqd"><input id="cb-soqd" type="text" value={n.soQD} onInput={(e) => dat({ soQD: (e.target as HTMLInputElement).value })} /></Truong>
        <Truong nhan="Trưởng đoàn" id="cb-td"><input id="cb-td" type="text" value={n.truongDoan} onInput={(e) => dat({ truongDoan: (e.target as HTMLInputElement).value })} /></Truong>
        <label class="o-tich" style={{ display: 'flex', gap: 8 }}>
          <input type="checkbox" checked={n.dienTu} onChange={(e) => dat({ dienTu: (e.target as HTMLInputElement).checked })} />
          <span>Kiểm tra bằng phương thức điện tử (Điều 32): ngày bắt đầu là ngày ghi trên biên bản xác nhận 01/QTKT-MC</span>
        </label>
        <label class="o-tich" style={{ display: 'flex', gap: 8 }}>
          <input type="checkbox" disabled={n.doiTuong === 'HKD'} checked={n.doiTuong !== 'HKD' && n.coGDLK} onChange={(e) => dat({ coGDLK: (e.target as HTMLInputElement).checked })} />
          <span>Có giao dịch liên kết (hạn luật định kiểm tra tại đơn vị 40 ngày thay vì 20)</span>
        </label>
      </details>

      {xt.canhBao.map((c) => <p key={c} class="the canh-bao" style={{ padding: 8 }}>⚠ {c}</p>)}
      {coThe && (
        <section class="the" aria-label="Các mốc dự kiến">
          <b>Các mốc dự kiến</b>
          <ul style={{ margin: '4px 0 0', paddingLeft: 18 }}>
            {xt.ketThucDuKien && <li>Kết thúc kiểm tra tại đơn vị: <b>{dinhDangNgayThu(xt.ketThucDuKien)}</b><div class="phu">{xt.canCu?.ketThuc}</div></li>}
            {xt.hanBienBan && <li>Hạn lập biên bản kiểm tra: <b>{dinhDangNgay(xt.hanBienBan)}</b><div class="phu">{xt.canCu?.bienBan}</div></li>}
            {xt.hanBaoCao && <li>Hạn báo cáo kết quả kiểm tra: <b>{dinhDangNgay(xt.hanBaoCao)}</b><div class="phu">{xt.canCu?.baoCao}</div></li>}
            {xt.hanBanHanh && <li>Hạn ban hành kết luận/quyết định xử lý: <b>{dinhDangNgay(xt.hanBanHanh)}</b><div class="phu">{xt.canCu?.banHanh}</div></li>}
            {xt.hanLuatDinh && <li class="phu">Hạn tối đa theo luật kiểm tra tại đơn vị: {dinhDangNgay(xt.hanLuatDinh)} – {xt.canCu?.luatDinh}</li>}
          </ul>
          <p class="phu" style={{ margin: '4px 0 0' }}>Hôm nay app nhắc nhập công bố trên TMS, TTR, iTNK; mỗi ngày 16:00 nhắc nhật ký iTNK (hạn chót 12:00 hôm sau).</p>
        </section>
      )}
      <div class="hang-nut phai" style={{ marginTop: 12 }}>
        <button type="button" class="nut" onClick={() => dongBang(ID_BANG)}>Hủy</button>
        <button type="button" class="nut nut-chinh" disabled={dang} onClick={() => void luu()}>{dang ? 'Đang lưu…' : 'Công bố'}</button>
      </div>
      {daBam && !coThe && <p class="loi-truong" role="alert">Còn {xt.loi.length} mục cần nhập: {xt.loi.join(' ')}</p>}
    </div>
  );
}

/** Mở form Công bố. Có `cuocId` = công bố một cuộc đang nằm trong kế hoạch. */
export function moFormCongBo(cuocId?: string): void {
  moBang({ id: ID_BANG, tieuDe: cuocId ? 'Công bố quyết định kiểm tra' : 'Công bố cuộc mới', rong: true, noiDung: () => <FormCongBo cuocId={cuocId} /> });
}
