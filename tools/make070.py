# Builds the 0.7 User Manual, Methodological Annex and Development Log from the 0.6.0 Word files,
# adding the update chapters of docs/update-0.7.0.md. Then run tools/docx2pdf.py.
#   python make070.py <repo> <dir with the 0.6.0 docx> <out dir> <version>
import os, sys
sys.path.insert(0, os.path.join(sys.argv[1], "tools"))
import make060  # widens tables when needed (patches make057)
m = make060.m

REPO, SRC, OUT, V = sys.argv[1], sys.argv[2], sys.argv[3], sys.argv[4]
_set_version = make060._set_version
m.set_version = lambda doc, old, new, pars: _set_version(doc, "0.6.0", new, pars)

if __name__ == "__main__":
    up = m.sections(open(os.path.join(REPO, "docs", "update-0.7.0.md"), encoding="utf-8").read())
    d = os.path.join(OUT, "V" + V); os.makedirs(d, exist_ok=True)
    m.build_book("manual", os.path.join(SRC, m.MAN.format(v="0.6.0")), [up["manual"]], V, os.path.join(d, m.MAN.format(v=V)))
    # the month on the manual's title page
    man = m.docx.Document(os.path.join(d, m.MAN.format(v=V)))
    for t in man.element.body.iter(m.qn("w:t")):
        if t.text and "(November 2026)" in t.text:
            t.text = t.text.replace("(November 2026)", "(December 2026)")
    man.save(os.path.join(d, m.MAN.format(v=V)))
    m.build_book("annex", os.path.join(SRC, m.ANX.format(v="0.6.0")), [up["annex"]], V, os.path.join(d, m.ANX.format(v=V)))
    m.build_log(os.path.join(SRC, m.LOG.format(v="0.6.0")), up["log"], V, os.path.join(d, m.LOG.format(v=V)))
    # the Veldmeer game is gone since 0.5.6 (tools/retire_veldmeer.py)
    import retire_veldmeer
    retire_veldmeer.manual(os.path.join(d, m.MAN.format(v=V)))
    retire_veldmeer.annex(os.path.join(d, m.ANX.format(v=V)))
    # the website's look (tools/docs_style.py)
    import docs_style
    for f in (m.MAN, m.ANX, m.LOG):
        docs_style.restyle(os.path.join(d, f.format(v=V)))
    print("built", V)
