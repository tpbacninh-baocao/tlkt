// E2E luồng gọn (yêu cầu 29/11): kế hoạch → công bố → nhật ký → kết thúc → biên bản → báo cáo → ban hành → nhập hệ thống.
// Chạy:  npm run build && npx vite preview --port 4173 &   rồi   node e2e/luong-gon.cjs [http://localhost:4173/]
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
  const an = async () => { for (let i = 0; i < 6; i++) { const n = p.locator('.vung-nhac-noi button:has-text("Ẩn")'); if (!(await n.count())) break; await n.first().click(); } };
  const homNay = new Date(); const dd = (d) => `${String(d.getDate()).padStart(2, '0')}/${String(d.getMonth() + 1).padStart(2, '0')}/${d.getFullYear()}`;
  const lui = (n) => { const d = new Date(homNay); d.setDate(d.getDate() - n); return d; };
  // ngày làm việc gần nhất (kể cả hôm nay) – để nhật ký ngày công bố đã đến hạn nhắc
  const ngayLV = (() => { const d = new Date(homNay); while ([0, 6].includes(d.getDay())) d.setDate(d.getDate() - 1); return d; })();
  const luiLV = (n) => { const d = new Date(ngayLV); d.setDate(d.getDate() - n); return d; };

  await p.goto(GOC); await p.waitForTimeout(1200);
  await p.getByText('Bỏ qua, dùng ngay').click(); await p.waitForTimeout(500);
  kiem(await p.locator('nav[aria-label="Điều hướng chính"], .thanh-duoi').count() > 0, 'Có thanh điều hướng');
  const nhanNav = await p.locator('.thanh-duoi a, .thanh-duoi button').allTextContents();
  kiem(nhanNav.length === 5 && nhanNav.join('|').includes('Kế hoạch') && !nhanNav.join('|').includes('Lịch'), `Điều hướng gọn 5 mục: ${nhanNav.map((x) => x.trim()).join(' · ')}`);

  // Kế hoạch: thêm 2 doanh nghiệp
  await di('#ke-hoach');
  for (const [ten, mst] of [['Công ty E2E Một', '0100000001'], ['Công ty E2E Hai', '0100000002']]) {
    await p.getByRole('button', { name: /Thêm vào kế hoạch/ }).first().click(); await p.waitForTimeout(300);
    await p.fill('#kh-ten', ten); await p.fill('#kh-mst', mst);
    await p.getByRole('button', { name: 'Lưu', exact: true }).click(); await p.waitForTimeout(400);
  }
  kiem(await p.locator('.hang-ke-hoach').count() === 2, 'Kế hoạch có 2 doanh nghiệp');

  // Công bố doanh nghiệp 1: QĐ cách đây 3 ngày, công bố cách đây 1 ngày... dùng ngày hôm nay để mọi mốc còn hạn
  await p.locator('.hang-ke-hoach').first().getByRole('button', { name: 'Công bố' }).click(); await p.waitForTimeout(400);
  await p.getByRole('button', { name: 'Công bố', exact: true }).last().click(); await p.waitForTimeout(300);
  kiem(await p.getByText(/Còn \d+ mục cần nhập/).count() > 0, 'Thiếu thông tin thì báo lỗi, chưa lưu');
  await p.fill('#cb-qd', dd(luiLV(2))); await p.locator('#cb-qd').blur();
  await p.fill('#cb-cb', dd(ngayLV)); await p.locator('#cb-cb').blur();
  await p.fill('#cb-so', '5'); await p.waitForTimeout(300);
  kiem(await p.getByText('Các mốc dự kiến').count() > 0, 'Xem trước các mốc dự kiến');
  kiem(await p.getByText(/5 ngày làm việc kể từ ngày kết thúc kiểm tra tại đơn vị/).count() > 0, 'Xem trước ghi rõ quy định: 5 ngày làm việc kể từ ngày kết thúc');
  await p.getByRole('button', { name: 'Công bố', exact: true }).last().click(); await p.waitForTimeout(1500);
  kiem(/#cuoc-/.test(await p.evaluate(() => location.hash)), 'Công bố xong → mở chi tiết cuộc');
  const idCuoc = (await p.evaluate(() => location.hash)).slice(1);
  await an();
  kiem(await p.getByText('Công bố quyết định kiểm tra').count() > 0 && await p.getByText('Kết thúc kiểm tra tại đơn vị').count() > 0, 'Chi tiết gọn: tiến độ có công bố và kết thúc');
  const soHT = await p.locator('.chi-tiet-gon .hang-nl').count();
  kiem(soHT >= 4, `Có nhật ký và việc nhập công bố TMS/TTR/iTNK (${soHT} dòng)`);
  kiem(await p.getByText(/Nhật ký ngày/).count() >= 1, 'Có dòng nhật ký iTNK ngày công bố');
  const dd1 = await p.locator('.hang-ke-hoach').count();
  await di('#ke-hoach'); kiem(await p.locator('.hang-ke-hoach').count() === 1, 'Doanh nghiệp đã công bố rời khỏi kế hoạch');

  await di('#' + idCuoc);
  kiem(await p.getByText(/Quy định: 5 ngày làm việc kể từ ngày kết thúc/).count() > 0, 'Tiến độ ghi quy định cạnh bước Lập biên bản');
  await di('#tinh-huong'); kiem(await p.getByText('Công bố quyết định kiểm tra').count() > 0 && await p.locator('article.tinh-huong').count() > 3, 'Màn Quy định & tình huống có nội dung');
  await di('#' + idCuoc);
  // Hôm nay
  await di('#hom-nay'); await an();
  kiem(await p.getByText('NHẬT KÝ iTNK CHƯA NHẬP').count() > 0 || await p.getByText(/Nhật ký ngày/).count() > 0, 'Hôm nay có nhật ký iTNK cần nhập');
  kiem(await p.getByText(/CẦN NHẬP TRÊN TMS/).count() > 0, 'Hôm nay có việc nhập TMS/TTR/iTNK');

  // đi hết luồng
  await di('#cuoc'); await p.locator('a[href^="#cuoc-"]').first().click(); await p.waitForTimeout(600); await an();
  const xongBuoc = async (ten) => {
    const nut = p.getByRole('button', { name: ten, exact: true }).first();
    if (!(await nut.count()) || (await nut.isDisabled())) return false;
    await nut.click(); await p.waitForTimeout(300);
    if (await p.locator('#xong-ly-do').count()) await p.locator('#xong-ly-do').fill('lý do thử nghiệm');
    if (await p.locator('input[name="loai-vb"]').count()) await p.locator('input[name="loai-vb"]').first().check();
    await p.getByRole('button', { name: 'Lưu', exact: true }).click(); await p.waitForTimeout(500);
    return true;
  };
  kiem(await xongBuoc('Kết thúc kiểm tra'), 'Kết thúc kiểm tra tại đơn vị');
  kiem(await xongBuoc('Đã lập biên bản'), 'Lập biên bản');
  kiem(await xongBuoc('Đã báo cáo'), 'Báo cáo/tờ trình');
  kiem(await xongBuoc('Đã ban hành'), 'Ban hành quyết định xử lý');
  await an();
  const chu = await p.locator('.chi-tiet-gon').innerText();
  kiem(/TMS/.test(chu) && /Nhập Quyết định xử lý|Nhập quyết định \(xử lý\)|4\.1/.test(chu), 'Sau ban hành QĐ: có việc nhập QĐ trên TMS');
  kiem(/ngày kết luận/.test(chu), 'Có việc nhập ngày kết luận trên TMS');
  kiem(/Hoàn thành cuộc/.test(chu), 'Có việc hoàn thành cuộc trên iTNK');

  const that = loi.filter((x) => !x.startsWith('✗'));
  console.log(loi.length ? `\n${loi.length} mục chưa đạt` : '\nTất cả đạt');
  if (that.length) console.log(that.join('\n'));
  await b.close();
  process.exit(loi.length ? 1 : 0);
})();
