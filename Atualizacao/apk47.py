from pathlib import Path
import zipfile
apk=zipfile.ZipFile('../Assistencia-Tecnica-4.0.apk')
with zipfile.ZipFile('unsigned.apk','w') as out:
 for i in apk.infolist():
  n=i.filename
  if n.startswith('META-INF/'): continue
  b=apk.read(n)
  if n in ['assets/app.js','assets/mobile.js','assets/model.mjs','assets/style.css']: b=Path(n).read_bytes()
  if n=='AndroidManifest.xml':
   b=b.replace('4.0'.encode('utf-16le'),'4.7'.encode('utf-16le')).replace(bytes.fromhex('0800001028000000'),bytes.fromhex('080000102f000000'),1)
  out.writestr(n,b,compress_type=i.compress_type)
