"""Turn published structures into flat vector parts for kit/protein-shapes.mjs.

    python scripts/protein-trace/trace.py <folder of .cif.gz files from files.rcsb.org> kit/protein-shapes.mjs

Each protein is turned so its membrane helices stand upright, projected, and split into the surface each subunit shows
to the viewer. Units are angstroms, y points down to the matrix, and the membrane midplane is y = 0.
"""
import json,sys,cif
from cif import *
from scipy.ndimage import gaussian_filter, label, binary_dilation
from skimage.measure import find_contours, approximate_polygon
def ca(d,chs):
    out=[]
    for c in chs:
        m=(d['ch']==c)&(d['nm']=='CA'); o=np.argsort(d['sq'][m]); out.append((d['X'][m][o],d['sq'][m][o]))
    return out
def axis(d,chs,step=7):
    M=np.zeros((3,3))
    for X,q in ca(d,chs):
        for i in range(len(X)-step):
            if q[i+step]-q[i]==step:
                v=X[i+step]-X[i]; n=np.linalg.norm(v)
                if n>1.35*step: M+=np.outer(v/n,v/n)
    w,V=np.linalg.eigh(M); return V[:,-1]
def mid(d,chs,ax,step=7):
    z=[]
    for X,q in ca(d,chs):
        for i in range(len(X)-step):
            v=X[i+step]-X[i]; n=np.linalg.norm(v)
            if n>1.35*step and abs(v@ax)/n>.8: z.append((X[i]+X[i+step])@ax/2)
    return float(np.median(z))
def helices(d,chs,ax,step=7):
    out=[]
    for X,q in ca(d,chs):
        run=[]
        for i in range(len(X)-step):
            v=X[i+step]-X[i]; n=np.linalg.norm(v); ok=q[i+step]-q[i]==step and n<1.75*step and abs(v@ax)/n>.72
            if ok: run.append((X[i]+X[i+step])/2)
            if (not ok or i==len(X)-step-1) and run:
                if len(run)>=9: out.append(np.mean(run,0))
                run=[]
    return np.array(out)
def level_axis(d,chs,ax,it=6):
    """Tilt the axis until the midpoints of the membrane helices lie in one plane."""
    for _ in range(it):
        H=helices(d,chs,ax); c=H.mean(0); r,u,f=basis(ax,[1,.3,.2] if abs(ax[0])<.9 else [0,1,.2]); A=np.c_[(H-c)@r,(H-c)@f]; k=np.linalg.lstsq(A,(H-c)@u,rcond=None)[0]
        n=u-k[0]*r-k[1]*f; n/=np.linalg.norm(n); ax=n if n@ax>0 else -n
    return ax,H.mean(0)
def basis(ax,right):
    right=np.asarray(right,float)
    u=ax/np.linalg.norm(ax); r=right-(right@u)*u; r/=np.linalg.norm(r); return r,u,np.cross(r,u)
def cen(d,chs): return d['X'][np.isin(d['ch'],chs)].mean(0)
def best_right(X,ax,key=None):
    a=np.array([1.,0,0]); a=a if abs(ax@a)<.9 else np.array([0,1.,0]); r0,_,f0=basis(ax,a); best=None
    for t in np.arange(0,np.pi,np.pi/36):
        r=np.cos(t)*r0+np.sin(t)*f0; p=X@r; s=np.ptp(np.percentile(p,[1,99])) if key is None else key(r)
        if best is None or s>best[0]: best=(s,r)
    return best[1]
def path(poly,tol):
    p=approximate_polygon(poly,tol)[:-1]; n=len(p)
    if n<4: return None
    f=lambda v:('%.1f'%v).rstrip('0').rstrip('.').replace('-0.0','0') if abs(v)>.04 else '0'
    s=f"M{f(p[0][0])} {f(p[0][1])}"
    for i in range(n):
        a,b,c,e=p[i-1],p[i],p[(i+1)%n],p[(i+2)%n]; k=1/6
        c1=b+(c-a)*k; c2=c-(e-b)*k
        s+=f"C{f(c1[0])} {f(c1[1])} {f(c2[0])} {f(c2[1])} {f(c[0])} {f(c[1])}"
    return s+'Z'
def contours(F,level,ox,oy,g,tol,area):
    out=[]
    for c in find_contours(np.pad(F,1),level):
        pts=np.c_[(c[:,1]-1)*g+ox,(c[:,0]-1)*g+oy]
        A=.5*abs(np.dot(pts[:,0],np.roll(pts[:,1],1))-np.dot(pts[:,1],np.roll(pts[:,0],1)))
        if A>=area:
            q=path(pts,tol)
            if q: out.append((A,q))
    return [q for _,q in sorted(out,key=lambda t:-t[0])]
