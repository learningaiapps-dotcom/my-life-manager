/* ---------- Astrology: daily / weekly / monthly readings ----------
   Positions are calculated in the browser with astronomy-engine.
   Vedic mode uses sidereal positions (Lahiri ayanamsa) counted from your Rashi (moon sign);
   Western mode uses tropical positions counted from your sun sign. */
const SIGNS=[['Aries','Mesh','♈'],['Taurus','Vrishabh','♉'],['Gemini','Mithun','♊'],['Cancer','Kark','♋'],['Leo','Simha','♌'],['Virgo','Kanya','♍'],['Libra','Tula','♎'],['Scorpio','Vrishchik','♏'],['Sagittarius','Dhanu','♐'],['Capricorn','Makar','♑'],['Aquarius','Kumbh','♒'],['Pisces','Meen','♓']];
const NAK=['Ashwini','Bharani','Krittika','Rohini','Mrigashira','Ardra','Punarvasu','Pushya','Ashlesha','Magha','Purva Phalguni','Uttara Phalguni','Hasta','Chitra','Swati','Vishakha','Anuradha','Jyeshtha','Mula','Purva Ashadha','Uttara Ashadha','Shravana','Dhanishta','Shatabhisha','Purva Bhadrapada','Uttara Bhadrapada','Revati'];
const signName=(i,sys)=>{const s=SIGNS[i];return sys==='western'?`${s[2]} ${s[0]}`:`${s[2]} ${s[1]} (${s[0]})`};
const ORD=['1st','2nd','3rd','4th','5th','6th','7th','8th','9th','10th','11th','12th'];
const AREA=['self, health and fresh starts','money, food and family','courage, calls, short trips and siblings','home, mother, vehicles and peace of mind','children, studies, creativity and romance','daily work, health, loans and competitors','partner, marriage and business deals','sudden changes, research and hidden matters','luck, father, teachers, faith and long travel','career, status and reputation','income, gains, friends and wishes','expenses, sleep, rest and distant places'];
const KEY=['Self & fresh starts','Money & family','Effort & communication','Home & rest','Children & creativity','Work & health','Partners & deals','Go slow','Luck & guidance','Career push','Gains & friends','Rest, spend wisely'];
const DAILY=[
 'The Moon is in your own sign today. You feel more like yourself, confident and noticed. A good day to start something personal, look after your health and say clearly what you want. Avoid overreacting to small comments.',
 'Focus moves to money, food and family. Good for checking your budget, clearing small dues and sharing a family meal. Speak gently, your words carry extra weight today. Avoid impulse buying.',
 'Energy and courage are up. Good for phone calls, messages, short trips, paperwork and dealing with siblings or neighbours. Take the first step on something you have been postponing.',
 'You may want quiet time at home and feelings can run deeper than usual. Spend time with your mother or family and tidy your space. Avoid big arguments and risky decisions, and drive carefully.',
 'A warm, creative day. Good for children\'s matters, studies, hobbies and romance. Avoid speculative money moves; enjoy simple pleasures instead.',
 'A good day to clear your work list. Routine jobs, health check-ups and paying off pending bills or loans go well, and you can handle difficult people calmly.',
 'Other people take centre stage. Good for meetings, deals, marriage matters and teamwork. Listen as much as you talk; a small compromise brings results.',
 'A day to go slow. Delays or surprises are possible. Avoid lending money, signing important papers or taking risks. Rest well and use the day for research, insurance or tax work.',
 'Luck and support from elders and teachers. Good for prayer, learning, planning a trip and asking for advice. Help someone without expecting anything back.',
 'Career and reputation are in focus. Good for presenting your work, meeting seniors and taking responsibility. Your effort is likely to be noticed, so be on time and prepared.',
 'A day of gains. Friends, contacts and income are favourable. Good for asking for money you are owed, social plans and fulfilling a small wish.',
 'Expenses and tiredness may rise. Keep spending in check, finish old tasks rather than starting new ones and get extra sleep. Good for charity, meditation and quiet planning.'];
