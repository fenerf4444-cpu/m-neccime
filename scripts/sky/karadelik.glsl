vec3 fire(float x){return mix(mix(vec3(.55,.10,.03),vec3(1.,.50,.17),smoothstep(0.,.5,x)),vec3(1.,.90,.74),smoothstep(.45,1.2,x));}
float swirl(float r,float a,float t){ // gas sheared by its own orbit
  float w=2.6*pow(r/3.,-1.5);float b=a-w*t*TAU*.42;
  vec2 q=vec2(cos(b),sin(b));float n=fbm(vec2(r*2.6,0.)+q*2.2+vec2(3.,9.));
  float f=n2(vec2(r*13.,2.)+q*1.1);return pow(n,1.8)*2.2*(.55+.7*f);}
vec3 disk(vec3 p,vec3 dir){float r=length(p.xz);if(r<2.6||r>9.5)return vec3(0);
  float a=atan(p.z,p.x);float t1=fract(T),t2=fract(T+.5);
  float d=mix(swirl(r,a,t2-.5),swirl(r,a,t1-.5),1.-abs(2.*t1-1.));
  float e=smoothstep(2.6,3.1,r)*pow(1.-smoothstep(3.,9.5,r),1.7);
  vec3 v=normalize(vec3(-p.z,0,p.x));float dop=pow(1./(1.+.42*dot(v,dir)),3.);
  float I=d*e*dop*1.12;return fire(I*.95)*I;}
vec3 bg(vec3 d){vec2 q=vec2(d.x,-d.y)/(1.+abs(d.z))*1.15+(d.z>0.?0.:3.7)*(1.-exp(-0.*d.z));float n=fbm(q*4.+2.);float m=fbm(q*2.2+9.);
  return sky(q*1.0+.5)*.7+vec3(.10,.055,.12)*pow(n,2.)*1.1+vec3(.03,.05,.11)*pow(m,2.)*1.2+vec3(.004,.006,.014);}
vec3 scene(vec2 p){
  vec2 s=(p-vec2(.02,.66))*rot(-.20);float sway=.025*sin(TAU*T);
  float inc=.15+sway*.6;vec3 ro=17.*vec3(0.,sin(inc),-cos(inc));vec3 f=normalize(-ro),rr=normalize(cross(vec3(0,1,0),f)),u=cross(f,rr);
  vec3 rd=normalize(f+rr*s.x*1.02-u*s.y*1.02);
  vec3 x=ro,v=rd,c=vec3(0);float h2_=dot(cross(x,v),cross(x,v));bool in_=false;float tr=1.;
  for(int i=0;i<190;i++){float r=length(x);if(r<1.){in_=true;break;}if(r>22.)break;
    float dt=clamp(.075*r,.03,1.);if(abs(x.y)<.6&&r<11.)dt=min(dt,.22);
    vec3 nv=v-1.5*h2_*x/pow(r,5.)*dt;vec3 nx=x+nv*dt;
    if(x.y*nx.y<0.){float k=x.y/(x.y-nx.y);vec3 e=disk(mix(x,nx,k),normalize(nv));c+=tr*e;tr*=1.-clamp(e.r*.55,0.,.85);}
    x=nx;v=nv;}
  if(!in_)c+=tr*bg(normalize(v));
  float g=length(s);if(!in_)c+=vec3(1.,.42,.14)*.018/(g*g*9.+.12);
  // the ground the figure stands on, lit from above
  float hill=1.03-.045*exp(-pow((p.x+.16)/.2,2.))+.05*fbm3(vec2(p.x*3.,2.))+.004*n2(vec2(p.x*60.,3.));
  float dd=p.y-hill;float gr=fbm(vec2(p.x*7.,p.y*22.)+4.);
  vec3 G=vec3(.20,.085,.035)*gr*exp(-max(dd,0.)*9.)*.9+vec3(.004,.004,.008)+vec3(1.,.5,.2)*.35*exp(-max(dd,0.)*420.);
  c=mix(c,G,cover(-dd));
  float fy=1.03-.045+.05*fbm3(vec2(-.16*3.,2.))+.004;
  c=mix(c,vec3(.006,.004,.006),cover(person(vec2(p.x+.16,fy-p.y)/.056)*.056));
  return c;}
