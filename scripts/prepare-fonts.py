from pathlib import Path
from fontTools.ttLib import TTFont
from fontTools.varLib.instancer import instantiateVariableFont
root=Path(__file__).resolve().parents[1]/'public/fonts'
for family in ['sans','serif']:
    source=root/f'{family}-variable.ttf'
    for weight,suffix in [(400,''),(700,'-bold')]:
        font=TTFont(source)
        instantiateVariableFont(font,{'wght':weight},inplace=True)
        font.save(root/f'{family}{suffix}.ttf')
        print(f'{family}{suffix}.ttf',flush=True)
    source.unlink()
