// The pastel: how the desert is laid down by the graphics card. dune() and base() are the same sums as in dunes.ts.
import { MOST, SIZE } from "./dunes";

/** The nearest and furthest sand that is drawn. */
const NEAR = 34;
const FAR = 470;

const HEAD = `#version 300 es
precision highp float;
precision highp int;
`;

const FIELD = `
uniform vec4 uDunes[${(MOST * SIZE) / 4}];
uniform int uCount;
uniform float uDrift;

float hash(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
float noise(vec2 p){
  vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f);
  return mix(mix(hash(i),hash(i+vec2(1,0)),f.x), mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x), f.y);
}
float fbm(vec2 p){ return noise(p)*.55+noise(p*2.1+7.)*.3+noise(p*4.3+1.)*.15; }

// One dune at a place: its height, how far past the crest this is, how far along it, and the crest's height there.
vec4 dune(int i, vec2 w){
  vec4 a=uDunes[i*3], b=uDunes[i*3+1], c=uDunes[i*3+2];
  vec2 d=w-a.xy; float u=d.x*a.z+d.y*a.w, v=d.y*a.z-d.x*a.w, q=v/b.y;
  if(abs(q)>=1.) return vec4(-9.,0.,v,0.);
  float e=pow(1.-q*q,1.75), H=b.x*e, s=u-(c.x*sin(c.y*v+c.z)+c.w*v*v), h;
  if(s<0.){ float t=-s/(b.z*(.55+.45*e)); h=t>=1.?-9.:H*pow(.5+.5*cos(3.14159*t),1.12); }
  else h=H-s*(b.x/b.w);
  return vec4(h,s,v,H);
}
// Dunes run into each other softly.
float join(float g, float h){ float m=max(1.1-abs(g-h),0.)/1.1; return max(g,h)+m*m*.275*smoothstep(0.,2.2,h); }
float base(vec2 w){ return (fbm(vec2(w.x*.045-uDrift,w.y*.05)+5.)-.5)*1.1; }
float ground(vec2 w){ float g=0.; for(int i=0;i<uCount;i++) g=join(g,dune(i,w).x); return g+base(w); }
`;

const VIEW = `
uniform vec2 uSize;
uniform vec3 uEye; // focal length, horizon, height of the eye
`;

/** A sheet of sand running from the reader's feet to the horizon. Its shadows are worked out here, point by point. */
export const LAND_VERTEX = `${HEAD}
in vec2 a;
uniform vec3 uLight;
out vec2 p;
out float shade;
${VIEW}${FIELD}
void main(){
  float z=${NEAR.toFixed(1)}*pow(${(FAR / NEAR).toFixed(5)},a.y), sx=(a.x*1.06-.03)*uSize.x;
  p=vec2((sx-uSize.x*.5)*z/uEye.x,z);
  float h=ground(p), y=uEye.y+uEye.x*(uEye.z-h)/z;
  // Dunes shade dunes, more softly the further the shadow has come.
  shade=1.; float s=.7+z*.004;
  for(int i=0;i<20;i++){
    float l=h+.08+uLight.y*s;
    shade=min(shade,clamp(.5+(l-ground(p+uLight.xz*s))*5./s,0.,1.));
    if(l>46.||shade<=0.) break;
    s*=1.27;
  }
  gl_Position=vec4((sx/uSize.x*2.-1.)*z,(1.-y/uSize.y*2.)*z,(a.y*2.-1.)*z,z);
}`;

const PASTEL = `
uniform float uScale, uEdge, uBare;
uniform vec3 uHazeTop, uHaze, uCream, uPeach, uCoral, uDeep, uViolet, uRose;
vec2 P; float grit, grain;
// Where on the sheet this is, and the grain of the paper there.
void paper(){
  P=vec2(gl_FragCoord.x/uScale, uSize.y-gl_FragCoord.y/uScale);
  grit=hash(floor(gl_FragCoord.xy*.62)+.5);
  grain=grit*.6+hash(floor(gl_FragCoord.xy*.36)+3.5)*.4-.5;
}
// The drawing crumbles before it reaches the sides of the column. On a phone it runs off the screen.
float sides(){ return uEdge>0.?min(P.x,uSize.x-P.x)/uEdge-.34:1.2; }
`;

