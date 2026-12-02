// Contact sheet of previews: node src/sheet.mjs CODES colourway
import { execFileSync } from 'node:child_process';
const [codes, cw = '0'] = process.argv.slice(2);
const dir = process.env.PREVIEW_DIR;
execFileSync('node', ['src/preview.mjs', codes, cw], { stdio: 'inherit' });
execFileSync('python3', ['-c', `
import sys
from PIL import Image
codes=sys.argv[1].split(',');d=sys.argv[2];cw=sys.argv[3]
ims=[Image.open(f'{d}/{c}-{cw}.png').convert('RGBA') for c in codes]
w,h=ims[0].size;cols=min(4,len(ims));rows=(len(ims)+cols-1)//cols
sheet=Image.new('RGB',(cols*(w+16)+16,rows*(h+16)+16),'#8a8580')
for i,im in enumerate(ims):
  sheet.paste(im,(16+(i%cols)*(w+16),16+(i//cols)*(h+16)),im)
sheet.thumbnail((1800,1800));sheet.save(f'{d}/sheet.jpg',quality=85)
`, codes, dir, cw]);
