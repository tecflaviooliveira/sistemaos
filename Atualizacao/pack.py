from pathlib import Path
import io,zipfile as Z,struct
exe=next(Path('..').glob('*2.15.exe')).read_bytes()
p=exe.index(b'PK\x03\x04',16000)
size=struct.unpack_from('<I',exe,p-4)[0]
z=Z.ZipFile(io.BytesIO(exe[p:p+size]))
if __name__=='__main__':
 print(size,len(z.comment),z.namelist()[:10])
 for n in ['model.mjs','server.mjs','sync.mjs','public/app.js','public/style.css']:z.extract(n,'win')