export const QUAD_VERTEX = `${HEAD}
in vec2 a; out vec2 q;
void main(){ q=a; gl_Position=vec4(a*2.-1.,1.,1.); }`;

/** Dust hanging over the horizon. */
export const HAZE_FRAGMENT = `${HEAD}
out vec4 o;
${VIEW}${FIELD}${PASTEL}
void main(){
  paper(); o=vec4(0.); if(uBare>.5) return;
  // Down to where the furthest sand begins.
  if(P.y>uEye.y+uEye.x*uEye.z/${FAR.toFixed(1)}+3.) return;
  float t=P.y/uEye.y+(noise(P*vec2(.006,.02))-.5)*.25+grain*.22;
  float al=smoothstep(.22,1.02,t)*.9*clamp(sides()*1.15-.1,0.,1.); al*=step(grit*.92,al+.08);
  o=vec4(mix(uHazeTop,uHaze,smoothstep(.35,1.05,t))*al,al);
}`;

export const LAND_FRAGMENT = `${HEAD}
in vec2 p; in float shade; out vec4 o;
uniform vec3 uLight, uLow;
uniform float uGust, uClock;
uniform sampler2D uMask; uniform int uWords; uniform vec4 uWord[4]; uniform vec2 uWordAt[4];
${VIEW}${FIELD}${PASTEL}
void main(){
  paper();
  // Whose sand this is, how high it lies and which way it leans.
  float g=0., best=0.; vec4 mine=vec4(0.,0.,0.,0.); int own=-1;
  for(int i=0;i<uCount;i++){ vec4 d=dune(i,p); g=join(g,d.x); if(d.x>best){ best=d.x; mine=d; own=i; } }
  float h=g+base(p), e=.07+p.y*.002, on=smoothstep(0.,1.2,best), past=mine.y;
  vec3 n=normalize(vec3(h-ground(p+vec2(e,0.)),e,h-ground(p+vec2(0.,e))));
  float lit=dot(n,uLight)*mix(.25,1.,shade), up=own>=0?clamp(h/max(mine.w,1.),0.,1.):0., far=smoothstep(110.,420.,p.y)*.75;

  // The light side goes from cream at the crest through peach to coral; the dark side from deep blue up into violet.
  float own_=fract(float(max(own,0))*.37)*.22, t=on<.02?.52:past>0.?clamp(past/30.,0.,1.):clamp(-past/72.,0.,1.);
  float tone=clamp((lit-.12)*1.45,0.,1.)+grain*.17;
  vec3 warm=mix(uCream,uPeach,smoothstep(0.,.32,t+grain*.2-own_*.5));
  warm=mix(warm,uCoral,smoothstep(.26,.75,t+grain*.24+own_));
  vec3 cool=mix(uDeep,uViolet,smoothstep(0.,.8,t+grain*.3+(1.-up)*.35));
  vec3 c=mix(cool,mix(uRose,warm,smoothstep(.34,.66,tone)),smoothstep(.2,.46,tone));
  // The flat between the dunes.
  vec3 flat_=mix(uCoral,uPeach,smoothstep(.35,.9,tone+grain*.3+noise(p*.05)*.35));
  c=mix(mix(uViolet,flat_,smoothstep(.2,.45,tone)),c,on);
  // Warmer underfoot, so the words stand clear of it at dusk.
  c=mix(c,uPeach,smoothstep(150.,78.,p.y)*.6);

  // The page's words throw shadows, longer in the morning and the evening.
  float word=0.;
  for(int i=0;i<uWords;i++){
    float q=(uWordAt[i].x-p.y)/uLow.z; if(q<=0.||q>60.) continue;
    vec2 m=vec2((p.x+uLow.x*q-uWord[i].x)/(uWord[i].y-uWord[i].x),(h+uLow.y*q-uWord[i].z)/uWord[i].w);
    if(m.x>0.&&m.x<1.&&m.y>-.3&&m.y<.95) word=max(word,texture(uMask,vec2(m.x*uWordAt[i].y,(float(i)+.75-m.y*.62)/4.)).a);
  }
  c=mix(c,uViolet,word*.5);
  c=mix(c,uHaze,far*.62);

  // Ripples, then sheets of loose sand running over everything while the wind blows.
  float ripple=sin((own<0?p.y*1.1:past*1.5)+fbm(p*.06)*9.)*smoothstep(260.,70.,p.y)*smoothstep(.45,.62,fbm(p*.05+4.));
  c=mix(c,uViolet,max(0.,ripple)*.13); c=mix(c,uCream,max(0.,-ripple)*.12);
  if(uGust>0.){
    float sheet=fbm(vec2(p.x*.02-uClock*.55+noise(p*.03)*1.5,p.y*.085+3.));
    // Soft veils, and only where the light falls, so the dark faces keep their shape.
    c=mix(c,uCream,smoothstep(.46,.8,sheet)*uGust*smoothstep(330.,80.,p.y)*smoothstep(.3,.7,tone)*(.4+grain*.2));
  }
  c+=grain*.07;

  float side=sides(), foot=(uSize.y-10.-P.y)/mix(95.,70.,uBare)-.3; side+=smoothstep(.5,1.,side)*.4;
  float body=min(side+(noise(P*.02)-.5)*.5,foot+(noise(P*vec2(.012,.03))-.5)*.8);
  float al=smoothstep(.02,.62,body+grain*.75)*(.965+grain*.07);
  al*=mix(.72,1.,smoothstep(0.,.3,noise(gl_FragCoord.xy*.5)*.6+grit*.4));
  o=vec4(c*al,al);
}`;