const TONE=h=>[0,2,5,6,9,10].includes(h)?'good':[3,7,11].includes(h)?'careful':'mixed';
const TONE_TXT={good:'Favourable',mixed:'Mixed',careful:'Take care'};
const TONE_COL={good:'#2e7d4f',mixed:'#b07a00',careful:'#a3331f'};
const PL=[
 {k:'Sun',b:'Sun',t:'confidence, authority, government work and your father',g:[2,5,9,10]},
 {k:'Mercury',b:'Mercury',t:'communication, business, studies and paperwork',g:[1,3,5,7,9,10]},
 {k:'Venus',b:'Venus',t:'comfort, love, beauty and harmony',g:[0,1,2,3,4,7,8,10,11]},
 {k:'Mars',b:'Mars',t:'energy, property, courage and quarrels',g:[2,5,10]},
 {k:'Jupiter',b:'Jupiter',t:'growth, wisdom, children and good fortune',g:[1,4,6,8,10]},
 {k:'Saturn',b:'Saturn',t:'hard work, discipline, delays and long-term results',g:[2,5,10]},
 {k:'Rahu',b:'Rahu',t:'ambition, foreign links and sudden opportunities',g:[2,5,10]},
 {k:'Ketu',b:'Ketu',t:'detachment, spirituality and letting go',g:[2,5,10]}];
const COLOURS=['red','orange','yellow','green','sky blue','white','cream','pink','purple','navy blue','grey','gold','maroon','silver'];
let astroTab='daily',astroOff=0,astroEdit=false;

const norm=x=>((x%360)+360)%360;
const ayan=d=>23.853+(d.getUTCFullYear()+d.getUTCMonth()/12-2000)*0.013969; /* Lahiri, close approximation */
function lonOf(body,d){const A=Astronomy;
 if(body==='Moon')return A.EclipticGeoMoon(d).lon;
 if(body==='Sun')return A.SunPosition(d).elon;
 if(body==='Rahu'||body==='Ketu'){const T=(A.MakeTime(d).tt)/36525,o=norm(125.04452-1934.136261*T+0.0020708*T*T);return body==='Rahu'?o:norm(o+180)}
 return A.Ecliptic(A.GeoVector(A.Body[body],d,true)).elon}
const sid=(body,d,sys)=>norm(lonOf(body,d)-(sys==='western'?0:ayan(d)));
const signOf=(body,d,sys)=>Math.floor(sid(body,d,sys)/30);
const houseOf=(body,d,sys,my)=>(signOf(body,d,sys)-my+12)%12;
const retro=(body,d)=>{if(['Sun','Rahu','Ketu'].includes(body))return false;let x=lonOf(body,new Date(+d+864e5))-lonOf(body,d);if(x>180)x-=360;if(x<-180)x+=360;return x<0};
const noon=s=>new Date(s+'T12:00:00');
const hash=s=>{let h=7;for(const c of s)h=(h*31+c.charCodeAt(0))>>>0;return h};
const astroPrefs=()=>U?.user_metadata?.astro||null;
const fmtD=d=>d.toLocaleDateString('en-IN',{weekday:'short',day:'numeric',month:'short'});

async function saveAstro(sign,sys){const{data,error}=await SB.auth.updateUser({data:{astro:{sign,sys}}});if(error)return toast(error.message);U=data.user;astroEdit=false;toast('Saved');render()}
function findSign(){const dob=$('#a_dob').value,tm=$('#a_tm').value||'12:00',sys=$('#a_sys').value;if(!dob)return toast('Enter your date of birth');
 const d=new Date(dob+'T'+tm+':00'),i=sys==='western'?signOf('Sun',d,'western'):signOf('Moon',d,'vedic');
 $('#a_sign').value=i;toast((sys==='western'?'Your sun sign is ':'Your Rashi is ')+signName(i,sys)+(sys!=='western'&&!$('#a_tm').value?'. Add your birth time for an exact result.':''))}
function astroSetup(p){const sys=p?.sys||'vedic';
 return`<div class=card><b>${p?'Change your sign':'Set up your sign'}</b><p class=m>Vedic astrology, used in most Indian horoscopes, goes by your <b>Rashi</b> (moon sign). Western astrology goes by your <b>sun sign</b>. Do not know yours? Enter your birth date and time and press Find my sign.</p>
 <form onsubmit="event.preventDefault();saveAstro(+$('#a_sign').value,$('#a_sys').value)">
 <label>System<select id=a_sys><option value=vedic ${sys==='vedic'?'selected':''}>Vedic (Rashi)</option><option value=western ${sys==='western'?'selected':''}>Western (sun sign)</option></select></label>
 <label>Your sign<select id=a_sign>${SIGNS.map((s,i)=>`<option value=${i} ${p?.sign===i?'selected':''}>${s[2]} ${s[1]} / ${s[0]}</option>`).join('')}</select></label>
 <label>Birth date (optional)<input id=a_dob type=date></label><label>Birth time (optional)<input id=a_tm type=time></label>
 <button type=button class=g onclick="findSign()">Find my sign</button><button>Save</button>${p?`<button type=button class=g onclick="astroEdit=false;render()">Cancel</button>`:''}</form>
 <p class=m>Your birth date and time are only used to work out the sign. They are not saved.</p></div>`}

