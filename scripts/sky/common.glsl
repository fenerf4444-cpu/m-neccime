precision highp float;
uniform vec2 R; uniform float T; uniform sampler2D moonTex;
const float PI=3.14159265, TAU=6.2831853;
float h1(float n){return fract(sin(n*127.1)*43758.5453);}
float h2(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
vec2 h22(vec2 p){float n=h2(p);return vec2(n,h2(p+n*37.+3.1));}
float n2(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*f*(f*(f*6.-15.)+10.);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+1.),f.x),f.y);}
mat2 rot(float a){float c=cos(a),s=sin(a);return mat2(c,-s,s,c);}
float fbm(vec2 p){float a=.5,s=0.;for(int i=0;i<6;i++){s+=a*n2(p);p=rot(.62)*p*2.03+17.3;a*=.5;}return s;}
float fbm3(vec2 p){float a=.5,s=0.;for(int i=0;i<3;i++){s+=a*n2(p);p=rot(.62)*p*2.03+17.3;a*=.5;}return s;}
vec2 orb(float r,float k,float ph){float a=TAU*T*k+ph;return r*vec2(cos(a),sin(a));}
// one layer of stars; p in units of the picture's width
vec3 stars(vec2 p,float cells,float dens,float size,float seed){
  vec2 g=p*cells,i=floor(g),f=fract(g);vec3 c=vec3(0);
  vec2 r=h22(i+seed);if(r.x>dens)return c;
  vec2 o=.2+.6*h22(i+seed+9.);float m=pow(h2(i+seed+21.),5.)*1.5+.14;
  float tw=.78+.22*sin(TAU*(T*(1.+floor(3.*r.y))+h2(i+seed+5.)));
  float d=length(f-o)/cells;float s=size*(.6+m*.55);
  float v=exp(-d*d/(s*s))+m*.12*exp(-d/(s*2.6));vec2 e=smoothstep(0.,.18,f)*smoothstep(0.,.18,1.-f);v*=e.x*e.y;
  vec3 tint=mix(vec3(1.,.82,.62),vec3(.66,.8,1.),h2(i+seed+31.));
  return mix(vec3(1),tint,.7)*v*m*tw;}
vec3 sky(vec2 p){return stars(p,70.,.55,.0011,1.)+stars(p,34.,.5,.0015,7.)+stars(p,13.,.4,.0021,13.);}
float cap(vec2 p,vec2 a,vec2 b,float r){vec2 q=p-a,d=b-a;return length(q-d*clamp(dot(q,d)/dot(d,d),0.,1.))-r;}
// a person seen from behind, feet at the origin, one unit tall, y up
float person(vec2 p){float d=length(p-vec2(.0,.9))-.075;
  d=min(d,cap(p,vec2(0,.74),vec2(.0,.48),.105));d=min(d,cap(p,vec2(-.04,.46),vec2(-.075,.0),.05));d=min(d,cap(p,vec2(.04,.46),vec2(.06,.0),.05));
  d=min(d,cap(p,vec2(-.1,.76),vec2(-.15,.44),.034));d=min(d,cap(p,vec2(.1,.76),vec2(.14,.45),.034));return d;}
float px(){return 1./R.x;}
float cover(float d){return smoothstep(px()*.8,-px()*.8,d);}
