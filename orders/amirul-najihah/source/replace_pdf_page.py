"""usage: replace_pdf_page.py old.pdf page3.jpg new.pdf  (other pages stay untouched)"""
import sys
from pypdf import PdfReader,PdfWriter
from pypdf.generic import NameObject,StreamObject,NumberObject
w=PdfWriter(clone_from=PdfReader(sys.argv[1])); xo=w.pages[2]['/Resources']['/XObject']; o=xo[list(xo)[0]].get_object()
o._data=open(sys.argv[2],'rb').read(); o[NameObject('/Filter')]=NameObject('/DCTDecode'); o.pop('/DecodeParms',None)
w.write(sys.argv[3])
