"""Make the PowerPoint the finale rules ask for, from the rendered deck PDF.

Each slide is the PDF page as a picture (so every Indian script looks exactly as in the PDF),
and the slide's own text goes in the speaker notes. Run after `node scripts/deck.cjs`:

    python3 scripts/deck-pptx.py
"""
import glob, os, subprocess, tempfile
from pptx import Presentation
from pptx.util import Emu

PDF, OUT = 'public/Unisay-Pitch-Deck.pdf', 'public/Unisay-Pitch-Deck.pptx'
LINKS = ("Website: https://dakshu007.github.io/scalar-wisperflow-hackaton/\n"
         "Web app: https://dakshu007.github.io/scalar-wisperflow-hackaton/app\n"
         "Live stage: https://dakshu007.github.io/scalar-wisperflow-hackaton/stage\n"
         "Code: https://github.com/dakshu007/scalar-wisperflow-hackaton")

with tempfile.TemporaryDirectory() as d:
    subprocess.run(['pdftoppm', '-png', '-r', '216', PDF, os.path.join(d, 's')], check=True, stderr=subprocess.DEVNULL)
    prs = Presentation()
    prs.slide_width, prs.slide_height = Emu(12192000), Emu(6858000)  # 16:9, the deck's shape
    imgs = sorted(glob.glob(os.path.join(d, 's-*.png')))
    for i, img in enumerate(imgs, 1):
        s = prs.slides.add_slide(prs.slide_layouts[6])
        pic = s.shapes.add_picture(img, 0, 0, prs.slide_width, prs.slide_height)
        pic.name = f'Slide {i}'
        text = subprocess.run(['pdftotext', '-f', str(i), '-l', str(i), '-layout', PDF, '-'],
                              capture_output=True, text=True).stdout
        text = '\n'.join(l.rstrip() for l in text.splitlines() if l.strip())
        s.notes_slide.notes_text_frame.text = text + ('\n\n' + LINKS if i == len(imgs) else '')
    prs.save(OUT)
print(f'pptx: {len(imgs)} slides -> {OUT}')
