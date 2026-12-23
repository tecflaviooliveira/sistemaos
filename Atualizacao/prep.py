from pack import *
for n in z.namelist():
 if n.startswith(('node_modules/','public/')) or n.endswith('.mjs'):
  if not Path('win',n).exists(): z.extract(n,'win')
apk=Z.ZipFile('../Assistencia-Tecnica-4.0.apk')
b=apk.read('AndroidManifest.xml')
print(b.count(bytes.fromhex('0800001028000000')),b.count('4.0'.encode('utf-16le')))
