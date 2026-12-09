import sys
from rembg import remove, new_session
from PIL import Image
src, out, model = sys.argv[1], sys.argv[2], sys.argv[3]
s = new_session(model)
im = Image.open(src).convert('RGB')
remove(im, session=s, alpha_matting=True, alpha_matting_foreground_threshold=235, alpha_matting_background_threshold=20, alpha_matting_erode_size=6).save(out)
