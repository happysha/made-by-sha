"""Keep copied Chinese text searchable when Chrome maps glyphs to CJK radicals."""
import re
import sys
import unicodedata
from pathlib import Path
from pypdf import PdfReader, PdfWriter
from pypdf.generic import NameObject, DecodedStreamObject

def normalize(data):
    variants = str.maketrans("⻬⻅⻛⻚", "齐见风页")
    def replace(match):
        char = chr(int(match.group(1), 16))
        value = unicodedata.normalize("NFKC", char.translate(variants))
        if len(value) == 1 and value != char:
            return b"<%04X>" % ord(value)
        return match.group()
    # In bfchar/bfrange tables change the final Unicode value only, never glyph IDs.
    return re.sub(rb"<(2[eEfF][0-9A-Fa-f]{2})>(?=[ \t]*\r?$)", replace, data, flags=re.M)

def main():
    filename = Path(sys.argv[1])
    pdf = PdfReader(filename)
    writer = PdfWriter()
    page = writer.add_page(pdf.pages[0])
    for font in page['/Resources']['/Font'].values():
        obj = font.get_object()
        if '/ToUnicode' not in obj:
            continue
        data = obj['/ToUnicode'].get_data()
        fixed = normalize(data)
        if fixed != data:
            stream = DecodedStreamObject()
            stream.set_data(fixed)
            obj[NameObject('/ToUnicode')] = writer._add_object(stream)
    writer.add_metadata({'/Title': (pdf.metadata.title if pdf.metadata else None) or 'One Pager'})
    out = filename.with_suffix('.fixed.pdf')
    writer.write(out)
    if len(PdfReader(out).pages) != 1:
        raise ValueError('Unexpected PDF page count')
    out.replace(filename)

if __name__ == "__main__":
    main()
