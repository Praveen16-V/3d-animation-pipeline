import pathlib, sys, json, datetime, truststore
truststore.inject_into_ssl()
sys.path.insert(0,str(pathlib.Path('../Ulagam Arivom 3D/automation').resolve()))
import meta_upload as m
p=pathlib.Path('out/ulagamarivom/ep30-cinematic')
caption='சாலையோர இரும்புத் தடுப்பு காரின் வேகத்தைக் குறைக்க எப்படி உதவுகிறது? 🚗\n\nஇந்த வீடியோல:\n1. திறந்த முனையின் ஆபத்து\n2. மோதல் பெட்டியின் பயணம்\n3. இரும்புத் தகடு தட்டையாவது\n4. தகடு பக்கவாட்டில் வெளியேறுவது\n5. மோதலின் சக்தி எங்கே போகிறது?\n\nஇதுபோன்ற தடுப்பை உங்கள் சாலையில் பார்த்திருக்கிறீர்களா?\n\n#உலகம்அறிவோம் #Guardrail #RoadSafety #TamilReels #3DAnimation'
ts=int(datetime.datetime.fromisoformat('2026-12-17T19:00:00+05:30').timestamp())
result=m.upload_fb_reel(m.load_config(),m.load_tokens(),p/'ep30-cinematic-fb.mp4',caption,ts)
(p/'facebook-schedule.json').write_text(json.dumps(result,ensure_ascii=False,indent=2),encoding='utf8')
print(json.dumps(result,ensure_ascii=False),flush=True)
