# Between Us design system: colours, lines, moves, shapes and how they go together. Every part is drawn on its own; nothing is taken from a screen.
# Run: python3 build.py (from anywhere). Reads page.html and page.css beside it, writes index.html one folder up.
import math,os
HERE=os.path.dirname(os.path.abspath(__file__)); OUT=os.path.dirname(HERE)+'/'
BG,SF,DS,LS='#0e0c0a','#1a150f','#13100d','#2b261e'
D,B,PT,CR,ST,C,CF='#a48047','#e2c27e','#efd9a6','#f0e8d8','#b5a892','#9aa3ad','#4b5057'   # the open colour is drawn in a cool grey that isn't one of the system's tones
K=2.2                                   # drawings show the parts 2.2 times their size on a phone
wt=dict(d=1.5*K,b=1.75*K,c=1.15*K,f=.75*K); col=dict(d=D,b=B,c=C,f=D)
ln=lambda k,d,**x:f'<path d="{d}" fill="none" stroke="{x.get("col",col[k])}" stroke-width="{x.get("w",wt[k]):.2f}" stroke-miterlimit="12"'+(f' opacity="{x["o"]}"' if 'o' in x else '')+'/>'
fl=lambda c,d:f'<path d="{d}" fill="{c}"/>'
over=lambda d,g=SF:ln('b',d,col=g,w=wt['b']+3)+ln('b',d)      # bright gold passes over: a hair of dark on both sides
pic=lambda b,w=200,h=130,bg=SF:f'<svg viewBox="0 0 {w} {h}" style="aspect-ratio:{w}/{h};background:{bg}" aria-hidden="true">{b}</svg>'
poly=lambda P,z=1:'M'+'L'.join(f'{x:.1f} {y:.1f}' for x,y in P)+('Z' if z else '')
def pol(o,r,a): a=math.radians(a-90); return (o[0]+r*math.cos(a),o[1]+r*math.sin(a))
def blade(o,a0,a1,tip,sh,line=PT,lo=DS,li=LS):
    l,t,r=pol(o,sh,a0),pol(o,tip,(a0+a1)/2),pol(o,sh,a1)
    return fl(lo,poly([o,l,t]))+fl(li,poly([o,t,r]))+ln('f',poly([o,t],0))+ln('c',poly([o,l,t,r]),col=line)
# ---- lines
run=ln('d','M0 48H200')+ln('b','M0 61H200')+ln('c','M0 75.5H200')
LINES=[('Bright gold leads','1.75',ln('b','M0 30H200'),'The thickest and the brightest. It shifts softly from lighter to darker, like metal.'),
 ('Dark gold carries','1.5',ln('d','M0 30H200'),'Holds the rest together, from the outside.'),
 ('The open colour runs along','1.15',ln('c','M0 30H200'),'Beside gold, or beside a word in the same colour.'),
 ('Fine gold fills in','0.65 to 0.9',ln('f','M0 30H200'),'Inside a shape, or in a fan.')]
li=''.join(f'<li>{pic(d,200,60)}<h3>{n}</h3><p>{t}</p><code>{w} px</code></li>' for n,w,d,t in LINES)
SETS=[('One',ln('b','M0 45H200'),'Enough for most things.'),('Two',ln('d','M0 39H200')+ln('b','M0 52H200'),'Two golds, when something needs an edge.'),('Three',ln('d','M0 32H200')+ln('b','M0 45H200')+ln('c','M0 59.5H200'),'With the open colour, for what matters most.')]
se=''.join(f'<li>{pic(d,200,90)}<h3>{n}</h3><p>{t}</p></li>' for n,d,t in SETS)
# ---- moves
hw,dp=80,36; sR=(hw**2+dp**2)/(2*dp); sweep=f'M0 44H{100-hw}A{sR:.1f} {sR:.1f} 0 0 1 100 {44+dp}A{sR:.1f} {sR:.1f} 0 0 1 {100+hw} 44H200'
swap=ln('d','M0 40H13L41 53H159L187 40H200')+ln('c','M0 67.5H71L100 42L129 67.5H200')+over('M0 53H41L100 80.7L159 53H200')+fl(PT,'M100 51L105 61L100 71L95 61Z')
meet=fl(DS,'M30 95L100 56.4V95Z')+fl(LS,'M170 95L100 56.4V95Z')+ln('f','M100 58V95')+ln('b','M0 95H30L100 56.4L170 95H200')
o=(100,112); g=''.join(ln('f',poly([(100+k*x,22),(100+k*x*.42,22+90*.58)],0)) for k in(-1,1) for x in(44,82))
def side(k,a0,a1,tip,s0,s1):
    l,t,r=pol(o,s0,k*a0),pol(o,tip,k*(a0+a1)/2),pol(o,s1,k*a1); return fl(DS,poly([o,l,t]))+fl(CF,poly([o,t,r]))+ln('f',poly([o,t],0))+ln('c',poly([o,l,t,r],0))
