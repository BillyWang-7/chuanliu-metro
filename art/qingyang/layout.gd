extends SceneTree
# Split the inset lots into non-overlapping hall and wing footprints.
func _init():
 var root = OS.get_cmdline_user_args()[0]+"/"
 var lots = JSON.parse_string(FileAccess.get_file_as_string(root+"plots.json"))
 var out = []
 var occupied = []
 var i=0
 for ring in lots:
  var lo=Vector2(999,999)
  var hi=Vector2.ZERO
  for xy in ring:
   var p=Vector2(xy[0],xy[1])
   lo=lo.min(p)
   hi=hi.max(p)
  var w=hi.x-lo.x
  var d=hi.y-lo.y
  var a=21+i*7%17
  var parts=[Rect2(lo,Vector2(w-i%3*12,a))]
  if i%5!=2: parts.append(Rect2(lo.x,hi.y-20,w-12-i%4*5,20))
  if i%4!=2: parts.append(Rect2(lo.x,lo.y+a+3,18,d-a-26))
  if i%3!=0: parts.append(Rect2(hi.x-21,lo.y+a+4,21,d-a-29))
  for r in parts:
   if not Rect2(lo,hi-lo).encloses(r) or not r.has_area():
    quit(1)
    return
   for prior in occupied:
    if prior.intersects(r):
     quit(2)
     return
   occupied.append(r)
   out.append([i,r.position.x,r.position.y,r.size.x,r.size.y])
  i+=1
 FileAccess.open(root+"footprints.json",FileAccess.WRITE).store_string(JSON.stringify(out))
 print("Validated ",occupied.size()," footprints")
 quit()
