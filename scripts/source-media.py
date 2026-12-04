"""Refresh the development media manifest from the credited publisher pages."""
import concurrent.futures, json, pathlib, re, html
import requests, cv2
from bs4 import BeautifulSoup
root=pathlib.Path("apps/web/public")
entries=[
("638236/pushups","pushup","تمرين الضغط","الصدر","وزن الجسم"),
("517502/body-weight-squat","squat","القرفصاء بوزن الجسم","الساقان","وزن الجسم"),
("551832/stationary-forward-lunge","lunge","الاندفاع الأمامي","الساقان","وزن الجسم"),
("636933/dumbbell-shoulder-press","press","ضغط الكتفين بالدمبل","الكتفان","دمبل"),
("679653/dumbbell-bicep-curl","curl","ثني الذراع بالدمبل","الذراعان","دمبل"),
("551830/split-jack-forward","split-jack","قفز تبادلي للأمام","الساقان","وزن الجسم"),
("636496/90-90-active-hamstring-stretch","stretch","إطالة خلف الفخذ ٩٠/٩٠","الساقان","وزن الجسم"),
("636921/dumbbell-bent-over-rows","row","التجديف بالدمبل","الظهر","دمبل"),
("551825/side-straddle-hops","jack","قفز فتح وضم القدمين","الجسم بالكامل","وزن الجسم"),
("551841/supine-straight-leg-raise","raise","رفع الساق مستقيمة من الاستلقاء","الجذع","وزن الجسم"),
("774023/pillar-bridge-with-arm-lift-fitness-workout","plank","البلانك مع رفع الذراع","الجذع","وزن الجسم"),
("551418/lateral-step-squat","lateral","القرفصاء بخطوة جانبية","الساقان","وزن الجسم")]
def fetch(e):
    path,slug,name,muscle,equipment=e
    src="https://www.dvidshub.net/video/"+path
    r=requests.get(src,timeout=40);r.raise_for_status()
    soup=BeautifulSoup(r.text,"html.parser")
    words=" ".join(soup.stripped_strings)
    if "PUBLIC DOMAIN" not in words: raise ValueError("license "+slug)
    creator=re.search(r"Video by (.+?) (?:U\.S\.|Marine Corps|Defense|[A-Z][a-z]+ Command)",words)
    author=soup.select_one('meta[name="author"]')
    credit=re.search(r"identified by DVIDS",words)
    credittext=words[words.rfind("This work,",0,credit.start()):credit.start()] if credit else ""
    creator=credittext.rsplit(" by ",1)[-1].strip(" ,") if " by " in credittext else "U.S. Marine Corps Training and Education Command"
    if slug=='plank': creator='Petty Officer 2nd Class Robert Price, AFN Sasebo'
    direct=html.unescape(re.search(r'https[^"<> ]+?\.mp4',r.text)[0])
    video=root/(slug+".mp4")
    if not video.exists():
        v=requests.get(direct,timeout=60);v.raise_for_status();video.write_bytes(v.content)
    c=cv2.VideoCapture(str(video));duration=c.get(cv2.CAP_PROP_FRAME_COUNT)/c.get(cv2.CAP_PROP_FPS)
    c.set(cv2.CAP_PROP_POS_MSEC,duration*520);ok,frame=c.read();c.release()
    if not ok: raise ValueError(slug)
    cv2.imwrite(str(root/(slug+".jpg")),frame)
    return dict(slug=slug,name=name,muscle=muscle,equipment=equipment,creator=creator,source=src,license="https://www.dvidshub.net/about/copyright",evidence="PUBLIC DOMAIN on publisher asset page",url="/"+video.name,poster="/"+slug+".jpg",duration=round(duration))
with concurrent.futures.ThreadPoolExecutor(max_workers=4) as pool:
    out=[]
    for future in [pool.submit(fetch,e) for e in entries]:
        try: out.append(future.result())
        except Exception as err: print(err)
pathlib.Path("apps/api/prisma/media.json").write_text(json.dumps(out,ensure_ascii=False,indent=2),encoding="utf-8")
print("Sourced",len(out))

