const vec2 M=vec2(.06,.60);const float MR=.25;
float clouds(vec2 p){vec2 q=p*vec2(1.5,4.2);q+=.5*vec2(fbm3(q*.8+orb(.18,1.,0.)),fbm3(q*.8+5.+orb(.18,1.,1.7)));
  return fbm(q+orb(.26,1.,.6)+2.);}
vec3 heaven(vec2 p,float detail){vec2 d=(p-M)/MR;float r=length(d);
  vec3 c=mix(vec3(.012,.018,.045),vec3(.055,.075,.13),smoothstep(.1,1.,p.y));
  float glow=exp(-max(r-1.,0.)*1.5);c+=vec3(.26,.27,.36)*glow*.42;
  c+=sky(p)*detail*(1.-glow*.8)*smoothstep(1.02,.7,p.y);
  if(r<1.02){vec3 m=pow(texture2D(moonTex,vec2(.5+d.x*.5*.985,.5-d.y*.5*.985)).rgb,vec3(1.5));m=m*vec3(1.05,.98,.88)*1.25;c=mix(c,m*.85+.02,smoothstep(1.004,.99,r));}
  float k=clouds(p);float a=smoothstep(.43,.74,k)*smoothstep(.18,.55,p.y);
  vec3 lit=mix(vec3(.05,.06,.11),vec3(.62,.58,.62),glow*.62)*(.45+.9*smoothstep(.45,.75,k)*.5+.25*(1.-a));
  c=mix(c,lit,a*.82);return c;}
vec3 scene(vec2 p){float H=1.;vec3 c;
  if(p.y<H){c=heaven(p,1.);c+=vec3(.16,.17,.24)*exp(-(H-p.y)*26.)*.6;}
  else{float d=p.y-H;float z=.10/(d+.006);vec2 w=vec2(p.x*z*5.,z*13.);
    float n=n2(w+orb(.55,1.,0.))*.55+n2(w*2.1+orb(.8,-1.,1.)+4.)*.3+n2(w*4.7+orb(.6,2.,2.)+9.)*.22;
    n+=smoothstep(.12,.6,d)*(.34*(n2(w*vec2(9.,15.)+orb(.9,1.,3.))-.5)+.22*(n2(w*vec2(21.,34.)+orb(.9,-1.,1.))-.5));
    float sl=(n-.53);
    float wid=.055+.30*d;float path=exp(-pow((p.x-M.x+sl*.10)/wid,2.));
    float gl=smoothstep(.54,.74,n+.17*path);
    c=mix(vec3(.050,.066,.115),vec3(.004,.007,.017),smoothstep(0.,.50,d))*(.6+.9*n);
    c+=vec3(.92,.86,.80)*gl*path*(1.15*exp(-d*4.2)+.05);
    c+=vec3(.14,.17,.25)*smoothstep(.62,.85,n)*exp(-d*5.)*.4;
    c=mix(c,vec3(.12,.14,.21),exp(-d*150.)*.7);}
  // a small boat, rocking once in a loop
  float bob=.0016*sin(TAU*T*2.),ti=.035*sin(TAU*T+.8);vec2 b=(vec2(p.x+.17,1.052+bob-p.y)*rot(ti))/.15;
  float hull=max(max(-b.y-.0,b.y-(.13+.42*b.x*b.x)),abs(b.x)-(.40+.32*b.y));
  float boat=min(hull,person((b-vec2(.03,.05))/.40)*.40);
  boat=min(boat,cap(b,vec2(.08,.28),vec2(.30,.0),.008));
  vec2 rb=vec2(b.x+.05*sin(b.y*60.+TAU*T*2.),b.y);float sh=smoothstep(.0,-.02,b.y)*smoothstep(-.55,-.0,b.y)*smoothstep(.40,.2,abs(rb.x));
  c*=1.-.75*sh;c=mix(c,vec3(.006,.007,.014),cover(boat*.15));
  return c;}
