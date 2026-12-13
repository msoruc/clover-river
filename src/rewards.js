function chime(n){
 if(!audio||muted)return
 for(let [ratio,vol] of [[1,.082],[2,.023]]){
 let o=audio.createOscillator(),g=audio.createGain(),t=audio.currentTime;o.frequency.value=n*ratio;o.connect(g);g.connect(mix)
 g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(vol,t+.008);g.gain.exponentialRampToValueAtTime(.0001,t+.54);o.start();o.stop(t+.56)
 }
}
