"""SafeFloor detection: YOLOv8n on a clip, zone rules -> clip1.mp4, detections.json, incidents.json"""
import json, subprocess, sys, os
from datetime import datetime, timedelta
import cv2
from ultralytics import YOLO

cfg = json.load(open(sys.argv[1]))
out = cfg["out"]; os.makedirs(out, exist_ok=True)
clip = os.path.join(out, "clip1.mp4")
subprocess.run(["ffmpeg","-loglevel","error","-y","-ss",str(cfg.get("start",0)),"-t",str(cfg["length"]),"-i",cfg["video"],
  "-vf","scale=-2:720","-r","24","-an","-c:v","libx264","-crf","30","-preset","slow","-pix_fmt","yuv420p","-movflags","+faststart",clip],check=True)

model = YOLO(cfg.get("model","yolov8n.pt"))
KEEP = {"person","chair","suitcase","backpack","handbag","bench","bicycle","motorcycle","car","truck","dining table"}
def foot_in(b, z):
    fx, fy = b["x"]+b["w"]/2, b["y"]+b["h"]
    return z[0] <= fx <= z[2] and z[1] <= fy <= z[3]

SAMPLE = cfg.get("sample_fps", 4)
cap = cv2.VideoCapture(clip); fps = cap.get(cv2.CAP_PROP_FPS) or 24
step = max(1, round(fps/SAMPLE)); frames=[]; i=0
while True:
    ok, f = cap.read()
    if not ok: break
    if i % step == 0:
        h, w = f.shape[:2]
        r = model(f, conf=cfg.get("conf",0.35), verbose=False)[0]
        boxes=[]
        for b in r.boxes:
            lab = model.names[int(b.cls)]
            if lab not in KEEP: continue
            x1,y1,x2,y2 = b.xyxy[0].tolist()
            boxes.append({"label":lab,"x":round(x1/w,4),"y":round(y1/h,4),"w":round((x2-x1)/w,4),"h":round((y2-y1)/h,4)})
        flags={}
        for rule in cfg["rules"]:
            z = rule["zone"]
            inside=[b for b in boxes if b["label"]=="person" and foot_in(b,z)]
            hit = len(inside) > rule["limit"] if rule["kind"]=="count" else len(inside) > 0
            flags[rule["type"]] = (hit, len(inside))
            if hit:
                for b in inside: b["alert"]=True
        frames.append({"t":round(i/fps,2),"boxes":boxes,"flags":flags})
    i+=1
cap.release()
end_t = frames[-1]["t"] + 1/SAMPLE

def runs(rtype, min_s, gap=1.0):
    spans=[]; start=None; last=None
    for f in frames:
        hit=f["flags"][rtype][0]
        if hit:
            if start is None: start=f["t"]
            last=f["t"]
        elif start is not None and f["t"]-last > gap:
            spans.append((start,last+1/SAMPLE)); start=None
    if start is not None: spans.append((start,last+1/SAMPLE))
    return [(a,b) for a,b in spans if b-a>=min_s]

clock = datetime.fromisoformat(cfg["start_time"])
incidents=[]
for rule in cfg["rules"]:
    for a,b in runs(rule["type"], rule["seconds"]):
        most = max(f["flags"][rule["type"]][1] for f in frames if a<=f["t"]<=b)
        incidents.append({"id":"","type":rule["type"],"zone":rule["zone_name"],
          "time":(clock+timedelta(seconds=round(a))).isoformat(timespec="seconds"),"videoSecond":round(a,1),
          "severity":rule["severity"],"note":rule["note"].format(seconds=round(b-a),most=most,limit=rule["limit"]),
          "resolved":False,"source":"YOLOv8n detection on demo footage"})
incidents.sort(key=lambda x:x["videoSecond"])
for n,inc in enumerate(incidents,1): inc["id"]=f'{cfg["prefix"]}-{n:03d}'
json.dump({"note":"YOLOv8n output on staged demo footage. x, y, w, h are fractions of the frame. alert = person inside a rule zone.",
  "fps":SAMPLE,"zones":[{"name":r["zone_name"],"box":r["zone"],"type":r["type"]} for r in cfg["rules"]],
  "frames":[{"t":f["t"],"boxes":f["boxes"]} for f in frames]}, open(os.path.join(out,"detections.json"),"w"), separators=(",",":"))
json.dump(incidents, open(os.path.join(out,"incidents.json"),"w"), indent=2)
print(len(frames),"frames;", json.dumps(incidents, indent=1))
