import type { Service3DObjectType } from '../utils/servicesKinematics';

const brass = 'url(#station-brass)';
const steel = 'url(#station-steel)';
const ebony = 'url(#station-ebony)';
const teeth = Array.from({ length: 26 }, (_, i) => i);

function Comb() {
  return <g stroke="#100e0c" strokeLinecap="round">
    <path d="M0 0H110" strokeWidth="7"/>
    <path d="M0 -2H110" stroke="#88694a"/>
    {teeth.map(i => <path key={i} d={`M${i * 4.3} 2v25`} strokeWidth="3"/>)}
  </g>;
}

function Grain() {
  const id = 'leather-grain';
  return (
    <svg className="station-grain" aria-hidden="true">
      <filter id={id}>
        <feTurbulence type="fractalNoise" baseFrequency="0.48" numOctaves={3} stitchTiles="stitch" />
        <feColorMatrix type="saturate" values="0" />
      </filter>
      <rect width="100%" height="100%" filter={`url(#${id})`} />
    </svg>
  );
}

export function StationBackdrop() {
  return <div className="station-set" aria-hidden="true">
    <div className="station-mirror">
      <div className="station-reflection">
        {[6, 16, 26, 52, 81, 94].map((x, i) =>
          <i key={x} style={{ left: x + '%', top: (i % 3) * 13 + 26 + '%' }} />)}
      </div>
    </div>
    <div className="station-desk" />
    <div className="station-mat"><Grain/><span>sb</span></div>
    <svg className="station-props" viewBox="0 0 1500 600" preserveAspectRatio="none">
      <defs>
        <linearGradient id="station-brass">
          {['#38210e','#bd7c31','#ffdf91','#92551b','#41200d','#e49d47','#fff0bd','#794318'].map((color,i) =>
            <stop key={color} offset={i/7} stopColor={color}/>)}
        </linearGradient>
        <linearGradient id="station-steel" x2="20%" y2="95%">
          {['#31261e','#e0c7a5','#fffbed','#625751','#eee4d4','#29201b','#dfb577'].map((color,i) =>
            <stop key={color} offset={i/6} stopColor={color}/>)}
        </linearGradient>
        <linearGradient id="station-ebony">
          {['#090706','#43372c','#151211','#080605','#30251c','#090807'].map((color,i) =>
            <stop key={color} offset={i/5} stopColor={color}/>)}
        </linearGradient>
        <linearGradient id="station-leaf" x2="100%" y2="30%">
          <stop stopColor="#131a0d"/><stop offset=".5" stopColor="#616127"/>
          <stop offset=".54" stopColor="#343b15"/><stop offset="1" stopColor="#1d220e"/>
        </linearGradient>
        <pattern id="station-weave" width="9" height="9" patternUnits="userSpaceOnUse">
          <path d="M0 0L9 9M9 0L0 9" stroke="#221108" strokeWidth="2"/>
        </pattern>
      </defs>
      <g transform="translate(514 265)">
        {[-57,-34,-15,7,28,55].map((angle,i) =>
          <path key={angle} transform={`rotate(${angle}) scale(${0.75+i%3*0.12})`} fill="url(#station-leaf)"
            d="M0 20 Q-12 -145 -80 -170 Q-14 -176 4 -111 Q17 -70 0 20" />)}
        <rect x="-47" width="94" height="131" rx="8" fill={brass}/>
        <ellipse rx="47" ry="6" fill="#25160d" stroke="#b79451"/>
      </g>
      <g transform="translate(602 263)">
        <g transform="rotate(-105) translate(-16 -4)"><Comb/></g>
        <g transform="rotate(-75) translate(-14 0)"><Comb/></g>
        <rect x="-6" y="-116" width="11" height="120" rx="5" fill={brass} transform="rotate(28)"/>
        <rect x="-43" width="86" height="135" rx="8" fill={brass}/>
        <rect x="-43" y="5" width="86" height="123" fill="url(#station-weave)"/>
      </g>
      <g transform="translate(1358 401)">
        <rect x="-44" y="-136" width="88" height="136" rx="12" fill={ebony} stroke="#69411a" />
        <rect x="-19" y="-160" width="38" height="26" rx="3" fill={brass}/>
        <path d="M-6 -160v-32l-42 3v-6l42 -6h22v10H6v31Z" fill={brass}/>
        <path d="M-41 -119h82M-41 -14h82" stroke="#c49257" />
        <text textAnchor="middle" y="-57" fontSize="28" fill="#cc9d66">sb</text>
      </g>
      <g transform="translate(1444 419)">
        <path d="M-20 -69Q-80 -154 0 -158Q77 -154 20 -69" fill={steel}/>
        {teeth.map(i => <path key={i} d={`M${i*1.45-18} -69L${i*3.25-40} ${-146+Math.abs(i-13)}`} stroke="#583623" opacity=".5"/>)}
        <path d="M-32 0Q-17 -32 -27 -74H27Q17 -32 32 0Z" fill={brass}/>
      </g>
      <g transform="translate(1140 410) rotate(8) scale(2.3 1.35)"><Comb/></g>
    </svg>
  </div>;
}

export function ToolPreview({ type }: { type: Service3DObjectType }) {
  return (
    <img
      className="station-tool"
      src={`/assets/services/${type}.png`}
      alt=""
      width={384}
      height={384}
      draggable={false}
    />
  );
}