function dayReading(p,d){const h=houseOf('Moon',d,p.sys,p.sign),tone=TONE(h),key=ld(d)+p.sign+p.sys,ms=signOf('Moon',d,p.sys);
 const nk=NAK[Math.floor(sid('Moon',d,'vedic')/(360/27))];
 return{h,tone,ms,nk,colour:COLOURS[hash(key)%COLOURS.length],num:hash(key+'n')%9+1}}
const pill=t=>`<span style="background:${TONE_COL[t]};color:#fff;border-radius:12px;padding:2px 10px;font-size:.85rem;white-space:nowrap">${TONE_TXT[t]}</span>`;

function astroDaily(p){const d=new Date();d.setDate(d.getDate()+astroOff);const base=noon(ld(d)),r=dayReading(p,base);
 const lbl=astroOff===0?'Today':astroOff===1?'Tomorrow':astroOff===-1?'Yesterday':fmtD(base);
 return`<div class=card><div class=item style="border:0;padding:0;margin:0"><button class=g onclick="astroOff--;render()" aria-label="Previous day">‹</button><b>${lbl} · ${base.toLocaleDateString('en-IN',{day:'numeric',month:'long',year:'numeric'})}</b><button class=g onclick="astroOff++;render()" aria-label="Next day">›</button></div>
 <h3 style="display:flex;gap:10px;align-items:center;flex-wrap:wrap">${KEY[r.h]} ${pill(r.tone)}</h3><p>${DAILY[r.h]}</p>
 <div class=grid><div>Lucky colour<div class=big style="font-size:1.2rem">${r.colour}</div></div><div>Lucky number<div class=big style="font-size:1.2rem">${r.num}</div></div><div>Moon in<div class=big style="font-size:1.2rem">${SIGNS[r.ms][p.sys==='western'?0:1]}</div></div>${p.sys==='western'?'':`<div>Nakshatra<div class=big style="font-size:1.2rem">${r.nk}</div></div>`}</div>
 <p class=m>The Moon is in your ${ORD[r.h]} house today, which rules ${AREA[r.h]}.</p></div>`}

function astroWeekly(p){const t=new Date(),mon=new Date(t.getFullYear(),t.getMonth(),t.getDate()-((t.getDay()+6)%7)+7*astroOff);
 const days=[...Array(7)].map((_,i)=>{const d=noon(ld(new Date(mon.getFullYear(),mon.getMonth(),mon.getDate()+i)));return{d,...dayReading(p,d)}});
 const good=days.filter(x=>x.tone==='good'),bad=days.filter(x=>x.tone==='careful');
 const sunH=houseOf('Sun',days[3].d,p.sys,p.sign),merH=houseOf('Mercury',days[3].d,p.sys,p.sign),venH=houseOf('Venus',days[3].d,p.sys,p.sign);
 return`<div class=card><div class=item style="border:0;padding:0;margin:0"><button class=g onclick="astroOff--;render()" aria-label="Previous week">‹</button><b>Week of ${fmtD(days[0].d)} – ${fmtD(days[6].d)}</b><button class=g onclick="astroOff++;render()" aria-label="Next week">›</button></div>
 <p><b>Overview.</b> ${good.length>=4?'A strong week overall, with more good days than difficult ones.':bad.length>=3?'A week to pace yourself; plan important work around the better days.':'A balanced week with ups and downs; use the good days for important tasks.'}
 The Sun lights up your ${ORD[sunH]} house (${AREA[sunH]}), Mercury your ${ORD[merH]} (${AREA[merH]}) and Venus your ${ORD[venH]} (${AREA[venH]}).</p>
 <p><b>Best days:</b> ${good.map(x=>fmtD(x.d)).join(', ')||'none stand out'}<br><b>Go slow on:</b> ${bad.map(x=>fmtD(x.d)).join(', ')||'no difficult days'}</p>
 <table>${days.map(x=>`<tr><td>${fmtD(x.d)}</td><td>${KEY[x.h]}</td><td>${pill(x.tone)}</td></tr>`).join('')}</table></div>`}