gather=ln('d','M0 22H200')+g+''.join(side(k,49,29,60,50,54)+side(k,29,9.5,70,62,66) for k in(-1,1))+blade(o,-9.5,9.5,83,71)
MV=[('Run',run,'Lines go side by side, 6 px apart, always in the same order.'),
 ('Sweep',ln('b',sweep),'The line leaves level and falls in a hollow curve to a point. Smooth at the start, sharp at the end.'),
 ('Scoop',ln('d','M34 130V20H200')+ln('b','M47 130V79A46 46 0 0 0 93 33H200'),'A quarter circle bites a corner out of the line. Sharp at both ends, and it leaves room for a shape.'),
 ('Swap',swap,'Lines cross on a slant and trade places. What they enclose becomes a shape.'),
 ('Meet',meet,'Two slants end in one point. Between them comes a fold: one half dark, one half lighter.'),
 ('Gather',gather,'Points and fine lines open from one spot. The loudest move.')]
mv=''.join(f'<li>{pic(d)}<h3>{n}</h3><p>{t}</p></li>' for n,d,t in MV)
# ---- shapes, each in the forms it comes in
dia=lambda x,y,w,h:f'M{x} {y-h}L{x+w} {y}L{x} {y+h}L{x-w} {y}Z'
half=lambda x,y,w,h,a,b:fl(a,f'M{x} {y-h}L{x-w} {y}L{x} {y+h}Z')+fl(b,f'M{x} {y-h}L{x+w} {y}L{x} {y+h}Z')
SH=[('Diamond','As wide as it is high. The logo is made of two.',ln('b',dia(60,65,32,32),w=3)+half(140,65,26,26,'#e8c97a','#b08a4c')),
 ('Slim diamond','Twice as high as it is wide. For marking and counting.',ln('b',dia(44,65,17,34),w=2.6,col=D)+fl(C,dia(100,65,13,26))+ln('b',dia(156,65,19,38),w=2.8)+fl(PT,dia(156,65,8,16))),
 ('Blade','A diamond with its shoulders pushed up, folded down the middle.',blade((60,108),-17,17,88,64)+blade((140,108),-17,17,88,64,C,DS,CF)),
 ('Slant','The end of a line, cut off like the side of a diamond.',fl(B,'M20 42H180V49H37Z')+fl(D,'M60 78H180V85H77Z'))]
