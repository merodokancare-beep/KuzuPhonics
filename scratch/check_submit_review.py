with open('mobile-app/js/app.js', 'r', encoding='utf-8') as f:
    text = f.read()

pos = text.find('closeBlockReviewModal')
if pos != -1:
    print(text[pos:pos+1500])
