import * as T from './vendor/three.module.min.js'
import {RoundedBoxGeometry} from './vendor/RoundedBoxGeometry.js'
const palette='211e1a 805131 f3eadc b9855e aa724c a87049 b47e54 a06b45 d2c5ad bad2ce fdf9f0 fff9e7 f3e5ce ce9850 d8c4ac 97543c e5cdae 6e702e 191a1d aca79e 90603c 777440 fff2cc ae562d'.split(' ')
const vs=`
attribute float kind;
varying vec3 P,N;
varying float id;
void main(){
 P=position;N=normal;id=kind;
 gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);
}`
const fs=`
precision highp sampler3D;
uniform sampler3D field;
uniform vec3 colors[24];
varying vec3 P,N;
varying float id;
float hash(vec2 p){vec3 a=fract(vec3(p.xyx)*.1031);a+=dot(a,a.yzx+33.33);return fract((a.x+a.y)*a.z);}
float noise(vec2 p){vec2 u=fract(p);u=u*u*(3.-2.*u);vec2 i=floor(p);
return mix(mix(hash(i),hash(i+vec2(1,0)),u.x),mix(hash(i+vec2(0,1)),hash(i+1.),u.x),u.y);}
float occ(vec3 v){return texture(field,(v+vec3(16,16,16))/vec3(1280,336,704)).r;}
float pool(vec3 c,vec3 r){vec3 d=(P-c)/r;return exp(-dot(d,d));}
float pane(vec2 uv,vec2 c,vec2 r){vec2 d=abs(uv-c);return (1.-smoothstep(-6.,6.,max(d.x-r.x,d.y-r.y)))*(.55+.45*smoothstep(0.,6.,min(d.x,d.y)));}
void main(){
 int k=int(id+.5); vec3 al=colors[k],n=normalize(N);if(!gl_FrontFacing)n=-n;
 vec3 v=normalize(cameraPosition-P);
 vec2 uv=vec2(P.x+P.z,P.y+P.z*.15);
 if(abs(n.y)>.65)uv=P.xz;
 if(k==20)uv=uv.yx;
 float grain=hash(floor(uv*5.));
 if(k==1||(k>=3&&k<=7)||k==20){
 float f=uv.y+.8*noise(uv*.045)+.3*sin(uv.x*.08);
 al*=.78+.22*noise(vec2(uv.x*.02,f*2.))+.16*noise(vec2(uv.x*.04,f*.3))+.05*grain;
 }else if(k==16||k==14){
 float f=uv.y+noise(uv*.06)*2.+sin(uv.x*.06)*1.5;
 al*=.8+.17*noise(vec2(uv.x*.03,f*.6))+.12*noise(vec2(uv.x*.12,f*2.))+.07*grain;
 }else if(k==15){vec2 t=abs(fract(uv/vec2(17,21))-.5);al*=.65+.35*grain+.5*step(.28,t.x+t.y);}
 else al*=1.+(grain-.5)*((k==12||k==21||k==23)?.18:.036);
 vec3 a=P+n*10.,b=P+n*23.;
 vec3 X=vec3(11,0,0),Y=X.yxz,Z=X.yzx;
 float ao=occ(a)*.32+(occ(a+X)+occ(a-X)+occ(a+Y)+occ(a-Y)+occ(a+Z)+occ(a-Z))*.083;
 ao+=.07*(occ(b+X*2.)+occ(b-X*2.)+occ(b+Y*2.)+occ(b-Y*2.)+occ(b+Z*2.)+occ(b-Z*2.));
 float light=.69+.12*n.y+.09*dot(n,normalize(vec3(-1.,1.,-.3)))+.37*pool(vec3(43,150,430),vec3(310,220,265))+.34*pool(vec3(196,148,37),vec3(150,160,130))+.34*pool(vec3(1165,153,374),vec3(170,170,170))+.24*pool(vec3(754,191,350),vec3(220,190,180));
 vec2 win=vec2(P.z-.36*P.x,P.y+.54*P.x);
 float sun=(pane(win,vec2(359.,159.),vec2(62.,92.))+pane(win,vec2(527.,159.),vec2(62.,92.)))*max(0.,dot(n,normalize(vec3(-1.,.54,-.36))))*(.42+.58*noise(win*.076));
 vec3 lit=al*vec3(1.,.976,.954)*light*(1.-.56*min(ao,.98));
 lit+=sun*vec3(1.,.79,.49)*(al+.28);
 float shine=pow(max(0.,dot(reflect(-v,n),normalize(vec3(-.6,.6,.35)))),9.);
 if(k==13||k==19||k==18||k==17)lit+=vec3(.8,.71,.56)*(.42*shine+.22*pow(1.-abs(dot(n,v)),3.));
 if(k==11)lit=mix(vec3(.96,.96,.89),vec3(.83,.9,1.),smoothstep(70.,240.,P.y));
 if(k==22)lit=vec3(1.,.92,.74);
 gl_FragColor=vec4(lit,k==9?.24:1.);
}`
export function build(data){
 const scene=new T.Scene(),vox=new Uint8Array(160*42*88)
 const field=new T.Data3DTexture(vox,160,42,88)
 field.format=T.RedFormat;field.minFilter=field.magFilter=T.LinearFilter;field.needsUpdate=true
 const colors=palette.map(x=>new T.Color('#'+x).convertLinearToSRGB())
 const groups=[0,1].map(()=>({p:[],n:[],m:[],idx:[]}))
 const matrix=new T.Matrix4(),point=new T.Vector3(),normal=new T.Matrix3()
 function append(g,k){
 const {p,n,m,idx}=groups[+(k===9)],offset=m.length
 normal.getNormalMatrix(matrix)
 for(let i=0;i<g.attributes.position.count;i++){
 point.fromBufferAttribute(g.attributes.position,i).applyMatrix4(matrix);p.push(point.x,point.y,point.z)
 point.fromBufferAttribute(g.attributes.normal,i).applyNormalMatrix(normal);n.push(point.x,point.y,point.z);m.push(k)
 }
 for(let i=0;i<(g.index?.count??g.attributes.position.count);i++)idx.push(offset+(g.index?g.index.array[i]:i))
 }
 const base=[new T.BoxGeometry(),new T.CylinderGeometry(.5,.5,1,18),new T.SphereGeometry(.5,14,9)]
 for(const [k,t,x,y,z,w,h,d,r,...q] of data.items){
 let rounded=t===0&&r>.45&&Math.min(w,h,d)>2
 matrix.compose(new T.Vector3(x,y,z),new T.Quaternion(...q).normalize(),rounded?new T.Vector3(1,1,1):new T.Vector3(w,h,d))
 append(rounded?new RoundedBoxGeometry(w,h,d,2,r):base[t],k)
 if(k===9||k===11||w*h*d<1800)continue
 for(let i=Math.max(0,Math.floor((x-w/2+16)/8));i<Math.min(160,(x+w/2+16)/8);i++)
 for(let j=Math.max(0,Math.floor((y-h/2+16)/8));j<Math.min(42,(y+h/2+16)/8);j++)
 for(let l=Math.max(0,Math.floor((z-d/2+16)/8));l<Math.min(88,(z+d/2+16)/8);l++)vox[i+160*(j+42*l)]=255
 }
 matrix.identity()
 for(const [k,...points] of data.patches){
 let g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(points.flat(),3))
 g.setIndex(points.length===3?[0,1,2]:[0,1,2,0,2,3]);g.computeVertexNormals();append(g,k)
 }
 groups.forEach(({p,n,m,idx},i)=>{
 const geom=new T.BufferGeometry()
 for(const [name,arr,size] of [['position',p,3],['normal',n,3],['kind',m,1]])geom.setAttribute(name,new T.Float32BufferAttribute(arr,size))
 geom.setIndex(idx)
 const mat=new T.ShaderMaterial({vertexShader:vs,fragmentShader:fs,side:T.DoubleSide,transparent:!!i,depthWrite:!i,uniforms:{field:{value:field},colors:{value:colors}}})
 scene.add(new T.Mesh(geom,mat))
 })
 return scene
}
