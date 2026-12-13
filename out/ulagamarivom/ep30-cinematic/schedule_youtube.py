import json, pathlib, sys, truststore
truststore.inject_into_ssl()
sys.path.insert(0, str(pathlib.Path('../Ulagam Arivom 3D/automation').resolve()))
import youtube_upload as u
from googleapiclient.http import MediaFileUpload
p = pathlib.Path('out/ulagamarivom/ep30-cinematic')
yt = u.youtube_client(u.credentials())
u.verify_channel(yt, 'UC5qXtQhQ9td_UiLWYFjKTew')
title = 'சாலை தடுப்பு காரை எப்படி நிறுத்தும்? 🚗 Guardrail 3D'
description = 'சாலையோர இரும்புத் தடுப்பின் முனை எப்படி மோதலின் வேகத்தைக் குறைக்க உதவுகிறது? இந்த 3D அனிமேஷனில் அதன் செயல்முறையைப் பார்ப்போம்.\n\n#உலகம்அறிவோம் #Guardrail #TamilShorts #3DAnimation #Shorts'
tags = ['guardrail', 'road safety', 'Tamil', '3D animation', 'உலகம் அறிவோம்', 'crash barrier']
body = {'snippet': {'title': title, 'description': description, 'tags': tags, 'categoryId': '27', 'defaultLanguage': 'ta'}, 'status': {'privacyStatus': 'private', 'publishAt': '2026-12-17T13:30:00Z', 'selfDeclaredMadeForKids': False}}
request = yt.videos().insert(part='snippet,status', body=body, media_body=MediaFileUpload(str(p/'ep30-cinematic-yt.mp4'), chunksize=8*1024*1024, resumable=True, mimetype='video/mp4'))
response = None
while response is None:
    status,response = request.next_chunk()
    if status: print('upload', round(status.progress()*100), flush=True)
video_id = response['id']
(p/'youtube-schedule.json').write_text(json.dumps({'id':video_id,'publishAt':'2026-12-17T13:30:00Z'}),encoding='utf8')
print('VIDEO_ID',video_id,flush=True)
print(u.finish_uploaded_package(yt,video_id,p/'thumbnail.png',tags,'2026-12-17T13:30:00Z',timeout=300),flush=True)
