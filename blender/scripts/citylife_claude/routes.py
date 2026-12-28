
# ================= TUYẾN DI CHUYỂN (nguồn duy nhất cho web và kiểm tra va chạm) =================
def arc(cx,cy,r,a0,a1,n):
    return [(cx+math.cos(a0+(a1-a0)*i/n)*r,cy+math.sin(a0+(a1-a0)*i/n)*r) for i in range(n+1)]
def resample(P,step=1.0,closed=True):
    Q=P+P[:1] if closed else P;out=[];acc=0.0
    for a_,b_ in zip(Q,Q[1:]):
        L=math.dist(a_,b_)
        while acc<L:
            t=acc/L if L else 0;out.append((a_[0]+(b_[0]-a_[0])*t,a_[1]+(b_[1]-a_[1])*t));acc+=step
        acc-=L
    return out
def offset_line(C,off):
    """đường song song, off>0 = lệch phải theo hướng đi"""
    out=[]
    for i,p in enumerate(C):
        a_=Vector(C[max(0,i-1)]);b_=Vector(C[min(len(C)-1,i+1)]);t=(b_-a_).normalized()
        out.append((p[0]+t.y*off,p[1]-t.x*off))
    return out
def two_way(C,off_out,off_back=None):
    """vòng kín: đi làn phải, quay đầu, về làn phải chiều ngược lại"""
    off_back=off_out if off_back is None else off_back
    A=offset_line(C,off_out);B=offset_line(C[::-1],off_back)
    def cap(p,q,fwd):
        c=((p[0]+q[0])/2,(p[1]+q[1])/2);r=math.dist(p,q)/2;a0=math.atan2(p[1]-c[1],p[0]-c[0])
        side=math.atan2(fwd[1],fwd[0]);s=1 if math.sin(side-a0)>0 else -1
        return arc(c[0],c[1],r,a0,a0+s*math.pi,8)[1:-1]
    e1=(C[-1][0]-C[-2][0],C[-1][1]-C[-2][1]);e0=(C[0][0]-C[1][0],C[0][1]-C[1][1])
    return A+cap(A[-1],B[0],e1)+B+cap(B[-1],A[0],e0)
ROUTES=[]
def route(rid,kind,pts,z,speed,models,hw,n=None,spacing=None):
    P=resample(pts,1.0);L=len(P)
    n=n or max(1,int(L/spacing))
    ROUTES.append({'id':rid,'kind':kind,'z':z,'speed':speed,'hw':hw,'pts':P,'actors':[models[i%len(models)] for i in range(n)]})
def line(a_,b_,n=40): return [(a_[0]+(b_[0]-a_[0])*i/n,a_[1]+(b_[1]-a_[1])*i/n) for i in range(n+1)]
def poly_(P,n=12):
    out=[]
    for a_,b_ in zip(P,P[1:]): out+=line(a_,b_,n)[:-1]
    return out+[P[-1]]
# ---- xe ----
def blvd():
    cx,cy,r=-56,32,11.4
    y1=cy-math.sqrt(r*r-(-45.2-cx)**2);y2=cy-math.sqrt(r*r-(-52.8-cx)**2)
    a0=math.atan2(y1-cy,-45.2-cx);a1=math.atan2(y2-cy,-52.8-cx)+2*math.pi
    return line((-45.2,-108),(-45.2,y1),60)+arc(cx,cy,r,a0,a1,48)[1:-1]+line((-52.8,y2),(-52.8,-108),60)+arc(-49,-108,3.8,math.pi,2*math.pi,12)[1:-1]
route('blvd','car',blvd(),.08,8.0,['sedan_white','taxi','bus','suv_black','sedan_red','van','sedan_blue','suv_white'],1.25,spacing=24)
CAMPUS_RD=poly_([(-36,31),(-24,31),(2,29),(26,26),(52,18),(66,6),(68,-10),(56,-22),(40,-27),(14,-27),(-20,-27),(-37,-27)])
route('campus','car',two_way(CAMPUS_RD,1.75),.08,6.0,['suv_white','sedan_blue','taxi','sedan_red','van','suv_black'],1.05,spacing=34)
route('west','car',two_way(poly_([(-73,32),(-105,30),(-150,26),(-196,24)]),2.4),.08,9.0,['sedan_red','van','suv_black','taxi'],1.25,spacing=40)
route('nw','car',two_way(poly_([(-68,46),(-88,62),(-118,86),(-160,116),(-196,139)]),2.4),.08,9.0,['taxi','sedan_white','bus','suv_white'],1.25,spacing=42)
route('north','car',two_way(poly_([(-49,53),(-44,66),(-40,100),(-40,150),(-42,192)]),2.0),.08,8.0,['van','sedan_blue','taxi'],1.25,spacing=44)
TOWN_Y=[-1.5,-50,-97]
for k,y in enumerate(TOWN_Y):
    route(f'town{k}','scooter',two_way(line((-156,y),(-66,y),60),1.4),.08,4.5+k*.3,['moto_mint','moto_red','moto_navy','moto_white'],.5,spacing=15)
# ---- người đi bộ ----
CH=['p0','p1','p2','p3','p4','p5','p6']
def walk(rid,C,z,off=.45,spacing=7.0,speed=1.25,closed_ring=None):
    start=(len(ROUTES)*3)%7;models=CH[start:]+CH[:start]
    route(rid,'walk',two_way(C,off),z,speed,models,.3,spacing=spacing)
for k,y in enumerate(TOWN_Y):
    walk(f'pt{k}a',line((-150,y+3.75),(-68,y+3.75),60),.16,.38,11)
    walk(f'pt{k}b',line((-68,y-3.75),(-150,y-3.75),60),.16,.38,13)
walk('pbw',line((-57.4,-106),(-57.4,12),80),.2,.45,9)
walk('pbe',line((-40.6,12),(-40.6,-106),80),.2,.45,9)
walk('prom',line((-33,-31.8),(42,-31.8),60),.22,.55,5.5,1.1)
walk('plaza',line((-27,-5.6),(3,-5.6),40),.12,.45,6,1.0)
walk('beach',poly_([(57,-27),(68,-18.5),(80,-5.5),(91,10.5),(100,28),(110,48),(122,74),(129,96),(131,120)],10),.32,.6,7,1.2)
walk('nrd',line((-30,38.6),(20,36),50),.16,.4,8,1.2)
