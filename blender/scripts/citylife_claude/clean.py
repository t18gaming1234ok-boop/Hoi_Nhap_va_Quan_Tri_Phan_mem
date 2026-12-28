
# ================= DỌN VẬT CẢN & KIỂM TRA VA CHẠM =================
exec(open(os.path.join(OUT,'routes.py'),encoding='utf-8').read())
def ell(cx,cy,rx,ry): return [(cx+math.cos(a_)*rx,cy+math.sin(a_)*ry) for a_ in np.linspace(0,2*PI,73)[:-1]]
route('sea_e','boat',ell(188,30,24,62),-2.26,5.0,['yacht','speed','sail'],2.4,n=3)
route('sea_s','boat',ell(40,-126,82,20),-2.26,5.5,['sail','yacht','taxi_boat','speed'],2.4,n=4)
route('sea_se','boat',ell(112,-62,28,17),-2.26,7.0,['speed','taxi_boat'],2.0,n=2)
SC.view_layers[0].update()
CELL=6.0;GRID={}
for r_ in ROUTES:
    for x,y in r_['pts']: GRID.setdefault((int(x//CELL),int(y//CELL)),[]).append((x,y,r_['z'],r_['hw'],r_['id']))
BB={}
def lbb(me):
    if me.name not in BB:
        co=np.empty(len(me.vertices)*3,np.float32);me.vertices.foreach_get('co',co);co=co.reshape(-1,3);BB[me.name]=(co.min(0),co.max(0))
    return BB[me.name]
def is_web(o):
    p=o
    while p is not None:
        if p.get('web'): return True
        p=p.parent
    return False
def hits(o):
    lo,hi=lbb(o.data);M=o.matrix_world
    C=[M@Vector((x,y,z)) for x in (lo[0],hi[0]) for y in (lo[1],hi[1]) for z in (lo[2],hi[2])]
    x0=min(c.x for c in C);x1=max(c.x for c in C);y0=min(c.y for c in C);y1=max(c.y for c in C);z0=min(c.z for c in C);z1=max(c.z for c in C)
    if (x1-x0)*(y1-y0)>2500: return None
    inv=None
    for i in range(int((x0-3)//CELL),int((x1+3)//CELL)+1):
        for j in range(int((y0-3)//CELL),int((y1+3)//CELL)+1):
            for x,y,z,hw,rid in GRID.get((i,j),()):
                if z1<=z+.33 or z0>=z+1.9 or x<x0-hw or x>x1+hw or y<y0-hw or y>y1+hw: continue
                if inv is None: inv=M.inverted_safe();sc_=M.to_scale()
                q=inv@Vector((x,y,max(z+.34,min(z+1.85,(z0+z1)/2))))
                if all(lo[k]-hw/max(1e-6,abs(sc_[k]))<=q[k]<=hi[k]+hw/max(1e-6,abs(sc_[k])) for k in (0,1)): return rid
    return None
meshes=[o for o in col.objects if o.type=='MESH' and not is_web(o)]
bad_g=set();bad_o=[];kept=[]
for o in meshes:
    rid=hits(o)
    if rid:
        g=o.get('g')
        if g=='keep': kept.append((rid,o.name))
        elif g: bad_g.add(g)
        else: bad_o.append(o)
doomed=set(bad_o)
doomed|={o for o in meshes if o.get('g') in bad_g}
print('CLEAN objects',len(doomed),'groups',len(bad_g),flush=True)
bpy.data.batch_remove(list(doomed))
SC.view_layers[0].update()
left={}
for o in col.objects:
    if o.type=='MESH' and not is_web(o):
        rid=hits(o)
        if rid:
            left[rid]=left.get(rid,0)+1
            if left[rid]<=2: w_=o.matrix_world.translation;print('LEFT',rid,o.get('g'),o.data.name,[round(v,1) for v in w_],[round(v,1) for v in o.dimensions],flush=True)
print('REMAINING_STATIC_COLLISIONS',sum(left.values()),left,flush=True)
# đồ tĩnh từ thư viện: bỏ cái nằm trên tuyến
def near_route(x,y,z,m):
    for i in range(int((x-4)//CELL),int((x+4)//CELL)+1):
        for j in range(int((y-4)//CELL),int((y+4)//CELL)+1):
            for px,py,pz,hw,rid in GRID.get((i,j),()):
                if abs(pz-z)<1.5 and math.hypot(px-x,py-y)<hw+m: return True
    return False
def radius(m): return 1.6 if m.startswith(('sedan','suv','van','taxi','bus')) else .5 if m.startswith('scoot') else .28 if m.startswith('p') else 1.6
keep_props=[p_ for p_ in PROPS if p_['g'] not in bad_g and not near_route(p_['x'],p_['y'],p_['z'],radius(p_['m'])*.8)]
print('PROPS',len(PROPS),'->',len(keep_props),flush=True)
# tuyến với tuyến
minsep={}
for i,a_ in enumerate(ROUTES):
    L=len(a_['pts']);gap=L/len(a_['actors'])
    minsep[a_['id']]=round(gap,1)
    for c_ in ROUTES[i+1:]:
        for x,y in c_['pts'][::2]:
            if any(rid==a_['id'] and math.hypot(px-x,py-y)<hw+c_['hw'] for di in (-1,0,1) for dj in (-1,0,1) for px,py,pz,hw,rid in GRID.get((int(x//CELL)+di,int(y//CELL)+dj),())):
                print('CROSS',a_['id'],c_['id'],round(x,1),round(y,1),flush=True);break
print('GAPS',minsep,flush=True)
def T(x,y,z): return [round(x,2),round(z,2),round(-y,2)]
data={'routes':[{'id':r_['id'],'kind':r_['kind'],'speed':r_['speed'],'pts':[T(x,y,r_['z']) for x,y in r_['pts']],'actors':r_['actors']} for r_ in ROUTES],
      'static':[{'m':p_['m'],'p':T(p_['x'],p_['y'],p_['z']),'r':p_['r'],'s':p_.get('s',1)} for p_ in keep_props]}
os.makedirs(os.path.join(WS,'public','data'),exist_ok=True)
json.dump(data,open(os.path.join(WS,'public','data','city-traffic.json'),'w'),separators=(',',':'))
print('JSON routes',len(data['routes']),'actors',sum(len(r_['actors']) for r_ in data['routes']),'static',len(data['static']),flush=True)
