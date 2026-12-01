"""Render an HTML body into an A4 PDF with the EIG header and footer.

Usage: python build.py body.html out.pdf ["Rev. Diciembre 2026"]
Needs header.png, footer.png and barlow-latin-*.woff2 next to this file. Uses the installed Edge.
"""
import base64
import pathlib
import sys

from playwright.sync_api import sync_playwright

HERE = pathlib.Path(__file__).parent
REV = sys.argv[3] if len(sys.argv) > 3 else "Rev. Diciembre 2026"


def b64(name):
    return base64.b64encode((HERE / name).read_bytes()).decode()


fonts = "".join(
    f"@font-face{{font-family:'Barlow';font-weight:{w};src:url(data:font/woff2;base64,"
    f"{b64(f'barlow-latin-{w}-normal.woff2')}) format('woff2');}}"
    for w in (400, 500, 600, 700, 800)
)
CSS = fonts + """
@page{size:A4;margin:46mm 25mm 36mm 27mm} *{box-sizing:border-box}
html{-webkit-print-color-adjust:exact;print-color-adjust:exact}
body{font-family:'TeX Gyre Pagella','Palatino Linotype','Book Antiqua',serif;font-size:10.6pt;line-height:1.5;color:#1f1f1f;margin:0;text-align:justify;hyphens:auto}
h1,h2,h3,.sans,table,.lead,.kicker,.parte,.box .lbl{font-family:'Barlow',sans-serif}
.author{color:#6b6b6b;font-size:12pt;margin:0 0 16px}
.kicker{color:#EC6178;font-weight:600;letter-spacing:3px;font-size:9.5pt;text-transform:uppercase;margin:0 0 4px}
h1{font-size:25pt;font-weight:700;line-height:1.12;margin:0 0 6px;text-align:left}
.lead{font-size:13.2pt;color:#4a4a4a;font-weight:500;line-height:1.38;margin:0 0 16px;text-align:left}
h2{font-size:15pt;font-weight:700;margin:20px 0 6px;text-align:left;page-break-after:avoid}
h3{font-size:12pt;font-weight:700;margin:14px 0 4px;text-align:left;page-break-after:avoid}
p{margin:0 0 8px;orphans:3;widows:3} ol,ul{margin:4px 0 10px;padding-left:22px} li{margin:0 0 5px}
code{font-family:Consolas,'DejaVu Sans Mono',monospace;font-size:8.6pt;background:#f1f1f1;padding:1px 4px;border-radius:3px}
table{width:100%;border-collapse:collapse;font-size:9.2pt;line-height:1.35;margin:6px 0 12px;text-align:left}
tr{page-break-inside:avoid} th{background:#f1f1f1;font-weight:700;padding:6px 8px;border-bottom:1px solid #d0d0d0}
td{padding:6px 8px;border-bottom:1px solid #e3e3e3;vertical-align:top} td.k{font-weight:700}
table.meta{border-top:2px solid #EC6178;margin-bottom:18px} table.meta td.k{width:15%}
.cap{font-family:'Barlow',sans-serif;font-size:8.8pt;color:#666;text-align:center;margin:-6px 0 12px}
.box{background:#fdecef;border-left:4px solid #EC6178;padding:10px 16px 9px;margin:12px 0 14px;page-break-inside:avoid;text-align:left}
.box.gray{background:#f4f4f4;border-left-color:#9a9a9a}
.box .lbl{color:#EC6178;font-weight:700;letter-spacing:2.5px;font-size:8.6pt;text-transform:uppercase;margin-bottom:3px}
.box.gray .lbl{color:#555} .box p:last-child{margin-bottom:0}
.small{font-size:9pt;color:#555} .bib p{padding-left:24px;text-indent:-24px;text-align:left;font-size:9.6pt;margin-bottom:5px;hyphens:none;overflow-wrap:anywhere}
.brk{page-break-before:always} table.keep{page-break-inside:avoid}
tr.sec td{color:#EC6178;font-weight:700;letter-spacing:1.5px;font-size:8pt;text-transform:uppercase}
.parte.brk{margin-top:0}
.parte{display:flex;align-items:baseline;border-bottom:1px solid #1f1f1f;padding-bottom:5px;margin:24px 0 9px;page-break-after:avoid}
.parte .tag{background:#EC6178;color:#fff;font-weight:700;font-size:10pt;letter-spacing:1px;padding:2px 8px;margin-right:12px}
.parte .t{font-size:17pt;font-weight:700;flex:1} .parte .pts{font-weight:700;font-size:10.5pt}
.intro{font-family:'Barlow',sans-serif;font-size:11pt;color:#333;text-align:left;margin-bottom:9px}
.cards{display:flex;gap:6px;margin:8px 0 4px}
.cards div{flex:1;border:1px solid #e3e3e3;border-top:3px solid #EC6178;padding:6px 7px;font-family:'Barlow',sans-serif;font-size:8.6pt;line-height:1.25;text-align:left}
.cards b{display:block;color:#EC6178;letter-spacing:1px;font-size:7.8pt} .cards span{display:block;font-weight:700;font-size:9.2pt;margin:2px 0 3px}
.rub td,.rub th{font-size:7.8pt;padding:2px 6px;line-height:1.2} .rub td.k{width:15%}
.rub td.p{width:5%;text-align:center;font-weight:700} .rub .lv{color:#EC6178;font-weight:700;display:block}
pre{font-family:Consolas,monospace;font-size:8.4pt;background:#f4f4f4;padding:8px 10px;border-radius:4px;text-align:left;white-space:pre-wrap;page-break-inside:avoid;margin:6px 0 10px;line-height:1.4}
.q{page-break-inside:avoid;margin:0 0 12px;text-align:left} .q p{margin:0 0 3px;font-family:'Barlow',sans-serif;font-weight:600;font-size:10.6pt}
.q ol{list-style:lower-alpha;margin:2px 0 0;font-size:10.2pt} .q li{margin:0 0 1px}
"""
HEADER = (
    f'<div style="width:100%;margin:0;padding:0"><img src="data:image/png;base64,{b64("header.png")}" '
    'style="width:210mm;display:block;margin:-1mm 0 0 0"><div style="font-family:Arial;font-size:7.5pt;'
    f'color:#8a8a8a;text-align:right;margin:2mm 25mm 0 0">{REV}</div></div>'
)
FOOTER = (
    '<div style="width:100%;margin:0;padding:0"><div style="font-family:Arial;font-size:7.5pt;color:#8a8a8a;'
    'text-align:right;margin:0 25mm 0 0">Página <span class="pageNumber"></span> de <span class="totalPages">'
    f'</span></div><img src="data:image/png;base64,{b64("footer.png")}" style="width:210mm;display:block"></div>'
)
body = pathlib.Path(sys.argv[1]).read_text(encoding="utf-8")
html = f"<!doctype html><html lang='es'><head><meta charset='utf-8'><style>{CSS}</style></head><body>{body}</body></html>"
with sync_playwright() as p:
    b = p.chromium.launch(channel="msedge")
    pg = b.new_page()
    pg.set_content(html, wait_until="networkidle")
    pg.pdf(path=sys.argv[2], format="A4", print_background=True, display_header_footer=True,
           header_template=HEADER, footer_template=FOOTER,
           margin={"top": "46mm", "bottom": "36mm", "left": "27mm", "right": "25mm"})
    b.close()
print("ok", sys.argv[2])
