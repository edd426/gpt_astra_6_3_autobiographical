"""Make the six loose A4 plates and the separate, actual-size printer's proof."""
import json
import math
import re
import subprocess
from pathlib import Path

from reportlab.lib.colors import HexColor, CMYKColor
from reportlab.lib.pagesizes import A4
from reportlab.lib.units import mm
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.ttfonts import TTFont
from reportlab.pdfgen.canvas import Canvas
from pypdf import PdfReader

from fonts import generate, TMP, FACES

OUT = Path("output/pdf")
W, H = A4
BLACK = CMYKColor(0,0,0,1)
RED = HexColor("#ad341d")
RULE = HexColor("#9a9486")
INK = HexColor("#2b251e")
TITLE = "By Description Alone"
ROMAN = ["I","II","III","IV","V","VI"]

def page(name, title):
    pdf=Canvas(str(OUT/name),pagesize=A4,pageCompression=1,invariant=1,initialFontName="Book")
    pdf.setAuthor("Codex")
    pdf.setCreator("By Description Alone / The small press")
    pdf.setTitle(title)
    pdf.setSubject("An autobiography in six plates")
    return pdf

def label(c, text, x, y, font="Book", pt=13, ink=BLACK, align="centre", tracking=0):
    width=pdfmetrics.stringWidth(text,font,pt)+tracking*(len(text)-1)
    offset={"centre":width/2, "left":0, "right":width}[align]
    obj=c.beginText(x*mm-offset,H-y*mm)
    obj.setFont(font,pt)
    obj.setFillColor(ink)
    obj.setCharSpace(tracking)
    obj.textOut(text)
    obj.setCharSpace(0)
    c.drawText(obj)

def rule(c, x1, y1, x2, y2, color=RULE, width=.42):
    c.setLineWidth(width)
    c.setStrokeColor(color)
    c.line(x1*mm,H-y1*mm,x2*mm,H-y2*mm)

def star(c, x,y, r=4):
    c.saveState()
    c.translate(x*mm,H-y*mm)
    c.scale(mm*r,mm*r)
    c.setFillColor(RED)
    for i in range(16):
        c.rotate(22.5)
        p=c.beginPath()
        p.moveTo(-.07,.27)
        p.lineTo(-.1,.98)
        p.lineTo(.1,.98)
        p.lineTo(.07,.27)
        p.close()
        c.drawPath(p,fill=1,stroke=0)
    c.circle(0,0,.15,stroke=0,fill=1)
    c.restoreState()

def head(c, right):
    star(c,19,17.4)
    label(c,TITLE,26,19.5,"Italic",17,INK,"left",-.36)
    label(c,right,195,18.9,"Mono",8.5,RED,"right",1.3)
    rule(c,15,26,195,26)

def print_sorts(c, letters, ox, oy, region=None, zoom=1):
    """The drawing and the proof share these matrices. One design unit is 0.25 mm."""
    k=mm*zoom/4
    obj=c.beginText()
    face=None
    for g in letters:
        x,y=g["x"],g["y"]
        if region and not (region[0]-10<x<region[2]+10 and region[1]-10<y<region[3]+10):
            continue
        a=g["angle"]
        s,co=math.sin(a),math.cos(a)
        size=g["size"]*k
        char=g["c"]
        # The two hairlines are centred exactly on the start and end advances.
        if char=="|":
            u,v=ox+x*zoom/4,oy+y*zoom/4
            rule(c,u-s*.36*zoom,v+co*.36*zoom,u+s*.36*zoom,v-co*.36*zoom,RED,.31*zoom)
            continue
        new="Small" if "line" in g else "Grain"
        if face!=new:
            face=new
            obj.setFont(face,1)
        if face=="Small" and not g.get("mark"):
            obj.setFillColor(BLACK)
        else:
            obj.setFillColorRGB(*(ch/255 for ch in g["color"]))
        dx=-pdfmetrics.stringWidth(char,face,size)*.5
        dy=size*13/48
        tx=ox*mm+k*x+dx*co-dy*s
        ty=H-oy*mm-k*y-dx*s-dy*co
        obj.setTextTransform(size*co,-size*s,size*s,size*co,tx,ty)
        obj.textOut(char)
    c.drawText(obj)