def render(P,groups,g=.75,r=3.2,smooth=3.8,tol=.9,area=60,island=420):
    """P: n x 3 view coordinates (right, down, toward viewer). groups: label per atom, -1 = skip."""
    k=groups>=0; P=P[k]; G=groups[k]; pad=14
    x0,y0=P[:,0].min()-pad,P[:,1].min()-pad; w,h=[int(np.ceil((P[:,i].max()+pad-o)/g)) for i,o in((0,x0),(1,y0))]
    Z=np.full((h,w),-1e9); Lb=np.full((h,w),-1); R=int(r/g)+1
    dy,dx=np.mgrid[-R:R+1,-R:R+1]; disc=(dx**2+dy**2)*g*g<=r*r; dy,dx=dy[disc],dx[disc]
    ix=((P[:,0]-x0)/g).astype(int); iy=((P[:,1]-y0)/g).astype(int)
    for j in np.argsort(P[:,2]): Z[iy[j]+dy,ix[j]+dx]=P[j,2]; Lb[iy[j]+dy,ix[j]+dx]=G[j]
    n=int(G.max())+1; body=gaussian_filter((Lb>=0).astype(float),smooth/g/1.6)
    out=contours(body,.5,x0,y0,g,tol,area)
    F=np.stack([gaussian_filter((Lb==i).astype(float),smooth/g) for i in range(n)]); win=F.argmax(0); win[body<.5]=-1
    for _ in range(2):
        for i in range(n):
            L,k=label(win==i)
            for j in range(1,k+1):
                q=L==j
                if q.sum()*g*g<island:
                    e=binary_dilation(q,iterations=3)&~q&(win>=0); e=win[e]; e=e[e!=i]
                    if len(e): win[q]=np.bincount(e).argmax()
    parts=[]
    for i in range(n):
        m=gaussian_filter((win==i).astype(float),1.1/g); parts.append(contours(m,.5,x0,y0,g,tol,area))
    # Front relief: where this surface bulges toward the viewer compared with its surroundings.
    ok=Lb>=0; zz=np.where(ok,Z,0); s1=gaussian_filter(zz,2.6/g)/np.maximum(gaussian_filter(ok*1.,2.6/g),.05); s2=gaussian_filter(zz,13/g)/np.maximum(gaussian_filter(ok*1.,13/g),.05)
    D=np.where(body>.75,s1-s2,-9); D=gaussian_filter(D,1.2/g)
    sil=body>=.5; band=sil[[i for i in range(h) if abs(i*g+y0)<19]]; xs=np.where(band.any(0))[0]; belt=[round(float(xs[0]*g+x0),1),round(float(xs[-1]*g+x0),1)]
    return dict(belt=belt,outline=out,parts=parts,relief=contours(D,2.6,x0,y0,g,tol,45),shade=contours(np.where(body>.5,-(s1-s2),-9),4.2,x0,y0,g,tol,45),box=[round(float(v),1) for v in(P[:,0].min()-r,P[:,1].min()-r,P[:,0].max()+r,P[:,1].max()+r)])
def view(d,r,u,f,o): X=d['X']-o; return np.c_[X@r,-(X@u),X@f]
cif.D=sys.argv[1].rstrip('/')+'/'
OUT={}
def add(name,pdb,keys,v,g,**k):
    o=render(v,g,**k); OUT[name]=dict(pdb=pdb,keys=keys,**o); b=o['box']; print(name,'w %.0f h %.0f'%(b[2]-b[0],b[3]-b[1]),b,{a:len(p) for a,p in zip(keys,o['parts'])},'chars',len(json.dumps(o)))
def lab(d,fn): 
    m={c:fn(c,int(d['en'][d['ch']==c][0])) for c in dict.fromkeys(d['ch'])}; return np.array([m[c] for c in d['ch']])

d=load('8PW6'); ch=list(dict.fromkeys(d['ch'])); E={c:int(d['en'][d['ch']==c][0]) for c in ch}
c3=ch[:20]; c4=[c for c in ch if 11<=E[c]<=23]; c1=[c for c in ch if E[c]>=24]
# complex I
nd=[c for c in c1 if 41<=E[c]<=47]; ax,hm=level_axis(d,[c for c in c1 if E[c]>=41],axis(d,nd)); hyd=[c for c in c1 if E[c] in(24,25,26,27,28,29,30)]
if (cen(d,hyd)-cen(d,nd))@ax>0: ax=-ax
s=dict(d); m=np.isin(d['ch'],c1); d1={k:v[m] for k,v in d.items()}
r=cen(d,[c for c in c1 if E[c]==45])-cen(d,hyd); r,u,f=basis(ax,best_right(d1['X'],ax)); 
if (cen(d,[c for c in c1 if E[c]==45])-cen(d,hyd))@r<0: r=-r; f=-f
o=hm; v=view(d1,r,u,f,o)
Nm={27,28,29,40,32,33,34,38,39}; Qm={24,25,26,30,31,36,37}
def g1(c,e):
    if e in Nm: return 0
    if e in Qm: return 1
    x=v[d1['ch']==c]; 
    if e==35: return 1 if x[:,1].mean()>25 and x[:,0].mean()<0 else 3
    if e in(45,46): return 3
    if e in(41,42,43,44,47): return 2
    return 2 if x[:,0].mean()<(v[np.isin(d1['ch'],[q for q in c1 if E[q]==47])][:,0].mean()+v[np.isin(d1['ch'],[q for q in c1 if E[q]==46])][:,0].mean())/2 else 3