sh=''.join(f'<li>{pic(d)}<h3>{n}</h3><p>{t}</p></li>' for n,t,d in SH)
ang=lambda a:pic(ln('f','M30 104H190')+ln('b',poly([(60,104),(60+min(110,82/math.tan(math.radians(a)))*1,104-min(110,82/math.tan(math.radians(a)))*math.tan(math.radians(a)))],0)))
AN=[('Steep, 65°',65,'Along a standing line.'),('Square, 45°',45,'In a corner, and in the logo.'),('Shallow, 25°',25,'Along a lying line, and for line ends.')]
an=''.join(f'<li>{ang(a)}<h3>{n}</h3><p>{t}</p></li>' for n,a,t in AN)
# ---- together
TG=[('Order',ln('d','M30 130V22H200')+ln('b','M43 130V35H200')+ln('c','M57.5 130V49.5H200'),'From outside to inside: dark gold, bright gold, open colour.'),
 ('Crossing',ln('d','M20 110L180 30')+over('M20 30L180 110'),'Bright gold passes over. A hair of dark stays free on both sides, and every line keeps its own colour.'),
 ('Ending',fl(B,'M0 27.5H150L182 29.4L150 31.3H0Z')+fl(D,'M0 62H165L182 66H0Z')+ln('d','M0 97H182')+ln('d','M0 109H128L154 97'),'A line runs out to a point, is cut on a slant, or joins another line.'),
 ('Mirror',ln('b',sweep.split('A')[0]+f'A{sR:.1f} {sR:.1f} 0 0 1 100 {44+dp}')+ln('b',f'M100 {44+dp}A{sR:.1f} {sR:.1f} 0 0 1 {100+hw} 44H200',o=.35)+'<path d="M100 14V122" stroke="#a48047" stroke-width="1.4" stroke-dasharray="4 5"/>','Left and right are the same. Top and bottom may differ.')]
tg=''.join(f'<li>{pic(d)}<h3>{n}</h3><p>{t}</p></li>' for n,d,t in TG)
# ---- the ornament on its own: gathered in the middle, three lines running out. r: how far the bright line reaches; the middle never stretches
def crown(r):
    dk,cl=r*.897,r*.67; mir=lambda s:s+f'<g transform="scale(-1 1)">{s}</g>'
    L=lambda d,c,w:f'<path d="{d}" fill="none" stroke="{c}" stroke-width="{w}" stroke-miterlimit="12"/>'
    side=(L('M14 6.6H%.1f'%(cl-9),C,1.25)+fl(C,'M%.1f 5.98H%.1fL%.1f 7.22H%.1fZ'%(cl-9.1,cl-9,cl,cl-9.1))
      +fl(DS,'M70 -5.9H16.98L0 5V25A110.5 110.5 0 0 1 70 0H59.3Z')+L('M61.63 .32L0 5M44.39 -5.9L0 5M25.37 -5.9L0 5M58.3 .55L70 -5.9',D,.9)
      +L('M0 5L16.98 -5.9H%.1f'%(dk-9),D,1.5)+fl(D,'M%.1f -6.65H%.1fL%.1f -5.15H%.1fZ'%(dk-9.1,dk,dk-9,dk-9.1))
      +fl(DS,'M0 23.4L13.89 11.33L13.6 6.6Z')+fl(CF,'M0 23.4L13.6 6.6L9.79 5.73Z')+fl(DS,'M0 23.4L11.25 3.11L8.57 -1.15Z')+fl(CF,'M0 23.4L8.57 -1.15L4.06 -.86Z')
      +L('M0 23.4L13.6 6.6M0 23.4L8.57 -1.15',D,.65)+L('M0 23.4L13.89 11.33L13.6 6.6L9.79 5.73M11.25 3.11L8.57 -1.15L4.06 -.86',C,1.15)+L('M0 23.4L11.25 3.11',B,1.15)
      +L('M0 25A110.5 110.5 0 0 1 70 0H%.1f'%(r-13),B,1.75)+fl(B,'M%.1f -.875H%.1fL%.1f 0L%.1f .875H%.1fZ'%(r-13.1,r-12,r,r-12,r-13.1)))
    mid=(fl(DS,'M0 23.4L-4.36 -2.64L0 -6.8Z')+fl(LS,'M0 23.4V-6.8L4.36 -2.64Z')+L('M0 23.4V-6.8',D,.65)+L('M0 23.4L-4.36 -2.64L0 -6.8L4.36 -2.64L0 23.4',PT,1.15)
      +fl(LS,'M0 9.4L4.4 15L0 23.4Z')+fl(DS,'M0 9.4L-4.4 15L0 23.4Z')+L('M0 23.4L4.4 15L0 9.4L-4.4 15L0 23.4',PT,1.15))
    return mir(side)+mid
