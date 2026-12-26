/**
 * APP VĂN BẢN · ĐĂNG NHẬP BẰNG GOOGLE (script phụ, dự án riêng dưới takikj02)
 * Chạy dưới quyền NGƯỜI BẤM (executeAs USER_ACCESSING), xin quyền xem địa chỉ email và hồ sơ cơ bản (họ tên).
 * Lần đầu mỗi người bấm, Google hỏi cho phép một lần. Họ tên đọc bằng dịch vụ nâng cao People (H duyệt 23/12),
 * để App Văn bản điền tên hiển thị cho tài khoản quản trị thêm chỉ bằng Gmail; đọc không được thì bỏ qua.
 * Việc làm: đọc Gmail người bấm, ký vé HMAC-SHA256 bằng KHOA_DN (cùng khoá với App Văn bản),
 * rồi đưa người bấm về link App Văn bản với ?gdn=<vé>. App Văn bản kiểm vé (hạn 10 phút, dùng 1 lần)
 * và chỉ cho vào khi Gmail đã được quản trị gắn với một tài khoản.
 * KHOA_DN và DN_CHO_PHEP (mã các link App Văn bản được phép quay về) do robot ghi vào tệp khoa-dn.js
 * từ GitHub secret; không ghi khoá vào kho.
 */
function doGet(e) {
  var email = '';
  try { email = String(Session.getActiveUser().getEmail() || '').trim().toLowerCase(); } catch (err) {}
  var ve = veHopLe_((e && e.parameter && e.parameter.ve) || '');
  var ten = '';
  try { var p = People.People.get('people/me', { personFields: 'names' }); ten = String((p.names && p.names[0] && p.names[0].displayName) || '').trim(); } catch (err) {}
  var t = HtmlService.createHtmlOutput(trang_(email, ve, ten)).setTitle('Đăng nhập App Văn bản')
    .addMetaTag('viewport', 'width=device-width, initial-scale=1');
  return t;
}
function choPhep_() { return (typeof DN_CHO_PHEP !== 'undefined' && DN_CHO_PHEP) || []; }
function veHopLe_(u) {
  var ds = choPhep_(), m = String(u).match(/^https:\/\/script\.google\.com\/(?:a\/[^/]+\/)?macros\/s\/([A-Za-z0-9_-]+)\/exec$/);
  if (m && ds.indexOf(m[1]) >= 0) return m[0];
  return ds.length ? 'https://script.google.com/macros/s/' + ds[0] + '/exec' : '';
}
function ky_(email, ten) {
  var body = email + '|' + Date.now() + '|' + Utilities.getUuid() + (ten ? '|' + Utilities.base64EncodeWebSafe(ten, Utilities.Charset.UTF_8) : '');
  var sig = Utilities.base64EncodeWebSafe(Utilities.computeHmacSha256Signature(body, KHOA_DN));
  return Utilities.base64EncodeWebSafe(body) + '.' + sig;
}
function esc_(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
function trang_(email, ve, ten) {
  var css = '<style>body{font:16px/1.5 system-ui,Segoe UI,Arial;background:#f5f7fa;color:#14233a;margin:0;padding:40px 16px}' +
    '.c{max-width:440px;margin:auto;background:#fff;border:1px solid #cfd8e3;border-radius:10px;padding:22px 24px}' +
    'a.b{display:inline-block;background:#0f5fb0;color:#fff;text-decoration:none;border-radius:8px;padding:10px 18px;font-weight:600;margin-top:12px}' +
    '.m{color:#6b7a90;font-size:14px}</style>';
  if (typeof KHOA_DN === 'undefined' || !KHOA_DN || !ve) return css + '<div class="c"><b>Chưa bật đăng nhập Google.</b><p class="m">Script đăng nhập chưa có khoá hoặc link App Văn bản. Bạn báo trợ lý giúp mình.</p></div>';
  if (!email) return css + '<div class="c"><b>Chưa đọc được Gmail của bạn.</b><p class="m">Bạn đăng nhập Google trên trình duyệt rồi mở lại nút Đăng nhập bằng Google trong App Văn bản.</p><a class="b" href="' + esc_(ve) + '" target="_top">Về App Văn bản</a></div>';
  var link = ve + '?gdn=' + encodeURIComponent(ky_(email, ten));
  return css + '<div class="c"><b>Đăng nhập App Văn bản</b><p>Bạn đang dùng Gmail <b>' + esc_(email) + '</b>.</p>' +
    '<a class="b" id="di" href="' + esc_(link) + '" target="_top">Tiếp tục vào App Văn bản</a>' +
    '<p class="m">Vé đăng nhập có hạn 10 phút và dùng một lần. Nếu Gmail này chưa được gắn với tài khoản, App Văn bản sẽ báo để bạn nhờ quản trị gắn.</p></div>' +
    '<script>try{window.top.location.href=' + JSON.stringify(link) + '}catch(e){}</script>';
}
