# The Veldmeer game was replaced by the Meinweg game in version 0.5.6. The update chapters of 0.5.4 and
# 0.5.5 still described the Veldmeer game; this rewrites those passages so that the documents describe
# only the current game (manual U.2, U.3, U.8, U.18; annex U.4, U.14). Run by make070.py.
import docx
from docx.oxml.ns import qn


def _set(p, text):
    """Replace a paragraph's text, keeping the first run's formatting (and a bold lead phrase, if any)."""
    runs = p.runs
    lead = runs[0] if runs and runs[0].bold and len(runs) > 1 else None
    if lead is not None and ". " in text:
        head, rest = text.split(". ", 1)
        lead.text = head + ". "
        runs[1].text = rest
        for r in runs[2:]:
            r._r.getparent().remove(r._r)
    else:
        runs[0].text = text
        for r in runs[1:]:
            r._r.getparent().remove(r._r)


def _drop(p):
    p._p.getparent().remove(p._p)


def _find(doc, start):
    return next(p for p in doc.paragraphs if p.text.startswith(start))


def manual(path):
    doc = docx.Document(path)
    _set(_find(doc, "The Veldmeer game. Opens"), "The Meinweg game. Opens or closes the serious game (sections U.3 and U.18).")
    _set(_find(doc, "U.3 The Veldmeer game"), "U.3 The serious game")
    _set(_find(doc, "The Veldmeer game is a guided tutorial"),
         "Version 0.5.4 added a serious game: a guided tutorial of about 30 minutes on system modelling, fuzzy cognitive maps and the tool itself. Since version 0.5.6 it is the Meinweg game, set in a fictional national park; section U.18 describes its case, chapters and scoring.")
    for t in doc.tables:   # the Veldmeer chapter table (the Meinweg chapters are in U.18)
        if [c.text for c in t.rows[0].cells] == ["No.", "Chapter", "Minutes"]:
            t._tbl.getparent().remove(t._tbl)
            break
    else:
        raise LookupError("Veldmeer chapter table")
    p = _find(doc, "The game fixes the system boundaries (place, time")
    nxt = p._p.getnext()
    _drop(p)
    if nxt is not None and nxt.tag == qn("w:p") and not "".join(t.text or "" for t in nxt.iter(qn("w:t"))).strip():
        nxt.getparent().remove(nxt)
    _set(_find(doc, "The player builds the map in a separate model, so their own models are not changed. Eleven"),
         "The player builds the map in a separate model, so their own models are not changed. The exercises are checked from the model itself, so they can be completed in any order, and some quiz questions are generated from the player's own map, such as whether their loop is reinforcing or balancing. On a desktop the game sits beside the work area; on a phone it is a sheet at the bottom of the screen that folds to a small button.")
    _set(_find(doc, "U.8 The Veldmeer game in more detail"), "U.8 Opening the game")
    _set(_find(doc, "The game is opened from the Help menu with Play the Veldmeer game"),
         "The game is opened and closed from the Help menu with Play the Meinweg game. Its progress is kept in the browser, so it can be closed and resumed. Section U.18 describes the chapters, the exercises and the ending.")
    for start in ("Missions. Eleven missions", "Quiz. Some questions are generated", "Ending. The game ends with points, a rank, and an advice"):
        _drop(_find(doc, start))
    p = _find(doc, "The Veldmeer game (sections U.3 and U.8) is replaced by the Meinweg game")
    _set(p, p.text.replace("The Veldmeer game (sections U.3 and U.8) is replaced by the Meinweg game, opened",
                           "The serious game (sections U.3 and U.8) is the Meinweg game, opened")
               .replace(" Saved progress from the Veldmeer game is not carried over.", ""))
    _check(doc, path)


def annex(path):
    doc = docx.Document(path)
    _set(_find(doc, "U.4 The Veldmeer game"), "U.4 The serious game")
    _set(_find(doc, "The Veldmeer game is a tutorial"),
         "The serious game (since version 0.5.6 the Meinweg game, section U.14) is a tutorial in which the player builds a fuzzy cognitive map of a fictional system in the tool itself. It uses the same model representation and the same engine as the rest of the tool; it contains no computational method of its own.")
    p = _find(doc, "The Meinweg game replaces the Veldmeer game (section U.4).")
    _set(p, p.text.replace("The Meinweg game replaces the Veldmeer game (section U.4). Its didactic design is unchanged:",
                           "The Meinweg game, set in a fictional national park, follows the design of section U.4:"))
    _check(doc, path)


TOC = {"U.3 The Veldmeer game": "U.3 The serious game", "U.8 The Veldmeer game in more detail": "U.8 Opening the game",
       "U.4 The Veldmeer game": "U.4 The serious game"}


def _check(doc, path):
    # the cached entries of Word's table of contents (refreshed when Word opens the file)
    for t in doc.element.body.iter(qn("w:t")):
        if t.text in TOC:
            t.text = TOC[t.text]
    assert "Veldmeer" not in doc.element.xml
    left = [p.text for p in doc.paragraphs if "Veldmeer" in p.text]
    assert not left, left
    doc.save(path)
