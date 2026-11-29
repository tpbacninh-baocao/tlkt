// Nhắc qua điện thoại và email bằng Google Lịch của chính người dùng (không cần máy chủ riêng).
import { useEffect, useState } from 'preact/hooks';
import { chonNhacGuiGoogle, sinhLichNhac } from '../../core/nhacViec';
import { congNgayThuan, dinhDangNgayGio } from '../../core/lich';
import { chuanBiGoogle, dongBoLenGoogle, layTokenGoogle, LoiGoogle } from '../../data/google';
import { suaCaiDat } from '../hanhDong';
import { bayGio, caiDat, homNay, toast } from '../store';
import { Truong } from '../thanhPhan';
import { duLieuNhacHienTai } from '../xuat';

const SO_NGAY_DONG_BO = 14;

/** Đăng nhập Google (nếu cần) rồi đồng bộ các nhắc quan trọng 14 ngày tới. Trả về thông báo kết quả. */
export async function dongBoGoogleNgay(): Promise<string> {
  const g = caiDat.value.google;
  if (!g?.clientId) throw new LoiGoogle('Chưa nhập mã khách (Client ID) Google.', 'KHAC');
  const token = await layTokenGoogle(g.clientId);
  const den = congNgayThuan(homNay.value, SO_NGAY_DONG_BO);
  const goc = typeof location !== 'undefined' ? location.origin + location.pathname : '';
  const mong = chonNhacGuiGoogle(sinhLichNhac(duLieuNhacHienTai(), homNay.value, den), bayGio.value, goc);
  const kq = await dongBoLenGoogle({ fetchFn: fetch.bind(globalThis), token, lichId: g.lichId, mongMuon: mong, tu: bayGio.value, den: `${den}T23:59` });
  await suaCaiDat((c) => ({ ...c, google: { ...c.google, lichId: kq.lichId, dongBoLuc: bayGio.value, soNhac: mong.length } }));
  return `Đã đồng bộ ${mong.length} nhắc lên Google Lịch (thêm ${kq.them}, cập nhật ${kq.capNhat}, bỏ ${kq.xoa}).`;
}

export function BannerGoogle() {
  const g = caiDat.value.google;
  const [dang, setDang] = useState(false);
  const can = !!g?.clientId && !(g.dongBoLuc && g.dongBoLuc.slice(0, 10) >= homNay.value);
  useEffect(() => { if (can) chuanBiGoogle(); }, [can]);
  if (!g?.clientId || (g.dongBoLuc && g.dongBoLuc.slice(0, 10) >= homNay.value)) return null;
  return (
    <div class="the canh-bao" role="status">
      <b>Chưa đồng bộ nhắc lên Google Lịch hôm nay.</b> Đồng bộ để điện thoại và email nhận đúng nhắc mới nhất.{' '}
      <button type="button" class="nut nut-nho nut-chinh" disabled={dang} onClick={async () => {
        setDang(true);
        try { toast(await dongBoGoogleNgay()); } catch (e) { toast(e instanceof Error ? e.message : 'Không đồng bộ được', 'loi'); } finally { setDang(false); }
      }}>{dang ? 'Đang đồng bộ…' : 'Đồng bộ ngay'}</button>
    </div>
  );
}

