import urllib.request
import re

url = 'https://www.youtube.com/watch?v=ChqnN3cKzXQ'
req = urllib.request.Request(url, headers={'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64)'})
html = urllib.request.urlopen(req).read().decode('utf-8')
desc_match = re.search(r'"shortDescription":"(.*?)"', html)
if desc_match:
    print('Description:\n', desc_match.group(1).encode('utf-8').decode('unicode-escape'))

