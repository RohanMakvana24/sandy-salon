import {useEffect, type RefObject} from 'react';

// Intersect the camera ray with a plane z pixels above the paper.
export function paperPoint(x:number,y:number,z:number,rx=0,ry=0){
  const inverse=new DOMMatrix().rotate(0,0,-11.131).rotate(19.846+rx,0,0).rotate(0,22.04+ry,0).scale3d(.984).inverse();
  const eye=inverse.transformPoint({x:0,y:0,z:1428.395});
  const page=inverse.transformPoint({x:x-528.741,y:y-295.829,z:0});
  const t=(z-eye.z)/(page.z-eye.z);
  return [450+eye.x+t*(page.x-eye.x),302.5+eye.y+t*(page.y-eye.y)];
}

export function useJournalMotion(stage:RefObject<HTMLDivElement|null>,enabled:boolean,reduced:boolean){
  useEffect(()=>{
    const el=stage.current;
    if(!el||!enabled||reduced)return;
    const book=el.querySelector<HTMLElement>('.journal-book')!;
    const lens=el.querySelector<HTMLElement>('.journal-glass')!;
    const stacked=matchMedia('(max-width:820px),(max-aspect-ratio:11/10)');
    const rest=paperPoint(435,275,44);
    const values=[0,0,...rest,-23], velocity=[0,0,0,0,0], target=[...values];
    let frame=0,last=0,timer=0;
    let point:number[]|undefined;
    function reset(){
      point=undefined;
      target.splice(2,3,...rest,-23);
      wake();
    }
    function tick(time:number){
      frame=0;
      const dt=Math.min(.05,(time-last)/1000);
      last=time;
      if(point){
        const [u,v]=paperPoint(point[0],point[1],44,values[0],values[1]);
        if(u>=-8&&u<=908&&v>=-8&&v<=613){
          target.splice(2,3,u,v,-23+(u-450)/45);
          clearTimeout(timer);
        } else if(!timer) timer=window.setTimeout(reset,700);
      }
      let moving=false;
      values.forEach((p,i)=>{
        const k=i<2?40:i===4?80:120;
        const d=i<2?11:i===4?16:20;
        velocity[i]+=((target[i]-p)*k-velocity[i]*d)*dt;
        values[i]+=velocity[i]*dt;
        if(Math.abs(target[i]-p)+Math.abs(velocity[i])>.002)moving=true;
      });
      const [rx,ry,u,v,r]=values;
      book.style.setProperty('--rx',rx+'deg');
      book.style.setProperty('--ry',ry+'deg');
      lens.style.setProperty('--u',u+'px');
      lens.style.setProperty('--v',v+'px');
      lens.style.setProperty('--r',r+'deg');
      if(moving)frame=requestAnimationFrame(tick);
    }
    function wake(){
      if(!frame){last=performance.now();frame=requestAnimationFrame(tick)}
    }
    function aim(e:PointerEvent){
      const rect=el!.getBoundingClientRect();
      const scale=1020/rect.width;
      point=[(e.clientX-rect.left)*scale,(e.clientY-rect.top)*scale];
      clearTimeout(timer);timer=0;
      if(!stacked.matches){
        target[0]=-(e.clientY/innerHeight-.5)*9;
        target[1]=(e.clientX/innerWidth-.5)*11;
      }
      wake();
    }
    function leave(){
      point=undefined;
      target[0]=target[1]=0;
      clearTimeout(timer);
      timer=window.setTimeout(reset,700);
      wake();
    }
    el.addEventListener('pointermove',aim);
    el.addEventListener('pointerdown',aim);
    el.addEventListener('pointerleave',leave);
    return ()=>{
      clearTimeout(timer);cancelAnimationFrame(frame);
      el.removeEventListener('pointermove',aim);
      el.removeEventListener('pointerdown',aim);
      el.removeEventListener('pointerleave',leave);
      book.removeAttribute('style');lens.removeAttribute('style');
    }
  },[stage,enabled,reduced]);
}
