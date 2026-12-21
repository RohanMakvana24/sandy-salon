import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties } from 'react';
import { useInView, useReducedMotion } from 'motion/react';
import { ArrowLeft, ArrowRight, ArrowUpRight } from 'lucide-react';
import {
  DEFAULT_TESTIMONIALS, SANDY_GOOGLE_REVIEWS_URL,
  TESTIMONIALS_SECTION_COPY as copy, TestimonialItem,
} from '../utils/testimonialsConfig';
import { getCutPortraitUrl } from './portfolio-3d/lookbookImages';
import { journalAssets as art } from './journalAssets';
import { JournalRoom } from './JournalRoom';
import { useJournalMotion } from './useJournalMotion';
import '@fontsource/source-serif-4/latin-900.css';
import '@fontsource-variable/open-sans';
import '@fontsource/caveat/latin-700.css';
import './guest-book.css';

export interface TestimonialsSectionProps {
  testimonials?: readonly TestimonialItem[];
  onBookAppointment: () => void;
}

const looks: Record<string, string> = {
  'story-01': 'textured-crop',
  'story-02': 'classic-taper',
  'story-03': 'precision-beard',
  'story-04': 'modern-pompadour',
  'story-05': 'signature-transformation',
};
const photo=(item:TestimonialItem)=>getCutPortraitUrl(looks[item.id],'');
const number=(i:number)=>String(i).padStart(2,'0');

function sprite(x:number,y:number,w:number,h:number,url=art.stationery):CSSProperties{
  return {backgroundImage:`url("${url}")`, backgroundSize:`${102400/w}% ${102400/h}%`,backgroundPosition:`${x*100/(1024-w)}% ${y*100/(1024-h)}%`,aspectRatio:`${w}/${h}`};
}
const clip=sprite(550,175,448,228);
const banner=sprite(13,675,487,174);
const glass=sprite(116,22,275,484,art.glass);
const pin=sprite(639,654,130,202);

function Page({item,side,index}:{item:TestimonialItem;side:'left'|'right';index:number}){
  return <div className={`journal-paper ${side}`}>
    {side==='left'? <>
      <div className="journal-print">{photo(item)?<img src={photo(item)} draggable={false} alt="Salon lookbook illustration"/>:'sb'}</div>
      <div className="journal-ribbon" style={banner}>— Story {number(index+1)} —</div>
    </>:<>
      <div className="journal-heading">SANDY MEN’S SALON <span>sb</span></div>
      <blockquote>{item.quote}</blockquote>
      <div className="journal-sign">{item.clientName}</div>
      <small>{item.isPlaceholder?'Sample story':item.clientSubtitle||item.source}</small>
      <div className="journal-service">{item.serviceTag.toLowerCase()}</div>
    </>}
  </div>
}

