// Màn “Quy định & tình huống”: toàn bộ tình huống và thời hạn trong QĐ 1161, kèm điều khoản căn cứ và cách app xử lý. Có tìm kiếm.
import { useState } from 'preact/hooks';
import tinhHuong from '../../../rules/tinh-huong-1161.json';
import { boDauChu } from '../../core/nhapXuat';
import { TrangThaiRong } from '../thanhPhan';

interface Muc {
  id: string;
  tinhHuong: string;
  xuLy: string;
  thoiHan?: string;
  canCu: string;
  bieuMau?: string[];
  trongApp?: string;
}
interface Nhom {
  nhom: string;
  muc: Muc[];
}
const NHOM = (tinhHuong as { nhom: Nhom[] }).nhom;

export function ManTinhHuong() {
  const [tim, setTim] = useState('');
  const q = boDauChu(tim);
  const loc = NHOM.map((n) => ({ ...n, muc: n.muc.filter((m) => !q || boDauChu([m.tinhHuong, m.xuLy, m.thoiHan ?? '', m.canCu, m.trongApp ?? ''].join(' ')).includes(q)) })).filter((n) => n.muc.length);
  const tong = NHOM.reduce((t, n) => t + n.muc.length, 0);
  return (
    <div>
      <p class="phu">
        {tong} tình huống và thời hạn trong Quy trình kiểm tra thuế ban hành kèm <b>QĐ 1161/QĐ-CT ngày 14/8/2026</b>. Mỗi mục ghi điều khoản căn cứ và cách app xử lý. Thời hạn trong app tính theo các quy tắc này.
      </p>
      <div class="thanh-loc">
        <input type="search" aria-label="Tìm tình huống" placeholder="Tìm: gia hạn, tạm dừng, biên bản, 7 ngày làm việc…" value={tim} onInput={(e) => setTim((e.target as HTMLInputElement).value)} />
      </div>
      {loc.length === 0 && <TrangThaiRong tieuDe="Không có tình huống phù hợp" moTa="Thử từ khóa khác." />}
      {loc.map((n, i) => (
        <details key={n.nhom} class="the" open={!!q || i === 0}>
          <summary class="dam">{n.nhom} ({n.muc.length})</summary>
          {n.muc.map((m) => (
            <article key={m.id} class="tinh-huong" aria-label={m.tinhHuong}>
              <h4>{m.tinhHuong}</h4>
              <p>{m.xuLy}</p>
              {m.thoiHan && <p class="thoi-han"><b>Thời hạn:</b> {m.thoiHan}</p>}
              <p class="phu">
                Căn cứ: {m.canCu}
                {m.bieuMau?.length ? ` · Biểu mẫu: ${m.bieuMau.join(', ')}` : ''}
              </p>
              {m.trongApp && <p class="phu">Trong app: {m.trongApp}</p>}
            </article>
          ))}
        </details>
      ))}
    </div>
  );
}