al=''.join(f'<li class="{c}">{pic(f'<g transform="translate({w/2} 41)">{crown(r)}</g>',w,100)}<h3>{n}</h3><p>{t}</p></li>' for c,w,r,n,t in
 [('',390,167.25,'Narrow','The bright line reaches furthest, the dark one nine tenths of that, the open colour two thirds.'),
  ('wide',844,376,'Wide','Only the lines get longer. The middle keeps its size.')])
# ---- signs
arr=lambda x,y,s,c,o=1:f'<path transform="translate({x} {y}) scale({s})" d="M-3.42 -7H-.92L3.42 0L-.92 7H-3.42L.92 0Z" fill="{c}" opacity="{o}"/>'
rest=lambda a,o:arr(38,65,-2.2,C,a)+arr(162,65,2.2,C,a)+f'<g opacity="{o}">'+ln('b',dia(100,65,9,18),w=2.6,col=D)+'</g>'
SG=[('Arrow',arr(62,65,-3.4,C)+arr(138,65,3.4,C),'For going somewhere. Beside a word it takes the colour of the word. On its own it takes the open colour.'),
 ('Awake',rest(1,1),'Right after a touch, every sign is at full strength.'),
 ('At rest',rest(.55,.34),'About three seconds later the gold sinks to a third and the colour to just over half. Everything still works, and a touch wakes it.'),
 ('Known',f'<g opacity=".34">'+ln('b',dia(100,65,9,18),w=2.6,col=D)+'</g>','An arrow that only shows the way leaves for good once someone goes that way without it. The rest keeps its place.')]
sg=''.join(f'<li>{pic(d)}<h3>{n}</h3><p>{t}</p></li>' for n,d,t in SG)
SW=[('Dark',[('Ground',BG,'Behind everything. Nearly black, and warm.'),('Surface',SF,'What lies on the ground, one step lighter.')]),
 ('Gold',[('Dark gold',D,'Carries. Outer lines, icons, fine lines.'),('Bright gold',B,'Leads. What you should see first.')]),
 ('Reading',[('Cream',CR,'What you came to read. Nothing is brighter.'),('Stone',ST,'What explains it.')]),
 ('Spark',[('Light on a point',PT,'Only on the sharpest shapes, and small.'),('Fold, light side',LS,'The half that catches the light.'),('Fold, dark side',DS,'The half that falls away.')])]
