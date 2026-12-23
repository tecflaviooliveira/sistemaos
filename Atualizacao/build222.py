from pack import *
import copy
changes=['public/app.js','public/style.css','server.mjs','model.mjs']
buf=io.BytesIO()
with Z.ZipFile(buf,'w') as out:
 for i in z.infolist():
  n=i.filename
  if n in changes:out.writestr(n,(Path('win')/n).read_bytes(),compress_type=8,compresslevel=9)
  else:
   j=copy.copy(i);j.header_offset=buf.tell()
   buf.write(exe[p+i.header_offset:p+i._end_offset])
   out.filelist.append(j);out.NameToInfo[n]=j;out.start_dir=buf.tell()
raw=buf.getvalue()
pad=size-len(raw)
print(pad)
assert 0<=pad<65536
raw=raw[:-2]+struct.pack('<H',pad)+b' '*pad
check=Z.ZipFile(io.BytesIO(raw))
assert check.testzip() is None
assert all(check.read(n)==((Path('win')/n).read_bytes() if n in changes else z.read(n)) for n in z.namelist())
Path('../Assistencia-Tecnica-Windows-2.22.exe').write_bytes(exe[:p]+raw+exe[p+size:])
