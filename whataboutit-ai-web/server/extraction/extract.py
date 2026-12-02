"""Offline synthetic document adapter; no OCR or remote calls. Bounded inputs."""
import json, sys, io, zipfile, xml.etree.ElementTree as ET
from pathlib import Path
MAX=10*1024*1024

def extract(name, data):
    if not data or len(data)>MAX: raise ValueError('Invalid document size')
    suffix=Path(name).suffix.lower()
    parts=[]
    if suffix=='.pdf':
        import fitz
        with fitz.open(stream=data,filetype='pdf') as doc:
            if doc.needs_pass or len(doc)>100: raise ValueError('Encrypted or too many pages')
            for i,page in enumerate(doc):
                text=page.get_text().strip()
                if text: parts.append({'locator':f'page {i+1}','text':text})
    elif suffix=='.docx':
        with zipfile.ZipFile(io.BytesIO(data)) as z:
            if len(z.infolist())>1000 or sum(x.file_size for x in z.infolist())>30*1024*1024: raise ValueError('Archive limit')
            info=z.getinfo('word/document.xml')
            if info.file_size>MAX: raise ValueError('XML limit')
            raw=z.read(info)
            if b'<!DOCTYPE' in raw.upper() or b'<!ENTITY' in raw.upper(): raise ValueError('DTD prohibited')
            root=ET.fromstring(raw); ns={'w':'http://schemas.openxmlformats.org/wordprocessingml/2006/main'}
            for i,p in enumerate(root.findall('.//w:body//w:p',ns)):
                text=''.join(t.text or '' for t in p.findall('.//w:t',ns)).strip()
                if text: parts.append({'locator':f'paragraph {i+1}','text':text})
    else: raise ValueError('Unsupported extension')
    if not parts or sum(len(p['text']) for p in parts)>100000: raise ValueError('No supported text or output limit')
    return parts
if __name__=='__main__':
    try:
        name=sys.argv[1]; data=sys.stdin.buffer.read(MAX+1); print(json.dumps(extract(name,data)))
    except Exception as e:
        print('Extraction rejected',file=sys.stderr); sys.exit(1)
