/**
 * APP VĂN BẢN (trước là App Thông báo) · script riêng của tài khoản takikj02
 * Đưa quyết định UBND tỉnh (PDF hoặc Word) vào, app soạn thông báo của Sở Tài chính theo mẫu,
 * cho xem trước, sửa trực tiếp, xuất Word (tải về máy) và chỉ lưu Drive khi bấm "Lưu vào Drive".
 *
 * Việc đọc quyết định, soạn Word, Excel và kiểm tra số đều chạy trong trình duyệt (không gọi AI, không tốn token).
 * Máy chủ chỉ làm: đăng nhập, gửi mẫu Word/Excel và danh mục 96 xã phường, lưu tệp vào Drive khi được bấm,
 * lưu danh mục dùng chung, nguyên tắc kiểm tra và bản nháp gọn (JSON) để mở được ở máy khác.
 *
 * Tài khoản: lần đầu mở link, người mở tạo tài khoản quản trị (tên đăng nhập, mật khẩu).
 * Quản trị thêm, xoá tài khoản khác trong thẻ "Tài khoản". Mật khẩu chỉ lưu dạng băm.
 * Đăng nhập bằng Google: quản trị gắn Gmail cho tài khoản; vé từ script phụ app-thong-bao/dang-nhap (xem dnGoogle_).
 * Thư mục Drive "APP THONG BAO/thong-bao-luu" tự tạo lần đầu bấm "Lưu vào Drive".
 */
var TB = {
  ROOT_NAME: 'APP THONG BAO',
  SAVE_NAME: 'thong-bao-luu',
  SESSION_DAYS: 30
};

function doGet() {
  return HtmlService.createHtmlOutputFromFile('app-thong-bao')
    .setTitle('App Văn bản')
    .addMetaTag('viewport', 'width=device-width, initial-scale=1')
    .setXFrameOptionsMode(HtmlService.XFrameOptionsMode.DEFAULT);
}

/* Mọi yêu cầu từ trang đi qua đây: nhận chuỗi JSON, trả chuỗi JSON. */
function api(q) {
  var o;
  try { o = JSON.parse(q); } catch (e) { return out_({ ok: false, msg: 'Yêu cầu không đọc được.' }); }
  try {
    switch (o.a) {
      case 'trangThai': return out_({ ok: true, coTaiKhoan: Object.keys(users_()).length > 0, ver: ver_() });
      case 'taoQuanTri': return out_(taoQuanTri_(o));
      case 'dangNhap': return out_(dangNhap_(o));
      case 'cauHinhDn': return out_(cauHinhDn_());
      case 'dnGoogle': return out_(dnGoogle_(o));
    }
    var u = authUser_(o.tok);
    if (!u) return out_({ ok: false, err: 'auth', msg: 'Phiên đăng nhập đã hết, bạn đăng nhập lại nhé.' });
    switch (o.a) {
      case 'me': return out_({ ok: true, user: u, ver: ver_() });
      case 'mau': return out_(mau_());
      case 'luu': return out_(luu_(o, u));
      case 'quyTac': return out_(quyTac_());
      case 'luuQuyTac': return out_(luuQuyTac_(o, u));
      case 'dmChung': return out_(dmChung_());
      case 'luuDmChung': return out_(luuDmChung_(o, u));
      case 'nhapDs': return out_(nhapDs_(u));
      case 'nhapLuu': return out_(nhapLuu_(o, u));
      case 'nhapXoa': return out_(nhapXoa_(o, u));
      case 'soDs': return out_(soDs_());
      case 'soGhi': return out_(soGhi_(o, u));
      case 'soSua': return out_(soSua_(o, u));
      case 'soXoa': return out_(soXoa_(o, u));
      case 'dsTaiKhoan': return out_(dsTaiKhoan_(u));
      case 'themTaiKhoan': return out_(themTaiKhoan_(o, u));
      case 'xoaTaiKhoan': return out_(xoaTaiKhoan_(o, u));
      case 'doiMatKhau': return out_(doiMatKhau_(o, u));
      case 'ganGmail': return out_(ganGmail_(o, u));
      default: return out_({ ok: false, msg: 'Không rõ yêu cầu: ' + o.a });
    }
  } catch (e) {
    return out_({ ok: false, err: 'server', msg: 'Lỗi máy chủ: ' + (e && e.message ? e.message : e) });
  }
}