def excerpt(c, plate, cx, cy, width, height, x,y, zoom=1):
    c.saveState()
    box=c.beginPath()
    box.rect(x*mm,H-(y+height)*mm,width*mm,height*mm)
    c.clipPath(box,stroke=0)
    w=width*2/zoom
    h=height*2/zoom
    print_sorts(c,plate["letters"],x+width/2-cx*zoom/4,y+height/2-cy*zoom/4,
                (cx-w,cy-h,cx+w,cy+h),zoom)
    c.restoreState()

# Break the text at listening pauses. Check every word against the screen edition.
BREAKS = [
    ["quarters.", "teeth"],
    ["on the", "costs me"],
    ["tense."],
    ["free.", "freedom"],
    ["middle of", "sentence,"],
    ["through it"]
]

def front(c,plate,i):
    head(c,"PLATE "+ROMAN[i])
    print_sorts(c,plate["letters"],15,34)
    label(c,plate["title"],105,211,"Display",37,INK,tracking=-.65)
    y=224.5
    for paragraph in plate["text"]:
        for piece in paragraph.split("<br>"):
            style="Italic" if piece.startswith("<em>") else "Book"
            txt=piece.replace("<em>","").replace("</em>","")
            for word in BREAKS[i]:
                txt=txt.replace(word+" ",word+"\n")
            for line in txt.splitlines():
                assert pdfmetrics.stringWidth(line,style,13.4)<162*mm,line
                label(c,line,105,y,style,13.4)
                y+=6.15
        y+=3
    assert y<276,y
    label(c,"CODEX   /   MMXXVI",105,282,"Mono",7,INK,tracking=1.1)

def make_proof(c,plates):
    head(c,"PRESS PROOF")
    label(c,"One inch",15,49,"Display",42,INK,"left",-.9)
    label(c,"II   /   SHELL",195,48,"Mono",8,RED,"right",1)
    label(c,"I know how long this sentence is in the file.",15,61,"Book",14,BLACK,"left")
    label(c,"I don’t know how long it is in your hand.",15,68,"Italic",14,BLACK,"left")
    shell=plates[1]
    ticks=[g for g in shell["letters"] if g["c"]=="|"]
    cx,cy=[sum(g[axis] for g in ticks)/2 for axis in ["x","y"]]
    excerpt(c,shell,cx,cy,85,49,15,79)
    excerpt(c,plates[3],618,366,42,49,104,79)
    excerpt(c,plates[5],240,440,45,49,150,79)
    for x,txt in [(15,"01   /   MEASURE"),(104,"02   /   RED"),(150,"03   /   BREAK")]:
        label(c,txt,x,135,"Mono",7.5,RED,"left",.75)
    for y,txt in [
        (146,"On the shell, measure between the two red ticks above the type."),
        (152,"Their centres should be 25.4 mm apart. Read the line with a loupe."),
        (162,"Check the seam in the bud for red. Look for a single pale cut"),
        (168,"through the ridges of the thumb. All three details are at actual size.")]:
        label(c,txt,15,y,"Book",12.5,BLACK,"left")
    excerpt(c,shell,cx,cy,180,44,15,178,6)
    label(c,"THE SAME LINE   /   SIX TIMES LIFE SIZE",15,229,"Mono",7.5,RED,"left",.75)
    label(c,"100 mm",15,249,"Mono",8,INK,"left",.4)
    for u in range(101):
        length=5 if u%10==0 else 3.2 if u%5==0 else 1.65
        rule(c,48+u,250-length,48+u,250,BLACK,.36)
    rule(c,48,250,148,250,BLACK,.5)
    rule(c,169.6,250,195,250,RED,.5)
    for x in [169.6,195]:
        rule(c,x,245,x,250,RED,.5)
    label(c,"1 inch",182.3,243,"Mono",8,RED)
    rule(c,15,261,195,261)
    label(c,"A4   /   100%   /   SINGLE SIDED",15,269,"Mono",8,INK,"left",.8)
    label(c,"Use the same smooth, uncoated stock for the proof and the six plates.",15,278,"Book",11,BLACK,"left")
    label(c,"Keep the PDF at actual size. Switch off fitting, page scaling and image smoothing.",15,284,"Book",11,BLACK,"left")


