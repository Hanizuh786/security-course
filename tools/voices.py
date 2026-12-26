"""Narration for every cartoon, made on this computer with Kokoro (open source, no key).
usage: voices.py MODEL_DIR OUT_DIR SHARD SHARDS   (needs: pip install kokoro-onnx soundfile)"""
import json,os,subprocess,sys,hashlib
import numpy as np, soundfile as sf
from kokoro_onnx import Kokoro
model,out,sh,n=sys.argv[1],sys.argv[2],int(sys.argv[3]),int(sys.argv[4]); os.makedirs(out,exist_ok=True)
here=os.path.dirname(os.path.abspath(__file__))
jobs=json.loads(subprocess.check_output(['node','-e',"const{SCENES}=require('./scenes.js');console.log(JSON.stringify(SCENES.map(s=>[s.id,s.beats.map(b=>[b[0]==='n'?'n':s.cast[b[0]][0],b[1]])])))"],cwd=here))
V={'n':('af_heart',1.0),'amira':('af_bella',1.04),'sam':('am_michael',1.02),'chen':('bf_emma',1.0),'mallory':('am_puck',.98),'server':('am_echo',1.05),'robot':('am_liam',1.06)}
k=Kokoro(model+'/kokoro-v1.0.onnx',model+'/voices-v1.0.bin')
for i,(sid,beats) in enumerate(jobs):
    if i%n!=sh: continue
    for j,(who,txt) in enumerate(beats):
        v,sp=V[who]; f=f'{out}/{sid}-{j}-{hashlib.sha1((v+str(sp)+txt).encode()).hexdigest()[:8]}.wav'
        if os.path.exists(f): continue
        a,r=k.create(txt,voice=v,speed=sp,lang='en-gb' if v[0]=='b' else 'en-us'); sf.write(f,a,r)
