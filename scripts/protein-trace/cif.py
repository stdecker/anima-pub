"""Minimal mmCIF reader: one model, heavy atoms, first alternate location."""
import gzip,shlex,re,numpy as np
D=''  # folder of <id>.cif.gz files, set by trace.py
def load(id):
    ent={};atoms=[];L=gzip.open(D+id+'.cif.gz','rt',encoding='utf8').read().split('\n')
    i=0
    while i<len(L):
        if L[i].startswith('_atom_site.'):
            cols=[]
            while L[i].startswith('_atom_site.'): cols.append(L[i].strip()[11:]); i+=1
            ix={c:k for k,c in enumerate(cols)}
            while i<len(L) and not L[i].startswith('#'):
                p=L[i].split()
                if len(p)==len(cols) and p[ix['group_PDB']]=='ATOM' and p[ix['type_symbol']]!='H' and p[ix['label_alt_id']] in('.','A') and p[ix.get('pdbx_PDB_model_num',0)] in('1','ATOM'):
                    atoms.append((p[ix['label_asym_id']],int(p[ix['label_entity_id']]),p[ix['label_atom_id']],int(p[ix['label_seq_id']]),float(p[ix['Cartn_x']]),float(p[ix['Cartn_y']]),float(p[ix['Cartn_z']])))
                i+=1
        else: i+=1
    ch=np.array([a[0] for a in atoms]);en=np.array([a[1] for a in atoms]);nm=np.array([a[2] for a in atoms]);sq=np.array([a[3] for a in atoms]);X=np.array([a[4:] for a in atoms])
    return dict(ch=ch,en=en,nm=nm,sq=sq,X=X)
def names(id):
    t=gzip.open(D+id+'.cif.gz','rt',encoding='utf8').read(); m=t.index('_entity.id'); b=t[m:t.index('\n#',m)]
    out={}
    for l in b.split('\n'):
        g=re.match(r"(\d+)\s+(?:polymer)\s+\S+\s+(?:'((?:[^']|'(?!\s))*)'|\"([^\"]*)\")",l)
        if g: out[int(g[1])]=g[2] or g[3]
    return out
