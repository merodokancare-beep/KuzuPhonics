with open('mobile-app/index.html', 'r', encoding='utf-8') as f:
    text = f.read()

for term in ['districtBlocksList', 'dashboard-block-admin', 'blockSchoolsList']:
    pos = text.find(term)
    if pos != -1:
        print(f"Found {term} around line {text[:pos].count(chr(10))+1}:")
        print(text[pos-40:pos+120])
        print("---")
    else:
        print(f"NOT FOUND: {term}")