add('complexI','8PW6',['nModule','qModule','proximal','distal'],v,lab(d1,g1))
# complex III dimer
m=np.isin(d['ch'],c3); d3={k:x[m] for k,x in d.items()}; cb=['C','M']; ax=axis(d,cb)
if (cen(d,['A','B','K','L'])-cen(d,cb))@ax>0: ax=-ax
r,u,f=basis(ax,cen(d,['M'])-cen(d,['C'])); o=cen(d,cb); o=o+(mid(d,cb,ax)-o@ax)*ax
def g3(c,e):
    k={1:0,2:0,3:1,4:2,5:3,8:2}.get(e,1); return k
add('complexIII','8PW6',['core','cytB','cytC1','rieske'],view(d3,r,u,f,o),lab(d3,g3))
# complex IV
m=np.isin(d['ch'],c4); d4={k:x[m] for k,x in d.items()}; c=lambda e:[q for q in c4 if E[q]==e]; ax=axis(d,c(11)+c(13))
cua=d['X'][(d['ch']==c(12)[0])&(d['sq']>110)].mean(0)
if (cua-cen(d,c(11)))@ax<0: ax=-ax
r=best_right(d4['X'],ax); r,u,f=basis(ax,r); o=cen(d,c(11)+c(13)); o=o+(mid(d,c(11)+c(13),ax)-o@ax)*ax
if (cua-o)@f<0: r=-r; f=-f
add('complexIV','8PW6',['cox1','cox2','cox3','accessory'],view(d4,r,u,f,o),lab(d4,lambda q,e:{11:0,12:1,13:2}.get(e,3)))
# whole supercomplex, complex I at the back left
ch0=ch; ax,hm=level_axis(d,[q for q in ch if E[q] in(3,11,13) or 41<=E[q]<=67],axis(d,['C','M']+c(11)))
if (cen(d,['A','B','K','L'])-cen(d,['C','M']))@ax>0: ax=-ax
r=best_right(d['X'],ax); r,u,f=basis(ax,r)
if (cen(d,c3)-cen(d,c1))@f<0: r=-r; f=-f
add('supercomplex','8PW6',['complexI','complexIII','complexIV'],view(d,r,u,f,hm),lab(d,lambda q,e:1 if q in c3 or e==5 else 2 if 11<=e<=23 else 0),smooth=4.4,tol=1.1)
# complex II
d=load('1ZOY'); ax=axis(d,['C','D']); 
if (cen(d,['A','B'])-cen(d,['C','D']))@ax>0: ax=-ax
r,u,f=basis(ax,best_right(d['X'],ax,lambda r:abs((cen(d,['A'])-cen(d,['B']))@r))); o=cen(d,['C','D']); o=o+(mid(d,['C','D'],ax)-o@ax)*ax
if (cen(d,['A'])-cen(d,['B']))@r>0: r=-r; f=-f
add('complexII','1ZOY',['sdhA','sdhB','sdhC','sdhD'],view(d,r,u,f,o),lab(d,lambda q,e:e-1))
# ATP synthase
d=load('8H9S'); ring=list('MNOPQRST'); C=np.array([cen(d,[q]) for q in ring]); ax=np.linalg.svd(C-C.mean(0))[2][2]; f1=list('DEFGHI')
if (cen(d,f1)-C.mean(0))@ax>0: ax=-ax
o=C.mean(0); o=o+(mid(d,ring,ax)-o@ax)*ax; st=['A','B','C','L']; m=d['ch']!='K'; d5={k:x[m] for k,x in d.items()}
a0=cen(d,['W'])-o; r,u,f=basis(ax,a0)
th=np.radians(-20); r2=np.cos(th)*r+np.sin(th)*f; r,u,f=basis(ax,r2)
def g5(q,e): return {4:0,5:1,6:2,10:2,11:2,9:3,1:5,2:5,3:5,8:5}.get(e,4)
add('atpSynthase','8H9S',['alpha','beta','rotor','cRing','aSubunit','stalk'],view(d5,r,u,f,o),lab(d5,g5))
# the rest
d=load('1HRC'); r,u,f=np.eye(3); add('cytochromeC','1HRC',['body'],view(d,r,u,f,cen(d,['A'])),lab(d,lambda q,e:0))
for n,p in(('antCytosolOpen','1OKC'),('antMatrixOpen','6GCI')):
    d=load(p); d={k:x[d['ch']=='A'] for k,x in d.items()}; ax=axis(d,['A'])
    q=d['sq']; h=d['X'][(q<12)].mean(0); 
    t=lambda: None
    r,u,f=basis(ax,best_right(d['X'],ax)); o=cen(d,['A']); o=o+(mid(d,['A'],ax)-o@ax)*ax
    v=view(d,r,u,f,o); seq=q; n3=(seq.max())//3
    print(n,'N-term side y',v[seq<15][:,1].mean(),'C-term y',v[seq>seq.max()-8][:,1].mean())
    if v[seq<15][:,1].mean()>0: v=v*np.array([-1,-1,1])
    add(n,p,['domain1','domain2','domain3'],v,np.clip((seq-1)//100,0,2))
d=load('3EMN'); ax=axis(d,['A'],3); r,u,f=basis(ax,best_right(d['X'],ax)); o=cen(d,['A']); print('vdac N helix',view(d,r,u,f,o)[d['sq']<22].mean(0)); add('vdac','3EMN',['helix','barrel'],view(d,r,u,f,o),np.where(d['sq']<26,0,1))
d=load('2CRK'); X2=np.c_[199.6-d['X'][:,1],199.6-d['X'][:,0],71-d['X'][:,2]]; X=np.r_[d['X'],X2]; sq=np.r_[d['sq'],d['sq']]
c1_,c2_=d['X'].mean(0),X2.mean(0); R=(c2_-c1_); ax2=np.array([1,-1,0])/2**.5; r,f,u=basis(ax2,R); dd=dict(X=X); o=X.mean(0)
add('creatineKinase','2CRK',['small','large','small2','large2'],np.c_[(X-o)@r,-((X-o)@u),(X-o)@f],np.r_[np.where(d['sq']<113,0,1),np.where(d['sq']<113,2,3)])
d=load('1QK1'); ch=list('ABCDEFGH'); C=np.array([cen(d,[q]) for q in ch]); o=C.mean(0)
w,V=np.linalg.eigh(np.cov((C-o).T)); print('octamer spread',w)
ax=V[:,0] if abs(w[0]-w[1])>abs(w[1]-w[2]) else V[:,2]; r,u,f=basis(np.cross(ax,[.3,.5,.8]),(C[0]-o)-((C[0]-o)@ax)*ax)
f=ax; r=(C[0]-o)-((C[0]-o)@ax)*ax; r/=np.linalg.norm(r); u=np.cross(f,r)
def sq(t):
    a=np.cos(t)*r+np.sin(t)*u; b=np.cross(f,a); return np.ptp((d['X']-o)@a)+np.ptp((d['X']-o)@b)
t=min(np.linspace(0,np.pi/2,46),key=sq); r=np.cos(t)*r+np.sin(t)*u; u=np.cross(f,r); v=view(d,r,u,f,o); add('creatineKinaseOctamer','1QK1',ch,v,lab(d,lambda q,e:ch.index(q)))
for o in OUT.values(): 
    for k in('outline','relief','shade'): o[k]=''.join(o[k])
    o['parts']={k:''.join(p) for k,p in zip(o.pop('keys'),o['parts']) if p}
SRC={'8PW6':'Mouse liver respiratory supercomplex, cryo-EM','1ZOY':'Pig heart complex II, crystal','8H9S':'Human ATP synthase, cryo-EM (inhibitor IF1 removed)','1HRC':'Horse heart cytochrome c, crystal','3EMN':'Mouse VDAC1, crystal','1OKC':'Bovine heart ADP/ATP carrier, crystal','6GCI':'Fungal ADP/ATP carrier, crystal','2CRK':'Rabbit muscle creatine kinase, crystal','1QK1':'Human ubiquitous mitochondrial creatine kinase, crystal'}
for o in OUT.values(): o['source']=SRC[o['pdb']]
with open(sys.argv[2],'w',encoding='utf8',newline='\n') as h:
    h.write('/**\n * Subunit outlines traced from Protein Data Bank structures by scripts/protein-trace/trace.py. Do not edit by hand.\n * Units are angstroms, y down, membrane midplane at y = 0. `belt` is the width inside the membrane.\n */\nexport const PROTEIN_SHAPES = {\n')
    for n,o in OUT.items(): h.write(f'  {n}: {json.dumps(o,separators=(",",":"))},\n')
    h.write('};\n')