/* ---------- mẫu và danh mục ---------- */
function mau_() {
  if (typeof MAU_DATA === 'undefined') return { ok: false, msg: 'Thiếu tệp mẫu trong dự án script (mau-data.js).' };
  return { ok: true, files: MAU_DATA.files, danhMuc: MAU_DATA.danhMuc, ngayMau: MAU_DATA.ngay };
}

/* ---------- nguyên tắc kiểm tra do người dùng tự thêm (App Văn bản, KK37 21/12/2026) ----------
   Lưu một chuỗi JSON trong Script Properties (khóa QUY_TAC). Mọi tài khoản đọc được; chỉ quản trị sửa. */
function quyTac_() {
  var t = PropertiesService.getScriptProperties().getProperty('QUY_TAC');
  var ds = null;
  try { ds = t ? JSON.parse(t) : null; } catch (e) { ds = null; }
  return { ok: true, ds: ds };
}
function luuQuyTac_(o, me) {
  if (me.role !== 'admin') return { ok: false, msg: 'Chỉ quản trị sửa được nguyên tắc kiểm tra.' };
  if (!Array.isArray(o.ds)) return { ok: false, msg: 'Danh sách nguyên tắc không hợp lệ.' };
  var t = JSON.stringify(o.ds.slice(0, 300));
  if (t.length > 8500) return { ok: false, msg: 'Danh sách nguyên tắc quá dài, bạn bớt vài nguyên tắc nhé.' };
  PropertiesService.getScriptProperties().setProperty('QUY_TAC', t);
  return { ok: true };
}

/* ---------- danh mục dùng chung (App Văn bản vòng 2, KK37 21/12/2026) ----------
   dp: danh mục mã dự phòng; nguon: đoạn mã nguồn tỉnh cho phiếu TABMIS; pp: phó phòng Ngân sách phụ trách từng xã.
   Lưu Script Properties (DM_DP, DM_NGUON, DM_PP). Mọi tài khoản đọc; chỉ quản trị sửa. */
var DM_KHOA = { dp: 'DM_DP', nguon: 'DM_NGUON', pp: 'DM_PP' };
function dmChung_() {
  var p = PropertiesService.getScriptProperties(), out = { ok: true };
  Object.keys(DM_KHOA).forEach(function (k) {
    var t = p.getProperty(DM_KHOA[k]);
    try { out[k] = t ? JSON.parse(t) : null; } catch (e) { out[k] = null; }
  });
  return out;
}
function luuDmChung_(o, me) {
  if (me.role !== 'admin') return { ok: false, msg: 'Chỉ quản trị sửa được danh mục.' };
  var khoa = DM_KHOA[o.loai];
  if (!khoa) return { ok: false, msg: 'Không rõ loại danh mục.' };
  if (o.ds === null || typeof o.ds !== 'object') return { ok: false, msg: 'Danh mục không hợp lệ.' };
  var t = JSON.stringify(o.ds);
  if (t.length > 8500) return { ok: false, msg: 'Danh mục quá dài.' };
  PropertiesService.getScriptProperties().setProperty(khoa, t);
  return { ok: true };
}

/* ---------- bản nháp trên máy chủ: mỗi tài khoản một tệp JSON nhỏ trong "APP THONG BAO/nhap" ----------
   Chỉ lưu thông tin gọn (số QĐ, xã, số tiền, chỗ sửa), không lưu tệp quyết định. Tối đa 60 bản mỗi tài khoản. */
