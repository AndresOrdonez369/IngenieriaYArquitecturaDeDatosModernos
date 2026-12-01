"""Build and execute course notebooks from plain-text sources.

Usage: python build_nb.py nb_src/nb01.txt ../semana1/proyectos/NB01_nombre.ipynb [workdir]

Source format: lines starting with '@@md' or '@@code' open a new cell.
"""
import pathlib
import sys
import tempfile

import nbformat
from nbclient import NotebookClient

src, out = pathlib.Path(sys.argv[1]), pathlib.Path(sys.argv[2])
workdir = sys.argv[3] if len(sys.argv) > 3 else tempfile.mkdtemp(prefix="nb_")

cells, kind, buf = [], None, []


def flush():
    if kind is None:
        return
    text = "\n".join(buf).strip("\n")
    cells.append(nbformat.v4.new_markdown_cell(text) if kind == "md" else nbformat.v4.new_code_cell(text))


for line in src.read_text(encoding="utf-8").splitlines():
    if line.strip() in ("@@md", "@@code"):
        flush()
        kind, buf = line.strip()[2:], []
    else:
        buf.append(line)
flush()

nb = nbformat.v4.new_notebook(cells=cells)
nb.metadata["kernelspec"] = {"display_name": "Python 3", "language": "python", "name": "python3"}
nb.metadata["colab"] = {"provenance": [], "toc_visible": True}
NotebookClient(nb, timeout=600, kernel_name="python3", resources={"metadata": {"path": workdir}}).execute()
for c in nb.cells:  # drop volatile metadata so the file is stable
    c.metadata.pop("execution", None)
out.parent.mkdir(parents=True, exist_ok=True)
nbformat.write(nb, out)
print("ok", out, len(nb.cells), "cells")
