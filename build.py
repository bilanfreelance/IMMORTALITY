"""Build css/style.css from css/style.src.css.
`Nu` -> calc(N * var(--u))  (1u = 1px of the 1920 Figma frame)
`Nm` -> calc(N * var(--mu)) (1m = 1px of a 390 mobile frame)"""
import re, pathlib
root = pathlib.Path(__file__).parent
src = (root / 'css/style.src.css').read_text()
num = r'(?<![\w.#-])(-?\d*\.?\d+)'
out = re.sub(num + r'u\b', r'calc(\1 * var(--u))', src)
out = re.sub(num + r'm\b', r'calc(\1 * var(--mu))', out)
(root / 'css/style.css').write_text(out)
print('built', len(out), 'bytes')
