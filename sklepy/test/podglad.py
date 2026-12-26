# Skleja zrzuty z katalogu wynik w jeden mały podgląd i wypisuje go w logu: podglad.py nazwa
import base64, glob, io, sys
from PIL import Image
im = [Image.open(f).convert('RGB') for f in sorted(glob.glob('wynik/*.png'))]
im = [i.resize((i.width * 640 // i.height, 640)) for i in im]
s = Image.new('RGB', (sum(i.width for i in im), 640)); x = 0
for i in im: s.paste(i, (x, 0)); x += i.width
b = io.BytesIO(); s.save(b, 'JPEG', quality=72)
t = base64.b64encode(b.getvalue()).decode()
for n in range(0, len(t), 4000): print('PODGLAD', t[n:n + 4000])
