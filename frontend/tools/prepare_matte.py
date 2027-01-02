"""Packs the portrait cut-out so the name can stand behind it.

  tools/prepare_matte.py <mattes dir>

Mattes are alpha PNGs from @imgly/background-removal-node (segmentForeground): i001, i002 ...
for every third frame of the first half of idle.mp4, and d00, d02 ... for the first dolly frames.
Writes idle.mp4 (film on top, matte underneath), poster-matte.webp, portrait.webp and dolly-matte.webp.
"""
import glob, os, subprocess, sys, tempfile
from PIL import Image
src = sys.argv[1]
out = os.path.join(os.path.dirname(os.path.abspath(__file__)), "../public/media/portrait")
tmp = tempfile.mkdtemp()
W, H, MW, MH = 1128, 580, 564, 290
alpha = lambda f: Image.open(f).convert("RGBA").getchannel("A")
half = lambda f: alpha(f).resize((MW, MH), Image.LANCZOS)
keys = [half(f) for f in sorted(glob.glob(src + "/i*.png"))]
N = 117
seq = []
for n in range(N):
    k = min(n // 3, len(keys) - 1); j = min(k + 1, len(keys) - 1)
    seq.append(Image.blend(keys[k], keys[j], (n % 3) / 3))
for n, m in enumerate(seq + seq[::-1]):
    c = Image.new("L", (W, MH + 2)); c.paste(m, (0, 0)); c.save(f"{tmp}/{n:03d}.png")
tmpv = f"{tmp}/idle.mp4"
subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", out + "/idle.mp4", "-framerate", "24", "-i", tmp + "/%03d.png", "-filter_complex",
  f"[0:v]crop={W}:{H}:0:0[a];[1:v]format=yuv420p[b];[a][b]vstack=shortest=1,format=yuv420p", "-c:v", "libx264", "-crf", "24", "-preset", "slow", "-movflags", "+faststart", tmpv], check=True)
os.replace(tmpv, out + "/idle.mp4") if os.stat(tmp).st_dev == os.stat(out).st_dev else subprocess.run(["cp", tmpv, out + "/idle.mp4"], check=True)
first = alpha(src + "/i001.png")
first.resize((MW, MH), Image.LANCZOS).convert("RGB").save(out + "/poster-matte.webp", quality=80, method=6)
p = Image.open(out + "/poster.webp").convert("RGB"); p.putalpha(first); p.save(out + "/portrait.webp", quality=82, method=6)
d = sorted(glob.glob(src + "/d*.png"))[:12]
sheet = Image.new("L", (4 * 376, 3 * 192))
for i, f in enumerate(d): sheet.paste(alpha(f).resize((376, 192), Image.LANCZOS), ((i % 4) * 376, (i // 4) * 192))
sheet.convert("RGB").save(out + "/dolly-matte.webp", quality=78, method=6)
