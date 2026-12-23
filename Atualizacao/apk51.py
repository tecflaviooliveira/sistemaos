from pathlib import Path
import zipfile
apk=zipfile.ZipFile('../Assistencia-Tecnica-5.0.apk')
with zipfile.ZipFile('unsigned.apk','w') as out:
 for i in apk.infolist():
  n=i.filename
  if n.startswith('META-INF/'): continue
  b=apk.read(n)
  if n in ['assets/app.js','assets/mobile.js','assets/model.mjs','assets/style.css']: b=Path(n).read_bytes()
  if n=='classes2.dex': b=Path('native51/build/apk/classes2.dex').read_bytes()
  if n=='AndroidManifest.xml':
   b=b.replace('5.0'.encode('utf-16le'),'5.1'.encode('utf-16le')).replace(bytes.fromhex('0800001032000000'),bytes.fromhex('0800001033000000'),1)
  out.writestr(n,b,compress_type=i.compress_type)