function nhapFile_(u) {
  var p = PropertiesService.getScriptProperties(), k = 'NHAP_' + u.username, id = p.getProperty(k);
  if (id) try { var f0 = DriveApp.getFileById(id); if (!f0.isTrashed()) return f0; } catch (e) {}
  var root = folderByName_(DriveApp.getRootFolder(), TB.ROOT_NAME), dir = folderByName_(root, 'nhap');
  var name = u.username + '.json', it = dir.getFilesByName(name), f = null;
  while (it.hasNext()) { var x = it.next(); if (!x.isTrashed()) { f = x; break; } }
  if (!f) f = dir.createFile(name, '[]', 'application/json');
  p.setProperty(k, f.getId());
  return f;
}
function docNhap_(f) { try { var d = JSON.parse(f.getBlob().getDataAsString('UTF-8') || '[]'); return Array.isArray(d) ? d : []; } catch (e) { return []; } }
function nhapDs_(u) { return { ok: true, ds: docNhap_(nhapFile_(u)) }; }
function nhapLuu_(o, u) {
  var rec = o.rec;
  if (!rec || !rec.id) return { ok: false, msg: 'Thiếu bản nháp.' };
  var lock = LockService.getScriptLock(); lock.waitLock(10000);
  try {
    var f = nhapFile_(u), ds = docNhap_(f).filter(function (x) { return x && x.id !== rec.id; });
    ds.unshift(rec);
    ds = ds.slice(0, 60);
    var t = JSON.stringify(ds);
    while (t.length > 4000000 && ds.length > 1) { ds.pop(); t = JSON.stringify(ds); }
    f.setContent(t);
    return { ok: true };
  } finally { lock.releaseLock(); }
}
function nhapXoa_(o, u) {
  var lock = LockService.getScriptLock(); lock.waitLock(10000);
  try {
    var f = nhapFile_(u), ds = docNhap_(f).filter(function (x) { return x && x.id !== o.id; });
    f.setContent(JSON.stringify(ds));
    return { ok: true };
  } finally { lock.releaseLock(); }
}

/* ---------- sổ theo dõi chung (KK37, H duyệt 07:14 22/12/2026) ----------
   Một tệp JSON chung cho mọi tài khoản: APP THONG BAO/so-theo-doi.json.
   Mỗi bản ghi là một thông báo đã xuất, rows là các khoản theo nguồn, mã. */
function soFile_() {
  var p = PropertiesService.getScriptProperties(), id = p.getProperty('SO_THEO_DOI');
  if (id) try { var f0 = DriveApp.getFileById(id); if (!f0.isTrashed()) return f0; } catch (e) {}
  var root = folderByName_(DriveApp.getRootFolder(), TB.ROOT_NAME), name = 'so-theo-doi.json', it = root.getFilesByName(name), f = null;
  while (it.hasNext()) { var x = it.next(); if (!x.isTrashed()) { f = x; break; } }
  if (!f) f = root.createFile(name, '[]', 'application/json');
  p.setProperty('SO_THEO_DOI', f.getId());
  return f;
}
function soDs_() { return { ok: true, ds: docNhap_(soFile_()) }; }
function soGhi_(o, u) {
  var rec = o.rec;
  if (!rec || !rec.id || !Array.isArray(rec.rows)) return { ok: false, msg: 'Thiếu dữ liệu sổ.' };
  var lock = LockService.getScriptLock(); lock.waitLock(10000);
  try {
    var f = soFile_(), ds = docNhap_(f), cu = null;
    ds = ds.filter(function (x) { if (x && x.id === rec.id) { cu = x; return false; } return !!x; });
    if (cu) {
      if (!rec.soTb) rec.soTb = cu.soTb || '';
      var gd = {}; (cu.rows || []).forEach(function (r) { if (r.soGd) gd[r.p] = r.soGd; });
      rec.rows.forEach(function (r) { if (!r.soGd && gd[r.p]) r.soGd = gd[r.p]; });
      rec.tao = cu.tao || rec.tao;
    }
    rec.nguoi = rec.nguoi || u.username; rec.sua = Date.now();
    ds.unshift(rec);
    f.setContent(JSON.stringify(ds));
    return { ok: true, rec: rec };
  } finally { lock.releaseLock(); }
}
function soSua_(o, u) {
  var lock = LockService.getScriptLock(); lock.waitLock(10000);
  try {
    var f = soFile_(), ds = docNhap_(f), rec = null;
    ds.forEach(function (x) { if (x && x.id === o.id) rec = x; });
    if (!rec) return { ok: false, msg: 'Không thấy dòng này trong sổ.' };
    if (o.soTb !== undefined) rec.soTb = String(o.soTb || '').slice(0, 60);
    if (o.soGd !== undefined) (rec.rows || []).forEach(function (r) { if (String(r.p) === String(o.p)) r.soGd = String(o.soGd || '').slice(0, 60); });
    rec.sua = Date.now(); rec.nguoiSua = u.username;
    f.setContent(JSON.stringify(ds));
    return { ok: true, rec: rec };
  } finally { lock.releaseLock(); }
}
function soXoa_(o, u) {
  var lock = LockService.getScriptLock(); lock.waitLock(10000);
  try {
    var f = soFile_(), ds = docNhap_(f), rec = null;
    ds.forEach(function (x) { if (x && x.id === o.id) rec = x; });
    if (!rec) return { ok: true };
    if (u.role !== 'admin' && rec.nguoi !== u.username) return { ok: false, msg: 'Chỉ người xuất hoặc quản trị mới xóa được dòng này.' };
    f.setContent(JSON.stringify(ds.filter(function (x) { return x && x.id !== o.id; })));
    return { ok: true };
  } finally { lock.releaseLock(); }
}

