// Màn Kế hoạch (giao diện gọn): danh sách doanh nghiệp được giao kiểm tra, chưa công bố. Nhập tay hoặc từ Excel; bấm Công bố khi có quyết định.
import { useState } from 'preact/hooks';
import { nhanCuoc } from '../../core/nhacViec';
import { taoCuocRong, TEN_LOAI_GON, taoMaCuoc, type LoaiKeHoachGon } from '../../core/vuViec';
import type { CuocKiemTra, LoaiCuoc } from '../../core/kieu';
import { luuCuoc, xoaMem } from '../hanhDong';
import { bayGio, caiDat, cuocConHieuLuc, dongBang, dsCuoc, homNay, moBang, toast, xacNhan } from '../store';
import { MenuNoi, Truong, TrangThaiRong } from '../thanhPhan';
import { kiemTraMST } from '../../core/vuViec';
import { moFormCongBo } from './formCongBo';
import { moNhapKeHoach } from './nhapExcel';

const ID_BANG = 'ke-hoach-gon';
const LOAI_NGUOC: Record<string, LoaiKeHoachGon> = { KH: 'KH', CD: 'CD' };
const CUOC_THEO_LOAI: Record<LoaiKeHoachGon, LoaiCuoc> = { KH: 'KH', CD: 'CD', DOT_XUAT: 'CĐ' };

export function laChoCongBo(c: CuocKiemTra): boolean {
  return !c.xoaLuc && !c.buoc.Q5?.xong && !c.suKien.some((s) => s.loai === 'BAI_BO');
}

function FormKeHoach({ cuocId }: { cuocId?: string }) {
  const cu = cuocId ? dsCuoc.value.find((c) => c.id === cuocId) : undefined;
  const [ten, setTen] = useState(cu?.tenNNT ?? '');
  const [mst, setMst] = useState(cu?.mst ?? '');
  const [loai, setLoai] = useState<LoaiKeHoachGon>(cu ? (LOAI_NGUOC[cu.loai] ?? 'DOT_XUAT') : 'KH');
  const [thang, setThang] = useState(cu?.thangDuKien ?? '');
  const [daBam, setDaBam] = useState(false);
  const kt = kiemTraMST(mst);
  const loiMst = mst.trim() && !kt.hopLe ? kt.loi : undefined;
  const loiTen = !ten.trim() ? 'Nhập tên doanh nghiệp.' : undefined;

  const luu = async () => {
    setDaBam(true);
    if (loiTen || loiMst) return;
    const nam = Number(homNay.value.slice(0, 4));
    const c = cu
      ? { ...cu, tenNNT: ten.trim(), mst: kt.hopLe ? kt.mst : mst.trim(), loai: CUOC_THEO_LOAI[loai], thangDuKien: thang || undefined }
      : taoCuocRong({ id: crypto.randomUUID(), ma: taoMaCuoc(dsCuoc.value, nam), taoLuc: bayGio.value, tenNNT: ten.trim(), mst: kt.hopLe ? kt.mst : mst.trim(), loai: CUOC_THEO_LOAI[loai], thangDuKien: thang || undefined, truongDoan: caiDat.value.canBo.hoTen.trim(), gon: true });
    await luuCuoc(c);
    dongBang(ID_BANG);
    toast(cu ? 'Đã lưu' : `Đã thêm ${ten.trim()} vào kế hoạch`);
  };
  return (
    <div>
      <Truong nhan="Tên doanh nghiệp" id="kh-ten" batBuoc loi={daBam ? loiTen : undefined}>
        <input id="kh-ten" type="text" value={ten} onInput={(e) => setTen((e.target as HTMLInputElement).value)} />
      </Truong>
      <Truong nhan="Mã số thuế (có thể bổ sung khi công bố)" id="kh-mst" loi={loiMst}>
        <input id="kh-mst" type="text" inputMode="numeric" value={mst} onInput={(e) => setMst((e.target as HTMLInputElement).value)} />
      </Truong>
      <div class="luoi-2">
        <Truong nhan="Loại" id="kh-loai">
          <select id="kh-loai" value={loai} onChange={(e) => setLoai((e.target as HTMLSelectElement).value as LoaiKeHoachGon)}>
            {(Object.keys(TEN_LOAI_GON) as LoaiKeHoachGon[]).map((k) => <option key={k} value={k}>{TEN_LOAI_GON[k]}</option>)}
          </select>
        </Truong>
        <Truong nhan="Tháng dự kiến" id="kh-thang">
          <input id="kh-thang" type="month" value={thang} onInput={(e) => setThang((e.target as HTMLInputElement).value)} />
        </Truong>
      </div>
      <div class="hang-nut phai">
        <button type="button" class="nut" onClick={() => dongBang(ID_BANG)}>Hủy</button>
        <button type="button" class="nut nut-chinh" onClick={() => void luu()}>Lưu</button>
      </div>
    </div>
  );
}

