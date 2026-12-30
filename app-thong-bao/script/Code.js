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
      case 'dangKy': return out_(dangKy_(o));
      case 'dkGoogle': return out_(dkGoogle_(o));
      case 'quenMk': return out_(quenMk_(o));
    }
    var u = authUser_(o.tok);
    if (!u) return out_({ ok: false, err: 'auth', msg: 'Phiên đăng nhập đã hết, bạn đăng nhập lại nhé.' });
    switch (o.a) {
      case 'me': return out_({ ok: true, user: u, ver: ver_(), tok: giaHan_(o.tok, u) });
      case 'mau': return out_(mau_());
      case 'luu': return out_(luu_(o, u));
      case 'quyTac': return out_(quyTac_());
      case 'luuQuyTac': return out_(luuQuyTac_(o, u));
      case 'dmChung': return out_(dmChung_());
      case 'luuDmChung': return out_(luuDmChung_(o, u));
      case 'ndv': return out_(ndv_(u));
      case 'ndvLuu': return out_(ndvLuu_(o, u));
      case 'ndvGhi': return out_(ndvGhi_(o, u));
      case 'ndvKiem': return out_(ndvKiem_(o, u));
      case 'suaTayGhi': return out_(suaTayGhi_(o, u));
      case 'suaTayDs': return out_(suaTayDs_(u));
      case 'nhatKyDs': return out_(nhatKyDs_(u));
      case 'saoLuu': return out_(saoLuu_(u));
      case 'nhapDs': return out_(nhapDs_(u));
      case 'nhapTatCa': return out_(nhapTatCa_(u));
      case 'nhapLuu': return out_(nhapLuu_(o, u));
      case 'nhapXoa': return out_(nhapXoa_(o, u));
      case 'soDs': return out_(soDs_());
      case 'soGhi': return out_(soGhi_(o, u));
      case 'soSua': return out_(soSua_(o, u));
      case 'soXoa': return out_(soXoa_(o, u));
      case 'tc': return out_(tc_(o, u));
      case 'bcTrang': return out_(bcTrang_(u));
      case 'datQuyenBc': return out_(datQuyenBc_(o, u));
      case 'doiQuyen': return out_(doiQuyen_(o, u));
      case 'datKyHieu': return out_(datKyHieu_(o, u));
      case 'dsTaiKhoan': return out_(dsTaiKhoan_(u));
      case 'themTaiKhoan': return out_(themTaiKhoan_(o, u));
      case 'xoaTaiKhoan': return out_(xoaTaiKhoan_(o, u));
      case 'doiMatKhau': return out_(doiMatKhau_(o, u));
      case 'ganGmail': return out_(ganGmail_(o, u));
      case 'yeuCauDs': return out_(yeuCauDs_(u));
      case 'duyetYc': return out_(duyetYc_(o, u));
      case 'boYc': return out_(boYc_(o, u));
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
  if (me.role !== 'admin') return { ok: false, msg: 'Nguyên tắc kiểm tra là nguyên tắc cốt lõi, chỉ quản trị sửa được.' };
  if (!Array.isArray(o.ds)) return { ok: false, msg: 'Danh sách nguyên tắc không hợp lệ.' };
  var t = JSON.stringify(o.ds.slice(0, 300));
  if (t.length > 8500) return { ok: false, msg: 'Danh sách nguyên tắc quá dài, bạn bớt vài nguyên tắc nhé.' };
  PropertiesService.getScriptProperties().setProperty('QUY_TAC', t);
  nhatKy_(me, 'Nguyên tắc kiểm tra: ' + o.ds.length + ' nguyên tắc (' + o.ds.filter(function (x) { return x && x.bat; }).length + ' bật)');
  return { ok: true };
}

/* ---------- danh mục dùng chung (App Văn bản vòng 2, KK37 21/12/2026) ----------
   dp: danh mục mã dự phòng; nguon: đoạn mã nguồn tỉnh cho phiếu TABMIS; pp: phó phòng Ngân sách phụ trách từng xã.
   cs: danh mục chính sách cho tờ trình; cc: danh mục căn cứ cho tờ trình, dự thảo QĐ (GĐ2, H duyệt 18:56 24/12/2026).
   Lưu Script Properties (DM_DP, DM_NGUON, DM_PP, DM_CS, DM_CC). Mọi tài khoản đọc; chỉ quản trị sửa.
   Danh mục dài hơn 8.500 ký tự (căn cứ) cắt thành mảnh DM_CC_1, DM_CC_2...; ô chính ghi {"_n": số mảnh}. */
var DM_KHOA = { dp: 'DM_DP', nguon: 'DM_NGUON', pp: 'DM_PP', cs: 'DM_CS', cc: 'DM_CC' };
var DM_CHI_QT = { dp: 1, cs: 1, cc: 1 };
function docDm_(p, khoa) {
  var t = p.getProperty(khoa);
  if (!t) return null;
  try {
    var v = JSON.parse(t);
    if (v && typeof v === 'object' && !Array.isArray(v) && v._n) {
      var s = '';
      for (var i = 1; i <= v._n; i++) s += p.getProperty(khoa + '_' + i) || '';
      return JSON.parse(s);
    }
    return v;
  } catch (e) { return null; }
}
function dmChung_() {
  var p = PropertiesService.getScriptProperties(), out = { ok: true };
  Object.keys(DM_KHOA).forEach(function (k) { out[k] = docDm_(p, DM_KHOA[k]); });
  return out;
}
/* H 23/12: Phó quản trị (role 'pho') dùng như quản trị, trừ: sửa nguyên tắc cốt lõi (nguyên tắc kiểm tra, quy tắc mã dự phòng),
   cấp và quản lý tài khoản, theo dõi hồ sơ của các tài khoản */
