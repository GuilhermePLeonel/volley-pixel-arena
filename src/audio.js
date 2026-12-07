let explosionBuffer=null;
export const whistleDuration=.34;

export function playWhistle(audio){
 const start=audio.currentTime,end=start+whistleDuration;
 const envelope=audio.createGain();
 envelope.gain.setValueAtTime(.001,start);
 envelope.gain.exponentialRampToValueAtTime(.085,start+.025);
 envelope.gain.setValueAtTime(.085,end-.055);
 envelope.gain.exponentialRampToValueAtTime(.001,end);
 const flutter=audio.createOscillator(),depth=audio.createGain(),tremolo=audio.createGain();
 flutter.frequency.value=32;
 depth.gain.value=.16;
 tremolo.gain.value=.84;
 flutter.connect(depth).connect(tremolo.gain);
 tremolo.connect(envelope);
 envelope.connect(audio.destination);
 for(const [pitch,level] of [[2150,.74],[2700,.26]]){
  const tone=audio.createOscillator(),mix=audio.createGain();
  mix.gain.value=level;
  tone.frequency.setValueAtTime(pitch,start);
  tone.frequency.exponentialRampToValueAtTime(pitch*1.045,start+.05);
  tone.frequency.exponentialRampToValueAtTime(pitch*.97,end);
  tone.connect(mix).connect(tremolo);
  tone.start(start);
  tone.stop(end);
 }
 flutter.start(start);
 flutter.stop(end);
 flutter.onended=()=>envelope.disconnect();
}

export function playExplosion(audio){let now=audio.currentTime;if(!explosionBuffer){explosionBuffer=audio.createBuffer(1,Math.ceil(audio.sampleRate*.27),audio.sampleRate);let data=explosionBuffer.getChannelData(0);for(let i=0;i<data.length;i++)data[i]=(Math.random()*2-1)*Math.pow(1-i/data.length,1.8)}let noise=audio.createBufferSource(),filter=audio.createBiquadFilter(),noiseGain=audio.createGain();noise.buffer=explosionBuffer;filter.type='lowpass';filter.frequency.setValueAtTime(1450,now);filter.frequency.exponentialRampToValueAtTime(220,now+.24);noiseGain.gain.setValueAtTime(.16,now);noiseGain.gain.exponentialRampToValueAtTime(.001,now+.27);noise.connect(filter).connect(noiseGain).connect(audio.destination);noise.start(now);let bass=audio.createOscillator(),bassGain=audio.createGain();bass.type='sine';bass.frequency.setValueAtTime(115,now);bass.frequency.exponentialRampToValueAtTime(38,now+.2);bassGain.gain.setValueAtTime(.14,now);bassGain.gain.exponentialRampToValueAtTime(.001,now+.22);bass.connect(bassGain).connect(audio.destination);bass.start(now);bass.stop(now+.23)}
