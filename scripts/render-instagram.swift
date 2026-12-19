import AppKit
import CoreGraphics
import CoreText

// Native 9:16 2160×3840 video frames. Pipe to FFmpeg; no third-party graphics.
let width=2160, height=3840, fps=24, duration=20
let root=CommandLine.arguments.count>1 ? CommandLine.arguments[1] : "."
let melior=NSImage(contentsOfFile:root+"/public/melior-logo-luminous.svg")
let noctra=NSImage(contentsOfFile:root+"/public/noctra-navbar-dark.svg")
let cs=CGColorSpace(name:CGColorSpace.sRGB)!
let ctx=CGContext(data:nil,width:width,height:height,bitsPerComponent:8,bytesPerRow:width*4,space:cs,bitmapInfo:CGImageAlphaInfo.noneSkipLast.rawValue)!
let out=FileHandle.standardOutput
func color(_ hex:UInt32,_ a:CGFloat=1)->CGColor { CGColor(srgbRed:CGFloat((hex>>16)&255)/255,green:CGFloat((hex>>8)&255)/255,blue:CGFloat(hex&255)/255,alpha:a) }
let ink:UInt32=0x193642, teal:UInt32=0x106e65
func y(_ top:CGFloat)->CGFloat { 1920-top }
func box(_ x:CGFloat,_ t:CGFloat,_ w:CGFloat,_ h:CGFloat,_ r:CGFloat,_ hex:UInt32,_ opacity:CGFloat=1){
 ctx.setFillColor(color(hex,opacity));ctx.addPath(CGPath(roundedRect:CGRect(x:x,y:y(t+h),width:w,height:h),cornerWidth:r,cornerHeight:r,transform:nil));ctx.fillPath()
}
func text(_ value:String,_ x:CGFloat,_ baseline:CGFloat,_ size:CGFloat,_ hex:UInt32=ink,_ face:String="Georgia"){
 let attr=NSAttributedString(string:value,attributes:[.font:NSFont(name:face,size:size) ?? NSFont.systemFont(ofSize:size),.foregroundColor:NSColor(cgColor:color(hex))!])
 ctx.textMatrix = .identity;ctx.textPosition=CGPoint(x:x,y:y(baseline));CTLineDraw(CTLineCreateWithAttributedString(attr),ctx)
}
func line(_ points:[CGPoint],_ stroke:UInt32,_ weight:CGFloat=3){
 guard let first=points.first else{return};ctx.beginPath();ctx.move(to:CGPoint(x:first.x,y:y(first.y)));for p in points.dropFirst(){ctx.addLine(to:CGPoint(x:p.x,y:y(p.y)))};ctx.setStrokeColor(color(stroke));ctx.setLineWidth(weight);ctx.setLineCap(.round);ctx.setLineJoin(.round);ctx.strokePath()
}
func glow(_ x:CGFloat,_ top:CGFloat,_ r:CGFloat,_ hex:UInt32){
 let g=CGGradient(colorsSpace:cs,colors:[color(hex,0.8),color(hex,0)] as CFArray,locations:[0,1])!
 ctx.drawRadialGradient(g,startCenter:CGPoint(x:x,y:y(top)),startRadius:0,endCenter:CGPoint(x:x,y:y(top)),endRadius:r,options:[.drawsAfterEndLocation])
}
func image(_ image:NSImage?,_ x:CGFloat,_ top:CGFloat,_ w:CGFloat,_ h:CGFloat){
 guard let image=image else{return}
 NSGraphicsContext.saveGraphicsState();NSGraphicsContext.current=NSGraphicsContext(cgContext:ctx,flipped:false)
 image.draw(in:CGRect(x:x,y:y(top+h),width:w,height:h),from:.zero,operation:.sourceOver,fraction:1,respectFlipped:false,hints:nil)
 NSGraphicsContext.restoreGraphicsState()
}
func ease(_ a:CGFloat)->CGFloat { let v=max(0,min(1,a));return v*v*(3-2*v) }
func chart(_ p:CGFloat,_ t:CGFloat){
 box(90,t,900,485,32,0xffffff,0.82)
 text("Tu progreso",126,t+70,44)
 for i in 0..<4 {let yy=t+140+CGFloat(i)*84;line([CGPoint(x:135,y:yy),CGPoint(x:945,y:yy)],0xd2e2e0,1)}
 let sets:[[CGFloat]]=[[40,90,65,140,125,220,181,270],[15,55,43,115,90,170,155,240],[190,140,185,90,125,80,100,35]]
 let colors:[UInt32]=[0x17877c,0x427fa8,0xc28073]
 for (j,values) in sets.enumerated(){let count=CGFloat(values.count-1)*p;var points=[CGPoint]();for (i,v) in values.enumerated(){if CGFloat(i)<=count{points.append(CGPoint(x:145+CGFloat(i)*110,y:t+390-v))}else{if i>0 && CGFloat(i-1)<count{let delta=count-CGFloat(i-1);points.append(CGPoint(x:145+(CGFloat(i-1)+delta)*110,y:t+390-(values[i-1]+(v-values[i-1])*delta)))};break}};line(points,colors[j],6)}
 text("Hábitos  ·  Conocimiento  ·  Retos",136,t+443,24,0x536e70,"Menlo")
}
let scenes:[([String],String,[String])]=[
 (["El progreso","no es lineal."],"Cada día, una nueva oportunidad.",[]),
 (["Un hábito","a la vez."],"Empieza con algo que sí puedas hacer.",["Leer dos minutos","Dedicar tiempo a mi familia","Moverme un poco"]),
 (["Aprende.","Aplica."],"Convierte ideas en decisiones.",["Conocimiento","Una idea que quiero poner en práctica"]),
 (["Reconoce.","Agradece.","Vuelve."],"Sin culpa. Con intención.",["Gratitud","¿Qué aprendí de lo que no salió bien?"]),
 (["Tu cuerpo.","Tu mente.","Tus valores."],"Un espacio para crecer de forma integral.",["Movimiento","Presencia","Reflexión"])
]
for frame in 0..<(fps*duration){
 autoreleasepool{
 let t=CGFloat(frame)/CGFloat(fps), index=min(5,Int(t/3.2)), local=index==5 ? t-16 : t-CGFloat(index)*3.2, p=ease(local/0.75)
 ctx.saveGState();ctx.scaleBy(x:2,y:2)
 if index<5{
 ctx.setFillColor(color(0xe8f5ed));ctx.fill(CGRect(x:0,y:0,width:1080,height:1920))
 glow(100+sin(t*0.35)*80,140,1150,0xa2e7ce);glow(1050,180,1050,0x87cce4);glow(650,1850,960,0xf6d391);glow(1120,1800,640,0xe9afa5)
 image(melior,90,163,340,105)
 ctx.saveGState();ctx.setAlpha(p);ctx.translateBy(x:0,y:-35*(1-p))
 let scene=scenes[index]
 var baseline:CGFloat=455
 for headline in scene.0 { text(headline,90,baseline,100,index==0&&baseline>455 ? teal:ink);baseline+=113 }
 text(scene.1,93,baseline+20,32,0x345b60,"Helvetica Neue")
 if index==0 {chart(ease(local/2.4),820)}
 else{
  let top=max(850,baseline+90)
  for (i,card) in scene.2.enumerated(){let yy=top+CGFloat(i)*140;let ap=ease((local-CGFloat(i)*0.15)/0.6);ctx.saveGState();ctx.setAlpha(ap);box(90,yy+20*(1-ap),900,118,26,0xffffff,0.84);box(119,yy+32,51,51,14,i==0 ? 0xbbe9d8:0xe0ece8);if i==0 {line([CGPoint(x:132,y:yy+58),CGPoint(x:143,y:yy+69),CGPoint(x:159,y:yy+46)],teal,5)};text(card,190,yy+72,card.count>32 ? 28:35,ink,"Helvetica Neue");ctx.restoreGState()}
 }
 ctx.restoreGState()
 text("UN DÍA A LA VEZ",90,1670,26,0x3c6366,"Menlo")
 box(90,1700,900,5,2,0xffffff,0.7);box(90,1700,900*t/20,5,2,teal)
 }else{
 ctx.setFillColor(color(0x142e3a));ctx.fill(CGRect(x:0,y:0,width:1080,height:1920))
 glow(540,520,900,0x245b58)
 let a=ease(local/0.9);ctx.saveGState();ctx.setAlpha(a);ctx.translateBy(x:0,y:-30*(1-a))
 text("melior",90,420,160,0xf1faf1,"Georgia-Bold")
 text("El arte de convertirte.",96,505,40,0xbbd9d3,"Helvetica Neue")
 text("Beta pública",90,790,94,0xf4faf1);text("por invitación.",90,905,94,0xaee9d4)
 box(90,1010,900,152,30,0xb0e9d6);text("Solicita acceso gratuito",128,1072,42,ink,"Helvetica Neue");text("melior.live",128,1127,35,ink,"Menlo")
 text("Un proyecto de",96,1470,29,0xbcd7d7,"Helvetica Neue");image(noctra,90,1503,420,110)
 ctx.restoreGState()
 }
 ctx.restoreGState()
 if let data=ctx.data {out.write(Data(bytesNoCopy:data,count:width*height*4,deallocator:.none))}
 }
}
