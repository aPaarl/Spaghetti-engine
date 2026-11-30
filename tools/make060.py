# Builds the 0.6.0 User Manual, Methodological Annex and Development Log from the 0.5.7 Word files,
# adding the update chapters of docs/update-0.6.0.md. Then run tools/docx2pdf.py.
#   python make060.py <repo> <dir with the 0.5.7 docx> <out dir>
import os, sys
sys.path.insert(0, os.path.join(sys.argv[1], "tools"))
import make057 as m

REPO, SRC, OUT = sys.argv[1], sys.argv[2], sys.argv[3]
import copy
from docx.oxml.ns import qn

_make_table = m.make_table
def make_table(protos, header, rows):
    """As make057.make_table; when the document has no table with this many columns, widen the widest one."""
    n = len(header)
    if not any(len(t.findall(m.W_TR)[0].findall(m.W_TC)) == n for t in protos.tables):
        src = max(protos.tables, key=lambda t: len(t.findall(m.W_TR)[0].findall(m.W_TC)))
        t = copy.deepcopy(src)
        k = len(t.findall(m.W_TR)[0].findall(m.W_TC))
        for tr in t.findall(m.W_TR):
            tcs = tr.findall(m.W_TC)
            for _ in range(n - k):
                tcs[-1].addnext(copy.deepcopy(tcs[-1]))
        grid = t.find(qn("w:tblGrid"))
        if grid is not None:
            cols = grid.findall(qn("w:gridCol"))
            total = sum(int(c.get(qn("w:w"), "0")) for c in cols)
            for c in cols:
                grid.remove(c)
            for _ in range(n):
                grid.append(grid.makeelement(qn("w:gridCol"), {qn("w:w"): str(total // n)}))
            for tr in t.findall(m.W_TR):
                for tc in tr.findall(m.W_TC):
                    tcw = tc.find(qn("w:tcPr") + "/" + qn("w:tcW"))
                    if tcw is not None:
                        tcw.set(qn("w:w"), str(total // n)); tcw.set(qn("w:type"), "dxa")
        protos.tables.append(t)
    return _make_table(protos, header, rows)
m.make_table = make_table

_set_version = m.set_version
m.set_version = lambda doc, old, new, pars: _set_version(doc, "0.5.7", new, pars)

REFS = [
    "Haasnoot, M., Middelkoop, H., Offermans, A., van Beek, E., & van Deursen, W. P. A. (2012). Exploring pathways for sustainable water management in river deltas in a changing environment. Climatic Change, 115(3-4), 795-819. https://doi.org/10.1007/s10584-012-0444-2",
    "Robinson, J. B. (1990). Futures under glass: A recipe for people who hate to predict. Futures, 22(8), 820-842. https://doi.org/10.1016/0016-3287(90)90018-D",
]

if __name__ == "__main__":
    up = m.sections(open(os.path.join(REPO, "docs", "update-0.6.0.md"), encoding="utf-8").read())
    v = "0.6.0"
    d = os.path.join(OUT, "V" + v); os.makedirs(d, exist_ok=True)
    m.build_book("manual", os.path.join(SRC, m.MAN.format(v="0.5.7")), [up["manual"]], v, os.path.join(d, m.MAN.format(v=v)))
    m.build_book("annex", os.path.join(SRC, m.ANX.format(v="0.5.7")), [up["annex"]], v, os.path.join(d, m.ANX.format(v=v)), REFS)
    m.build_log(os.path.join(SRC, m.LOG.format(v="0.5.7")), up["log"], v, os.path.join(d, m.LOG.format(v=v)))
    print("built", v)