function astroMonthly(p){const t=new Date(),m0=new Date(t.getFullYear(),t.getMonth()+astroOff,1),n=new Date(m0.getFullYear(),m0.getMonth()+1,0).getDate(),mid=noon(ld(new Date(m0.getFullYear(),m0.getMonth(),15)));
 const days=[...Array(n)].map((_,i)=>{const d=noon(ld(new Date(m0.getFullYear(),m0.getMonth(),i+1)));return{d,...dayReading(p,d)}});
 const pl=PL.map(x=>{const h=houseOf(x.b,mid,p.sys,p.sign),ok=x.g.includes(h),s=signOf(x.b,mid,p.sys);return{...x,h,ok,s,r:retro(x.b,mid)}});
 const score=pl.filter(x=>x.ok).length;
 return`<div class=card><div class=item style="border:0;padding:0;margin:0"><button class=g onclick="astroOff--;render()" aria-label="Previous month">‹</button><b>${m0.toLocaleDateString('en-IN',{month:'long',year:'numeric'})}</b><button class=g onclick="astroOff++;render()" aria-label="Next month">›</button></div>
 <p><b>Overview.</b> ${score>=5?'A supportive month: most planets are working in your favour, so push ahead with plans.':score>=3?'A mixed month: progress comes with steady effort. Choose your timing carefully.':'A month for patience: focus on finishing pending work and avoid big risks.'} ${(rl=>rl.length?rl.join(' and ')+(rl.length>1?' are':' is')+' moving backward (retrograde) this month, so double-check related matters.':'')(pl.filter(x=>x.r&&['Mercury','Venus','Mars','Jupiter','Saturn'].includes(x.k)).map(x=>x.k))}</p>
 ${pl.map(x=>`<div class=item><div><b>${x.k}</b> in ${SIGNS[x.s][p.sys==='western'?0:1]}${x.r?' (retrograde)':''} · your ${ORD[x.h]} house<br><span class=m>Affects ${AREA[x.h]}. ${x.k} stands for ${x.t}. ${x.ok?'A helpful position, make good use of it.':'Handle this area with patience and avoid rash moves.'}</span></div>${pill(x.ok?'good':'careful')}</div>`).join('')}
 <p><b>Good dates:</b> ${days.filter(x=>x.tone==='good').map(x=>x.d.getDate()).join(', ')}<br><b>Go-slow dates:</b> ${days.filter(x=>x.tone==='careful').map(x=>x.d.getDate()).join(', ')}</p></div>`}

async function astroView(){const p=astroPrefs();if(typeof Astronomy==='undefined')return'<h2>Astrology</h2><p>Could not load the astrology calculator. Check your internet connection and reload.</p>';
 if(!p||astroEdit)return`<h2>Astrology</h2>${astroSetup(p)}`;
 const tabs=[['daily','Daily'],['weekly','Weekly'],['monthly','Monthly']];
 return`<h2>Astrology</h2><p>${signName(p.sign,p.sys)} · ${p.sys==='western'?'Western':'Vedic'} <button class=g onclick="astroEdit=true;render()">Change</button></p>
 <div class=acts style="margin:8px 0">${tabs.map(([k,l])=>`<button class="${astroTab===k?'':'g'}" onclick="astroTab='${k}';astroOff=0;render()">${l}</button>`).join('')}</div>
 ${{daily:astroDaily,weekly:astroWeekly,monthly:astroMonthly}[astroTab](p)}
 <p class=m>Readings are worked out from where the Moon and planets actually are, counted from your sign. They are general guidance for fun, not a replacement for a full birth chart reading.</p>`}
function astroCard(){const p=astroPrefs();if(!p||typeof Astronomy==='undefined')return'';const r=dayReading(p,noon(today()));
 return`<div class=card><b>Your day · ${signName(p.sign,p.sys)}</b><div style="display:flex;gap:10px;align-items:center;flex-wrap:wrap;margin:4px 0">${KEY[r.h]} ${pill(r.tone)}</div><span class=m>Lucky colour ${r.colour}, number ${r.num}. </span><button class=g onclick="view='astro';astroTab='daily';astroOff=0;render()">Read more</button></div>`}