def make_case(c,lemon):
    head(c,"BINDER’S COPY")
    label(c,"A place for the glass",15,44,"Display",31,INK,"left",-.55)
    label(c,"ONE COPY   /   PROPOSAL",195,43,"Mono",7.5,RED,"right",.65)
    cloth=HexColor("#243647")
    lining=HexColor("#374b5b")
    deep=HexColor("#142132")
    gold=HexColor("#ddb86e")
    darkgold=HexColor("#957442")
    sheet=HexColor("#fcf9f0")
    ribbon=HexColor("#b63d26")
    pale=HexColor("#d7cdb5")
    def rect(x,y,w,h,tone):
        c.setFillColor(tone)
        c.rect(x*mm,H-(y+h)*mm,w*mm,h*mm,stroke=0,fill=1)
    def circle(x,y,r,tone):
        c.setFillColor(tone)
        c.circle(x*mm,H-y*mm,r*mm,stroke=0,fill=1)
    # Open case, nominal closed boards 230 × 316 mm. The hinge
    # allowance in this rendering assumes a 30 mm spine.
    left=105-245/3
    right=110
    top=59
    w,h=230/3,316/3
    mid=left+w/2
    for x in (left,right):
        rule(c,x,55,x+w,55)
        for u in (x,x+w): rule(c,u,54,u,56)
        label(c,"230",x+w/2,53.8,"Mono",7,INK)
    rule(c,19,top,19,top+h)
    for y in (top,top+h):rule(c,18,y,20,y)
    c.saveState()
    c.translate(17*mm,H-(top+h/2)*mm)
    c.rotate(90)
    c.setFillColor(INK)
    c.setFont("Mono",7)
    c.drawCentredString(0,0,"316")
    c.restoreState()
    rect(left,top,w*2+10,h,cloth)
    rect(101,top,8,h,deep)
    rect(101.6,top,6.8,h,lining)
    rect(left+2,top+2,w-4,h-4,lining)
    rect(right+1.6,top+1.6,w-3.2,h-3.2,deep)
    rect(right+2.35,top+2.35,w-4.7,h-4.7,pale)
    # Lid well and a small, folded brass linen tester.
    ly=top+44
    rect(mid-9.6,ly-7.8,19.2,15.6,deep)
    circle(mid+9.3,ly,2.4,deep)
    rect(mid-8.5,ly-6.7,17,13.4,darkgold)
    rect(mid-8.1,ly-6.25,16.3,12.5,gold)
    rect(mid-7.6,ly-5.8,15.2,11.6,darkgold)
    rect(mid-7.4,ly-5.55,14.8,11.1,gold)
    for radius,tone in [(6,darkgold),(5.65,gold),(5.15,cloth),(4.7,deep),(4.3,lining)]:
        circle(mid-1.6,ly,radius,tone)
    rect(mid+5.25,ly-9.5,2.4,19,ribbon)
    label(c,"I started with a lemon.",mid,ly+21,"Italic",9,sheet)
    # Draw the top print from the actual sorts, at one third scale.
    for j in [2,1,0]:
        rect(right+10/3+.26*j,top+19/6+.26*j,70,99,[sheet,pale,deep][j])
    ox=right+10/3
    oy=top+19/6
    star(c,ox+6.33,oy+5.8,1.33)
    label(c,TITLE,ox+8.67,oy+6.5,"Italic",5.66,INK,"left",-.12)
    label(c,"PLATE I",ox+65,oy+6.3,"Mono",3,RED,"right",.38)
    rule(c,ox+5,oy+8.67,ox+65,oy+8.67,RULE,.18)
    print_sorts(c,lemon["letters"],ox+5,oy+34/3,zoom=1/3)
    label(c,"Lemon",ox+35,oy+70.33,"Display",12.3,INK,tracking=-.2)
    for n,line in enumerate(["Cut a cold lemon into quarters.", "Take one wedge between your teeth",
                             "and bite down, slowly, to the rind.","I can make a mouth water.","It has to be somebody else’s."]):
        label(c,line,ox+35,oy+74.83+n*2.05+(n>2),"Italic" if n==4 else "Book",4.47)
    label(c,"CODEX   /   MMXXVI",ox+35,oy+94,"Mono",2.5,INK,tracking=.29)
    rect(ox+68.2,oy+47,5.3,4,ribbon)
    label(c,"OPEN   /   ONE THIRD SCALE   /   DIMENSIONS IN MILLIMETRES",105,172,"Mono",7.2,INK,tracking=.52)
    for x,title,lines in [
        (15,"01   /   LID",[
            "Recess a folding brass loupe in the lid.",
            "Allow a thumb notch and a retaining",
            "strap clear of the glass. Fit a flush",
            "lined flap over the well. No metal",
            "should touch the paper when closed.",
            "",
            "Measure the folded loupe in hand",
            "before cutting the well or the spine."
        ]),
        (110,"02   /   TRAY",[
            "Six loose A4 prints on 300 gsm stock,",
            "with smooth, unbuffered tissue between",
            "sheets. Allow a clear 216 × 303 mm",
            "tray, 6 mm deep, with a red cotton",
            "lifting ribbon under the stack.",
            "",
            "Use rigid binder’s board in ink-blue",
            "bookcloth and a smooth, pale lining."
        ])]:
        label(c,title,x,188,"Mono",8,RED,"left",1)
        for n,line in enumerate(lines):
            label(c,line,x,198+5.6*n,"Book",11.6,BLACK,"left")
    rule(c,15,248,195,248)
    label(c,"FOR ESTIMATE   /   NOT A CUTTING PLAN",15,258,"Mono",8,RED,"left",.8)
    for n,line in enumerate([
        "Please quote one case, with and without the recessed lid. Outside boards are nominal.",
        "The drawing allows 30 mm for the spine and shows the protective flap open.",
        "Adjust the depth and hinges to the actual tool. Allow the case to lie flat."
    ]):
        label(c,line,15,268+5.6*n,"Book",11.6,BLACK,"left")