export function moFormKeHoachGon(cuocId?: string): void {
  moBang({ id: ID_BANG, tieuDe: cuocId ? 'Sửa mục kế hoạch' : 'Thêm vào kế hoạch', noiDung: () => <FormKeHoach cuocId={cuocId} /> });
}

export function ManKeHoachGon() {
  const [tim, setTim] = useState('');
  const an = caiDat.value.anDanh;
  const cho = cuocConHieuLuc.value.filter(laChoCongBo);
  const q = tim.trim().toLowerCase();
  const ds = cho
    .filter((c) => !q || c.tenNNT.toLowerCase().includes(q) || c.mst.includes(q))
    .sort((a, b) => (a.thangDuKien ?? '9999').localeCompare(b.thangDuKien ?? '9999') || a.tenNNT.localeCompare(b.tenNNT, 'vi'));
  const nhom = (['KH', 'CD', 'DOT_XUAT'] as LoaiKeHoachGon[]).map((k) => ({ k, ds: ds.filter((c) => (LOAI_NGUOC[c.loai] ?? 'DOT_XUAT') === k) })).filter((g) => g.ds.length);

  return (
    <div>
      <p class="phu">Danh sách doanh nghiệp được giao kiểm tra (kế hoạch năm, chuyên đề, đột xuất). Khi có quyết định và công bố, bấm <b>Công bố</b> để nhập thông tin và bắt đầu nhắc việc.</p>
      <div class="thanh-loc">
        <input type="search" aria-label="Tìm trong kế hoạch" placeholder="Tìm tên hoặc MST…" value={tim} onInput={(e) => setTim((e.target as HTMLInputElement).value)} />
        <span style={{ flex: 1 }} />
        <button type="button" class="nut nut-chinh" onClick={() => moFormKeHoachGon()}>＋ Thêm vào kế hoạch</button>
        <button type="button" class="nut" onClick={moNhapKeHoach}>Nhập từ Excel</button>
      </div>
      <p class="phu" aria-live="polite">{cho.length} doanh nghiệp chờ công bố</p>
      {cho.length === 0 ? (
        <TrangThaiRong tieuDe="Chưa có doanh nghiệp nào trong kế hoạch" moTa="Thêm từng doanh nghiệp hoặc nhập cả danh sách từ Excel. Đột xuất chưa có trong kế hoạch thì bấm “Công bố cuộc mới” ở màn Cuộc.">
          <button type="button" class="nut nut-chinh" onClick={() => moFormKeHoachGon()}>＋ Thêm vào kế hoạch</button>
          <button type="button" class="nut" onClick={moNhapKeHoach}>Nhập từ Excel</button>
        </TrangThaiRong>
      ) : (
        nhom.map((g) => (
          <section key={g.k} class="the" aria-label={TEN_LOAI_GON[g.k]}>
            <h3>{TEN_LOAI_GON[g.k]} ({g.ds.length})</h3>
            {g.ds.map((c) => (
              <div key={c.id} class="hang-ke-hoach">
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div class="dam">{an ? nhanCuoc(c, true) : c.tenNNT}</div>
                  <div class="phu">{an ? '' : c.mst ? `MST ${c.mst} · ` : ''}{c.thangDuKien ? `dự kiến ${c.thangDuKien.slice(5)}/${c.thangDuKien.slice(0, 4)}` : 'chưa có tháng dự kiến'}</div>
                </div>
                <button type="button" class="nut nut-chinh nut-nho" onClick={() => moFormCongBo(c.id)}>Công bố</button>
                <MenuNoi
                  hanhDong={[
                    { nhan: 'Sửa', chay: () => moFormKeHoachGon(c.id) },
                    { nhan: 'Xóa khỏi kế hoạch', chay: async () => { if (await xacNhan({ tieuDe: 'Xóa khỏi kế hoạch?', moTa: `${c.tenNNT} sẽ vào Thùng rác 30 ngày.`, nutChinh: 'Xóa', nguyHiem: true })) void xoaMem('cuoc', c.id, c.tenNNT); } },
                  ]}
                />
              </div>
            ))}
          </section>
        ))
      )}
    </div>
  );
}
