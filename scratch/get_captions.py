import urllib.request
import json
import re
import xml.etree.ElementTree as ET

url = 'https://www.youtube.com/watch?v=ChqnN3cKzXQ'
req = urllib.request.Request(url, headers={'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64)'})
try:
    with urllib.request.urlopen(req, timeout=10) as resp:
        html = resp.read().decode('utf-8')
    
    captions_match = re.search(r'\"captionTracks\":(\[.*?\])', html)
    if captions_match:
        tracks = json.loads(captions_match.group(1))
        print('Found tracks:', len(tracks))
        track_url = tracks[0]['baseUrl']
        print('Track URL:', track_url)
        req_track = urllib.request.Request(track_url, headers={'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64)'})
        with urllib.request.urlopen(req_track, timeout=10) as c_resp:
            raw_data = c_resp.read()
            print('Data length:', len(raw_data))
            print(raw_data[:500].decode('utf-8', errors='ignore'))
    else:
        print('No captions track in html')
except Exception as e:
    print('Error:', e)