export const COPY_FRAGMENT = `${HEAD}
in vec2 q; out vec4 o; uniform sampler2D uPicture;
void main(){ o=texture(uPicture,q); }`;

/** Sand in the air. Every grain belongs to a crest, leaves it downwind and falls behind it. */
export const GRAIN_VERTEX = `${HEAD}
in vec4 a; out float al; out float tone; out float tilt;
uniform sampler2D uDepth; uniform float uScale, uClock, uGust, uEdge;
${VIEW}${FIELD}
void main(){
  int i=int(a.x*float(uCount)); vec4 b=uDunes[i*3], d=uDunes[i*3+1], c=uDunes[i*3+2];
  float v=(a.y*2.-1.)*d.y*.86, q=v/d.y, life=fract(a.z*7.+uClock*(.32+a.w*.3)), blow=.35+uGust;
  float u=c.x*sin(c.y*v+c.z)+c.w*v*v+life*(9.+a.w*26.)*blow, H=d.x*pow(1.-q*q,1.75);
  vec2 w=b.xy+vec2(u*b.z-v*b.w,u*b.w+v*b.z);
  float h=H+base(w)+(2.4+4.2*a.z)*life*(1.-life*.72)*blow+sin(life*9.+a.y*40.)*.35-life*life*3.*a.w, z=w.y;
  vec2 s=vec2(uSize.x*.5+uEye.x*w.x/z,uEye.y+uEye.x*(uEye.z-h)/z);
  float seen=${NEAR.toFixed(1)}*pow(${(FAR / NEAR).toFixed(5)},texelFetch(uDepth,ivec2(s.x*uScale,(uSize.y-s.y)*uScale),0).r);
  al=seen>z*.985&&H>3.?pow(1.-life,2.2)*smoothstep(0.,.04,life)*clamp(uGust*.9+.12,0.,1.):0.;
  if(uEdge>0.) al*=smoothstep(40.,150.,min(s.x,uSize.x-s.x));
  tone=a.w; tilt=(.1-life*.5)*.7;
  gl_Position=vec4(s.x/uSize.x*2.-1.,1.-s.y/uSize.y*2.,0.,1.);
  gl_PointSize=uScale*(1.7+a.w*1.9*uGust)*clamp(190./z,.75,1.35);
}`;

export const GRAIN_FRAGMENT = `${HEAD}
in float al; in float tone; in float tilt; out vec4 o; uniform vec3 uGrain, uPeach;
void main(){
  vec2 q=gl_PointCoord-.5; if(al<=.01||abs(q.y+q.x*tilt)>.17) discard;
  float k=al*.8*smoothstep(.5,.1,abs(q.x)); o=vec4(mix(uGrain,uPeach,tone)*k,k);
}`;
