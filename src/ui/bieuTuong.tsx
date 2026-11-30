// Bộ biểu tượng nét (SVG nội tuyến, không phụ thuộc thư viện ngoài). Màu theo chữ hiện tại (currentColor).
import type { JSX } from 'preact';

const DUONG: Record<string, string> = {
  nha: 'M3 11.5 12 4l9 7.5M5.5 10v9.5a1 1 0 0 0 1 1H10v-5.5h4v5.5h3.5a1 1 0 0 0 1-1V10',
  thuMuc: 'M3 7.5A1.5 1.5 0 0 1 4.5 6h4.2l2 2.2H19.5A1.5 1.5 0 0 1 21 9.7v8.8a1.5 1.5 0 0 1-1.5 1.5h-15A1.5 1.5 0 0 1 3 18.5z',
  lich: 'M7 3v3M17 3v3M4 9h16M5.5 5h13A1.5 1.5 0 0 1 20 6.5v12a1.5 1.5 0 0 1-1.5 1.5h-13A1.5 1.5 0 0 1 4 18.5v-12A1.5 1.5 0 0 1 5.5 5z',
  kehoach: 'M9 6h11M9 12h11M9 18h11M4 6l1 1 2-2M4 12l1 1 2-2M4 18l1 1 2-2',
  soTay: 'M6 3.5h11a1.5 1.5 0 0 1 1.5 1.5v14A1.5 1.5 0 0 1 17 20.5H6zM6 3.5v17M9.5 8h6M9.5 12h6M9.5 16h3',
  them: 'M5 12h.01M12 12h.01M19 12h.01',
  chuong: 'M6 9a6 6 0 0 1 12 0c0 5 2 6.5 2 6.5H4S6 14 6 9zM10 19a2 2 0 0 0 4 0',
  cong: 'M12 5v14M5 12h14',
  tich: 'M5 12.5l4.5 4.5L19 7.5',
  ngon: 'M12 3c1 3.5 4.5 4.8 4.5 9a4.5 4.5 0 0 1-9 0c0-1.7.7-2.7 1.5-3.6.3 1.1 1 1.8 1.8 2 .1-2.9.4-5.3 1.2-7.4z',
  dongHo: 'M12 7v5l3 2M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18z',
  sao: 'M12 3.5l2.6 5.4 5.9.8-4.3 4.1 1 5.9L12 16.9 6.8 19.7l1-5.9L3.5 9.7l5.9-.8z',
  ghim: 'M9 4h6l-1 6 3 3H7l3-3zM12 13v7',
  bieuDo: 'M4 20V10M10 20V4M16 20v-8M22 20H2',
  banh: 'M12 15.5a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7zM19.4 13a7.5 7.5 0 0 0 0-2l2-1.6-2-3.4-2.4 1a7.6 7.6 0 0 0-1.7-1L15 3.5h-4L10.7 6a7.6 7.6 0 0 0-1.7 1l-2.4-1-2 3.4 2 1.6a7.5 7.5 0 0 0 0 2l-2 1.6 2 3.4 2.4-1c.5.4 1.1.7 1.7 1l.3 2.5h4l.3-2.5c.6-.3 1.2-.6 1.7-1l2.4 1 2-3.4z',
  khoa: 'M7 11V8a5 5 0 0 1 10 0v3M6 11h12a1 1 0 0 1 1 1v7a1 1 0 0 1-1 1H6a1 1 0 0 1-1-1v-7a1 1 0 0 1 1-1z',
  mui: 'M5 12h14M13 6l6 6-6 6',
  quayLai: 'M19 12H5M11 6l-6 6 6 6',
  micro: 'M12 15a3 3 0 0 0 3-3V7a3 3 0 0 0-6 0v5a3 3 0 0 0 3 3zM6 11a6 6 0 0 0 12 0M12 17v3',
  xoa: 'M5 7h14M10 11v6M14 11v6M7 7l1 12h8l1-12M9.5 7V4.5h5V7',
  sua: 'M4 20h4L19 9a2.8 2.8 0 0 0-4-4L4 16z',
  phat: 'M8 5v14l11-7z',
  dung: 'M7 6h3v12H7zM14 6h3v12h-3z',
  luuTru: 'M4 7h16v4H4zM6 11v8h12v-8M10 15h4',
  tim: 'M10.5 17a6.5 6.5 0 1 0 0-13 6.5 6.5 0 0 0 0 13zM20 20l-4.5-4.5',
};

export type TenBieuTuong = keyof typeof DUONG;

export function BieuTuong({ ten, co = 24, dam = 1.8, ...rest }: { ten: TenBieuTuong; co?: number; dam?: number } & Omit<JSX.SVGAttributes<SVGSVGElement>, 'ref'>) {
  return (
    <svg width={co} height={co} viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width={dam} stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false" {...rest}>
      <path d={DUONG[ten]} />
    </svg>
  );
}

/** Vòng tiến độ (0–1) có hiệu ứng vẽ dần; nội dung giữa vòng do `children` quyết định. */
export function VongTienDo({ ti, co = 96, nhan, children }: { ti: number; co?: number; nhan: string; children?: preact.ComponentChildren }) {
  const r = 42;
  const chu = 2 * Math.PI * r;
  const t = Math.min(1, Math.max(0, ti));
  return (
    <div class="vong" style={{ width: co, height: co }} role="img" aria-label={nhan}>
      <svg viewBox="0 0 100 100" width={co} height={co} aria-hidden="true">
        <circle cx="50" cy="50" r={r} fill="none" stroke="var(--vong-nen)" stroke-width="10" />
        <circle class="vong-chay" cx="50" cy="50" r={r} fill="none" stroke="var(--vong-mau)" stroke-width="10" stroke-linecap="round" stroke-dasharray={chu} stroke-dashoffset={chu * (1 - t)} transform="rotate(-90 50 50)" style={{ '--chu-vi': String(chu) } as JSX.CSSProperties} />
      </svg>
      <div class="vong-giua">{children}</div>
    </div>
  );
}
