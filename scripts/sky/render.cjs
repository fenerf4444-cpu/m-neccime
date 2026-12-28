// Draws one sky. Needs Playwright and ffmpeg on the machine; not part of the app's build.
// node scripts/sky/render.cjs <scene> <width> <height> <frames | t=0.3> <out.mkv | out.jpg>
const {chromium}=require('playwright');const fs=require('fs');const {spawn}=require('child_process');
const [,,name,W,H,fr,out]=process.argv;const rd=f=>fs.readFileSync(`${__dirname}/${f}`,'utf8');
const src=rd('common.glsl')+rd(name+'.glsl')+`
void main(){vec2 p=vec2(gl_FragCoord.x/R.x-.5,(R.y-gl_FragCoord.y)/R.x);vec3 c=scene(p);
c=max(c,0.);c=c*(1.+c*.12)/(1.+c*.75);c=pow(c,vec3(1./1.85));c=mix(c,c*c*(3.-2.*c),.25);
c*=mix(1.,.45,smoothstep(1.12,1.76,p.y));c+=(h2(gl_FragCoord.xy+.5)-.5)/255.;gl_FragColor=vec4(c,1.);}`;
(async()=>{const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});const p=await b.newPage();
const moon='data:image/webp;base64,'+fs.readFileSync(`${__dirname}/../../src/assets/moon/moon.webp`).toString('base64');
const e=await p.evaluate(async([src,W,H,moon])=>{const c=window.c=document.createElement('canvas');c.width=W;c.height=H;const g=window.g=c.getContext('webgl',{preserveDrawingBuffer:true});if(!g)return 'nogl';
const P=g.createProgram();for(const [t,s] of [[g.VERTEX_SHADER,'attribute vec2 a;void main(){gl_Position=vec4(a,0,1);}'],[g.FRAGMENT_SHADER,src]]){const S=g.createShader(t);g.shaderSource(S,s);g.compileShader(S);if(!g.getShaderParameter(S,g.COMPILE_STATUS))return g.getShaderInfoLog(S);g.attachShader(P,S);}
g.linkProgram(P);g.useProgram(P);g.bindBuffer(g.ARRAY_BUFFER,g.createBuffer());g.bufferData(g.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),g.STATIC_DRAW);g.enableVertexAttribArray(0);g.bindAttribLocation(P,0,'a');g.vertexAttribPointer(g.getAttribLocation(P,'a'),2,g.FLOAT,false,0,0);
const i=new Image();i.src=moon;await i.decode();g.pixelStorei(g.UNPACK_FLIP_Y_WEBGL,true);g.bindTexture(g.TEXTURE_2D,g.createTexture());g.texImage2D(g.TEXTURE_2D,0,g.RGB,g.RGB,g.UNSIGNED_BYTE,i);for(const k of [g.TEXTURE_WRAP_S,g.TEXTURE_WRAP_T])g.texParameteri(g.TEXTURE_2D,k,g.CLAMP_TO_EDGE);g.texParameteri(g.TEXTURE_2D,g.TEXTURE_MIN_FILTER,g.LINEAR);
g.viewport(0,0,W,H);g.uniform2f(g.getUniformLocation(P,'R'),W,H);const u=g.getUniformLocation(P,'T');window.f=(t,q)=>{g.uniform1f(u,t);g.drawArrays(g.TRIANGLES,0,3);return c.toDataURL('image/jpeg',q)}},[src,+W,+H,moon]);
if(e){console.log(e);process.exit(1)}
const get=async(t,q)=>Buffer.from((await p.evaluate(([t,q])=>window.f(t,q),[t,q])).split(',')[1],'base64');const t0=Date.now();
if(fr.startsWith('t=')){fs.writeFileSync(out,await get(+fr.slice(2),.97))}
else{const n=+fr,ff=spawn('ffmpeg',['-v','error','-y','-f','image2pipe','-framerate','24','-c:v','mjpeg','-i','-','-c:v','libx264','-crf','6','-preset','ultrafast','-pix_fmt','yuv444p',out],{stdio:['pipe','inherit','inherit']});
for(let i=0;i<n;i++)if(!ff.stdin.write(await get(i/n,.96)))await new Promise(r=>ff.stdin.once('drain',r));ff.stdin.end();await new Promise(r=>ff.on('close',r))}
console.log(name,'ms',Date.now()-t0);await b.close()})()
