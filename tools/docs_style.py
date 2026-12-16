# The website's look for the Word documents (User Manual, Methodological Annex, Development Log).
#
#   python tools/docs_style.py <file.docx> [...]      (rewrites each file in place)
#
# The documents were made in the first brand (navy, blue, yellow). The site now uses the brand of
# src/brand.jsx and src/index.css: Ink for text and headings, Lagoon as the primary colour, Coral as the one
# accent, slate as the neutral scale. This script maps the old colours onto the new ones in the text, the
# tables and the styles, sets the heading styles (Ink for Heading 1, Lagoon for Heading 2, Ink for
# Heading 3, a Coral rule under Heading 1) and puts the current logo on the cover. Fonts stay Arial.
import os, re, shutil, sys, tempfile, zipfile

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
LOGO = os.path.join(ROOT, "brand-assets", "logo-horizontal-light.png")

INK, LAGOON, LAGOON_SOFT, CORAL = "0D2326", "0F6863", "EEFBFA", "FF8A5B"
# old colour -> new colour (text, fills and borders alike)
COLOURS = {
    "2456D6": LAGOON, "2563EB": LAGOON, "2E74B5": LAGOON, "4F81BD": LAGOON, "1F4D78": INK,
    "0F1B3D": INK, "17365D": INK,
    "FFD23F": CORAL, "FFF3BF": "FFF4EF",
}
HEADINGS = {"Heading1": INK, "Heading2": LAGOON, "Heading3": INK, "Title": INK, "Subtitle": LAGOON}


def recolour(xml):
    def sub(m):
        v = m.group(2).upper()
        return m.group(1) + COLOURS.get(v, m.group(2)) + m.group(3)
    xml = re.sub(r'(w:(?:val|color|fill)=")([0-9A-Fa-f]{6})(")', sub, xml)
    # theme colours would override the explicit ones in Word
    return re.sub(r'\s+w:theme(?:Color|Shade|Tint|Fill|FillShade|FillTint)="[^"]*"', "", xml)


def style_headings(styles):
    for sid, col in HEADINGS.items():
        m = re.search(r'(<w:style [^>]*w:styleId="%s"[^>]*>)(.*?)(</w:style>)' % sid, styles, re.S)
        if not m:
            continue
        body = m.group(2)
        if "<w:rPr>" not in body:
            body += "<w:rPr></w:rPr>"
        body = re.sub(r"<w:color [^>]*/>", "", body)
        body = body.replace("<w:rPr>", '<w:rPr><w:color w:val="%s"/>' % col, 1)
        if sid == "Heading1":   # the Coral rule under a chapter title, as on the site
            body = re.sub(r"<w:pBdr>.*?</w:pBdr>", "", body, flags=re.S)
            rule = '<w:pBdr><w:bottom w:val="single" w:sz="12" w:space="3" w:color="%s"/></w:pBdr>' % CORAL
            if "<w:pPr>" in body:
                body = body.replace("<w:pPr>", "<w:pPr>" + rule, 1)
            else:
                body = "<w:pPr>%s</w:pPr>" % rule + body
        styles = styles[: m.start()] + m.group(1) + body + m.group(3) + styles[m.end():]
    return styles


def restyle(path):
    fd, tmp = tempfile.mkstemp(suffix=".docx"); os.close(fd)
    with zipfile.ZipFile(path) as zin, zipfile.ZipFile(tmp, "w", zipfile.ZIP_DEFLATED) as zout:
        for item in zin.infolist():
            data = zin.read(item.filename)
            name = item.filename
            if name.startswith("word/") and name.endswith(".xml"):
                x = recolour(data.decode("utf-8"))
                if name == "word/styles.xml":
                    x = style_headings(x)
                data = x.encode("utf-8")
            elif name == "word/media/image1.png" and os.path.exists(LOGO):
                data = open(LOGO, "rb").read()   # the cover logo: same size, current brand
            zout.writestr(item, data)
    shutil.move(tmp, path)


if __name__ == "__main__":
    for p in sys.argv[1:]:
        restyle(p)
        print("restyled", os.path.basename(p))
