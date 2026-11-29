// Chụp ảnh mọi màn hình ở 390×844 (điện thoại) và 1440×900 (máy tính) vào docs/anh-chup/.
// Chạy:  npm run build && npx vite preview --port 4173 &   rồi   node e2e/chup-anh.cjs [http://localhost:4173/]
// Giao diện gọn (mặc định) chụp ở cả hai khổ; màn nâng cao chụp ở khổ máy tính.
const { chromium } = require('playwright');
const path = require('node:path');
const fs = require('node:fs');
const GOC = process.argv[2] || 'http://localhost:4173/';
const RA = path.join(__dirname, '..', 'docs', 'anh-chup');
fs.mkdirSync(RA, { recursive: true });
for (const f of fs.readdirSync(RA)) if (f.endsWith('.png')) fs.unlinkSync(path.join(RA, f));

const MAN_GON = [
  ['01-hom-nay', '#hom-nay'],
  ['02-cuoc', '#cuoc'],
  ['02a-so-tay-ghi-chu', '#so-tay'],
  ['02b-so-tay-thoi-quen', '#so-tay/thoi-quen'],
  ['02c-so-tay-ngay-quan-trong', '#so-tay/ngay-qt'],
  ['02d-so-tay-tap-trung', '#so-tay/tap-trung'],
  ['02e-lich', '#lich'],
  ['03-ke-hoach', '#ke-hoach'],
  ['04-bao-cao-theo-doi', '#bao-cao'],
  ['05-cai-dat-ho-so', '#cai-dat/ho-so'],
  ['06-cai-dat-nhac-viec', '#cai-dat/nhac-viec'],
  ['07-cai-dat-bao-mat', '#cai-dat/bao-mat'],
  ['08-cai-dat-giao-dien', '#cai-dat/giao-dien'],
  ['09-cai-dat-sao-luu', '#cai-dat/sao-luu'],
  ['10-can-cu', '#can-cu'],
  ['11-thung-rac', '#thung-rac'],
  ['12-gioi-thieu', '#gioi-thieu'],
  ['13-kiem-thu', '#kiem-thu'],
];
const MAN_NANG_CAO = [['70-lich', '#lich'], ['71-viec', '#viec'], ['72-ke-hoach-ngay', '#ke-hoach-ngay'], ['73-ke-hoach-nam', '#ke-hoach-nam'], ['74-nhap-lieu', '#nhap-lieu'], ['75-quy-tac-thoi-han', '#cai-dat/quy-tac']];

(async () => {
  const b = await chromium.launch();
  const loi = [];
  for (const [ten, rong, cao] of [['dien-thoai', 390, 844], ['may-tinh', 1440, 900]]) {
    const ctx = await b.newContext({ viewport: { width: rong, height: cao }, deviceScaleFactor: 1 });
    const p = await ctx.newPage();
    p.on('pageerror', (e) => loi.push(`${ten}: ${e}`));
    p.on('console', (m) => m.type() === 'error' && loi.push(`${ten}: ${m.text()}`));
    const di = async (h) => { await p.evaluate((x) => { location.hash = x; }, h); await p.waitForTimeout(500); };
    const an = async () => { for (let i = 0; i < 6; i++) { const n = p.locator('.vung-nhac-noi button:has-text("Ẩn")'); if (!(await n.count())) break; await n.first().click(); } };
    const chup = async (t, toanTrang = false) => { await an(); await p.screenshot({ path: path.join(RA, `${ten}-${t}.png`), fullPage: toanTrang }); };

    await p.goto(GOC); await p.waitForTimeout(1200);
    await chup('00-chao');
    await p.getByLabel(/Họ và tên/).fill('Nguyễn Văn A');
    for (let i = 0; i < 3; i++) await p.getByRole('button', { name: /Tiếp/ }).click();
    await p.getByRole('button', { name: /dữ liệu mẫu/i }).click(); await p.waitForTimeout(2000);
    await p.screenshot({ path: path.join(RA, `${ten}-01a-hom-nay-co-nhac-noi.png`) });
    for (const [t, h] of MAN_GON) { await di(h); await chup(t, t === '01-hom-nay'); }

    // chi tiết cuộc gọn: cuộc đang kiểm tra (mau-g1) và cuộc đã ban hành QĐ (mau-g4)
    for (const [t, id] of [['20-cuoc-dang-kiem-tra', 'mau-g1'], ['21-cuoc-da-ban-hanh', 'mau-g4']]) { await di(`#cuoc-${id}`); await chup(t, true); }
    // form
    await di('#ke-hoach');
    await p.locator('.hang-ke-hoach').first().getByRole('button', { name: 'Công bố' }).click(); await p.waitForTimeout(400); await chup('30-form-cong-bo');
    await p.keyboard.press('Escape'); await p.waitForTimeout(300);
    await p.getByRole('button', { name: /Thêm vào kế hoạch/ }).first().click(); await p.waitForTimeout(300); await chup('31-form-them-ke-hoach');
    await p.keyboard.press('Escape'); await p.waitForTimeout(300);
    await p.locator('header button[aria-label^="Nhắc việc"]').click(); await p.waitForTimeout(400); await chup('32-chuong-nhac');
    await p.keyboard.press('Escape'); await p.waitForTimeout(300);
    await p.getByRole('button', { name: /Thu nhanh|Thêm nhanh/ }).click(); await p.waitForTimeout(400); await chup('33-them-nhanh');
    await p.keyboard.press('Escape'); await p.waitForTimeout(300);
    await p.getByRole('button', { name: /Nhập từ Excel/ }).first().click(); await p.waitForTimeout(400); await chup('34-nhap-excel');
    await p.keyboard.press('Escape'); await p.waitForTimeout(300);
    // chế độ tối
    await di('#cai-dat/giao-dien'); await p.getByLabel('Tối').check(); await p.waitForTimeout(300);
    await di('#hom-nay'); await chup('40-hom-nay-toi', true);
    await di('#cuoc-mau-g1'); await chup('41-cuoc-toi', true);
    // màn nâng cao (chỉ khổ máy tính)
    if (ten === 'may-tinh') {
      await di('#cai-dat/giao-dien'); await p.getByLabel('Sáng').check(); await p.getByLabel(/Hiện đầy đủ màn hình/).check(); await p.waitForTimeout(400);
      for (const [t, h] of MAN_NANG_CAO) { await di(h); await chup(t); }
    }
    await ctx.close();
  }
  await b.close();
  if (loi.length) { console.log('Lỗi:\n' + loi.join('\n')); process.exit(1); }
  console.log('Xong. Ảnh ở', RA, '-', fs.readdirSync(RA).filter((f) => f.endsWith('.png')).length, 'tệp');
})();