sw=''.join(f'<li><h3 class="gr">{g}</h3><ul>'+''.join(f'<li><i style="background:{c}"></i><h3>{n}</h3><p>{t}</p><code>{c}</code></li>' for n,c,t in l)+'</ul></li>' for g,l in SW)
bar=f'<i style="flex:40;background:{D}"></i><i style="flex:27;background:{B}"></i><i style="flex:33;background:{C}"></i>'
# ---- surfaces and choosing: drawn at about their real size, 300 px wide. The quiet tones are mixes of dark gold: a touch (11%) over the surface, a third and two thirds over the ground
EDGE,OFF,DOT='#292116','#39301f','#75623f'
CL=.5512                                 # the shallow slant
wide=lambda b,h=112,bg=BG:f'<svg viewBox="0 0 300 {h}" style="aspect-ratio:300/{h};background:{bg}" aria-hidden="true">{b}</svg>'
st_=lambda d,c,w,x='':f'<path d="{d}" fill="none" stroke="{c}" stroke-width="{w}" stroke-miterlimit="12"{x}/>'
word=lambda x,y,t,c=B,s=13,a='start',sp=.08:f'<text x="{x}" y="{y}" fill="{c}" stroke="{c}" stroke-width="{.02*s if s<16 else .045*s:.2f}" font-family="Federo" font-size="{s}" letter-spacing="{sp}em" text-anchor="{a}">{t}</text>'
info=lambda x,y,t,c=ST,s=13,a='start',sp=.01,w=400:f'<text x="{x}" y="{y}" fill="{c}" font-family="Jost" font-weight="{w}" font-size="{s}" letter-spacing="{sp}em" text-anchor="{a}">{t}</text>'
head=lambda y,t,s=13:info(150+.14*s,y,t,B,s,'middle',.28,500)
def fall(cx,y,hw,dp): r=(hw*hw+dp*dp)/(2*dp); return f'L{cx-hw} {y}A{r:.2f} {r:.2f} 0 0 1 {cx} {y+dp}A{r:.2f} {r:.2f} 0 0 1 {cx+hw} {y}'
dots=lambda x1,x2,y:''.join(f'<circle cx="{x1+3+6*i}" cy="{y}" r=".85" fill="{DOT}"/>' for i in range(int((x2-x1)//6)))
arrow=lambda x,y,c,up=0:f'<path transform="translate({x} {y}){" rotate(180 5.5 2.705)" if up else ""}" d="M0 0V2L5.5 5.41L11 2V0L5.5 3.41Z" fill="{c}"/>'
sq=lambda x,y,q,f,s,w=1.25:f'<path d="M{x-q} {y}L{x} {y-q}L{x+q} {y}L{x} {y+q}Z" fill="{f}" stroke="{s}" stroke-width="{w}"/>'
cut=lambda x1,x2,y,c,w=1.5:fl(c,f'M{x1} {y-w/2}H{x2}L{x2-w*2.4} {y+w/2}H{x1}Z')
tipr=lambda x1,x2,y,w,c=B:fl(c,f'M{x1} {y-w/2}H{x2-12}L{x2} {y}L{x2-12} {y+w/2}H{x1}Z')
pair=lambda x1,x2,y,c=C:tipr(x1,x2,y,1.25)+st_(f'M{x1} {y+3.2}H{x2-26-3.2/CL:.1f}L{x2-26} {y+.9}',c,1.25)
flip=lambda b:f'<g transform="translate(300 0) scale(-1 1)">{b}</g>'
grad=lambda i,a,z,d:f'<linearGradient id="{i}" x1="0" y1="{a}" x2="0" y2="{z}" gradientUnits="userSpaceOnUse">'+''.join(f'<stop offset="{o}" stop-color="{c}"/>' for o,c in d)+'</linearGradient>'
sh_=lambda i,dy:f'<filter id="{i}" x="-10%" y="-40%" width="120%" height="180%"><feDropShadow dx="0" dy="{dy}" stdDeviation="5" flood-color="#000" flood-opacity=".75"/></filter>'
beside=lambda x1,x2,y:st_(f'M{x1} {y}H{x2}',B,1)+st_(f'M{x1} {y+3.2}H{x2-14.2-3.2/CL:.1f}L{x2-14.2} {y}',B,.8)
SF_=[('Island',wide(f'<defs>{grad("i1",0,74,[(0,SF),(1,EDGE)])}{sh_("s1",4)}</defs><path d="M0 -20H300V74H0Z" fill="url(#i1)" filter="url(#s1)"/>'),'A part of the surface that lies on the ground, from side to side, without a frame. It gets a touch lighter towards the edge that lies on top, and drops a soft shadow there.','Edge: a touch of dark gold, '+EDGE),
 ('Beginning',wide(f'<defs>{grad("i2",0,52,[(0,SF),(1,EDGE)])}{sh_("s2",4)}</defs><path d="M0 -20V44{fall(150,44,35,12.5)}L300 44V-20Z" fill="url(#i2)" filter="url(#s2)"/>'+st_(f'M41 44{fall(150,44,35,12.5)}L259 44',B,1.25)+fl(B,'M29 44L41 43.4V44.6ZM271 44L259 43.4V44.6Z')+head(82,'HEADING')),'Where a new part begins, its edge makes a small sweep that points at the heading. The heading stands alone on its line, in the middle.','70 wide, 12.5 deep'),
 ('Top of a sheet',wide(fl(SF,'M0 20H300V120H0Z')+st_('M0 20.75H300',D,1.5)+st_(f'M0 26.75{fall(150,26.75,70,25)}L300 26.75',B,1.75)+fl(C,'M130 29H170L165.2 31H134.8Z')+head(84,'TITLE',16)),'What slides up over a screen begins with the two golds. The bright one sweeps down to the title. In the hollow lies a short handle in the open colour.','140 wide, 25 deep; handle 40 by 2'),
 ('Title',wide(head(62,'TITLE',16)+beside(202,252,56)+flip(beside(202,252,56)),112,SF),'The same two lines on both sides, joined at the far end, so they lead the eye to the word.','1 and 0.8 px, 3.2 apart'),
 ('Beside each other',wide(f'<defs><linearGradient id="i3" x1="60" y1="0" x2="130" y2="0" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="{SF}"/><stop offset="1" stop-color="{EDGE}"/></linearGradient>{sh_("s3",0)}</defs><path d="M-20 -20H130V21A55.25 55.25 0 0 0 142.5 56A55.25 55.25 0 0 0 130 91V132H-20Z" fill="url(#i3)" filter="url(#s3)"/>'+st_('M130 0V21A55.25 55.25 0 0 0 142.5 56A55.25 55.25 0 0 0 130 91V112',B,1.25)+word(24,56,'NAME',C)+info(24,74,'Picked',CR)+word(166,60,'PRESS',B,16,sp=.06)),'On a wide screen a list lies on an island at the left, and what belongs to the picked one is on the right. The same small sweep, turned on its side, stands level with what is picked and moves along with it.','70 high, 12.5 deep'),
 ('Sides of a sheet',wide(fl(SF,'M30 24H270V120H30Z')+st_('M30.75 120V24.75H269.25V120',D,1.5)+st_(f'M31.5 30.75{fall(150,30.75,70,25)}L268.5 30.75',B,1.75)+fl(C,'M130 33H170L165.2 35H134.8Z')),'Where the screen is wider than the sheet, the outer dark gold line runs down both sides. The bright one stays at the top.','1.5 px')]
sf_=''.join(f'<li>{d}<h3>{n}</h3><p>{t}</p><code>{k}</code></li>' for n,d,t,k in SF_)
L,R=24,276
def stops(cx,y,v,sp=15):
    o=''
    for a in range(-4,5):
        x=cx+a*sp; on=a==v; lit=(v>0 and 0<a<v) or (v<0 and v<a<0)
        o+=sq(x,y,4 if on else 3.6,B if on else 'none',B,1) if a==0 else f'<circle cx="{x}" cy="{y}" r="{4 if on else 2}" fill="{B}" opacity="{1 if on else .85 if lit else .35}"/>'
        if on and a: o+=st_(f'M{x-9} {y+11}H{x+9}',B,1.5)
    return o
row=lambda b:wide(b,112,SF)
CH=[('Dots lead',row(word(L,64,'NAME',C)+dots(76,240,60)+info(R,64,'12',CR,13,'end',.04)),'A name on the left, dots, and what belongs to it on the right: a number, a diamond or a choice.','Dots 6 px apart, dark gold at two thirds'),
 ('On and off',row(word(L,38,'ON',C)+cut(L,R,50,C)+word(L,86,'OFF',ST)+st_(f'M{L} 98H{R}',OFF,1)),'On: the name takes its colour, with a line under it, cut on a slant. Off: the name is stone and the line falls back.','1.5 px on; 1 px off, dark gold at a third'),
 ('How much',row(word(L,56,'NAME',C)+dots(76,226,52)+info(R,56,'3 / 4',CR,13,'end',.04)+st_('M213 74H276',OFF,1)+st_('M24 74H204',C,1.5)+sq(208.2,74,4.2,'none',C,1.5)),'The line is as long as the share that is in. An open diamond stands where it stops.','Diamond 8.4 across'),
 ('In or out',row(word(L,46,'IN',B)+dots(54,258,42)+sq(270,41.5,5,B,B)+word(L,88,'OUT',ST)+dots(64,258,84)+sq(270,83.5,5,'none',D)),'For something that is there or not, with nothing to count. A solid diamond is in, an open one is out.','10 across'),
 ('Picked',row(word(L,60,'NAME',C)+dots(76,240,56)+info(R,60,'12',CR,13,'end',.04)+pair(L,R,70)),'The one you chose from a list. Bright gold runs out to a point, and the open colour joins it from below.','1.25 px each, 3.2 apart'),
 ('A choice',row(info(L,64,'Name','#e6dccb',16)+dots(80,186,60)+word(196,64,'ONE',B)+st_('M196 70H225',B,1.5)+word(R+1,64,'TWO',ST,13,'end')),'Every option is in view, and you press the one you want. The current one is bright gold, with a line under it.','24 px between options'),
 ('Stops',row(word(L+4,46,'LEFT',ST)+stops(150,42,0)+word(R-2,46,'RIGHT',ST,13,'end')+word(L+4,90,'LEFT',ST)+stops(150,86,2)+word(R-2,90,'RIGHT',B,13,'end')),'For something between two ends. The stop you pick grows, and the ones back to the middle light up, together with the word on that side.','Nine stops, 15 px apart; 0.2 s'),
 ('Opens',row(word(L,46,'CLOSED',ST)+dots(92,250,42)+arrow(265,38.5,D)+word(L,88,'OPEN',C)+dots(76,250,84)+arrow(265,80.5,B,1)),'An arrow that points down opens something in its place. It points up while that is open.','11 by 5.4'),
 ('The way on',row(''.join([tipr(208,284,58,1.6)+st_(f'M208 63.8H{284-26-5.8/CL:.1f}L{284-26} 58.4',C,1.25)]*1)+flip(tipr(208,284,58,1.6)+st_(f'M208 63.8H{284-26-5.8/CL:.1f}L{284-26} 58.4',C,1.25))+word(150.5,64,'PRESS',B,16,'middle',.06)),'The one word that takes you further, in the middle. It wears the same two lines as what you picked. When there is nothing to go on with, the word turns grey.','Word 16; lines 1.6 and 1.25')]
ch=''.join(f'<li>{d}<h3>{n}</h3><p>{t}</p><code>{k}</code></li>' for n,d,t,k in CH)
# ---- fonts: one table, grouped by font. Samples are real text at the size they have on a phone, the same word where two sizes share a job; page.css holds the letters
Q='What would you tell someone if they asked the right question, but never bring up yourself?'
FT=[('Question','Bodoni Moda italic','Only the question on a card.',[('fq',Q,'Question','On the card','24','0','550')]),
 ('Press','Federo, capitals','You can press it.',[('fp','Strangers','Press','Stands on its own','16','.06','outline .045'),('fp sm','Strangers','Press, small','In a list, or one of a few choices','13','.08','outline .02')]),
 ('Information','Jost','It tells you something, and pressing does nothing.',[('fl','Chapters','Label','Title of a screen, category on a card','16','.28','500'),('fl sm','Chapters','Label, small','Heading of a part','13','.28','500'),
  ('fn','Shuffle','Name','What a setting is called','16','.01','400'),('fs','No history required.','Sentence','Under a word that stands on its own','14.5','.01','400'),('fs sm','No history required.','Sentence, small','In a list','13','.01','400'),('fs sm nr','264','Number','In a list','13','.04','400')])]
ft=''.join(f'<tbody><tr class="fg"><th colspan="5" scope="rowgroup"><b>{g}</b> <span>{j}</span> <code>{f}</code></th></tr>'+''.join(f'<tr><td class="x"><span class="{c}">{x}</span></td><td class="u"><b>{n}</b><span>{u}</span></td><td>{z}</td><td>{sp}</td><td>{w}</td></tr>' for c,x,n,u,z,sp,w in r)+'</tbody>' for g,f,j,r in FT)
# ---- pressing and keeping
star=lambda x,y,on,k=1:f'<path transform="translate({x-12*k} {y-12*k}) scale({k})" d="M12 2.2L14.38 9.32L21.89 9.39L15.85 13.85L18.11 21.01L12 16.65L5.89 21.01L8.15 13.85L2.11 9.39L9.62 9.32Z" fill="{B if on else 'none'}" stroke="{B if on else D}" stroke-width="{1.25/k:.2f}" stroke-miterlimit="12"/>'
onward=lambda x,y:fl(B,f'M{x} {y-5.5}H{x+2}L{x+5.41} {y}L{x+2} {y+5.5}H{x}L{x+3.41} {y}Z')
one=lambda x,y,on:fl(CR,dia(x,y,5,10)) if on else st_(dia(x,y,5,10),ST,1)
def card_(x,y,on=1): return f'<rect x="{x-10}" y="{y-14}" width="20" height="28" fill="{SF if on else "none"}" stroke="{D}" stroke-width="1"/>'+(f'<rect x="{x-7.5}" y="{y-11.5}" width="15" height="23" fill="none" stroke="{B}" stroke-width="1.25"/>' if on else '')
way_=lambda x1,x2,y:st_(f'M{x1} {y}H{x2-2}',B,1)+f'<path transform="translate({x2} {y})" d="M-5 -4.4H-3.2L0 0L-3.2 4.4H-5L-1.8 0Z" fill="{B}"/>'
MN_=[('Goes on',row(word(L,54,'NAME',B)+dots(76,240,50)+info(258,54,'12',CR,13,'end',.04)+onward(270.6,50)+info(L,72,'What is behind it.')),'An arrow that points right leads to the next sheet. The number says how much is waiting there.','5.4 by 11'),
 ('Done here',row(word(L,54,'NAME',B)+info(L,72,'What it does.')),'A gold name without an arrow does its work right away, and you stay where you are. When there is nothing to do, the name is stone.','One short sentence, 13 px'),
 ('Has been done',row(word(L,46,'DO IT',B,16,'start',.06)+sq(94,41,5,'none',D)+info(L,90,'Done',CR,16)+sq(76,85,5,B,B)),'The word turns from gold to cream and the diamond fills. From then on it only tells you, and there is nothing left to press.','Word 16; diamond 10 across'),
 ('Keep',row(star(112,56,0,1.6)+star(188,56,1,1.6)),'An open star in dark gold is there to press. Solid and bright gold means it is kept. It is the same star everywhere.','20 across in a list'),
 ('An entry',row(info(L,40,'LABEL',C,13,'start',.28,500)+star(266,36,0,20/24)+f'<path d="M{L} 58H230M{L} 76H168" stroke="{CR}" stroke-width="1.5" opacity=".55"/>'+st_(f'M{L} 100H{R}',OFF,1)),'For a list you read. A small label in its own colour, softened with stone, the text below it, a sign at the end of the label. A thin line closes it.','A question in a list is 16 px; label two thirds colour, one third stone'),
 ('Close and back',row(st_('M120 49.4L107.2 62.2M107.2 49.4L120 62.2',B,1.5)+st_('M189 49.5L183 56L189 62.5',B,1.5)),'The cross goes back to the screen underneath. The hook goes back one step. They stand level with the title, the hook on the left and the cross on the right.','1.5 px, 14 high'),
 ('People and cards',row(''.join([one(48,56,1),way_(62,96,56),card_(116,56),way_(136,170,56),one(186,56,0),card_(226,56,0),card_(256,56,0)])),'For showing how something is played. A slim diamond is a person: solid is their turn, open is waiting. A card has two edges when it counts, and one when it does not.','Person 10 by 20; card 20 by 28')]
mn=''.join(f'<li>{d}<h3>{n}</h3><p>{t}</p><code>{k}</code></li>' for n,d,t,k in MN_)
h=open(HERE+'/page.html').read()
for k,v in dict(CSS=open(HERE+'/page.css').read(),SW=sw,BAR=bar,LI=li,SE=se,MV=mv,SH=sh,AN=an,TG=tg,AL=al,SG=sg,SF=sf_,FT=ft,CH=ch,MN=mn).items(): h=h.replace('{{'+k+'}}',v)
open(OUT+'index.html','w').write(h)