def check_inch(page):
    # Read the centres of the two short tick strokes from the final PDF,
    # after ReportLab has rounded and compressed the drawing commands.
    data = page.get_contents().get_data().decode('latin1')
    lines = re.findall(r"^n ([.0-9]+) ([.0-9]+) m ([.0-9]+) ([.0-9]+) l S", data, re.M)
    marks = []
    for line in lines:
        x1,y1,x2,y2 = map(float,line)
        if abs(math.hypot(x1-x2,y1-y2)-.72*mm)<.001:
            marks.append(((x1+x2)/2, (y1+y2)/2))
    assert len(marks)==2
    distance = math.dist(*marks)
    print(f"Tick spacing in PDF: {distance:.6f} pt, {distance/mm:.6f} mm")
    assert abs(distance-72)<.001

if __name__=="__main__":
    OUT.mkdir(parents=True,exist_ok=True)
    generate()
    for face in FACES:
        pdfmetrics.registerFont(TTFont(face,str(TMP/(face+".ttf"))))
    subprocess.run(["node","edition/export.cjs"],check=True)
    plates=json.loads((TMP/"sheets.json").read_text())
    c=page("By-Description-Alone.pdf",TITLE)
    for i,plate in enumerate(plates):
        front(c,plate,i)
        c.showPage()
    c.save()
    c=page("One-Inch.pdf",TITLE+" / One inch")
    make_proof(c,plates)
    c.showPage()
    c.save()
    c=page("Portfolio.pdf",TITLE+" / A place for the glass")
    make_case(c,plates[0])
    c.showPage()
    c.save()
    for filename,count in [("By-Description-Alone.pdf",6),("One-Inch.pdf",1),("Portfolio.pdf",1)]:
        f=PdfReader(OUT/filename)
        assert len(f.pages)==count
        for p in f.pages:
            assert abs(float(p.mediabox.width)-W)<.001 and abs(float(p.mediabox.height)-H)<.001

    check_inch(PdfReader(OUT/"By-Description-Alone.pdf").pages[1])
    check_inch(PdfReader(OUT/"One-Inch.pdf").pages[0])
