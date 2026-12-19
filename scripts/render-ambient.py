"""Render Melior's original seamless ambient loop; requires Python + ffmpeg."""
import math, wave, array, subprocess, tempfile
from pathlib import Path

RATE=24000
SECONDS=48
N=RATE*SECONDS
TAU=math.tau
# Dmaj9 – Bm7 – Gmaj9 – Aadd9, each chord breathes into the next.
CHORDS=[(50,57,61,64,66),(47,54,57,62,66),(43,50,54,57,69),(45,52,59,61,64)]
left=[0.0]*N
right=[0.0]*N
def add(note,start,length,level,pan,pad=False):
    f=440*2**((note-69)/12)
    attack=3.5 if pad else .12
    release=4.0 if pad else length*.72
    l=math.sqrt((1-pan)*.5)
    r=math.sqrt((1+pan)*.5)
    for i in range(int(length*RATE)):
        t=i/RATE
        envelope=(.5-.5*math.cos(math.pi*min(1,t/attack)))*(.5-.5*math.cos(math.pi*min(1,(length-t)/release)))
        if not pad: envelope*=math.exp(-t*.58)
        v=(math.sin(TAU*f*t)+.20*math.sin(TAU*f*2*t+.3)+.075*math.sin(TAU*f*3*t))*envelope*level
        if pad: v*=.93+.07*math.sin(TAU*.19*t)
        k=(int(start*RATE)+i)%N
        left[k]+=v*l
        right[k]+=v*r
for j,chord in enumerate(CHORDS):
    for k,note in enumerate(chord):
        add(note,j*12-2,16,.047 if k==0 else .026,[-.12,-.5,.43,-.27,.31][k],True)
for start,note,pan in [(1,78,-.35),(5,81,.3),(9,76,-.1),(14,74,.3),(19,78,-.3),(24,81,.1),(29,83,-.3),(34,78,.35),(39,76,-.22),(44,73,.22)]:
    add(note,start,6,.055,pan)
    add(note,start+.42,5,.014,-pan)
# Circular room reflections: previous-cycle tails are retained at the seam.
dry_l,dry_r=left[:],right[:]
for i in range(N):
    l=dry_l[i]+.16*dry_r[(i-int(.23*RATE))%N]+.09*dry_l[(i-int(.57*RATE))%N]
    r=dry_r[i]+.16*dry_l[(i-int(.31*RATE))%N]+.09*dry_r[(i-int(.69*RATE))%N]
    left[i],right[i]=l,r
peak=max(max(map(abs,left)),max(map(abs,right)))
pcm=array.array('h')
for l,r in zip(left,right):
    pcm.extend((int(l/peak*16000),int(r/peak*16000)))
with tempfile.TemporaryDirectory() as d:
    path=Path(d)/'ambient.wav'
    with wave.open(str(path),'wb') as out:
        out.setparams((2,2,RATE,N,'NONE','not compressed'));out.writeframes(pcm.tobytes())
    subprocess.run(['ffmpeg','-hide_banner','-loglevel','error','-y','-i',str(path),'-c:a','libmp3lame','-b:a','64k','-write_xing','1',str(Path(__file__).resolve().parents[1]/'public/audio/melior-ambient-v1.mp3')],check=True)
