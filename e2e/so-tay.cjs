// E2E Sổ tay trợ lý (yêu cầu 30/11): ghi nhanh, ghi chú chi tiết, thói quen, ngày quan trọng, tập trung, dữ liệu còn sau khi tải lại.
// Chạy:  npm run build && npx vite preview --port 4173 &   rồi   node e2e/so-tay.cjs [http://localhost:4173/]
const { chromium } = require('playwright');
const GOC = process.argv[2] || 'http://localhost:4173/';
const loi = [];
const kiem = (dk, mo) => { console.log((dk ? '✓ ' : '✗ ') + mo); if (!dk) loi.push(mo); };

(async () => {
  const b = await chromium.launch();
  const p = await (await b.newContext({ viewport: { width: 390, height: 844 } })).newPage();
  p.on('pageerror', (e) => loi.push('pageerror: ' + e));
  p.on('console', (m) => m.type() === 'error' && loi.push('console: ' + m.text()));
  const di = async (h) => { await p.evaluate((x) => { location.hash = x; }, h); await p.waitForTimeout(500); };

  await p.goto(GOC); await p.waitForTimeout(1200);
  await p.getByText('Bỏ qua, dùng ngay').click(); await p.waitForTimeout(500);
  const nav = await p.locator('.thanh-duoi a, .thanh-duoi button').allTextContents();
  kiem(nav.join('|').includes('Sổ tay'), 'Thanh điều hướng có “Sổ tay”');

  // Ghi nhanh
  await di('#so-tay');
  await p.getByLabel('Ghi nhanh', { exact: true }).fill('Gọi điện cho phòng Tổ chức\nxin lịch họp');
  await p.getByRole('button', { name: 'Lưu', exact: true }).first().click(); await p.waitForTimeout(500);
  kiem(await p.locator('.ghi-chu').count() === 1 && await p.getByText('Gọi điện cho phòng Tổ chức').count() > 0, 'Ghi nhanh tạo được ghi chú');
  // Tìm không dấu
  await p.getByLabel('Tìm ghi chú').fill('to chuc'); await p.waitForTimeout(300);
  kiem(await p.locator('.ghi-chu').count() === 1, 'Tìm ghi chú không cần gõ dấu');
  await p.getByLabel('Tìm ghi chú').fill('khong co'); await p.waitForTimeout(300);
  kiem(await p.locator('.ghi-chu').count() === 0, 'Tìm không khớp → rỗng');
  await p.getByLabel('Tìm ghi chú').fill('');
  // Ghi chú chi tiết: thêm việc con, ghim
  await p.locator('.ghi-chu').first().click(); await p.waitForTimeout(400);
  await p.getByLabel('Thêm việc con').fill('Chuẩn bị tài liệu'); await p.locator('.bang-truot button.nut-nho', { hasText: 'Thêm' }).first().click();
  await p.getByRole('button', { name: 'Ghim', exact: true }).click(); await p.waitForTimeout(500);
  kiem(await p.locator('.ghi-chu .ghim').count() === 1 && await p.getByText('0/1').count() > 0, 'Ghim ghi chú và có danh sách tích 0/1');

  // Thói quen
  await di('#so-tay/thoi-quen');
  await p.getByRole('button', { name: /Uống đủ nước/ }).click(); await p.waitForTimeout(500);
  kiem(await p.locator('.the-tq').count() === 1, 'Thêm thói quen mẫu');
  const nut = p.locator('.nut-tich').first();
  const homNayLaNgayLam = !(await nut.isDisabled());
  await nut.click(); await p.waitForTimeout(500);
  kiem(homNayLaNgayLam && (await nut.getAttribute('aria-pressed')) === 'true' && (await p.locator('.chuoi-ngay b').first().textContent()) === '1', 'Đánh dấu đã làm → chuỗi 1 ngày');
  await di('#hom-nay');
  kiem(await p.locator('.chip-tq.xong').count() === 1, 'Hôm nay hiện thói quen đã làm');

  // Ngày quan trọng
  await di('#so-tay/ngay-qt');
  await p.getByRole('button', { name: /Thêm ngày quan trọng/ }).first().click(); await p.waitForTimeout(300);
  await p.fill('#nq-ten', 'Sinh nhật mẹ');
  await p.getByRole('button', { name: 'Lưu', exact: true }).click(); await p.waitForTimeout(500);
  kiem(await p.locator('.the-nqt').count() === 1 && await p.getByText('hôm nay').count() > 0, 'Thêm ngày quan trọng (đếm ngược hôm nay)');

  // Tập trung
  await di('#so-tay/tap-trung');
  await p.getByRole('button', { name: /Tập trung 25 phút/ }).click(); await p.waitForTimeout(1200);
  const gio = await p.locator('.so-gio').textContent();
  kiem(/^24:5\d$|^25:00$/.test(gio.trim()), `Đồng hồ tập trung chạy (${gio})`);
  await p.getByRole('button', { name: /Dừng/ }).click(); await p.waitForTimeout(300);
  kiem(await p.getByRole('button', { name: /Tập trung 25 phút/ }).count() === 1, 'Dừng đồng hồ');

  // Còn sau khi tải lại
  await p.reload(); await p.waitForTimeout(1500);
  await di('#so-tay');
  kiem(await p.locator('.ghi-chu').count() === 1, 'Ghi chú còn sau khi tải lại');
  await di('#so-tay/thoi-quen');
  kiem(await p.locator('.the-tq').count() === 1, 'Thói quen còn sau khi tải lại');

  await b.close();
  if (loi.length) { console.log('\nLỖI:\n' + loi.join('\n')); process.exit(1); }
  console.log('\nTất cả đạt');
})();