/* ---------- lưu vào Drive: chỉ khi người dùng bấm ---------- */
function luu_(o, u) {
  var name = String(o.name || 'thong-bao.docx').replace(/[\\\/:*?"<>|]/g, ' ').slice(0, 150);
  var mime = /\.xlsx$/i.test(name) ? 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
    : 'application/vnd.openxmlformats-officedocument.wordprocessingml.document';
  var blob = Utilities.newBlob(Utilities.base64Decode(o.b64 || ''), mime, name);
  var folder = saveFolder_(), f = folder.createFile(blob);
  f.setDescription('Lưu từ App Thông báo bởi ' + u.username + ' lúc ' + Utilities.formatDate(new Date(), 'Asia/Ho_Chi_Minh', 'HH:mm dd/MM/yyyy'));
  return { ok: true, url: f.getUrl(), folder: folder.getUrl(), name: name };
}
function saveFolder_() {
  var p = PropertiesService.getScriptProperties(), id = p.getProperty('SAVE_FOLDER');
  if (id) try { var f = DriveApp.getFolderById(id); if (!f.isTrashed()) return f; } catch (e) {}
  var root = folderByName_(DriveApp.getRootFolder(), TB.ROOT_NAME), sub = folderByName_(root, TB.SAVE_NAME);
  p.setProperty('SAVE_FOLDER', sub.getId());
  return sub;
}
function folderByName_(parent, name) {
  var it = parent.getFoldersByName(name);
  while (it.hasNext()) { var f = it.next(); if (!f.isTrashed()) return f; }
  return parent.createFolder(name);
}

/* ---------- tài khoản ---------- */
function users_() {
  try { return JSON.parse(PropertiesService.getScriptProperties().getProperty('USERS') || '{}'); } catch (e) { return {}; }
}
function saveUsers_(u) { PropertiesService.getScriptProperties().setProperty('USERS', JSON.stringify(u)); }
function secret_() {
  var p = PropertiesService.getScriptProperties(), s = p.getProperty('SECRET');
  if (!s) { s = Utilities.getUuid() + Utilities.getUuid(); p.setProperty('SECRET', s); }
  return s;
}
function hash_(pw, salt) {
  var b = Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, salt + '|' + pw, Utilities.Charset.UTF_8);
  return Utilities.base64Encode(b);
}
function normName_(s) { return String(s || '').trim().toLowerCase(); }
function checkPw_(pw) { if (String(pw || '').length < 6) throw new Error('Mật khẩu cần ít nhất 6 ký tự.'); }
function taoQuanTri_(o) {
  var lock = LockService.getScriptLock(); lock.waitLock(10000);
  try {
    var us = users_();
    if (Object.keys(us).length) return { ok: false, msg: 'App đã có tài khoản quản trị. Bạn đăng nhập nhé.' };
    var name = normName_(o.username);
    if (!/^[a-z0-9._-]{3,30}$/.test(name)) return { ok: false, msg: 'Tên đăng nhập 3 đến 30 ký tự, chỉ chữ không dấu, số, dấu chấm, gạch.' };
    checkPw_(o.password);
    var salt = Utilities.getUuid();
    us[name] = { salt: salt, hash: hash_(o.password, salt), role: 'admin', ten: String(o.ten || name).slice(0, 60), tao: Date.now() };
    saveUsers_(us);
    return { ok: true, tok: token_(name), user: pub_(name, us[name]) };
  } finally { lock.releaseLock(); }
}
function dangNhap_(o) {
  var us = users_(), name = normName_(o.username), u = us[name];
  if (!u || u.hash !== hash_(String(o.password || ''), u.salt)) {
    Utilities.sleep(600);
    return { ok: false, msg: 'Sai tên đăng nhập hoặc mật khẩu.' };
  }
  ghiLanVao_(name, 'mật khẩu');
  return { ok: true, tok: token_(name), user: pub_(name, u) };
}
function ghiLanVao_(name, cach) {
  try {
    var lock = LockService.getScriptLock(); lock.waitLock(5000);
    try { var us = users_(); if (us[name]) { us[name].vao = Date.now(); us[name].cach = cach; saveUsers_(us); } } finally { lock.releaseLock(); }
  } catch (e) {}
}

/* ---------- đăng nhập bằng Google (Gmail) ----------
 * Script phụ "App Van ban dang nhap" (thư mục app-thong-bao/dang-nhap) chạy dưới quyền người bấm,
 * chỉ xin quyền xem email, ký vé HMAC bằng KHOA_DN rồi chuyển về link này với ?gdn=<vé>.
 * KHOA_DN, DN_URL do robot ghi vào tệp khoa-dn.js (từ GitHub secret), hoặc Script Properties DN_KHOA, DN_URL.
 * App chỉ cho vào khi Gmail đã được quản trị gắn với một tài khoản (ganGmail). */
function khoaDn_() { return (typeof KHOA_DN !== 'undefined' && KHOA_DN) || PropertiesService.getScriptProperties().getProperty('DN_KHOA') || ''; }
function dnUrl_() { return (typeof DN_URL !== 'undefined' && DN_URL) || PropertiesService.getScriptProperties().getProperty('DN_URL') || ''; }
function cauHinhDn_() {
  var url = khoaDn_() ? dnUrl_() : '', ve = '';
  try { ve = ScriptApp.getService().getUrl() || ''; } catch (e) {}
  return { ok: true, url: url, ve: ve };
}
function dnGoogle_(o) {
  var k = khoaDn_();
  if (!k) return { ok: false, msg: 'App chưa bật đăng nhập bằng Google.' };
  var p = String(o.ve || '').split('.');
  if (p.length !== 2) return { ok: false, msg: 'Vé đăng nhập Google không hợp lệ.' };
  var body;
  try { body = Utilities.newBlob(Utilities.base64DecodeWebSafe(p[0])).getDataAsString(); } catch (e) { return { ok: false, msg: 'Vé đăng nhập Google không hợp lệ.' }; }
  var sig = Utilities.base64EncodeWebSafe(Utilities.computeHmacSha256Signature(body, k));
  if (sig !== p[1]) return { ok: false, msg: 'Vé đăng nhập Google không hợp lệ.' };
  var b = body.split('|'), email = normName_(b[0]), t = +b[1], nonce = b[2] || '';
  if (!email || !(t > Date.now() - 10 * 60000) || t > Date.now() + 60000) return { ok: false, msg: 'Vé đăng nhập Google đã hết hạn, bạn bấm Đăng nhập bằng Google lại nhé.' };
  var c = CacheService.getScriptCache();
  if (c.get('dn_' + nonce)) return { ok: false, msg: 'Vé này đã dùng rồi, bạn bấm Đăng nhập bằng Google lại nhé.' };
  c.put('dn_' + nonce, '1', 1200);
  var us = users_(), name = Object.keys(us).filter(function (n) { return normName_(us[n].gmail) === email; })[0];
  if (!name) return { ok: false, msg: 'Gmail ' + email + ' chưa được gắn với tài khoản nào. Bạn nhờ quản trị gắn ở mục Tài khoản.' };
  ghiLanVao_(name, 'Google');
  return { ok: true, tok: token_(name), user: pub_(name, us[name]) };
}
function ganGmail_(o, me) {
  if (me.role !== 'admin') return { ok: false, msg: 'Chỉ quản trị gắn được Gmail.' };
  var name = normName_(o.username), g = normName_(o.gmail);
  if (g && !/^[^@\s]+@[^@\s]+\.[a-z]{2,}$/.test(g)) return { ok: false, msg: 'Gmail chưa đúng dạng, ví dụ ten@gmail.com.' };
  var lock = LockService.getScriptLock(); lock.waitLock(10000);
  try {
    var us = users_();
    if (!us[name]) return { ok: false, msg: 'Không thấy tài khoản ' + name + '.' };
    var trung = g && Object.keys(us).filter(function (n) { return n !== name && normName_(us[n].gmail) === g; })[0];
    if (trung) return { ok: false, msg: 'Gmail này đã gắn cho tài khoản "' + trung + '". Một Gmail chỉ gắn được một tài khoản.' };
    us[name].gmail = g; saveUsers_(us);
    return dsTaiKhoan_(me);
  } finally { lock.releaseLock(); }
}
function token_(name) {
  var exp = Date.now() + TB.SESSION_DAYS * 86400000, body = name + '|' + exp;
  var sig = Utilities.base64EncodeWebSafe(Utilities.computeHmacSha256Signature(body, secret_()));
  return Utilities.base64EncodeWebSafe(body) + '.' + sig;
}
function authUser_(tok) {
  if (!tok) return null;
  var parts = String(tok).split('.');
  if (parts.length !== 2) return null;
  var body;
  try { body = Utilities.newBlob(Utilities.base64DecodeWebSafe(parts[0])).getDataAsString(); } catch (e) { return null; }
  var sig = Utilities.base64EncodeWebSafe(Utilities.computeHmacSha256Signature(body, secret_()));
  if (sig !== parts[1]) return null;
  var bits = body.split('|');
  if (+bits[1] < Date.now()) return null;
  var us = users_(), u = us[bits[0]];
  return u ? pub_(bits[0], u) : null;
}
function pub_(name, u) { return { username: name, ten: u.ten || name, role: u.role, gmail: u.gmail || '', vao: u.vao || 0, cach: u.cach || '' }; }
function dsTaiKhoan_(me) {
  if (me.role !== 'admin') return { ok: false, msg: 'Chỉ quản trị xem được danh sách tài khoản.' };
  var us = users_();
  return { ok: true, ds: Object.keys(us).map(function (k) { return pub_(k, us[k]); }) };
}
function themTaiKhoan_(o, me) {
  if (me.role !== 'admin') return { ok: false, msg: 'Chỉ quản trị thêm được tài khoản.' };
  var name = normName_(o.username);
  if (!/^[a-z0-9._-]{3,30}$/.test(name)) return { ok: false, msg: 'Tên đăng nhập 3 đến 30 ký tự, chỉ chữ không dấu, số, dấu chấm, gạch.' };
  checkPw_(o.password);
  var lock = LockService.getScriptLock(); lock.waitLock(10000);
  try {
    var us = users_();
    if (us[name]) return { ok: false, msg: 'Tên đăng nhập này đã có.' };
    var g = normName_(o.gmail);
    if (g) { var tr = Object.keys(us).filter(function (n) { return normName_(us[n].gmail) === g; })[0]; if (tr) return { ok: false, msg: 'Gmail này đã gắn cho tài khoản "' + tr + '". Một Gmail chỉ gắn được một tài khoản.' }; }
    var salt = Utilities.getUuid();
    us[name] = { salt: salt, hash: hash_(o.password, salt), role: o.role === 'admin' ? 'admin' : 'user', ten: String(o.ten || name).slice(0, 60), tao: Date.now(), gmail: g };
    saveUsers_(us);
    return dsTaiKhoan_(me);
  } finally { lock.releaseLock(); }
}
function xoaTaiKhoan_(o, me) {
  if (me.role !== 'admin') return { ok: false, msg: 'Chỉ quản trị xoá được tài khoản.' };
  var name = normName_(o.username);
  if (name === me.username) return { ok: false, msg: 'Không tự xoá tài khoản đang dùng.' };
  var lock = LockService.getScriptLock(); lock.waitLock(10000);
  try { var us = users_(); delete us[name]; saveUsers_(us); return dsTaiKhoan_(me); } finally { lock.releaseLock(); }
}
function doiMatKhau_(o, me) {
  var lock = LockService.getScriptLock(); lock.waitLock(10000);
  try {
    var us = users_(), u = us[me.username];
    if (!u || u.hash !== hash_(String(o.cu || ''), u.salt)) return { ok: false, msg: 'Mật khẩu cũ chưa đúng.' };
    checkPw_(o.moi);
    u.salt = Utilities.getUuid(); u.hash = hash_(o.moi, u.salt); saveUsers_(us);
    return { ok: true };
  } finally { lock.releaseLock(); }
}

/* ---------- tiện ích ---------- */
function ver_() { return String((typeof BUILD_TS !== 'undefined') ? BUILD_TS : 0); }
function out_(o) { return JSON.stringify(o); }