function laQL_(u) { return u.role === 'admin' || u.role === 'pho'; }
function luuDmChung_(o, me) {
  if (!laQL_(me)) return { ok: false, msg: 'Chỉ quản trị, phó quản trị sửa được danh mục.' };
  if (DM_CHI_QT[o.loai] && me.role !== 'admin') return { ok: false, msg: o.loai === 'dp' ? 'Quy tắc mã dự phòng là nguyên tắc cốt lõi, chỉ quản trị sửa được.' : 'Danh mục chính sách, căn cứ chỉ quản trị sửa được.' };
  var khoa = DM_KHOA[o.loai];
  if (!khoa) return { ok: false, msg: 'Không rõ loại danh mục.' };
  if (o.ds === null || typeof o.ds !== 'object') return { ok: false, msg: 'Danh mục không hợp lệ.' };
  var t = JSON.stringify(o.ds), p = PropertiesService.getScriptProperties(), MANH = 8000;
  if (t.length > 8500 && !(o.loai === 'cs' || o.loai === 'cc')) return { ok: false, msg: 'Danh mục quá dài.' };
  if (t.length > 80000) return { ok: false, msg: 'Danh mục quá dài.' };
  ghiDm_(p, khoa, t);
  nhatKy_(me, 'Danh mục ' + ({ dp: 'mã dự phòng', nguon: 'mã nguồn tỉnh', pp: 'phó phòng phụ trách', cs: 'chính sách', cc: 'căn cứ' }[o.loai] || o.loai) + ': ' + (Array.isArray(o.ds) ? o.ds.length + ' dòng' : 'đã lưu'));
  return { ok: true };
}
function ghiDm_(p, khoa, t) {
  var MANH = 8000, cu = p.getProperty(khoa), nCu = 0;
  try { var v = cu && JSON.parse(cu); if (v && v._n) nCu = v._n; } catch (e) {}
  if (t.length <= 8500) {
    p.setProperty(khoa, t);
  } else {
    var n = Math.ceil(t.length / MANH), m = {};
    for (var i = 1; i <= n; i++) m[khoa + '_' + i] = t.slice((i - 1) * MANH, i * MANH);
    m[khoa] = JSON.stringify({ _n: n });
    p.setProperties(m);
    for (var j = n + 1; j <= nCu; j++) p.deleteProperty(khoa + '_' + j);
    return;
  }
  for (var k = 1; k <= nCu; k++) p.deleteProperty(khoa + '_' + k);
}

/* ---------- nguồn đơn vị (KK37, H duyệt 10:42 26/12/2026) ----------
   Theo dõi số dư nguồn của đơn vị dự toán cấp tỉnh (như giảm chi VPTU QĐ 21798). Lưu Script Property NDV (cắt mảnh như danh mục):
   {nguon:[{id,dv,loai,so,kh,ngay,khoan,tien,ghi}], dung:[{id,nguon,ngay,vb,nd,tien,tt:'dang'|'qd'|'khong',tu:'tay'|'app',hs,soQd,ai,luc}]}
   Chỉ quản trị xem, sửa. Mọi tài khoản: app tự ghi dòng "đang trình" khi xuất (ndvGhi, một dòng mỗi hồ sơ) và hỏi còn đủ số dư không (ndvKiem);
   tài khoản không phải quản trị chỉ nhận đủ hay vượt, không nhận số. */
