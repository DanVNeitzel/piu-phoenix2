"""Deterministic BGA export: pip install imageio-ffmpeg opencv-python; use --check to verify."""
import argparse
import hashlib
import json
from pathlib import Path
import subprocess
import cv2
import imageio_ffmpeg

ROOT=Path(__file__).resolve().parents[1]
SOURCE=ROOT/'assets/videos/mainBg2.mp4'
LOGO=ROOT/'assets/img/mainLogo_phx2.webp'
TARGET=ROOT/'assets/videos/bga-phoenix2.mp4'

def inspect(file):
    capture=cv2.VideoCapture(str(file))
    assert capture.isOpened(),str(file)
    fps=capture.get(cv2.CAP_PROP_FPS)
    width,height=int(capture.get(cv2.CAP_PROP_FRAME_WIDTH)),int(capture.get(cv2.CAP_PROP_FRAME_HEIGHT))
    timestamps=[];hashes=set()
    while True:
        ok,frame=capture.read()
        if not ok:break
        timestamps.append(capture.get(cv2.CAP_PROP_POS_MSEC))
        hashes.add(hashlib.sha256(cv2.resize(frame,(64,36)).tobytes()).digest())
    capture.release()
    return {'width':width,'height':height,'fps':fps,'frames':len(timestamps),'uniqueFrames':len(hashes),
            'maxFrameIntervalMs':max((b-a for a,b in zip(timestamps,timestamps[1:])),default=0),
            'minFrameIntervalMs':min((b-a for a,b in zip(timestamps,timestamps[1:])),default=0)}

def main():
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--check',action='store_true')
    args=parser.parse_args()
    original=inspect(SOURCE)
    if not args.check:
        frames=original['frames']
        # Render every source frame offline. Real-time browser capture can silently drop frames.
        graph=(
            '[0:v]fps=30,scale=1280:720:flags=lanczos,setsar=1,'
            'colorchannelmixer=rr=.78:gg=.78:bb=.78,vignette=PI/5[bg];'
            f"[1:v]format=rgba,scale=w='round(1280*.4125*1100/(1140+105*cos(2*PI*n/({frames}/6)))/2)*2':h=-1:eval=frame,format=rgba[logo];"
            '[bg][logo]overlay=x=(W-w)/2:y=(H-h)/2:shortest=1:alpha=straight:format=auto,format=yuv420p[out]'
        )
        staged=ROOT/'output/bga-phoenix2-cfr.mp4'
        staged.parent.mkdir(exist_ok=True)
        command=[imageio_ffmpeg.get_ffmpeg_exe(),'-y','-hide_banner','-loglevel','error','-threads','4',
            '-i',str(SOURCE),'-loop','1','-framerate','30','-i',str(LOGO),'-filter_complex_threads','2',
            '-filter_complex',graph,'-map','[out]','-an','-frames:v',str(frames),'-r','30','-fps_mode','cfr',
            '-c:v','libx264','-preset','medium','-crf','23','-profile:v','baseline','-level:v','3.1',
            '-tune','fastdecode','-pix_fmt','yuv420p','-g','60','-keyint_min','60','-sc_threshold','0',
            '-movflags','+faststart',str(staged)]
        subprocess.run(command,check=True)
        actual=inspect(staged)
    else:actual=inspect(TARGET)
    assert (actual['width'],actual['height'])==(1280,720),actual
    assert abs(actual['fps']-30)<.001,actual
    assert actual['frames']==original['frames'],actual
    assert actual['uniqueFrames']>=actual['frames']*.95,actual
    assert 33.2<actual['minFrameIntervalMs']<=actual['maxFrameIntervalMs']<33.5,actual
    if not args.check:staged.replace(TARGET)
    print(json.dumps({**actual,'bytes':TARGET.stat().st_size,'sourceFrames':original['frames']},indent=2))

if __name__=='__main__':main()
