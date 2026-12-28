vec3 neb(vec2 p,float s){ // gas, lit from behind by a young star
  vec2 q=p*2.1+s;vec2 a=vec2(fbm3(q+orb(.13,1.,0.)),fbm3(q+vec2(5.2,1.3)+orb(.13,1.,2.)));
  vec2 b=vec2(fbm(q+2.6*a+vec2(1.7,9.2)),fbm(q+2.6*a+vec2(8.3,2.8)+orb(.10,-1.,1.)));
  float f=fbm(q+2.4*b);
  vec2 l=p-vec2(.10,0.);float L=exp(-dot(l,l)*4.2);
  vec3 c=vec3(.02,.09,.13)*f*1.3;
  c=mix(c,vec3(.06,.42,.46),smoothstep(.36,.70,f)*.8);
  c=mix(c,vec3(.78,.36,.13),smoothstep(.42,.82,b.x)*(.5+L));
  c=mix(c,vec3(.52,.13,.24),smoothstep(.45,.8,a.y)*.55);
  float dust=smoothstep(.40,.66,fbm(q*1.15+1.8*a+20.));c*=1.-.80*dust;
  c*=.30+2.0*L;c+=vec3(1.,.82,.58)*pow(L,5.)*.40*(1.-.6*dust);
  // bright rims where dust meets light
  float e=fbm(q*1.15+1.8*a+20.);c+=vec3(1.,.66,.34)*exp(-pow((e-.45)/.018,2.))*L*.35;
  return c;}
vec3 drift(vec2 p,float s){ // endless slow approach: two copies, each unseen when it starts again
  vec3 c=vec3(0);for(int i=0;i<2;i++){float t=fract(T+float(i)*.5);float w=1.-abs(2.*t-1.);w=w*w*(3.-2.*w);
    float z=exp(-.34*(t-.5));c+=w*stars(p*z+float(i)*.37,s,.5,.0017,3.+float(i)*40.+s);}return c;}
vec3 scene(vec2 p){vec2 o=p-vec2(.0,.70);
  vec3 c=neb(o,3.)+sky(p+.5)*.5+drift(o,16.)*1.6+drift(o,30.);
  vec2 l=o-vec2(.10,0.);float r=length(l);float pl=.93+.07*sin(TAU*T);
  c+=vec3(1.,.90,.74)*pl*(.00022/(r*r+.00012)+.0035/(r+.02));
  c+=vec3(1.,.85,.65)*pl*.35*(exp(-abs(l.x)*260.)*exp(-abs(l.y)*22.)+exp(-abs(l.y)*260.)*exp(-abs(l.x)*22.));
  float cl=1.075-.075*exp(-pow((p.x+.13)/.13,2.))-.05*smoothstep(.12,.5,p.x)-.035*fbm3(vec2(p.x*9.+2.,2.))-.010*n2(vec2(p.x*48.,6.));
  float dd=p.y-cl;float tx=fbm(vec2(p.x*9.,p.y*26.)+3.);float tz=fbm(p*vec2(30.,46.));
  vec3 G=vec3(.075,.10,.115)*pow(1.-abs(2.*tx-.9),3.)*.62*exp(-max(dd,0.)*6.)+vec3(.30,.17,.09)*pow(tz,2.)*exp(-max(dd,0.)*22.)*exp(-pow((p.x-.08)*3.,2.));
  c=mix(c,G+vec3(1.,.66,.38)*.22*exp(-max(dd,0.)*380.)+.003,cover(-dd));
  float fx=-.13;float fy=1.0-.035*fbm3(vec2(fx*9.+2.,2.))-.010*n2(vec2(fx*48.,6.))+.003;
  c=mix(c,vec3(.006,.006,.010),cover(person(vec2(p.x-fx,fy-p.y)/.056)*.056));
  return c;}
