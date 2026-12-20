import sys
import numpy as np
import wave
rate = 48000
audio = np.zeros((38*rate,2))

def tone(start, note, dur, vol, pan=0, pad=False):
    offset=round(start*rate)
    y=audio[offset:offset+round(dur*rate)]
    t=np.arange(len(y))/rate
    freq=440*2**((note-69)/12)
    phase=2*np.pi*freq*t
    if pad:
        envelope=np.minimum(1,t/.5)*np.minimum(1,(dur-t)/1.25)
        a=(np.sin(phase)+.45*np.sin(phase*1.003)+.15*np.sin(phase*2))*envelope
    else:
        envelope=(1-np.exp(-t*200))*np.exp(-5*t/dur)*np.minimum(1,(dur-t)*20)
        a=(np.sin(phase)+.24*np.sin(2.003*phase)+.12*np.sin(3.99*phase)*np.exp(-6*t))*envelope
    y+=a[:,None]*vol*np.array([1-pan,1+pan])

chords=[[50,57,61,64],[45,52,59,61],[47,54,57,62],[43,50,57,59]]
for j in range(12):
    chord=chords[j%4]
    for k,n in enumerate(chord):
        tone(j*3,n,4.25,.044,(k-1.5)*.2,True)
    for k in range(8 if 5<=j<11 else 4):
        n=chord[[1,2,3,2,0,1,3,2][k]]+12
        tone(j*3+k*.375,n,1.95,.063 if k%2==0 else .036,(-1)**k*.27)
for j in range(3):
    tone(3.5+1.5*j,[74,76,81][j],.48,.095)
    for s in [14,24]:
        tone(s+.44*j,[74,76,81][j],.65,.086)
for s in [0,7.5,17,27,35]:
    for j,n in enumerate([62,69,76,81]):
        tone(s+.09*j,n,2.75,.074,j*.14-.25)
for j,s in enumerate([27.967,29.2,30.6,31.933,33.3]):
    tone(s,[74,76,78,81,86][j],.92,.144,.12*(-1)**j)
    tone(s+.075,[81,83,85,88,93][j],.68,.072)
for delay,level in [(.28,.13),(.47,.09)]:
    k=int(rate*delay)
    audio[k:]+=audio[:-k,::-1]*level
audio[-2*rate:]*=np.linspace(1,0,2*rate)[:,None]
with wave.open(sys.argv[1],'wb') as f:
    f.setparams((2,2,rate,0,'NONE',''))
    f.writeframes((audio/np.max(np.abs(audio))*27500).astype('<i2').tobytes())
