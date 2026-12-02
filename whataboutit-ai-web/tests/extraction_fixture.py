import sys,io,zipfile
from pathlib import Path
sys.path.insert(0,str(Path(__file__).resolve().parents[1]/'server/extraction'))
from extract import extract
import fitz
with fitz.open() as d:
 p=d.new_page();p.insert_text((40,40),'Synthetic PDF marker');pdf=d.tobytes()
assert extract('test.pdf',pdf)==[{'locator':'page 1','text':'Synthetic PDF marker'}]
b=io.BytesIO()
with zipfile.ZipFile(b,'w') as z:z.writestr('word/document.xml','<w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:body><w:p><w:r><w:t>Synthetic DOCX marker</w:t></w:r></w:p></w:body></w:document>')
assert extract('test.docx',b.getvalue())==[{'locator':'paragraph 1','text':'Synthetic DOCX marker'}]
for n,data in [('bad.pdf',b'bad'),('bad.docx',b'bad'),('bad.exe',b'x')]:
 try:extract(n,data);raise AssertionError('accepted invalid')
 except (ValueError,RuntimeError,zipfile.BadZipFile):pass
print('PASS PDF and DOCX offline extraction')
