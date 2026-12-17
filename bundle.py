"""Build a single-file edition from the local modules and stylesheet."""
from pathlib import Path

root = Path(__file__).resolve().parent
def read(name):
    return (root / name).read_text(encoding="utf-8")

rules = read("rules.mjs").replace("export ", "")
game = read("game.js").split("\n", 1)[1]
html = read("index.html").replace(
    '<link rel="stylesheet" href="style.css">',
    f'<style>{read("style.css")}</style>'
).replace(
    '<script type="module" src="game.js"></script>',
    f'<script type="module">\n{rules}\n{game}</script>'
)
Path("Christmas-Rush-Phase-2.html").write_text(html, encoding="utf-8")