function Journal({stories,onBookAppointment}:{stories:readonly TestimonialItem[];onBookAppointment:()=>void}){
  const section=useRef<HTMLElement>(null);
  const frame=useRef<HTMLDivElement>(null);
  const stage=useRef<HTMLDivElement>(null);
  const nearby=useInView(section,{once:true,margin:'300px 0px'});
  const visible=useInView(section);
  const opened=useInView(section,{once:true,amount:.22});
  const reduced=!!useReducedMotion();
  const [index,setIndex]=useState(0);
  const [previous,setPrevious]=useState<number|null>(null);
  const queued=useRef(0);
  const touch=useRef<[number,number]|null>(null);
  const turning=previous!==null;
  const forward=previous!==null&&index>previous;
  const item=stories[index];
  useJournalMotion(stage,opened,reduced);

  useLayoutEffect(()=>{
    const root=section.current!, shell=frame.current!;
    const resize=()=>{
      const stacked=matchMedia('(max-width:820px),(max-aspect-ratio:11/10)').matches;
      const scale=stacked?shell.clientWidth/1020:Math.min(root.clientWidth/1440,(root.clientHeight-86)/900);
      root.style.setProperty('--journal-scale',String(scale));
    };
    const ro=new ResizeObserver(resize);
    ro.observe(root);
    ro.observe(shell);
    resize();
    return ()=>ro.disconnect();
  },[]);
  useEffect(()=>{
    if(nearby)for(const story of stories){
      const src=photo(story);
      if(src)new Image().src=src;
    }
  },[nearby,stories]);

  function step(direction:number){
    const next=index+direction;
    if(!stories[next])return;
    if(turning){queued.current=direction;return}
    if(!reduced)setPrevious(index);
    setIndex(next);
  }
  useEffect(()=>{
    if(!turning)return;
    const timeout=setTimeout(()=>{
      const direction=queued.current;
      queued.current=0;
      if(direction && stories[index+direction] && !reduced){
        setPrevious(index);
        setIndex(index+direction);
      }else setPrevious(null);
    },reduced?0:1450);
    return ()=>clearTimeout(timeout);
  },[index,turning,reduced,stories]);

  const action=useRef(step);
  useLayoutEffect(()=>{action.current=step});
  useEffect(()=>{
    const el=stage.current!;
    let last=0;
    const wheel=(e:WheelEvent)=>{
      if(e.ctrlKey||matchMedia('(max-width:820px),(max-aspect-ratio:11/10)').matches)return;
      const delta=Math.abs(e.deltaX)>Math.abs(e.deltaY)?e.deltaX:e.deltaY;
      if(!delta)return;
      // Keep the page scrollable past either end of the book.
      const button=el.querySelector<HTMLButtonElement>(delta>0?'.next':'.prev');
      if(button?.disabled||!button)return;
      const bounds=section.current!.getBoundingClientRect();
      if(bounds.top>80||bounds.bottom<innerHeight-80)return;
      e.preventDefault();
      e.stopPropagation();
      if(e.timeStamp-last>180||!last)action.current(Math.sign(delta));
      last=e.timeStamp;
    };
    el.addEventListener('wheel',wheel,{passive:false});
    return ()=>el.removeEventListener('wheel',wheel);
  },[]);
  const left=turning&&forward?previous:index;
  const right=turning&&!forward?previous:index;
  return <section id={copy.sectionId} ref={section} data-testid="testimonials-section"
    aria-labelledby="journal-title" className="journal" data-open={opened} tabIndex={0}
    onKeyDown={e=>{
      const key=e.key.toLowerCase();
      if(e.altKey||e.metaKey||e.ctrlKey)return;
      const direction=['arrowright','e','pagedown'].includes(key)?1:['arrowleft','q','b','pageup'].includes(key)?-1:0;
      if(direction){e.preventDefault();step(direction)}
    }}
    onTouchStart={e=>{const p=e.touches[0];touch.current=[p.clientX,p.clientY]}}
    onTouchEnd={e=>{
      if(!touch.current)return;
      const p=e.changedTouches[0], dx=p.clientX-touch.current[0], dy=p.clientY-touch.current[1];
      touch.current=null;
      if(Math.abs(dx)>Math.max(50,Math.abs(dy)*1.4))step(dx<0?1:-1);
    }}>
    {nearby&&<div className="journal-back" style={{backgroundImage:`url("${art.room}")`}}>
      {!reduced&&<JournalRoom src={art.video} playing={visible}/>}
    </div>}
    <div className="journal-frame" ref={frame}>
      <div className="journal-title">
        <p>{copy.eyebrow}</p>
        <h2 id="journal-title">Guest<br/> Book</h2>
      </div>
      <div className="journal-holder">
        <div className="journal-stage" ref={stage}>
          {nearby&&<div className="journal-book" data-turn={turning} key="book">
            <div className="journal-board"/>
            <Page item={stories[left]} index={left} side="left"/>
            <Page item={stories[right]} index={right} side="right"/>
            {turning&&<div aria-hidden className={`journal-leaf ${forward?'forward':'backward'}`} key={index}>
              <Page item={stories[forward?previous:index]} side="right" index={forward?previous:index}/>
              <Page item={stories[forward?index:previous]} side="left" index={forward?index:previous}/>
            </div>}
            <div className="journal-cover" aria-hidden><div>GUEST BOOK</div><Page item={stories[0]} side="left" index={0}/></div>
            <i aria-hidden className="journal-clip" style={clip}/>
            <i aria-hidden className="journal-pin" style={pin}/>
            <div aria-hidden className="journal-glass">
              <div className="journal-lens"><div className="journal-zoom">
                <Page item={item} side="left" index={index}/><Page item={item} side="right" index={index}/>
              </div></div>
              <i style={glass}/>
            </div>
            {[-1,1].map(d=><button key={d} type="button" aria-label={d<0?'Previous story':'Next story'} disabled={!stories[index+d]} className={`journal-tab ${d<0?'prev':'next'}`} onClick={()=>step(d)}>
              <svg viewBox="0 0 44 68" aria-hidden><path d="M22 2 42 34 22 66 2 34Z" fill="#18100c" stroke="#fff" strokeWidth="2.4"/><path d={d<0?'M26 22 15 34l11 12':'M18 22l11 12-11 12'} fill="none" stroke="#fff" strokeWidth="4"/></svg>
              <span>{d<0?'LB':'RB'}</span>
            </button>)}
          </div>}
        </div>
      </div>
      <div className="journal-meta" aria-live="polite" key={index}>
        <p>{number(index+1)} / {number(stories.length)} · {item.isPlaceholder?'Sample story':item.source}</p>
        <h3>{item.clientName}</h3>
        <div>{item.serviceTag.toLowerCase()}</div>
        <blockquote>{item.quote}</blockquote>
      </div>
      <nav className="journal-controls" aria-label="Guest book pages">
        <button type="button" disabled={!index} onClick={()=>step(-1)}><ArrowLeft/> Previous</button>
        <button type="button" disabled={index===stories.length-1} onClick={()=>step(1)}>Next <ArrowRight/></button>
      </nav>
      <div className="journal-links">
        <a href={SANDY_GOOGLE_REVIEWS_URL} target="_blank" rel="noopener noreferrer">{copy.experienceFinalCta.googleButtonText}<ArrowUpRight/></a>
        <button type="button" onClick={onBookAppointment}>{copy.experienceFinalCta.bookButtonText}<ArrowUpRight/></button>
      </div>
    </div>
  </section>
}

export function TestimonialsSection({testimonials=DEFAULT_TESTIMONIALS,onBookAppointment}:TestimonialsSectionProps){
  return testimonials.length?<Journal key={testimonials.length} stories={testimonials} onBookAppointment={onBookAppointment}/>:null;
}