function ndvDoc_() {
  var v = docDm_(PropertiesService.getScriptProperties(), 'NDV');
  if (!v || typeof v !== 'object' || Array.isArray(v)) v = {};
  if (!Array.isArray(v.nguon)) v.nguon = [];
  if (!Array.isArray(v.dung)) v.dung = [];
  return v;
}
function ndv_(me) {
  if (me.role !== 'admin') return { ok: false, msg: 'Chỉ quản trị xem được nguồn đơn vị.' };
  return { ok: true, d: ndvDoc_() };
}
function ndvLuu_(o, me) {
  if (me.role !== 'admin') return { ok: false, msg: 'Chỉ quản trị sửa được nguồn đơn vị.' };
  var d = o.d;
  if (!d || !Array.isArray(d.nguon) || !Array.isArray(d.dung)) return { ok: false, msg: 'Dữ liệu nguồn không hợp lệ.' };
  var t = JSON.stringify({ nguon: d.nguon, dung: d.dung });
  if (t.length > 200000) return { ok: false, msg: 'Dữ liệu nguồn quá dài.' };
  var lock = LockService.getScriptLock(); lock.waitLock(10000);
  try { ghiDm_(PropertiesService.getScriptProperties(), 'NDV', t); } finally { lock.releaseLock(); }
  nhatKy_(me, 'Nguồn đơn vị: ' + d.nguon.length + ' nguồn, ' + d.dung.length + ' dòng đã dùng');
  return { ok: true };
}
function ndvTim_(d, dv, so) {
  for (var i = 0; i < d.nguon.length; i++) { var n = d.nguon[i]; if (n.dv === dv && String(n.so) === String(so)) return n; }
  return null;
}
function ndvCon_(d, n, boHs) {
  var da = 0;
  d.dung.forEach(function (x) { if (x.nguon === n.id && x.tt !== 'khong' && !(boHs && x.hs === boHs)) da += (+x.tien || 0); });
  return (+n.tien || 0) - da;
}
function ndvKiem_(o, me) {
  var d = ndvDoc_(), tong = {}, out = [];
  (o.ds || []).forEach(function (k) { var n = ndvTim_(d, k.dv, k.so); if (n) tong[n.id] = (tong[n.id] || 0) + (+k.tien || 0); });
  (o.ds || []).forEach(function (k) {
    var n = ndvTim_(d, k.dv, k.so);
    if (!n) { out.push({ co: false }); return; }
    var con = ndvCon_(d, n, o.hs), r = { co: true, du: tong[n.id] <= con, ten: n.ten || '' }; // ten: tên nguồn ghi vào Tờ trình, QĐ (H 30/12)
    if (me.role === 'admin') { r.con = con; r.giao = +n.tien || 0; }
    out.push(r);
  });
  return { ok: true, ds: out };
}
function ndvGhi_(o, me) {
  if (!o.hs || !(+o.tien > 0)) return { ok: false, msg: 'Thiếu hồ sơ hoặc số tiền.' };
  var lock = LockService.getScriptLock(); lock.waitLock(10000);
  try {
    var d = ndvDoc_(), n = ndvTim_(d, o.dv, o.so);
    if (!n) return { ok: true, co: false };
    var x = null;
    d.dung.forEach(function (u) { if ((u.hs === o.hs || u.hsQd === o.hs) && u.nguon === n.id) x = u; });
    if (o.qd) {
      /* H 26/12: thông báo từ QĐ dùng nguồn này -> dòng đang trình cùng số tiền chuyển Đã QĐ; không có thì thêm dòng Đã QĐ */
      if (!x) d.dung.forEach(function (u) { if (!x && u.nguon === n.id && u.tt === 'dang' && (+u.tien || 0) === +o.tien) x = u; });
      if (x) { x.tt = 'qd'; x.hsQd = String(o.hs); x.qd = String(o.qd); if (String(x.vb || '').indexOf('QĐ ' + o.qd) < 0) x.vb = (x.vb ? x.vb + '; ' : '') + 'QĐ ' + o.qd; }
      else d.dung.push({ id: 'u' + Date.now(), nguon: n.id, ngay: String(o.ngay || ''), vb: String(o.vb || ''), nd: String(o.nd || ''), tien: +o.tien, tt: 'qd', tu: 'app', hs: String(o.hs), qd: String(o.qd), ai: me.username, luc: Date.now() });
      ghiDm_(PropertiesService.getScriptProperties(), 'NDV', JSON.stringify(d));
      return { ok: true, co: true };
    }
    if (x) {
      if (x.tt !== 'qd') { x.tien = +o.tien; x.nd = String(o.nd || x.nd || ''); x.vb = String(o.vb || x.vb || ''); x.ngay = String(o.ngay || x.ngay || ''); if (x.tt === 'khong') x.tt = 'dang'; }
    } else {
      d.dung.push({ id: 'u' + Date.now(), nguon: n.id, ngay: String(o.ngay || ''), vb: String(o.vb || ''), nd: String(o.nd || ''), tien: +o.tien, tt: 'dang', tu: 'app', hs: String(o.hs), ai: me.username, luc: Date.now() });
    }
    ghiDm_(PropertiesService.getScriptProperties(), 'NDV', JSON.stringify(d));
    return { ok: true, co: true };
  } finally { lock.releaseLock(); }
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
/* H 23/12: quản trị xem được hồ sơ, bản nháp và bản đã xuất của mọi tài khoản (mỗi tài khoản một tệp nhap/<tên>.json) */
function nhapTatCa_(me) {
  if (me.role !== 'admin') return { ok: false, msg: 'Chỉ quản trị xem được hồ sơ của mọi tài khoản.' };
  var us = users_(), root = folderByName_(DriveApp.getRootFolder(), TB.ROOT_NAME), dir = folderByName_(root, 'nhap'), it = dir.getFiles(), out = [], thay = {};
  while (it.hasNext()) {
    var f = it.next(); if (f.isTrashed()) continue;
    var m = /^(.+)\.json$/.exec(f.getName()); if (!m) continue;
    var name = m[1]; if (thay[name]) continue; thay[name] = 1;
    docNhap_(f).forEach(function (r) { if (r && r.id) { r.chu = name; r.chuTen = (us[name] && us[name].ten) || name; out.push(r); } });
  }
  return { ok: true, ds: out };
}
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
    if (o.noiQd !== undefined) rec.noiQd = String(o.noiQd || '').slice(0, 80);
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

/* ---------- Báo cáo thu chi hàng ngày (KK37, H duyệt 20:03 21/12 và 07:14 22/12/2026) ----------
   Trang là nguyên trang app tài chính (bc-web.js, sinh bằng bao-cao/build-bc.py), chạy trong khung của App Văn bản.
   Mọi lệnh máy chủ của trang đó đi qua lệnh 'tc' dưới đây: kiểm tài khoản App Văn bản và quyền Báo cáo thu chi,
   rồi đọc ghi CÙNG Google Sheet "APP TAI CHINH - DU LIEU" (trang kv, log) và kho tệp Drive của app tài chính.
   Không chép dữ liệu, không sửa app tài chính. Quyền: quản trị luôn đủ; người khác lap (lập), xem (chỉ xem), khong. */
var ATC = { SS_NAME: 'APP TAI CHINH - DU LIEU', CHUNK: 45000, LOG_KEEP: 2000 };
function bcQuyen_(u) { return laQL_(u) ? 'lap' : (u.bc || 'khong'); }
function atcSs_() {
  var p = PropertiesService.getScriptProperties(), id = p.getProperty('ATC_SS_ID');
  if (id) try { return SpreadsheetApp.openById(id); } catch (e) {}
  var it = DriveApp.getFilesByName(ATC.SS_NAME), ds = [];
  while (it.hasNext()) { var f = it.next(); if (!f.isTrashed() && f.getMimeType() === MimeType.GOOGLE_SHEETS) ds.push(f); }
  ds.sort(function (a, b) { return b.getLastUpdated() - a.getLastUpdated(); });
  for (var i = 0; i < ds.length; i++) {
    var ss = SpreadsheetApp.openById(ds[i].getId());
    if (ss.getSheetByName('kv') && ss.getSheetByName('log')) { p.setProperty('ATC_SS_ID', ds[i].getId()); return ss; }
  }
  throw new Error('Chưa thấy Google Sheet "' + ATC.SS_NAME + '" của app tài chính trên Drive của chủ script.');
}
function bcTrang_(u) {
  if (bcQuyen_(u) === 'khong') return { ok: false, msg: 'Tài khoản này chưa được cấp quyền Báo cáo thu chi. Nhờ quản trị cấp ở mục Tài khoản.' };
  if (typeof BC_WEB === 'undefined') return { ok: false, msg: 'Bản này chưa có trang Báo cáo thu chi.' };
  return { ok: true, b64: BC_WEB.join(''), ma: BC_MA, nguon: BC_NGUON };
}
function datQuyenBc_(o, me) {
  if (me.role !== 'admin') return { ok: false, msg: 'Chỉ quản trị cấp được quyền.' };
  var v = String(o.bc || ''), name = normName_(o.username);
  if (['lap', 'xem', 'khong'].indexOf(v) < 0) return { ok: false, msg: 'Quyền không hợp lệ.' };
  var lock = LockService.getScriptLock(); lock.waitLock(10000);
  try {
    var us = users_();
    if (!us[name]) return { ok: false, msg: 'Không thấy tài khoản ' + name + '.' };
    us[name].bc = v; saveUsers_(us);
    try { atcLog_(me, 'Cấp quyền Báo cáo thu chi', name + ': ' + ({ lap: 'Lập báo cáo', xem: 'Chỉ xem', khong: 'Không dùng' })[v]); } catch (e) {}
    return dsTaiKhoan_(me);
  } finally { lock.releaseLock(); }
}
function tc_(o, u) {
  var q = o.p || {}, a = String(o.tca || ''), quyen = bcQuyen_(u);
  if (quyen === 'khong') return { ok: false, err: 'perm', msg: 'Tài khoản này chưa được cấp quyền Báo cáo thu chi. Nhờ quản trị cấp ở mục Tài khoản.' };
  var role = u.role === 'admin' ? 'admin' : quyen === 'lap' ? 'editor' : 'viewer';
  var user = { username: u.username, name: u.ten || u.username, role: role, active: true, root: u.role === 'admin', must: false };
  var chiXem = { ok: false, err: 'perm', msg: 'Tài khoản này chỉ được xem Báo cáo thu chi, không lưu được.' };
  switch (a) {
    case 'me': return { ok: true, user: user, ver: ver_(), auto: false };
    case 'pull': return atcPull_(q, user);
    case 'push': return role === 'viewer' ? chiXem : atcPush_(q);
    case 'log': atcLog_(user, (q.e || {}).a, (q.e || {}).d); return { ok: true };
    case 'stat': return { ok: true, driveUsed: DriveApp.getStorageUsed(), driveLimit: DriveApp.getStorageLimit() };
    case 'fList': return atcFList_();
    case 'fGet': return atcFGet_(q);
    case 'fPut': return role === 'viewer' ? chiXem : atcFPut_(q);
    case 'fDel': return role === 'viewer' ? chiXem : atcFDel_(q);
    default: return { ok: false, err: 'perm', msg: 'Việc này làm ở app tài chính.' };
  }
}
function atcIndex_(sh) {
  var n = sh.getLastRow(), idx = {}, maxTs = 0;
  if (n >= 2) sh.getRange(2, 1, n - 1, 3).getValues().forEach(function (r, i) {
    if (r[0] === '' || r[0] === null) return;
    idx[r[0]] = { row: i + 2, ts: +r[1], chunks: +r[2] };
    if (+r[1] > maxTs) maxTs = +r[1];
  });
  return { idx: idx, maxTs: maxTs };
}
/* như pull_ của app tài chính; bỏ khóa pcr: (số thô của app phân cấp, chỉ thảo luận dự toán dùng) cho nhẹ máy */
function atcPull_(q, user) {
  var ss = atcSs_(), sh = ss.getSheetByName('kv'), since = +q.since || 0, pre = q.prefix ? String(q.prefix) : '';
  var ix = atcIndex_(sh), items = [], maxTs = since, more = false, budget = 6000000;
  var keys = Object.keys(ix.idx).filter(function (k) { return ix.idx[k].ts > since && (!pre || k.indexOf(pre) === 0) && k.indexOf('pcr:') !== 0; })
    .sort(function (a, b) { return ix.idx[a].ts - ix.idx[b].ts; });
  for (var i = 0; i < keys.length; i++) {
    var e = ix.idx[keys[i]], v = null;
    if (e.chunks > 0) v = sh.getRange(e.row, 4, 1, e.chunks).getValues()[0].join('');
    items.push({ k: keys[i], v: v, ts: e.ts });
    maxTs = Math.max(maxTs, e.ts);
    budget -= v ? v.length : 10;
    if (budget < 0 && i < keys.length - 1) { more = true; break; }
  }
  /* khóa pcr: bị bỏ vẫn phải đẩy mốc since lên, kẻo lần sau hỏi lại mãi */
  if (!more) Object.keys(ix.idx).forEach(function (k) { if (ix.idx[k].ts > maxTs && (!pre || k.indexOf(pre) === 0)) maxTs = ix.idx[k].ts; });
  var out = { ok: true, items: items, since: maxTs, more: more, ver: ver_() };
  if (!q.nolog && user.role === 'admin') out.log = atcLogTail_(ss, 300);
  return out;
}
/* như push_ của app tài chính; khóa mới thì appendRow để không giẫm dòng khi app tài chính ghi cùng lúc */
function atcPush_(q) {
  var ss = atcSs_(), sh = ss.getSheetByName('kv'), res = {};
  var lock = LockService.getScriptLock(); lock.waitLock(25000);
  try {
    var ix = atcIndex_(sh), ts = Math.max(Date.now(), ix.maxTs + 1);
    (q.items || []).forEach(function (it) {
      var k = String(it.k), v = it.v, e = ix.idx[k], chunks = [];
      if (v !== null && v !== undefined) for (var p = 0; p < v.length; p += ATC.CHUNK) chunks.push(v.slice(p, p + ATC.CHUNK));
      var width = 3 + chunks.length;
      if (sh.getMaxColumns() < width) sh.insertColumnsAfter(sh.getMaxColumns(), width - sh.getMaxColumns());
      var row = [k, ts, chunks.length].concat(chunks);
      if (e) {
        if (e.chunks > chunks.length) sh.getRange(e.row, 4 + chunks.length, 1, e.chunks - chunks.length).clearContent();
        sh.getRange(e.row, 1, 1, width).setValues([row]);
      } else sh.appendRow(row);
      ix.idx[k] = { row: e ? e.row : sh.getLastRow(), ts: ts, chunks: chunks.length };
      res[k] = ts; ts++;
    });
  } finally { lock.releaseLock(); }
  return { ok: true, ts: res };
}
function atcLog_(user, a, d) {
  var sh = atcSs_().getSheetByName('log');
  sh.appendRow([new Date().toISOString(), (user.username || '') + ' (App Văn bản)', String(a || ''), String(d || '').slice(0, 500)]);
  var n = sh.getLastRow();
  if (n > ATC.LOG_KEEP + 1000) sh.deleteRows(2, 1000);
}
function atcLogTail_(ss, n) {
  var sh = ss.getSheetByName('log'), last = sh.getLastRow();
  if (last < 2) return [];
  var from = Math.max(2, last - n + 1), vals = sh.getRange(from, 1, last - from + 1, 4).getValues();
  return vals.reverse().map(function (r) { return { t: r[0], u: r[1], a: r[2], d: r[3] }; });
}
/* kho tệp của app tài chính: thư mục "phiên bản báo cáo/tệp app tài chính" trên Drive takikj02 */
function atcDir_() {
  var PN = 'phiên bản báo cáo', NAME = 'tệp app tài chính';
  var pi = DriveApp.getFoldersByName(PN), par = pi.hasNext() ? pi.next() : DriveApp.createFolder(PN);
  var it = par.getFoldersByName(NAME);
  return it.hasNext() ? it.next() : par.createFolder(NAME);
}
function atcFList_() {
  var it = atcDir_().getFiles(), out = [];
  while (it.hasNext()) { var f = it.next(); out.push({ id: f.getId(), name: f.getName(), size: f.getSize(), mtime: f.getLastUpdated().getTime() }); }
  out.sort(function (a, b) { return b.mtime - a.mtime; });
  return { ok: true, files: out };
}
function atcTrongKho_(id) {
  var f;
  try { f = DriveApp.getFileById(String(id || '')); } catch (e) { return null; }
  var dir = atcDir_(), ps = f.getParents();
  while (ps.hasNext()) if (ps.next().getId() === dir.getId()) return f;
  return null;
}
function atcFPut_(q) {
  var name = String(q.name || '').trim();
  if (!name) return { ok: false, msg: 'Thiếu tên tệp.' };
  if (!q.b64) return { ok: false, msg: 'Tệp trống, không có nội dung để lưu.' };
  if (String(q.b64).length > 7000000) return { ok: false, msg: 'Tệp quá lớn (tối đa khoảng 5 MB mỗi lần lưu).' };
  var blob = Utilities.newBlob(Utilities.base64Decode(q.b64), q.mime || 'application/octet-stream', name);
  var dir = atcDir_(), it = dir.getFilesByName(name), replaced = false, f;
  if (it.hasNext()) { it.next().setTrashed(true); replaced = true; }
  f = dir.createFile(blob);
  return { ok: true, id: f.getId(), size: f.getSize(), replaced: replaced };
}
function atcFGet_(q) {
  var f = atcTrongKho_(q.id);
  if (!f) return { ok: false, msg: 'Tệp không nằm trong kho lưu của app tài chính.' };
  var b = f.getBlob();
  return { ok: true, name: f.getName(), mime: b.getContentType(), b64: Utilities.base64Encode(b.getBytes()) };
}
function atcFDel_(q) {
  var f = atcTrongKho_(q.id);
  if (!f) return { ok: false, msg: 'Tệp không nằm trong kho lưu của app tài chính.' };
  f.setTrashed(true);
  return { ok: true };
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
  if (u && !u.hash) { Utilities.sleep(600); return { ok: false, msg: 'Tài khoản này chưa đặt mật khẩu, bạn bấm "Đăng nhập bằng Google" bên dưới.' }; }
  if (!u || u.hash !== hash_(String(o.password || ''), u.salt)) {
    Utilities.sleep(600);
    return { ok: false, msg: 'Sai tên đăng nhập hoặc mật khẩu.' };
  }
  ghiLanVao_(name, 'mật khẩu');
  return { ok: true, tok: token_(name, o.nho === false), user: pub_(name, u) };
}
function ghiLanVao_(name, cach, tenGoogle) {
  try {
    var lock = LockService.getScriptLock(); lock.waitLock(5000);
    try {
      var us = users_();
      if (us[name]) {
        us[name].vao = Date.now(); us[name].cach = cach;
        /* H 23/12: tài khoản thêm bằng Gmail chưa có tên hiển thị thì lấy họ tên Google ở lần vào đầu; sau đó không tự đổi */
        if (tenGoogle && (us[name].choTen || !us[name].ten)) { us[name].ten = String(tenGoogle).slice(0, 60); delete us[name].choTen; }
        saveUsers_(us);
      }
    } finally { lock.releaseLock(); }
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
  var tenG = '';
  if (b[3]) { try { tenG = Utilities.newBlob(Utilities.base64DecodeWebSafe(b[3])).getDataAsString().replace(/\s+/g, ' ').trim().slice(0, 60); } catch (e) { tenG = ''; } }
  var us = users_(), name = Object.keys(us).filter(function (n) { return normName_(us[n].gmail) === email; })[0];
  /* H duyệt 14:39 23/12: Gmail chủ chạy app (takikj02) vào thẳng quyền quản trị; app tự đọc chủ, không ghi cứng địa chỉ */
  if (email === chuApp_()) name = nangChuApp_(email, name);
  if (!name) {
    /* chưa có tài khoản: cấp phiếu 20 phút để gửi yêu cầu cấp tài khoản (Gmail đã được Google xác thực) */
    var phieu = Utilities.getUuid();
    c.put('dk_' + phieu, JSON.stringify({ gmail: email, ten: tenG }), 1200);
    return { ok: false, chuaCo: true, phieu: phieu, gmail: email, ten: tenG, msg: 'Gmail ' + email + ' chưa có tài khoản trong App Văn bản.' };
  }
  ghiLanVao_(name, 'Google', tenG);
  us = users_();
  var r = pub_(name, us[name]); r.quaGoogle = true;
  return { ok: true, tok: token_(name, o.nho === false, true), user: r };
}
/* chủ dự án script (tài khoản chạy app), đọc qua Drive, nhớ trong Script Properties */
function chuApp_() {
  var p = PropertiesService.getScriptProperties(), e = p.getProperty('CHU_APP');
  if (e) return e;
  try { e = normName_(DriveApp.getRootFolder().getOwner().getEmail()); } catch (x) { e = ''; }
  if (e) p.setProperty('CHU_APP', e);
  return e;
}
function nangChuApp_(email, name) {
  var lock = LockService.getScriptLock(); lock.waitLock(10000);
  try {
    var us = users_();
    if (!name) {
      name = tuTenDn_(email, us);
      us[name] = { role: 'admin', ten: name, tao: Date.now(), gmail: email, choTen: true };
    } else if (us[name].role !== 'admin') us[name].role = 'admin';
    else return name;
    saveUsers_(us);
    return name;
  } finally { lock.releaseLock(); }
}
/* ---------- đăng ký, quên mật khẩu (H duyệt 14:39 23/12) ----------
 * Yêu cầu lưu ở Script Property YEU_CAU (tối đa 60), quản trị duyệt ở mục Tài khoản. App không gửi email. */
function ycDs_() { try { return JSON.parse(PropertiesService.getScriptProperties().getProperty('YEU_CAU') || '[]'); } catch (e) { return []; } }
function ycLuu_(ds) { PropertiesService.getScriptProperties().setProperty('YEU_CAU', JSON.stringify(ds)); }
function gmailDung_(g) { return /^[^@\s<>]+@[^@\s<>]+\.[a-z]{2,}$/.test(g); }
function sach_(v, n) { return String(v || '').replace(/[<>]/g, '').replace(/\s+/g, ' ').trim().slice(0, n); }
function themYc_(y) {
  var lock = LockService.getScriptLock(); lock.waitLock(10000);
  try {
    var ds = ycDs_().filter(function (x) { return !(x.loai === y.loai && (y.gmail ? x.gmail === y.gmail : x.username === y.username)); });
    if (ds.length >= 60) return false;
    y.id = Utilities.getUuid().slice(0, 8); y.t = Date.now();
    ds.push(y); ycLuu_(ds); return true;
  } finally { lock.releaseLock(); }
}
function coGmail_(us, g) { return Object.keys(us).filter(function (n) { return normName_(us[n].gmail) === g; })[0]; }
function dangKy_(o) {
  var ten = sach_(o.ten, 60), g = normName_(o.gmail), dv = sach_(o.dv, 80);
  if (!ten) return { ok: false, msg: 'Bạn ghi họ tên.' };
  if (!gmailDung_(g)) return { ok: false, msg: 'Gmail chưa đúng dạng, ví dụ ten@gmail.com.' };
  if (coGmail_(users_(), g)) return { ok: false, msg: 'Gmail này đã có tài khoản. Bạn bấm "Đăng nhập bằng Google" để vào.' };
  if (!themYc_({ loai: 'dk', ten: ten, gmail: g, dv: dv })) return { ok: false, msg: 'Hiện có quá nhiều yêu cầu đang chờ, bạn báo trực tiếp quản trị nhé.' };
  return { ok: true, msg: 'Đã gửi đăng ký. Quản trị duyệt xong, bạn bấm "Đăng nhập bằng Google" bằng đúng Gmail ' + g + ' để vào.' };
}
function dkGoogle_(o) {
  var c = CacheService.getScriptCache(), v = c.get('dk_' + String(o.phieu || ''));
  if (!v) return { ok: false, msg: 'Phiên đã hết, bạn bấm Đăng nhập bằng Google lại rồi gửi yêu cầu.' };
  var d = JSON.parse(v);
  if (coGmail_(users_(), d.gmail)) return { ok: false, msg: 'Gmail này đã có tài khoản. Bạn bấm "Đăng nhập bằng Google" để vào.' };
  if (!themYc_({ loai: 'dkg', ten: d.ten || sach_(o.ten, 60), gmail: d.gmail, dv: sach_(o.dv, 80) })) return { ok: false, msg: 'Hiện có quá nhiều yêu cầu đang chờ, bạn báo trực tiếp quản trị nhé.' };
  c.remove('dk_' + o.phieu);
  return { ok: true, msg: 'Đã gửi yêu cầu cấp tài khoản cho quản trị. Duyệt xong, bạn bấm "Đăng nhập bằng Google" là vào.' };
}
function quenMk_(o) {
  var k = normName_(o.ten), us = users_();
  var name = us[k] ? k : (k.indexOf('@') > 0 ? coGmail_(us, k) : '');
  /* luôn trả cùng một câu để người lạ không dò được tài khoản */
  if (name && !us[name].gmail) themYc_({ loai: 'qmk', username: name, ten: us[name].ten || name });
  Utilities.sleep(500);
  return { ok: true, msg: 'Nếu tài khoản có gắn Gmail, bạn bấm "Đăng nhập bằng Google" rồi đặt mật khẩu mới ở mục Tài khoản. Nếu không, yêu cầu đặt lại mật khẩu đã được gửi cho quản trị.' };
}
function yeuCauDs_(me) {
  if (me.role !== 'admin') return { ok: false, msg: 'Chỉ quản trị xem được yêu cầu.' };
  return { ok: true, ds: ycDs_() };
}
function layYc_(id) { var ds = ycDs_(), y = ds.filter(function (x) { return x.id === id; })[0]; return { ds: ds, y: y }; }
function duyetYc_(o, me) {
  if (me.role !== 'admin') return { ok: false, msg: 'Chỉ quản trị duyệt được yêu cầu.' };
  var a = layYc_(String(o.id || ''));
  if (!a.y) return { ok: false, msg: 'Yêu cầu này không còn (có thể quản trị khác đã xử lý).' };
  var y = a.y, kq = {};
  if (y.loai === 'qmk') {
    var lock = LockService.getScriptLock(); lock.waitLock(10000);
    try {
      var us = users_(), u = us[y.username];
      if (!u) kq = { ok: false, msg: 'Tài khoản ' + y.username + ' không còn.' };
      else { var mk = mkTam_(); u.salt = Utilities.getUuid(); u.hash = hash_(mk, u.salt); u.mkTam = true; saveUsers_(us); kq = { ok: true, mk: mk, username: y.username }; }
    } finally { lock.releaseLock(); }
  } else {
    kq = themTaiKhoan_({ gmail: y.gmail, ten: y.ten, role: o.role }, me);
  }
  if (kq.ok || /không còn|đã gắn/.test(kq.msg || '')) boYc_({ id: y.id }, me);
  kq.yc = ycDs_();
  return kq;
}
function boYc_(o, me) {
  if (me.role !== 'admin') return { ok: false, msg: 'Chỉ quản trị xử lý được yêu cầu.' };
  var lock = LockService.getScriptLock(); lock.waitLock(10000);
  try { var ds = ycDs_().filter(function (x) { return x.id !== String(o.id || ''); }); ycLuu_(ds); return { ok: true, ds: ds }; } finally { lock.releaseLock(); }
}
function mkTam_() {
  var bc = 'abcdefghjkmnpqrstuvwxyz23456789', h = (Utilities.getUuid() + Utilities.getUuid()).replace(/-/g, ''), s = '';
  for (var i = 0; i < 8; i++) s += bc.charAt(parseInt(h.substr(i * 3, 3), 16) % bc.length);
  return s;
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
/* H 23/12: ghi nhớ đăng nhập. Có ghi nhớ: phiên 90 ngày, tự gia hạn mỗi lần mở app (dùng đều thì không phải đăng nhập lại).
   Không ghi nhớ: phiên 1 ngày, trình duyệt chỉ giữ đến khi đóng thẻ. */
function token_(name, khongNho, quaGoogle) {
  var exp = Date.now() + (khongNho ? 1 : 90) * 86400000, body = name + '|' + exp + (khongNho ? '' : '|n') + (quaGoogle ? (khongNho ? '||g' : '|g') : '');
  var sig = Utilities.base64EncodeWebSafe(Utilities.computeHmacSha256Signature(body, secret_()));
  return Utilities.base64EncodeWebSafe(body) + '.' + sig;
}
function giaHan_(tok, u) {
  try { var b = Utilities.newBlob(Utilities.base64DecodeWebSafe(String(tok).split('.')[0])).getDataAsString().split('|');
    var con = +b[1] - Date.now();  /* phiên cũ trước 23/12 (30 ngày, 2 phần) coi như có ghi nhớ */
    if ((b[2] === 'n' || (b.length === 2 && con > 1.5 * 86400000)) && con < 80 * 86400000) return token_(u.username, false, b[3] === 'g'); } catch (e) {}
  return '';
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
  if (!u) return null;
  var r = pub_(bits[0], u); if (bits[3] === 'g') r.quaGoogle = true;
  return r;
}
/* H 23/12: quản trị đổi được quyền Người dùng, Quản trị sau khi đã cấp; không tự hạ quyền mình, luôn còn ít nhất một quản trị */
function doiQuyen_(o, me) {
  if (me.role !== 'admin') return { ok: false, msg: 'Chỉ quản trị đổi được quyền.' };
  var name = normName_(o.username), v = ['admin', 'pho'].indexOf(o.role) >= 0 ? o.role : 'user';
  if (name === me.username) return { ok: false, msg: 'Không tự đổi quyền của tài khoản đang dùng, nhờ quản trị khác đổi.' };
  var lock = LockService.getScriptLock(); lock.waitLock(10000);
  try {
    var us = users_();
    if (!us[name]) return { ok: false, msg: 'Không thấy tài khoản ' + name + '.' };
    if (us[name].role === v) return dsTaiKhoan_(me);
    if (us[name].role === 'admin' && v !== 'admin' && Object.keys(us).filter(function (k) { return us[k].role === 'admin'; }).length < 2) return { ok: false, msg: 'Phải còn ít nhất một quản trị.' };
    us[name].role = v; saveUsers_(us);
    try { atcLog_(me, 'Đổi quyền App Văn bản', name + ': ' + ({ admin: 'Quản trị', pho: 'Phó quản trị', user: 'Người dùng' })[v]); } catch (e) {}
    return dsTaiKhoan_(me);
  } finally { lock.releaseLock(); }
}
/* H duyệt 12:00 23/12: ký hiệu người soạn ở dòng "Lưu: VT, NS, <ký hiệu>." theo từng tài khoản; tự đặt, quản trị sửa được cho người khác */
function datKyHieu_(o, me) {
  var name = normName_(o.username || me.username);
  if (name !== me.username && me.role !== 'admin') return { ok: false, msg: 'Chỉ quản trị đặt được ký hiệu cho người khác.' };
  var v = String(o.kh || '').replace(/\s+/g, ' ').trim().replace(/[.;,]+$/, '');
  if (v.length > 30) return { ok: false, msg: 'Ký hiệu tối đa 30 ký tự.' };
  if (/[<>]/.test(v)) return { ok: false, msg: 'Ký hiệu không dùng dấu < >.' };
  var lock = LockService.getScriptLock(); lock.waitLock(10000);
  try {
    var us = users_();
    if (!us[name]) return { ok: false, msg: 'Không thấy tài khoản ' + name + '.' };
    if (v) us[name].kh = v; else delete us[name].kh;
    saveUsers_(us);
    return { ok: true, kh: v, user: pub_(name, us[name]) };
  } finally { lock.releaseLock(); }
}
function pub_(name, u) { return { username: name, ten: u.ten || name, kh: u.kh || '', choTen: !!u.choTen, coMk: !!u.hash, mkTam: !!u.mkTam, role: u.role, gmail: u.gmail || '', vao: u.vao || 0, cach: u.cach || '', bc: (u.role === 'admin' || u.role === 'pho') ? 'lap' : (u.bc || 'khong') }; }
function dsTaiKhoan_(me) {
  if (me.role !== 'admin') return { ok: false, msg: 'Chỉ quản trị xem được danh sách tài khoản.' };
  var us = users_();
  return { ok: true, ds: Object.keys(us).map(function (k) { return pub_(k, us[k]); }) };
}
/* H 23/12: chỉ Gmail là bắt buộc; trống tên đăng nhập thì lấy phần trước @ (trùng thì thêm số); trống mật khẩu thì chỉ vào bằng Google */
function tuTenDn_(g, us) {
  var goc = String(g).split('@')[0].toLowerCase().replace(/[^a-z0-9._-]/g, '').slice(0, 26);
  if (goc.length < 3) goc = ('tk' + goc + 'xx').slice(0, 3);
  var n = goc, i = 2;
  while (us[n]) n = goc + (i++);
  return n;
}
function themTaiKhoan_(o, me) {
  if (me.role !== 'admin') return { ok: false, msg: 'Chỉ quản trị thêm được tài khoản.' };
  var g = normName_(o.gmail), pw = String(o.password || '');
  if (g && !/^[^@\s]+@[^@\s]+\.[a-z]{2,}$/.test(g)) return { ok: false, msg: 'Gmail chưa đúng dạng, ví dụ ten@gmail.com.' };
  if (!g && !normName_(o.username)) return { ok: false, msg: 'Bạn nhập Gmail của người đó (hoặc tên đăng nhập và mật khẩu nếu không dùng Google).' };
  if (!g && !pw) return { ok: false, msg: 'Tài khoản không có Gmail thì cần mật khẩu.' };
  if (pw) checkPw_(pw);
  var lock = LockService.getScriptLock(); lock.waitLock(10000);
  try {
    var us = users_();
    if (g) { var tr = Object.keys(us).filter(function (n) { return normName_(us[n].gmail) === g; })[0]; if (tr) return { ok: false, msg: 'Gmail này đã gắn cho tài khoản "' + tr + '". Một Gmail chỉ gắn được một tài khoản.' }; }
    var name = normName_(o.username) || tuTenDn_(g, us);
    if (!/^[a-z0-9._-]{3,30}$/.test(name)) return { ok: false, msg: 'Tên đăng nhập 3 đến 30 ký tự, chỉ chữ không dấu, số, dấu chấm, gạch.' };
    if (us[name]) return { ok: false, msg: 'Tên đăng nhập này đã có.' };
    var ten = String(o.ten || '').trim().slice(0, 60);
    var u = { role: ['admin', 'pho'].indexOf(o.role) >= 0 ? o.role : 'user', ten: ten || name, tao: Date.now(), gmail: g };
    if (!ten && g) u.choTen = true;
    if (pw) { u.salt = Utilities.getUuid(); u.hash = hash_(pw, u.salt); }
    us[name] = u;
    saveUsers_(us);
    var r = dsTaiKhoan_(me); r.moi = name; return r;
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
    if (!u) return { ok: false, msg: 'Không thấy tài khoản.' };
    /* vào bằng Google thì đặt mật khẩu mới không cần mật khẩu cũ (cách lấy lại mật khẩu khi có Gmail) */
    if (u.hash && !me.quaGoogle && u.hash !== hash_(String(o.cu || ''), u.salt)) return { ok: false, msg: 'Mật khẩu cũ chưa đúng.' };
    checkPw_(o.moi);
    u.salt = Utilities.getUuid(); u.hash = hash_(o.moi, u.salt); delete u.mkTam; saveUsers_(us);
    return { ok: true };
  } finally { lock.releaseLock(); }
}

/* ---------- tiện ích ---------- */
function ver_() { return String((typeof BUILD_TS !== 'undefined') ? BUILD_TS : 0); }
function out_(o) { return JSON.stringify(o); }

/* ---------- nhật ký, chỗ sửa tay, sao lưu (KK37, H duyệt 11:26 26/12/2026) ----------
   NHAT_KY: 200 lần đổi gần nhất của nguyên tắc, danh mục, nguồn đơn vị. SUA_TAY: 300 chỗ sửa tay gần nhất trước khi xuất (chỉ ghi, không tự áp).
   Chỉ quản trị xem và tải bản sao lưu; bản sao lưu không có mật khẩu. */
function dsProp_(khoa) { var v = docDm_(PropertiesService.getScriptProperties(), khoa); return Array.isArray(v) ? v : []; }
function nhatKy_(me, tom) {
  try {
    var lock = LockService.getScriptLock(); lock.waitLock(5000);
    try { var ds = dsProp_('NHAT_KY'); ds.push({ luc: Date.now(), ai: me.username, tom: String(tom).slice(0, 300) }); ghiDm_(PropertiesService.getScriptProperties(), 'NHAT_KY', JSON.stringify(ds.slice(-200))); } finally { lock.releaseLock(); }
  } catch (e) {}
}
function nhatKyDs_(me) { if (me.role !== 'admin') return { ok: false, msg: 'Chỉ quản trị xem được nhật ký.' }; return { ok: true, ds: dsProp_('NHAT_KY') }; }
function suaTayGhi_(o, me) {
  if (!Array.isArray(o.ds) || !o.ds.length) return { ok: true };
  var lock = LockService.getScriptLock(); lock.waitLock(10000);
  try {
    var ds = dsProp_('SUA_TAY'), t = Date.now();
    o.ds.slice(0, 30).forEach(function (x) { ds.push({ luc: t, ai: me.username, kind: String(x.kind || '').slice(0, 10), k: String(x.k || '').slice(0, 20), cu: String(x.cu || '').slice(0, 600), moi: String(x.moi || '').slice(0, 600), vb: String(x.vb || '').slice(0, 160) }); });
    ds = ds.slice(-300);
    var s = JSON.stringify(ds);
    while (s.length > 150000 && ds.length > 20) { ds = ds.slice(20); s = JSON.stringify(ds); }
    ghiDm_(PropertiesService.getScriptProperties(), 'SUA_TAY', s);
    return { ok: true };
  } finally { lock.releaseLock(); }
}
function suaTayDs_(me) { if (me.role !== 'admin') return { ok: false, msg: 'Chỉ quản trị xem được.' }; return { ok: true, ds: dsProp_('SUA_TAY') }; }
function saoLuu_(me) {
  if (me.role !== 'admin') return { ok: false, msg: 'Chỉ quản trị tải được bản sao lưu.' };
  var us = users_(), dm = dmChung_(); delete dm.ok;
  return { ok: true, d: { luc: new Date().toISOString(), ai: me.username, ver: ver_(), soThongKe: docNhap_(soFile_()), nguonDonVi: ndvDoc_(), nguyenTac: quyTac_().ds, danhMuc: dm,
    nhatKy: dsProp_('NHAT_KY'), suaTay: dsProp_('SUA_TAY'), taiKhoan: Object.keys(us).map(function (k) { return pub_(k, us[k]); }) } };
}
