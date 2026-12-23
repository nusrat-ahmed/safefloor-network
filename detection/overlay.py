import cv2, json, sys
d=json.load(open(sys.argv[1]+"/detections.json")); t=float(sys.argv[2])
cap=cv2.VideoCapture(sys.argv[1]+"/clip1.mp4"); cap.set(cv2.CAP_PROP_POS_MSEC,t*1000); ok,f=cap.read(); h,w=f.shape[:2]
fr=max([x for x in d["frames"] if x["t"]<=t], key=lambda x:x["t"])
for z in d["zones"]:
    x1,y1,x2,y2=z["box"]; cv2.rectangle(f,(int(x1*w),int(y1*h)),(int(x2*w),int(y2*h)),(0,200,255),2)
for b in fr["boxes"]:
    c=(0,0,255) if b.get("alert") else (0,255,0)
    cv2.rectangle(f,(int(b["x"]*w),int(b["y"]*h)),(int((b["x"]+b["w"])*w),int((b["y"]+b["h"])*h)),c,2)
cv2.imwrite(sys.argv[3],cv2.resize(f,(800,450)))
