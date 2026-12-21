import { useEffect, useRef } from 'react';

export function JournalRoom({src,playing}:{src:string;playing:boolean}) {
  const room=useRef<HTMLDivElement>(null);
  useEffect(()=>{
    if(!playing || !room.current)return;
    const players=room.current.querySelectorAll('video');
    let current=0, frame=0, blending=false;
    function play(){
      const active=players[current];
      active.style.zIndex='1';
      void active.play().catch(()=>{blending=false});
    }
    function update(){
      const active=players[current], other=players[1-current];
      if(active.currentTime>0) active.style.opacity=String(Math.min(1,active.currentTime/(blending ? .2 : .6)));
      if(blending && active.currentTime>=.2){
        other.pause();
        other.currentTime=0;
        other.style.opacity='0';
        blending=false;
      }
      if(!blending && active.currentTime>=4.84){
        active.style.zIndex='0';
        current=1-current;
        blending=true;
        play();
      }
      frame=requestAnimationFrame(update);
    }
    play();
    update();
    return ()=>{
      cancelAnimationFrame(frame);
      players.forEach(video=>{video.pause(); video.style.opacity='0'; video.currentTime=0});
    }
  },[playing,src]);
  return <div ref={room} aria-hidden className="journal-room">
    {[0,1].map(i=><video key={i} src={src} muted playsInline preload="none" />)}
  </div>
}
