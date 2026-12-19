"""Build a 4x3 WebP sprite atlas from a 12-frame transparent cel sheet.
The subject art is not synthesized or deformed; align whole cels around a
consistent pelvis/ground reference and keep source alpha on the edges.
"""
import argparse
from pathlib import Path
from PIL import Image

P = argparse.ArgumentParser()
P.add_argument('source'); P.add_argument('destination')
P.add_argument('--hips', required=True, help='12 local x,y anchor pairs separated by semicolons')
P.add_argument('--air', default='', help='zero-based airborne cells')
args=P.parse_args()
hips=[tuple(map(float,q.split(','))) for q in args.hips.split(';')]
assert len(hips)==12
air=set(map(int,args.air.split(','))) if args.air else set()
im=Image.open(args.source).convert('RGBA')
w,h=im.size
atlas=Image.new('RGBA',(2560,1536))
frames=[]
for i in range(12):
    col,row=i%4,i//4
    frame=im.crop((round(col*w/4),round(row*h/3),round((col+1)*w/4),round((row+1)*h/3)))
    # Transparent matte noise is not part of a cel. Fade weak alpha down
    # while keeping edge antialiasing; never replace the alpha with a solid BG.
    frame.putalpha(frame.getchannel('A').point(lambda p: max(0,min(255,round((p-24)*255/226)))))
    bb=frame.getchannel('A').getbbox()
    if not bb: raise ValueError(f'Empty cel {i}')
    frames.append((frame,bb))
scale=480/(frames[0][1][3]-frames[0][1][1])
for i,(frame,bb) in enumerate(frames):
    crop=frame.crop(bb)
    s=min(scale,624/crop.width,488/crop.height)
    sprite=crop.resize((round(crop.width*s),round(crop.height*s)),Image.Resampling.LANCZOS)
    hx,hy=hips[i]
    x=round(285-(hx-bb[0])*s)
    y=round(258-(hy-bb[1])*s) if i in air else 500-sprite.height
    x=max(6,min(634-sprite.width,x))
    y=max(6,min(502-sprite.height,y))
    atlas.alpha_composite(sprite,(i%4*640+x,i//4*512+y))
atlas.save(args.destination,'WEBP',quality=87,method=6)
print(args.destination,Path(args.destination).stat().st_size)
