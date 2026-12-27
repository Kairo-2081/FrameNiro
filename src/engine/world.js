// Living scenes. Each one is a short description (a place, a light, some weather, six colours) drawn by the graphics chip.
// Each place gets its own small program, because Windows takes seconds to prepare one that can draw everything.
// It draws two pictures: what's behind the clock, and what stands in front of it.
export const PLACES = ["mountains", "lake", "dunes", "ocean", "forest", "hills", "city", "space", "waves", "orbs", "neon", "reef", "balloons", "river", "lanterns"];
export const WEATHER = ["none", "rain", "snow", "fireflies", "petals", "mist"];
export const BODIES = ["none", "sun", "moon", "planet"];
const num = (v, lo, hi, d) => (Number.isFinite(v) ? Math.min(hi, Math.max(lo, v)) : d), one = (v, list) => (list.includes(v) ? v : list[0]);
/** Keeps a description within what the engine can draw, whoever wrote it. */
export function cleanWorld(w) {
  const c = Array.isArray(w?.colours) ? w.colours.filter((x) => /^#[0-9a-f]{6}$/i.test(x)).slice(0, 6) : []; if (c.length < 6) c.push(...["#141b3c", "#5b4a86", "#f0a58a", "#4a4a78", "#141229", "#ffd9b0"].slice(c.length));
  return { place: one(w?.place, PLACES), body: one(w?.body, BODIES), weather: one(w?.weather, WEATHER), colours: c, stars: num(w?.stars, 0, 1, 0), clouds: num(w?.clouds, 0, 1, 0), aurora: num(w?.aurora, 0, 1, 0), amount: num(w?.amount, 0, 1, .5), x: num(w?.x, 0, 1, .7), y: num(w?.y, 0, 1, .6), size: num(w?.size, .02, .4, .07), speed: num(w?.speed, .2, 2, 1), seed: Math.round(num(w?.seed, 0, 9999, 1)) };
}

const VERT = "#version 300 es\nin vec2 a;void main(){gl_Position=vec4(a,0.,1.);}";
// Random numbers come from a small picture made once, because working them out in code took Windows up to half a minute to prepare.
const FRAG = `precision highp float;precision highp int;uniform highp sampler2D N;out vec4 ink;
uniform vec2 R;uniform float T,S,asp,stars,clouds,aurora,amount,bs,over;uniform vec2 bp;uniform vec3 C[6];
#define TOP C[0]
#define MID C[1]
#define LOW C[2]
#define FAR C[3]
#define NEAR C[4]
#define GLOW C[5]
float h1(float n){return fract(sin(n*127.1+S*.731)*43758.5453);}
vec4 dice(vec2 i){return texelFetch(N,(ivec2(floor(i+.5))+ivec2(int(S)*7,int(S)*13))&255,0);}
float h2(vec2 p){return dice(p).r;}
vec2 h22(vec2 p){return vec2(dice(p).r,dice(p+vec2(37.,71.)).r);}
float ns(vec2 p){vec2 i=floor(p),f=fract(p);vec4 v=dice(i);f=f*f*f*(f*(f*6.-15.)+10.);return mix(mix(v.r,v.g,f.x),mix(v.b,v.a,f.x),f.y);}
float fbm(vec2 p){float v=0.,a=.5;for(int i=0;i<5;i++){v+=a*ns(p);p=mat2(1.6,1.2,-1.2,1.6)*p+3.1;a*=.5;}return v;}
float fb3(vec2 p){float v=0.,a=.5;for(int i=0;i<3;i++){v+=a*ns(p);p=mat2(1.6,1.2,-1.2,1.6)*p+3.1;a*=.5;}return v*1.14;}
float rid(vec2 p){float v=0.,a=.5;for(int i=0;i<5;i++){float n=1.-abs(ns(p)*2.-1.);v+=a*n*n;p=mat2(1.6,1.2,-1.2,1.6)*p+1.7;a*=.5;}return v;}
float sat(float x){return clamp(x,0.,1.);}
float px;

vec3 grad(float y){vec3 c=mix(LOW,MID,smoothstep(.28,.62,y));return mix(c,TOP,smoothstep(.5,1.02,y));}
vec3 starry(vec2 p){vec3 c=vec3(0.);for(int k=0;k<3;k++){float g=k==0?26.:k==1?52.:96.;vec2 q=p*g,i=floor(q),r=h22(i+float(k)*31.),d=fract(q)-.2-.6*r;float b=pow(h2(i+9.1),k==0?7.:5.),tw=.72+.28*sin(T*(1.+3.*r.x)+r.y*40.),s=(k==0?.075:k==1?.085:.1)*(.55+b);c+=mix(vec3(.78,.86,1.),vec3(1.,.86,.72),r.y*r.y)*smoothstep(s,s*.15,length(d))*b*tw*1.7;}return c;}
vec3 sky(vec2 p){
  vec3 c=grad(p.y);vec2 b=vec2(bp.x*asp,bp.y);float d=length(p-b);
  if(STARS==1)c+=starry(p)*stars*smoothstep(.22,.75,p.y);
  if(AURORA==1){vec3 a=vec3(0.);for(int i=0;i<3;i++){float f=float(i),x=p.x*(1.1+f*.35)+f*2.7+S,w=fb3(vec2(x*.9+T*.035,f*4.+T*.02)),y0=.4+f*.075+w*.3,h=.24+.2*ns(vec2(x*2.3-T*.06,f)),v=(p.y-y0)/h,ray=.55+.45*ns(vec2(x*17.+w*9.,T*.22+f*3.));a+=mix(GLOW,MID*1.5+.12,sat(v*.95))*smoothstep(-.06,.05,v)*exp(-max(v,0.)*2.5)*ray*(.6-.12*f);}c+=a*aurora;}
  if(body==1){float s=bs;c=mix(c,GLOW,.62*exp(-d*d/(s*s*7.))+.3*exp(-d*3.));c=mix(c,mix(GLOW,vec3(1.),.72),smoothstep(s+px*1.5,s-px*1.5,d));}
  if(body==2){float s=bs,m=smoothstep(s+px*1.5,s-px*1.5,d);vec2 q=(p-b)/s;c+=GLOW*(.22*exp(-d*d/(s*s*10.))+.1*exp(-d*3.5));float z=sqrt(max(0.,1.-dot(q,q))),cr=fbm(q*1.7+4.)*.6+fbm(q*4.5)*.25,li=sat(dot(vec3(q,z),normalize(vec3(-.45,.4,.75)))*1.35+.1);c=mix(c,mix(vec3(.72),vec3(1.),smoothstep(.25,.6,cr))*mix(vec3(1.),GLOW,.4)*(.3+.85*li),m);}
  if(body==3){float s=bs*1.7;vec2 q=(p-b)/s;float r=length(q),m=smoothstep(1.+px/s*1.5,1.-px/s*1.5,r);vec2 e=mat2(.94,.34,-.34,.94)*q;float z=sqrt(max(0.,1.-r*r)),l=sat(dot(vec3(q,z),normalize(vec3(-.6,.45,.55)))*1.3),bd=fb3(vec2(e.x*.6+T*.01,e.y*5.+fb3(e*2.)*1.2));vec3 pc=mix(mix(MID,GLOW,.35),GLOW,smoothstep(.25,.75,bd))*(.07+l);float er=length(e*vec2(1.,3.9)),ring=smoothstep(1.32,1.42,er)*smoothstep(2.25,2.12,er)*(.45+.55*ns(vec2(er*24.,3.)));vec3 rc=mix(GLOW,vec3(1.),.25);bool fr=e.y<0.;if(!fr)c=mix(c,rc,ring*.62);c+=GLOW*.16*exp(-max(0.,r-1.)*5.);c=mix(c,pc,m);if(fr)c=mix(c,rc,ring*.72);}
  if(CLOUDS==1){vec2 q=vec2(p.x*1.15+T*.012,p.y*2.9);float n=fbm(q+fb3(q*1.4+T*.01)*.9+S),u=fbm(q+vec2(.05,.13)+fb3(q*1.4+T*.01)*.9+S),k=smoothstep(.62-.3*clouds,.86-.18*clouds,n)*smoothstep(.2,.42,p.y);vec3 lit=mix(LOW,GLOW,.45)+.05,dk=mix(MID,TOP,.3);c=mix(c,mix(dk,lit,sat(.5+(n-u)*4.2+exp(-d*2.4)*.3)),k*.86);}
  return c;}

/* ---- silhouettes: height of layer i at x ---- */
float peaks(float x,float i){float f=i*17.3+S,h=0.;for(int k=0;k<4;k++){float g=float(k),c=(g+.5+(h1(f+g)-.5)*.9)*asp/3.4-.1,t=(.55+.45*h1(f+g+40.))*(1.-.09*i),sl=.62+.32*h1(f+g+80.);h=max(h,t-abs(x-c)*sl*(1.7-.18*i));}return h;}
float ridge(float x,float i){
  if(i<.5)return .34+.2*rid(vec2(x*1.1+S,2.))+.03*fbm(vec2(x*9.,S));
  if(i<1.5)return .22+.3*rid(vec2(x*1.25+S*1.7,9.))+.02*fbm(vec2(x*16.,S));
  if(i<2.5){float c=asp*(.5+(h1(3.)-.5)*.34),d=x-c,m=.685-abs(d)*(d<0.?.78+.25*h1(5.):.7+.25*h1(6.)),s=.45-abs(d-.42+.84*step(.5,h1(8.)))*.62;return max(max(m,s),.16+.2*rid(vec2(x*1.4+S*2.3,5.)))+.055*(rid(vec2(x*5.5+S,1.))-.5)+.018*(fbm(vec2(x*28.,S))-.5);}
  return .07+.12*fbm(vec2(x*2.+S,3.));}
float roll(float x,float i){return .44-i*.105+.095*(ns(vec2(x*(1.1+i*.25)+S*1.3+i*9.,i))-.5)*2.+.02*ns(vec2(x*4.+S,i));}
float dune(float x,float i){float f=S*.9+i*5.1,k=1.05+i*.12,q=x*k+f+.25*ns(vec2(x*1.4+f,1.)),w=fract(q),a=w<.68?w/.68:(1.-w)/.32,cr=a*a*(3.-2.*a)*.55+a*.45;return .37-i*.092+.17*cr*(.55+.45*h1(floor(q)+i*7.));}
float pine(vec2 p,float i,float g,float base){float m=0.,c=floor(p.x*g);for(int k=-1;k<=1;k++){float n=c+float(k),r=h1(n+i*61.),x=(n+.2+.6*h1(n*1.7+i*13.))/g,h=(1.35+1.9*r*r+(i>2.5?.9*r:0.))/g,sw=sin(T*.7+n)*.0016*(1.+i),y0=roll(x,i)+base,t=(y0+h-p.y)/h;if(t>0.&&t<1.15){float saw=fract(t*(6.5+3.*r)),w=(t*.34+.02)/g*(.58+.62*saw)*1.12;m=max(m,smoothstep(w+px,w-px,abs(p.x-x-sw*(1.-t))));}}return m;}
vec2 tower(vec2 p,float i,out vec3 lit){lit=vec3(0.);float g=(i<.5?15.:i<1.5?10.:i<2.5?6.6:9.),m=0.,q=p.x*g+i*3.7,n=floor(q),f=fract(q),r=h1(n+i*91.),mid=1.-sat(abs((n+.5-i*3.7)/g/asp-.5)*2.1);float h=(i<.5?.34:i<1.5?.28:i<2.5?.2:.05)+(i>2.5?.09*r:(.12+.3*mid*mid)*r)+(i>1.5&&i<2.5?.13*step(.8,r)*mid:0.),w=.5-.06*h1(n+5.);float st=step(.55,h1(n+17.));float hh=h-(st>0.&&abs(f-.5)>w*.62?.035:0.);
  m=smoothstep(w+px*g*.5,w-px*g*.5,abs(f-.5))*smoothstep(hh+px,hh-px,p.y);if(h1(n+23.)>.7)m=max(m,smoothstep(px*1.4,0.,abs(f-.5)/g)*smoothstep(h+.055,h+.053,p.y)*step(h-.01,p.y));
  if(m>.5){vec2 wq=vec2(f*(i<1.5?8.:12.),p.y*(i<1.5?95.:78.)),wi=floor(wq),wf=fract(wq);float on=step(.6,h2(wi+n*13.+i*7.)),sh=step(.2,wf.x)*step(wf.x,.8)*step(.25,wf.y)*step(wf.y,.78),fl=.75+.25*sin(T*.4+h2(wi+n)*60.);lit=mix(GLOW,vec3(1.,.93,.82),h2(wi+n*3.)*.6)*on*sh*fl*step(p.y,hh-.012)*step(abs(f-.5),w-.05);}
  return vec2(m,h);}

vec3 rock(vec2 p,float h,float i,vec3 base){float d=max(0.,h-p.y),dir=bp.x<.5?-1.:1.,z=place==3?1.5:1.;vec2 q=vec2(p.x*3.6*z+S+i*3.,p.y*2.3*z-d*.9);float w=ns(q*.8)*.6,a=rid(q+w),b=rid(q+w+vec2(.075*dir,.03)),l=sat(.48+(a-b)*2.3);l=smoothstep(.1,.9,l);vec3 c=mix(base*.58,mix(base*1.12,mix(LOW,GLOW,.5),.38),l*sat(1.25-d*1.25));float lo=place==3?.0:smoothstep(.3,.5,h),sn=smoothstep(.03,-.03,d-(.05+.2*(a-.28))*lo)*lo;return mix(c,mix(mix(MID,TOP,.35)*.9+.1,mix(vec3(1.),GLOW,.34),l),sn*.88);}
vec4 land(vec2 p,float i){ /* one layer: colour and cover */
  float k=i/3.,h=0.,m=0.;vec3 base=mix(mix(FAR,LOW,.34),NEAR,pow(k,.85)),c=base;
  if(place==4){float g=i<.5?34.:i<1.5?21.:i<2.5?11.5:7.;float b=i>2.5?-.17:i>1.5?-.05:0.;h=roll(p.x,i)+b;m=max(smoothstep(h+px,h-px,p.y),pine(p,i,g,b));c=mix(base,LOW,.2*(1.-k)*sat(1.-(p.y-h+.1)*3.));}
  else if(place==6){vec3 lit;vec2 t=tower(p,i,lit);m=t.x;c=mix(base,mix(LOW,GLOW,.3),.28*(1.-k)*sat(1.-p.y*2.2))+lit*(.32+.6*k);}
  else if(place==2){h=dune(p.x,i);float e=.02,d=max(0.,h-p.y),dir=bp.x<.5?1.:-1.,xs=p.x-d*(1.15+.5*ns(vec2(p.x*3.,i)))+d*d*1.4,s=(dune(xs+e,i)-dune(xs-e,i))/(2.*e);m=smoothstep(h+px,h-px,p.y);float l=smoothstep(-.16,.16,dir>0.?s+.02:-s*.7+.14),rp=sin((p.y*150.+p.x*26.+ns(p*9.)*7.)*(1.3-k*.5))*.5+.5;c=mix(base*.56,mix(base*1.15,GLOW,.36),l);c*=.95+.09*rp*k;c=mix(c,mix(base,LOW,.35),sat(d*1.7)*.45);}
  else if(place==5||place==12){h=roll(p.x,i)-(place==12?.07:0.);float d=h-p.y;m=smoothstep(h+px,h-px,p.y);float gr=ns(vec2(p.x*230.,p.y*46.+i));m=max(m,step(1.5,i)*smoothstep(h+.004+.012*k*gr,h,p.y));c=mix(mix(base*1.2,GLOW,.3),base*.72,smoothstep(0.,.17,d));c*=.92+.13*gr*k;}
  else if(place==13||place==14){if(i>.5&&i<2.5)return vec4(0.);float cv=(ns(vec2(p.x*(i<1.?7.:3.)+S,i))*.6+ns(vec2(p.x*(i<1.?23.:11.)+S,i+4.))*.4);
    if(i<1.){h=.3+.012+.075*cv*cv+.03*ns(vec2(p.x*46.,S));m=smoothstep(h+px,h-px,p.y);c=mix(base,LOW,.22);}
    else{float g=34.,e=abs(p.x/asp-.5)*2.,b=.02+.085*smoothstep(.25,1.,e)*(.5+cv);m=smoothstep(b+px,b-px,p.y);for(int k=-1;k<=1;k++){float n=floor(p.x*g)+float(k),q=h1(n+7.),hh=b+(.05+.16*q)*smoothstep(.3,.95,e),t=p.y/hh,x=(n+.5+.6*(q-.5))/g+sin(T*.8+n)*.006*t*t+(q-.5)*.05*t*t;m=max(m,smoothstep(.0026*(1.2-t)+px,.0026*(1.2-t)-px*.5,abs(p.x-x))*step(p.y,hh));}c=NEAR;}}
  else if(place==3){if(i<1.5)return vec4(0.);float sx=(p.x-asp*(h1(2.)<.5?.16:.84))*3.1;h=i<2.5?.56*exp(-sx*sx*sx*sx*1.6)+.2*(rid(vec2(p.x*3.2+S,1.))-.42):(.06+.11*rid(vec2(p.x*1.8+S,4.)))*smoothstep(.2,.9,abs(p.x/asp-.5)*2.);if(i<2.5){float s2=(p.x-asp*(h1(2.)<.5?.335:.665))*8.;h=max(h,.36*exp(-s2*s2*s2*s2*1.4)+.1*(rid(vec2(p.x*6.+S,7.))-.45));}m=smoothstep(h+px,h-px,p.y);if(i<2.5)m*=smoothstep(.2,.206,p.y+.004*sin(p.x*40.+T));c=rock(p,h,i,base);c=mix(c,base,.35);}
  else{h=ridge(p.x,i);if(place==1&&i>1.5&&i<2.5){}m=smoothstep(h+px,h-px,p.y);c=i<2.5?rock(p,h,i,base):mix(base,NEAR*.7,.6);c=mix(c,mix(LOW,FAR,.45),(1.-k)*.5+sat(.34-p.y)*(1.-k)*.8);}
  return vec4(c,m);}
const float HZ=.3;
vec2 mirror(vec2 p){float d=(HZ-p.y)/HZ,w=(fb3(vec2(p.x*7./(d+.16),d*38.-T*.55))-.5)*(.012+.085*d);return vec2(p.x+w*1.3,HZ+(HZ-p.y)*1.3+w);}
vec3 surface(vec3 c,vec2 p){float d=(HZ-p.y)/HZ;c=mix(c*.8,mix(TOP,NEAR,.5),.18+.4*d);float gl=pow(sat(1.-abs(p.x-bp.x*asp)/(.05+.36*d)),1.6),sp=smoothstep(.6,.86,ns(vec2(p.x*(46.-24.*d),d*92.-T*1.2)));if(body>0)c+=GLOW*sp*gl*(.85-.3*d);return c+mix(LOW,GLOW,.4)*.12*smoothstep(.62,.9,ns(vec2(p.x*20.,d*60.-T*.8)));}

/* ---- things that float ---- */
vec4 balloon(vec2 p,vec2 o,float r,float n){vec2 q=(p-o)/r;if(abs(q.x)>1.1||q.y>1.1||q.y<-2.1)return vec4(0.);float e=px/r*1.4,w=q.y>-.25?sqrt(max(0.,1.-q.y*q.y)):.968*(1.-pow(sat((-.25-q.y)/1.32),1.35)*.8);float m=smoothstep(w+e,w-e,abs(q.x))*step(-1.42,q.y)*smoothstep(1.+e,1.-e,q.y);float lon=asin(clamp(q.x/max(w,.01),-1.,1.)),st=smoothstep(-.12,.12,sin(lon*7.+n)),a=h1(n+60.);vec3 A=n>20.5&&n<21.5?LOW:a<.34?FAR:a<.67?MID:LOW,B=mix(GLOW,vec3(1.),.35);A=mix(vec3(dot(A,vec3(.3,.59,.11))),A,1.35);vec3 c=mix(A,B,st*(.35+.65*step(abs(q.y-.05),.62)));float l=dot(vec2(sin(lon),q.y),normalize(vec2(bp.x<.5?-1.:1.,.7)));c*=.62+.5*smoothstep(-.8,.9,l);c+=GLOW*.12*smoothstep(.0,-1.3,q.y);
  float bk=smoothstep(.2+e,.2-e,abs(q.x))*step(-1.98,q.y)*step(q.y,-1.68),rp=smoothstep(e*1.2,0.,abs(abs(q.x)-mix(.17,.2,sat((-1.42-q.y)/.26))))*step(-1.7,q.y)*step(q.y,-1.4);if(bk+rp>.05){c=mix(NEAR,LOW,.18);m=max(m,max(bk,rp));}return vec4(c,m);}
vec4 boat(vec2 p,vec2 o,float r,float n){vec2 q=(p-o)/r;q.y-=.03*sin(T*.7+n);if(abs(q.x)>1.6||q.y<-.4||q.y>2.)return vec4(0.);float e=px/r*1.4,k=.3*pow(abs(q.x)/1.35,2.4),u=smoothstep(k+e,k-e,q.y)*smoothstep(-.16+.34*pow(abs(q.x)/1.35,3.)-e,-.16+.34*pow(abs(q.x)/1.35,3.)+e,q.y)*step(abs(q.x),1.4);vec3 c=mix(NEAR,LOW,.1);float m=u;
  vec2 h=(q-vec2(.5,.08))/vec2(.42,.36);float hut=smoothstep(1.+e*2.,1.-e*2.,length(h))*step(0.,h.y);if(hut>m){c=mix(NEAR,LOW,.3+.12*sin(h.x*22.));m=hut;}float ms=smoothstep(.02+e,.02-e,abs(q.x+.18))*step(0.,q.y)*step(q.y,1.75);m=max(m,ms);
  float sy=sat((q.y-.36)/1.3),bow=.16*sin(sy*3.14)+.03*sin(T*.5+n),lx=-.72+.2*sy+bow,rx=.52-.24*sy+bow;float sl=smoothstep(lx-e,lx+e,q.x)*smoothstep(rx+e,rx-e,q.x)*step(.36,q.y)*step(q.y,1.66);if(sl>.02){float pn=step(.5,fract(sy*2.5));c=mix(c,mix(mix(LOW,GLOW,.35),mix(FAR,LOW,.45),pn)*(.72+.4*sat((q.x-lx)/(rx-lx))),sl);m=max(m,sl);}return vec4(c,m);}
vec4 lamp(vec2 p,vec2 o,float r,float n){vec2 q=(p-o)/r;q=mat2(cos(.08*sin(T*.5+n)),-.08,.08,1.)*q;float w=.62+.2*sat(q.y*.6+.5),e=px/r*1.5,m=smoothstep(w+e,w-e,abs(q.x))*smoothstep(-.86-e,-.86+e,q.y)*smoothstep(1.+e,1.-e,q.y+.35*q.x*q.x);vec3 c=mix(GLOW,vec3(1.,.96,.82),smoothstep(.2,-.8,q.y)*.75);c=mix(c,LOW,smoothstep(-.35,1.05,q.y)*.72);c*=.94+.06*sin(T*3.+n*9.);float g=exp(-dot(q,q)*.42)*.42;return vec4(mix(mix(LOW,GLOW,.55),c,m),max(m,g));}
vec2 rise(float n,float s){float y=fract(h1(n+20.)+T*.006*(.6+h1(n+5.))*s);return vec2(asp*(h1(n)*1.04-.02)+.03*sin(T*.16+n*5.),mix(.12,1.14,y));}
vec3 sea(vec2 p){vec3 c=grad(p.y);float a=(p.x-asp*bp.x)/(1.5-p.y);float ry=ns(vec2(a*9.+S,T*.13))*ns(vec2(a*21.-S,T*.19+4.));c+=mix(TOP,GLOW,.6)*ry*smoothstep(.12,1.05,p.y)*.85;c+=GLOW*.3*exp(-length((p-vec2(asp*bp.x,1.12))*vec2(.7,1.))*3.);
  for(int k=0;k<14;k++){float n=float(k),sp=n<8.?0.:1.,d=sp<.5?1.:-1.;vec2 o=vec2(mod(d*T*(.022+.008*sp)+h1(n)*.34+sp*.9+h1(70.+sp),1.3)-.15,.42+.24*sp+.13*(h1(n+9.)-.5)+.008*sin(T+n));o.x*=asp;vec2 q=(p-o)/(.015+.012*h1(n+4.));q.x*=d;float b=smoothstep(1.,.85,length(q*vec2(.62,1.55+.25*q.x)));float tl=step(q.x,-1.25)*step(-2.25,q.x)*smoothstep(.1,0.,abs(q.y-.12*sin(T*5.+n))-(-1.25-q.x)*.62);c=mix(c,mix(FAR,c,.25),max(b,tl)*.85);}
  return c;}
vec4 weed(vec2 p){float m=0.,f=.07+.05*ns(vec2(p.x*3.+S,2.))+.02*ns(vec2(p.x*17.,S));m=smoothstep(f+px,f-px,p.y);vec3 c=NEAR;float g=9.;for(int k=-1;k<=1;k++){float n=floor(p.x*g)+float(k),r=h1(n+3.),h=.1+.42*r*r*(.45+.55*smoothstep(.1,.8,abs(p.x/asp-.5)*2.)),t=p.y/h;if(t>1.)continue;float x=(n+.5+.5*(r-.5))/g+(.035*sin(p.y*7.-T*.6+n*3.)+.012*sin(p.y*17.-T*.9+n))*t;float d=abs(p.x-x),lf=(.004+.02*abs(sin(p.y*62.+n*2.+step(x,p.x)*1.57)))*(1.1-t);float v=smoothstep(lf+px,lf-px,d);if(v>m){m=v;c=mix(NEAR,MID,.25+.55*t);}}
  for(int k=0;k<9;k++){float n=float(k)+40.,sd=h1(n);sd=sd<.5?sd*.76:1.-(1.-sd)*.76;vec2 o=vec2(asp*sd,.045+.035*h1(n+2.)),q=(p-o)/(.06+.12*h1(n+6.));float a=atan(q.x,q.y),l=length(q),br=smoothstep(0.,.03,.4+.58*pow(.5+.5*cos(a*(7.+floor(4.*h1(n+8.)))),.55)-l)*smoothstep(1.62,1.5,abs(a));if(br>.01){c=mix(c,mix(h1(n+1.)<.55?FAR:mix(MID,FAR,.45),GLOW,.12*h1(n+3.))*(.3+.62*l),br);m=max(m,br);}}
  for(int k=0;k<12;k++){float n=float(k)+90.,r=.003+.007*h1(n);vec2 o=vec2(asp*h1(n+2.)+.012*sin(T*1.2+n),fract(h1(n+4.)+T*(.03+.03*h1(n+5.)))*1.1);float d=length(p-o);float b=smoothstep(r+px,r,d)*(.25+.75*smoothstep(r*.55,r,d));if(b>.01){c=mix(c*m,mix(TOP,vec3(1.),.6),b);m=max(m,b*.7);}}
  return vec4(c,m);}

/* ---- the abstract ones ---- */
float crest(float x,float n){float t=T*.12;return .93-n*.118+.085*sin(x*(1.5+.13*n)+n*1.35+S*.6+t*(1.+.16*n))+.05*sin(x*(2.9-.2*n)-t*1.4+n*2.1+S)+.022*sin(x*5.3+t*1.9+n*4.);}
vec4 band(vec2 p,float n){float h=crest(p.x,n),d=h-p.y,e=.01,sl=(crest(p.x+e,n)-crest(p.x-e,n))/(2.*e);float k=n/7.;vec3 a=mix(MID,LOW,smoothstep(0.,.5,k)),b=mix(a,FAR,smoothstep(.45,1.,k));vec3 c=mix(mix(b,GLOW,.3),b*.62,smoothstep(0.,.2,d));c*=.88+.42*sat(.5-sl*.9);c+=GLOW*.38*exp(-d*(85.+40.*sat(sl)))*sat(.75-sl);c=mix(c,mix(TOP,b,.45),smoothstep(.08,.42,d)*.55);return vec4(c,smoothstep(h+px,h-px,p.y));}
vec4 orb(vec2 p,vec2 o,float r,float n){vec2 q=(p-o)/r;float d=length(q),m=smoothstep(1.+px/r*1.5,1.-px/r*1.5,d);if(d>1.02)return vec4(0.);float z=sqrt(max(0.,1.-d*d));vec3 N=vec3(q,z),Lg=normalize(vec3(-.5,.75,.55));float l=dot(N,Lg),a=h1(n+50.);vec3 A=a<.33?LOW:a<.66?MID:FAR,B=a<.33?GLOW:a<.66?LOW:MID;vec3 c=mix(A*.34,B,smoothstep(-.7,.95,l+.25*sin(q.x*2.+q.y*3.+T*.2+n)));c+=GLOW*.55*pow(1.-z,3.)*sat(q.y*.6+.6);c+=vec3(1.)*pow(sat(dot(N,normalize(Lg+vec3(0,0,1.)))),70.)*.8;c+=vec3(1.)*.09*smoothstep(.35,.95,q.y)*z;return vec4(c,m);}
vec2 opos(float n){return vec2(asp*(.08+.84*h1(n))+.03*sin(T*.13*(1.+h1(n+9.))+n*3.),.1+.82*h1(n+20.)+.035*sin(T*.17*(1.+h1(n+3.))+n));}
vec3 neon(vec2 p){float hz=.36;vec3 c=grad(p.y);vec2 b=vec2(asp*.5,.56);float r=.235,d=length(p-b);c+=starry(p)*.8*smoothstep(.45,.8,p.y);c+=LOW*.55*exp(-max(0.,d-r)*6.);float cut=p.y<b.y+.06?step(.0,sin((b.y+.06-p.y)*(130.-(b.y-p.y)*150.)+T*.5)-(-.75+(b.y+.06-p.y)*3.1)*1.):1.;c=mix(c,mix(LOW,GLOW,sat((p.y-b.y+r)/(2.*r))),smoothstep(r+px,r-px,d)*cut);
  if(p.y<hz){float z=.1/(hz-p.y+.012),x=(p.x-asp*.5)*z*5.4;float lx=abs(fract(x)-.5),ly=abs(fract(z*2.7+T*.32)-.5);float w=z*.02+.018,g=max(smoothstep(.5-w*2.2,.5,lx),smoothstep(.5-w*2.6,.5,ly));vec3 f=mix(NEAR,TOP,.35)+LOW*.24*exp(-(hz-p.y)*9.);f+=mix(MID,LOW,.5)*g*1.25*exp(-z*.12);c=f;}return c;}

vec4 fall(vec2 p){ /* weather, in front of everything */
  vec3 c=vec3(0.);float a=0.;
  if(weather==1){for(int k=0;k<4;k++){float f=float(k),s=1.+f*.55;vec2 q=vec2(p.x+p.y*.09,p.y)*vec2(46.,3.6)*s;float n=floor(q.x);q.y+=T*(7.5+2.*f)*(.85+.3*h1(n+f*50.))+h1(n+f*9.)*30.;vec2 i=vec2(n,floor(q.y)),r=h22(i+f*17.);float d=abs(fract(q.x)-.5-(r.x-.5)*.6),l=fract(q.y);float m=smoothstep(.11,.02,d)*smoothstep(.0,.2,l)*smoothstep(.62,.3,l)*step(1.-.55*amount,r.y);a+=m*(.42-.07*f);}c=mix(vec3(.82,.88,1.),GLOW,.25);}
  else if(weather==2){for(int k=0;k<6;k++){float f=float(k),s=5.+f*4.2;vec2 q=p*s;q.y+=T*(.55+.12*f)*(s*.085);q.x+=sin(T*.35+f*2.+q.y*.35)*.35+T*.05*f;vec2 i=floor(q),r=h22(i+f*23.);vec2 d=fract(q)-.25-.5*r;float z=(.05+.09*r.x)*(k==0?1.5:1.);a+=smoothstep(z,z*(k<2?.05:.4),length(d))*step(1.-.55*amount,r.y)*(k==0?.35:.8);}c=vec3(1.);}
  else if(weather==3){for(int k=0;k<3;k++){float f=float(k),s=5.+f*3.;vec2 q=p*s+vec2(T*.05*(f-1.),-T*.06);vec2 i=floor(q),r=h22(i+f*41.);if(r.y>1.-.55*amount&&p.y<.72){vec2 d=fract(q)-.5-.28*vec2(sin(T*(.4+r.x)+r.y*30.),cos(T*(.5+r.y)+r.x*30.));float b=pow(.5+.5*sin(T*(.8+1.4*r.x)+r.x*60.),2.),l=length(d);a+=(smoothstep(.055,.0,l)+.32*exp(-l*l*85.))*b*smoothstep(.72,.5,p.y);}}c=mix(GLOW,vec3(1.,.95,.7),.35);}
  else if(weather==4){for(int k=0;k<4;k++){float f=float(k),s=4.+f*2.6;vec2 q=p*s+vec2(-T*(.2+.05*f),T*(.26+.05*f));q.x+=.3*sin(q.y*1.3+f);vec2 i=floor(q),r=h22(i+f*37.);if(r.y>1.-.42*amount){vec2 d=fract(q)-.3-.4*r;float an=T*(.6+r.x)+r.y*20.;d=mat2(cos(an),-sin(an),sin(an),cos(an))*d;d.y/=.38+.34*sin(T*(.9+r.x)+r.x*20.);float l=length(d*vec2(1.,1.5));float m=smoothstep(.12,.1-.02*f*.2,l+.05*d.x/.12);if(m>a){a=m*.95;c=mix(mix(LOW,vec3(1.,.62,.72),.55),vec3(1.),.15+.35*r.x)*(.97+.12*d.x/.12);}}}return vec4(c,sat(a));}
  else if(weather==5){float n=fbm(vec2(p.x*1.3-T*.035,p.y*3.2+T*.012)+S),m=fbm(vec2(p.x*2.1+T*.05,p.y*4.)+S*2.);a=smoothstep(.3,.95,n*.65+m*.55)*smoothstep(.62,.06,p.y)*(.45+.5*amount);c=mix(LOW,vec3(1.),.22);}
  return vec4(c,sat(a));}

void main(){
  vec2 u=gl_FragCoord.xy/R;u=(u-.5)*over+.5;vec2 p=vec2(u.x*asp,u.y);px=1.2*over/R.y;vec4 o;
  if(PART==0){vec3 c;
    if(place==8){c=mix(MID,TOP,smoothstep(.55,1.,p.y));for(int k=0;k<5;k++){float n=float(k),h=crest(p.x,n);c*=1.-.3*exp(-max(0.,p.y-h)*26.)*step(h,p.y);vec4 b=band(p,n);c=mix(c,b.rgb,b.a);}}else if(place==10)c=neon(p);
    else if(place==9){c=grad(p.y*.8+.1)+LOW*.1*fb3(p*2.+T*.03);for(int k=0;k<6;k++){float n=float(k)+1.,r=.05+.1*h1(n+30.);vec4 b=orb(p,opos(n),r,n);c=mix(c,mix(b.rgb,grad(p.y),.25),b.a);}}
    else if(place==7){c=mix(TOP,TOP*.5,p.y)*.75;float n=fbm(p*1.5+vec2(T*.006,0)+S),n2=fbm(p*2.6-T*.005+S*2.+n);c+=MID*pow(sat(n*1.35-.18),2.2)*1.5+LOW*pow(sat(n2*1.5-.42),2.6)*1.6*smoothstep(.15,.7,n);c+=starry(p)*(.7+.5*stars)+starry(p*1.7+5.)*.5;vec3 s=sky(p);if(body==3||body==2){vec3 g=grad(p.y);if(STARS==1)g+=starry(p)*stars*smoothstep(.22,.75,p.y);vec2 b=vec2(bp.x*asp,bp.y);c+=(s-g)*smoothstep(bs*4.2,bs*1.6,length(p-b));float r=body==3?bs*1.7:bs;if(length(p-b)<r-px)c=s;}}
    else if(place==11)c=sea(p);
    else{bool wet=(place==1||place==3||place==13||place==14)&&p.y<HZ;vec2 q=wet?mirror(p):p;c=sky(q);if(place!=3)for(int i=0;i<(place==1?3:2);i++){if(i==2&&!wet)continue;vec4 l=land(q,float(i));c=mix(c,l.rgb,l.a);}if(place==14)for(int k=0;k<22;k++){float n=float(k);vec2 o=rise(n,1.);vec4 l=lamp(q,o,.011+.014*h1(n+8.),n);c=mix(c,l.rgb,l.a*smoothstep(.29,.36,o.y));}if(place==12)for(int k=0;k<4;k++){float n=float(k)+3.;vec2 o=vec2(asp*(.1+.8*fract(h1(n)+.31*n))+.02*sin(T*.05+n),.52+.3*h1(n+9.)+.008*sin(T*.3+n));vec4 b=balloon(p,o,.022+.014*h1(n+2.),n);c=mix(c,mix(b.rgb,grad(p.y),.32),b.a);}if(wet)c=surface(c,p);}
    c+=(h2(gl_FragCoord.xy+floor(fract(T)*97.))-.5)/160.;o=vec4(c,1.);
  }else{vec3 c=vec3(0.);float a=0.;
    if(place==9){for(int k=0;k<3;k++){float n=float(k)+11.;vec2 q=k==0?vec2(asp*(.5+(h1(77.)-.5)*.5),.5)+.03*vec2(sin(T*.15),cos(T*.19)):opos(n)*vec2(1.,.45);float r=k==0?.15:.11+.09*h1(n+30.);vec4 b=orb(p,q,r,n);c=mix(c,b.rgb,b.a);a=max(a,b.a);}}
    else if(place==7){float r=1.25,h=.66;vec2 o2=vec2(asp*(.5+(h1(4.)-.5)*.25),h-r);vec2 q=(p-o2)/r;float d=length(q);float m=smoothstep(1.+px,1.-px,d);float z=sqrt(max(0.,1.-d*d));vec2 g=q/(1.+z)*3.4+vec2(T*.004,0.);float n=fbm(g*1.6+S),k=fbm(g*3.+n*1.5);float rim=pow(1.-z,2.6);vec3 L3=normalize(vec3(bp.x<.5?-.7:.7,.75,.1));float l=sat(dot(vec3(q,z),L3)*1.5-.05);vec3 s=mix(NEAR,FAR,smoothstep(.38,.62,n));s=mix(s,mix(LOW,vec3(1.),.4),smoothstep(.55,.78,k)*.55);c=s*(.1+1.05*l)+GLOW*rim*l*1.15;a=m;float at=exp(-max(0.,d-1.)*26.)*(1.-m)*sat(dot(normalize(q),L3.xy)*1.1+.25);c=mix(GLOW,c,a);a=max(a,at*.75);}
    else if(place==8){for(int k=5;k<8;k++){float n=float(k),h=crest(p.x,n)+(k==5?.03:0.);float sh=.3*exp(-max(0.,p.y-h)*26.)*step(h,p.y);a=max(a,sh);c*=1.-sh;vec4 b=band(vec2(p.x,p.y-(k==5?.03:0.)),n);c=mix(c,b.rgb,b.a);a=max(a,b.a);}}
    else if(place==11){vec4 l=weed(p);c=l.rgb;a=l.a;}
    else if(place!=10){if(place==13)for(int k=0;k<2;k++){float n=float(k),d=h1(30.)<.5?1.:-1.;vec2 o=vec2(asp*(.5+(k==0?-.27:.08)*d)+.05*sin(T*.03+n*2.),k==0?.265:.17);float r=k==0?.075:.155;vec4 b=boat(p,o,r,n);vec2 mq=vec2(p.x+(ns(vec2(p.x*20.,p.y*70.-T))-.5)*.03,2.*(o.y-r*.13)-p.y);vec4 w=boat(mq,o,r,n);float wa=w.a*step(p.y,o.y-r*.1)*.5*sat(1.-(o.y-p.y)/(r*1.5));c=mix(c,w.rgb*.6,wa);a=max(a,wa);c=mix(c,b.rgb,b.a);a=max(a,b.a);}
    for(int i=2;i<4;i++){if((place==1||place==3)&&i==2&&p.y<HZ-.0005+(place==3?-.1:0.))continue;vec4 l=land(p,float(i));c=mix(c,l.rgb,l.a);a=max(a,l.a);}
    if(place==12)for(int k=0;k<3;k++){float n=float(k)+21.,d=h1(33.)<.5?1.:-1.;vec2 o=vec2(asp*(.5+d*(k==0?.12:k==1?-.33:.37)),k==0?.46:k==1?.62:.74)+vec2(.02*sin(T*.07+n),.012*sin(T*.25+n*2.));vec4 b=balloon(p,o,k==0?.165:k==1?.085:.06,n);c=mix(c,b.rgb,b.a);a=max(a,b.a);}
    if(place==14)for(int k=0;k<6;k++){float n=float(k)+50.;vec2 o=k==0?vec2(asp*.5+.02*sin(T*.1),.5+.02*sin(T*.17)):rise(n,1.6);vec4 l=lamp(p,o,k==0?.085:.03+.03*h1(n+8.),n);float f=k==0?1.:smoothstep(.3,.42,o.y);c=mix(c*step(.001,a),l.rgb,max(l.a*f,step(a,.001)));a=a+l.a*f*(1.-a);}}
    vec4 w=fall(p);c=mix(c*a,w.rgb,w.a);a=a+w.a*(1.-a);o=vec4(c,a);
  }
  ink=o;}`;

const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255), pause = (ms) => new Promise((r) => setTimeout(r, ms));
/** What a scene needs drawing. Scenes that need the same things share a program. */
const recipe = (w, part) => `#define PART ${part}\n#define place ${PLACES.indexOf(w.place)}\n#define body ${BODIES.indexOf(w.body)}\n#define weather ${part ? WEATHER.indexOf(w.weather) : 0}\n#define STARS ${+(w.stars > 0)}\n#define CLOUDS ${+(w.clouds > 0)}\n#define AURORA ${+(w.aurora > 0)}\n`;
const NAMES = ["R", "T", "S", "asp", "stars", "clouds", "aurora", "amount", "bs", "over", "bp", "C[0]"];
let rolled;
/** 256×256 random values. Each dot also holds its right, lower and diagonal neighbours, so smooth noise needs one look-up instead of four. */
function dice() { if (rolled) return rolled; const v = new Uint8Array(65536); let n = 20261226; for (let i = 0; i < 65536; i++) { n = (n * 48271) % 2147483647; v[i] = n >> 11; } rolled = new Uint8Array(262144); for (let y = 0; y < 256; y++) for (let x = 0; x < 256; x++) [[0, 0], [1, 0], [0, 1], [1, 1]].forEach(([a, b], k) => { rolled[(y * 256 + x) * 4 + k] = v[((y + b) & 255) * 256 + ((x + a) & 255)]; }); return rolled; }
export class World {
  /** Draws `spec` into two canvases once `ready`. `still` draws once. Call `run(true)` to start it moving. */
  constructor(spec, { still = false, time = 40 } = {}) {
    this.still = still; this.time = time; this.parts = [0, 1].map((part) => { const p = { part, canvas: document.createElement("canvas"), made: new Map() }; this.open(p); return p; }); this.set(spec);
    // the graphics chip can drop everything, for example after sleep, so each picture is built again when it returns
    for (const p of this.parts) { p.canvas.addEventListener("webglcontextlost", (e) => { if (!this.gone) e.preventDefault(); p.use = null; p.made.clear(); }); p.canvas.addEventListener("webglcontextrestored", () => { if (!this.gone) { this.open(p); this.set(this.spec); } }); }
  }
  open(p) { const g = (p.g = p.canvas.getContext("webgl2", { alpha: p.part === 1, premultipliedAlpha: true, antialias: false, preserveDrawingBuffer: true, powerPreference: "low-power" })); if (!g) return; p.later = g.getExtension("KHR_parallel_shader_compile"); g.bindBuffer(g.ARRAY_BUFFER, g.createBuffer()); g.bufferData(g.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), g.STATIC_DRAW); g.bindTexture(g.TEXTURE_2D, g.createTexture()); g.texImage2D(g.TEXTURE_2D, 0, g.RGBA8, 256, 256, 0, g.RGBA, g.UNSIGNED_BYTE, dice()); for (const k of [g.TEXTURE_MIN_FILTER, g.TEXTURE_MAG_FILTER]) g.texParameteri(g.TEXTURE_2D, k, g.NEAREST); g.enableVertexAttribArray(0); g.vertexAttribPointer(0, 2, g.FLOAT, false, 0, 0); }
  /** Prepares a program without holding up the window. */
  build(p, w) {
    const key = recipe(w, p.part), g = p.g; if (!g) return Promise.resolve(null); if (p.made.has(key)) return p.made.get(key);
    const job = (async () => {
      const q = g.createProgram(), shaders = [[g.VERTEX_SHADER, VERT], [g.FRAGMENT_SHADER, "#version 300 es\n" + key + FRAG]].map(([type, src]) => { const x = g.createShader(type); g.shaderSource(x, src); g.compileShader(x); g.attachShader(q, x); return x; }); g.bindAttribLocation(q, 0, "a"); g.linkProgram(q);
      while (p.later && !g.isContextLost() && !g.getProgramParameter(q, p.later.COMPLETION_STATUS_KHR)) await pause(12); if (g.isContextLost() || this.gone) return null;
      if (!g.getProgramParameter(q, g.LINK_STATUS)) throw new Error(g.getShaderInfoLog(shaders[1]) || g.getProgramInfoLog(q) || "The scene couldn't be prepared"); return { q, at: Object.fromEntries(NAMES.map((n) => [n, g.getUniformLocation(q, n)])) };
    })(); p.made.set(key, job); return job;
  }
  get works() { return this.parts.every((p) => p.use && !p.g.isContextLost()); }
  /** Changes the scene. The old one stays up until the new one is ready. */
  set(spec) { const w = (this.next = cleanWorld(spec)); this.spec ??= w; return (this.ready = Promise.all(this.parts.map((p) => this.build(p, w))).then((use) => { if (this.gone || this.next !== w) return; this.spec = w; use.forEach((u, i) => (this.parts[i].use = u)); this.draw(); })); }
  /** `w`×`h` are the drawn pixels, `aspect` is the shape of the screen itself, and `over` how far the picture reaches past it. */
  resize(w, h, aspect, over = 1) { w = Math.max(2, Math.round(w)); h = Math.max(2, Math.round(h)); this.size = { w, h, aspect, over }; for (const { canvas } of this.parts) if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; } this.draw(); }
  draw() {
    if (!this.size) return; const w = this.spec, z = this.size;
    for (const { g, use } of this.parts) { if (!use || g.isContextLost()) continue; const a = use.at; g.useProgram(use.q); g.viewport(0, 0, z.w, z.h); g.uniform2f(a.R, z.w, z.h); g.uniform1f(a.T, this.time); g.uniform1f(a.S, w.seed % 997); g.uniform1f(a.asp, z.aspect); g.uniform1f(a.over, z.over); for (const k of ["stars", "clouds", "aurora", "amount"]) g.uniform1f(a[k], w[k]); g.uniform1f(a.bs, w.size); g.uniform2f(a.bp, w.x, w.y); g.uniform3fv(a["C[0]"], w.colours.flatMap(hex)); g.drawArrays(g.TRIANGLES, 0, 3); }
  }
  /** True when there's no graphics chip and the processor has to draw everything. Scenes then hold still, because glass over a moving picture would slow the whole laptop. */
  get soft() { if (this.softly === undefined) { const g = this.parts[0].g, e = g?.getExtension("WEBGL_debug_renderer_info"); this.softly = !g || /swiftshader|basic render|llvmpipe|software/i.test(String(g.getParameter(e ? e.UNMASKED_RENDERER_WEBGL : g.RENDERER))); } return this.softly; }
  /** About 30 pictures a second. When a picture takes long, the next one waits at least as long again, so the rest of the app always gets its turn. */
  run(on) {
    if (this.still || (on && this.soft) || on === !!this.loop) return; if (!on) { cancelAnimationFrame(this.loop); this.loop = 0; return; } let last = 0, wait = 31, drew = false;
    const f = (t) => { this.loop = requestAnimationFrame(f); const gap = t - (last || t - 33); if (drew) { drew = false; this.ease(gap); wait = Math.max(31, gap > 60 ? gap * 2 : 0); } if (gap < wait) return; last = t; drew = true; this.time += Math.min(.1, gap / 1000) * this.spec.speed; this.draw(); }; this.loop = requestAnimationFrame(f);
  }
  /** Draws fewer pixels when a picture (`gap`, in milliseconds) takes too long: at once if it's very late, otherwise after a second or so of falling behind. */
  ease(gap) { this.slow = (this.slow || 0) * .95 + (gap > 45 ? .05 : 0); const by = gap > 220 ? .5 : this.slow > .5 ? .75 : 1; if (by === 1 || this.size.w * by < 300) return; const s = this.size; this.slow = 0; this.eased = (this.eased || 1) * by; this.resize(s.w * by, s.h * by, s.aspect, s.over); }
  destroy() { this.gone = true; cancelAnimationFrame(this.loop); this.loop = 0; for (const { g } of this.parts) g?.getExtension("WEBGL_lose_context")?.loseContext(); }
}

let shared, queue = Promise.resolve();
/** One still picture of a scene as two canvases, back and front. Cards take turns on a single graphics connection, because Windows allows only a few. */
export function snapshot(spec, w, h, aspect, over = 1) { const job = queue.then(() => picture(spec, Math.round(w), Math.round(h), aspect, over)); queue = job.catch(() => {}); return job; }
async function picture(spec, w, h, aspect, over) {
  const out = [0, 1].map(() => Object.assign(document.createElement("canvas"), { width: w, height: h })); shared ??= new World(spec, { still: true }); await shared.set(spec).catch((e) => console.error(e)); shared.resize(w, h, aspect, over);
  if (shared.works) shared.parts.forEach((p, i) => out[i].getContext("2d").drawImage(p.canvas, 0, 0));
  else { const g = out[0].getContext("2d"), f = g.createLinearGradient(0, 0, 0, h); cleanWorld(spec).colours.slice(0, 3).forEach((c, i) => f.addColorStop(i / 2, c)); g.fillStyle = f; g.fillRect(0, 0, w, h); } // no graphics chip to ask: the colours alone
  await pause(0); return out;
}
