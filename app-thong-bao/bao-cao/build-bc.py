#!/usr/bin/env python3
"""Dựng phần "Báo cáo thu chi hàng ngày" cho App Văn bản (KK37, H duyệt 07:14 22/12/2026).

Lấy NGUYÊN trang web app tài chính (web/app-tai-chinh.html ở nhánh main), không sửa mã tính,
chỉ chèn thêm 3 chỗ để chạy được bên trong App Văn bản:
  1. đầu <head>: báo cho khung app biết đang chạy ở chế độ máy chủ, giữ giao diện sáng, chữ Be Vietnam Pro;
  2. trước khối "Khung ứng dụng": đổi đường gọi máy chủ sang App Văn bản (cửa sổ cha, lệnh 'tc'),
     App Văn bản tự đọc ghi cùng Google Sheet "APP TAI CHINH - DU LIEU";
  3. CSS ẩn thanh trên, menu tài khoản, các thẻ thảo luận dự toán và phụ lục cân đối (để lại app tài chính).
Kết quả nén gzip, mã base64, chia mảnh vào app-thong-bao/script/bc-web.js (var BC_WEB=[...]).

Chạy lại mỗi khi app tài chính có bản mới:
  python3 app-thong-bao/bao-cao/build-bc.py            (lấy origin/main:web/app-tai-chinh.html)
  python3 app-thong-bao/bao-cao/build-bc.py <tệp.html> (lấy tệp chỉ định)
"""
import base64, gzip, hashlib, os, subprocess, sys

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
OUT = os.path.join(ROOT, 'app-thong-bao', 'script', 'bc-web.js')
OUT_HTML = os.environ.get('BC_HTML', '/tmp/bao-cao-thu-chi.html')  # bản đã chèn, để thử ngoài Google, không đưa vào kho

if len(sys.argv) > 1:
    src = open(sys.argv[1], encoding='utf-8').read()
    nguon = os.path.basename(sys.argv[1])
else:
    src = subprocess.check_output(['git', '-C', ROOT, 'show', 'origin/main:web/app-tai-chinh.html']).decode('utf-8')
    rev = subprocess.check_output(['git', '-C', ROOT, 'rev-parse', '--short', 'origin/main']).decode().strip()
    nguon = 'main@' + rev

HEAD = '''<script>/* App Văn bản: chế độ máy chủ qua cửa sổ cha */window.google={script:{run:{}}};window.TC_EXEC='';window.TC_AVB=1;try{document.documentElement.setAttribute('data-theme','light')}catch(e){}</script>
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin><link href="https://fonts.googleapis.com/css2?family=Be+Vietnam+Pro:wght@400;500;600;700&display=swap" rel="stylesheet">'''

ADAPTER = '''<script>/* App Văn bản (KK37 22/12/2026): mọi lệnh máy chủ của app tài chính đi qua App Văn bản (cửa sổ cha).
   App Văn bản kiểm tài khoản, quyền Báo cáo thu chi, rồi đọc ghi cùng Google Sheet dữ liệu của app tài chính. */
(function(){var P=window.parent,S=TC.srv;S.on=true;
  S.call=function(a,p){try{return P.bcGoi(a,p||{})}catch(e){return Promise.resolve({ok:false,err:'net',msg:'Không gọi được App Văn bản.'})}};
  S.token=function(){return 'avb'};S.setToken=function(){};
  /* chỉ còn một thẻ Báo cáo thu chi hàng ngày: mở sẵn thẻ đó khi vào (như bấm vào thẻ) */
  var n=0,t=setInterval(function(){var b=document.querySelector('.rtb[data-rt="0"]');
    if(b&&!document.querySelector('.rtb.on')&&!document.getElementById('f-all')){clearInterval(t);b.click()}
    else if(document.querySelector('.rtb.on')||++n>80)clearInterval(t)},250);
})();</script>
'''

CSS = '''<style>/* App Văn bản: chỉ dùng Báo cáo thu chi hàng ngày */
header.top,nav.tabs,#b-top{display:none!important}
.rtb[data-rt="1"],.rtb[data-rt="2"],.rtb[data-rt="3"]{display:none!important}
#fab-menu [data-fi="1"],#fab-menu [data-fi="2"],#fab-menu [data-fi="3"]{display:none!important}
.rtabs{grid-template-columns:1fr!important}
body{font-family:"Be Vietnam Pro","Inter","Segoe UI",system-ui,sans-serif!important;background:#f4f6fa}
#tabbody{padding-top:4px}
</style>'''

assert src.startswith('<!doctype html>') and src.index('<head>') < 200, 'không thấy <head> đầu trang'
src = src.replace('<head>', '<head>' + HEAD, 1)  # chỉ chỗ đầu tiên (chỗ sau nằm trong chuỗi của thư viện)
MOC = '<script>/* Khung ứng dụng'
assert src.count(MOC) == 1, 'không thấy khối Khung ứng dụng'
src = src.replace(MOC, ADAPTER + MOC, 1)
k = src.index('</head>')
assert k < 300000, 'thẻ </head> không ở đầu trang'
src = src[:k] + CSS + src[k:]

os.makedirs(os.path.dirname(OUT_HTML), exist_ok=True)
open(OUT_HTML, 'w', encoding='utf-8').write(src)
raw = src.encode('utf-8')
gz = gzip.compress(raw, 9, mtime=0)
b64 = base64.b64encode(gz).decode()
N = 90000
parts = [b64[i:i + N] for i in range(0, len(b64), N)]
ma = hashlib.sha1(raw).hexdigest()[:10]
with open(OUT, 'w', encoding='utf-8') as f:
    f.write('/* Trang Báo cáo thu chi (app tài chính %s, đã chèn chế độ App Văn bản), gzip + base64. Sinh bằng app-thong-bao/bao-cao/build-bc.py, đừng sửa tay. */\n' % nguon)
    f.write("var BC_NGUON = '%s', BC_MA = '%s';\n" % (nguon, ma))
    f.write('var BC_WEB = [\n' + ',\n'.join("'" + p + "'" for p in parts) + '\n];\n')
print('nguồn', nguon, 'html', len(raw), 'gzip', len(gz), 'base64', len(b64), 'mảnh', len(parts), 'mã', ma)