export function PhanGoogleLich() {
  const g = caiDat.value.google ?? {};
  const [ma, setMa] = useState(g.clientId ?? '');
  const [dang, setDang] = useState(false);
  const [loi, setLoi] = useState('');
  // Chỉ tải thư viện đăng nhập của Google khi người dùng đã chọn dùng Google (có mã khách)
  useEffect(() => { if (ma.trim()) chuanBiGoogle(); }, [ma.trim() !== '']);
  const luuMa = (v: string) => void suaCaiDat((c) => ({ ...c, google: { ...c.google, clientId: v.trim() || undefined } }));
  const dongBo = async () => {
    setLoi('');
    setDang(true);
    try {
      toast(await dongBoGoogleNgay());
    } catch (e) {
      setLoi(e instanceof Error ? e.message : 'Không đồng bộ được.');
    } finally {
      setDang(false);
    }
  };
  return (
    <section class="the" aria-label="Google Lịch">
      <h3>Nhắc trên điện thoại và qua email (Google Lịch)</h3>
      <p class="phu">
        App chạy trên máy nên không tự báo khi đã đóng. Cách đáng tin cậy: app tạo lịch riêng <b>“TLKT – Nhắc việc”</b> trong Google Lịch của <b>chính bạn</b>, mỗi nhắc là một sự kiện đúng giờ kèm <b>thông báo trên điện thoại</b> (cài ứng dụng Google Lịch, iPhone hoặc Android) và <b>email</b> gửi về địa chỉ Gmail bạn đăng nhập. Không có máy chủ trung gian; chỉ tiêu đề nhắc (đã ẩn danh nếu bạn bật Ẩn danh) được gửi lên Google của bạn.
      </p>
      <Truong nhan="Mã khách (Client ID) Google" id="gg-ma" goiY="Lấy một lần theo hướng dẫn bên dưới, dạng ….apps.googleusercontent.com">
        <input id="gg-ma" type="text" autoComplete="off" value={ma} placeholder="xxxxxxxx.apps.googleusercontent.com" onInput={(e) => setMa((e.target as HTMLInputElement).value)} onChange={(e) => luuMa((e.target as HTMLInputElement).value)} />
      </Truong>
      <div class="hang-nut">
        <button type="button" class="nut nut-chinh" disabled={dang || !ma.trim()} onClick={() => { luuMa(ma); void dongBo(); }}>{dang ? 'Đang đồng bộ…' : 'Đồng bộ nhắc lên Google Lịch'}</button>
      </div>
      {g.dongBoLuc && <p class="phu">Lần đồng bộ gần nhất: {dinhDangNgayGio(g.dongBoLuc)}{g.soNhac !== undefined ? ` · ${g.soNhac} nhắc trong ${SO_NGAY_DONG_BO} ngày tới` : ''}. Khi có thay đổi lớn (công bố, kết thúc, ban hành) hãy đồng bộ lại.</p>}
      {loi && <p class="loi-truong" role="alert">{loi}</p>}
      <details>
        <summary class="dam">Cách lấy mã khách Google (làm một lần, khoảng 10 phút)</summary>
        <ol>
          <li>Mở <b>console.cloud.google.com</b>, đăng nhập bằng tài khoản Google bạn muốn nhận nhắc → <b>Tạo dự án mới</b> (tên tùy ý, ví dụ “TLKT”).</li>
          <li>Menu <b>APIs &amp; Services → Library</b> → tìm <b>Google Calendar API</b> → <b>Enable</b>.</li>
          <li><b>APIs &amp; Services → OAuth consent screen</b> → loại <b>External</b> → điền tên ứng dụng (TLKT) và email của bạn → ở mục <b>Test users</b> bấm <b>Add users</b> và thêm chính email của bạn → Lưu. (Để chế độ <b>Testing</b>, không cần gửi xét duyệt.)</li>
          <li><b>APIs &amp; Services → Credentials → Create credentials → OAuth client ID</b> → loại <b>Web application</b>. Ở <b>Authorized JavaScript origins</b> thêm đúng địa chỉ chạy app (không có dấu / ở cuối), ví dụ <code>https://tpbacninh-baocao.github.io</code> → Create.</li>
          <li>Sao chép <b>Client ID</b> vừa tạo, dán vào ô phía trên, bấm <b>Đồng bộ</b>. Lần đầu Google hỏi quyền (có cảnh báo “ứng dụng chưa được xác minh” vì đang ở chế độ thử – chọn <b>Advanced → Go to TLKT</b>).</li>
          <li>Trên điện thoại: cài <b>Google Lịch</b>, đăng nhập cùng tài khoản, bảo đảm lịch “TLKT – Nhắc việc” đang bật hiển thị và cho phép thông báo.</li>
        </ol>
        <p class="phu">Ở chế độ Testing, Google có thể yêu cầu đăng nhập lại sau 7 ngày – chỉ cần bấm Đồng bộ và cho phép lại. Nếu không muốn dùng Google, vẫn có thể <b>tải lịch .ics</b> ở phần bên dưới.</p>
      </details>
    </section>
  );
}
