# builds hitali/index.html (standalone) from hitali/page.html and copies the site to docs/ for GitHub Pages
import shutil,os
p=open("page.html").read()
head,rest=p.split("</style>",1)
html='<!doctype html>\n<html lang="he" dir="rtl" data-type="product">\n<head>\n<meta charset="utf-8">\n<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">\n<meta name="page-type" content="product">\n<meta name="site-kind" content="other">\n'+head+"</style>\n</head>\n<body>\n"+rest+"</body>\n</html>\n"
open("index.html","w").write(html)
d="../docs"
if os.path.isdir(d+"/img"): shutil.rmtree(d+"/img")
os.makedirs(d,exist_ok=True)
shutil.copytree("img",d+"/img")
open(d+"/index.html","w").write(html)
open(d+"/CNAME","w").write("www.hetali.co.il\n")
open(d+"/.nojekyll","w").write("")
