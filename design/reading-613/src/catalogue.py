"""Maintain the two linked indexes next to this source folder."""
from pathlib import Path
from itertools import groupby
import json

HOME='https://shijing-tangsong.netlify.app/'
CH='〇一二三四五六七八九'
def get(p):return json.loads(Path(p).read_text())
def table(lines,rows,books,tracks):
    lines.extend(['| 序号 | 作者 | 作品 · 点开阅读 | 影印页 | 配乐 | 编辑稿 |',
                  '|---:|---|---|---|---|---|'])
    for k,t in rows:
        id=t['id']
        if t.get('old'):
            href='src/old/lore.json'
        else:href='src/book/'+k+'.txt'
        score,title,dur=tracks[id]
        doc=books[t['src']]
        n=t['page']
        txt=t['title']
        if k.startswith('S') or t['first']!=t['title']:txt+=' · '+t['first']
        src='第'+CH[['T51','T57','T49','T66'].index(t['src'])+1]+'册 ' if k.startswith('T') else ''
        lines.append(f"| {t['pos']:03d} | {t['author']} | [{txt}]({HOME}?poem={id}) | [{src}{n}]({doc['url']}#page={n}) | [{title}](../../docs/sound/{score}.flac) {dur} 秒 | [{k}]({href}) |")
    lines.append('')

def write():
    b=get('text/edited.json');books=get('text/books.json')
    tracks={t['id']:(t['id'],t['title'],t['sec']) for t in get('scores/patterns.json').values()}
    prev=json.loads(Path('originals/suite.js').read_text().split('=',1)[1].strip().rstrip(';'))
    for id,v in prev.items():tracks[id]=(id,v['title'],v['sec'])
    tracks.update(t21=('snow','寒汀',16),t9=('spring','花信',14),s63=('moon','共月',18))
    assert len(tracks)==613
    out=Path(__file__).resolve().parents[1]
    for q in ('tang','song'):
        rows=[(k,a)for k,a in b.items() if a['book']==q]
        label='唐诗三百首' if q=='tang' else '宋词三百首'
        other='[宋词目录](song.md)' if q=='tang' else '[唐诗目录](tang.md)'
        lines=['# '+label,'',f'[诗境书架]({HOME})　·　'+other+'　·　[版本和编辑说明](README.md)','']
        heads=[]
        if q=='tang':
            lines+=['据蘅塘退士编《唐诗三百首补注》八卷本。组诗逐首列出，卷六收七律 53 首及乐府 1 首，八卷合计 313 首。','']
            groups=[('卷'+CH[i],list(r)) for i,r in groupby(rows,lambda row:row[1]['vol'])]
            heads=['['+h+'](#'+h+')' for h,r in groups]
        else:
            lines+=['据朱祖谋编《宋词三百首笺》。沿用正编作者顺序，共 300 阕。为方便查找，这份网页目录按连续的作者分段。','']
            authors=[(name,list(works)) for name,works in groupby(rows,lambda row:row[1]['author'])]
            groups=[];names=[];works=[]
            for name,r in authors:
                if works and len(works)+len(r)>32:
                    key=f"{works[0][1]['pos']:03d}–{works[-1][1]['pos']:03d}"
                    h=names[0] if len(names)==1 else names[0]+'至'+names[-1]
                    groups.append((h,works))
                    heads.append(f'[{key} {h}](#{h})')
                    works=[];names=[]
                works.extend(r);names.append(name)
            if works:
                key=f"{works[0][1]['pos']:03d}–{works[-1][1]['pos']:03d}"
                h=names[0] if len(names)==1 else names[0]+'至'+names[-1]
                groups.append((h,works));heads.append(f'[{key} {h}](#{h})')
        lines+=['　·　'.join(heads),'','影印页依 PDF 页序，点击打开原书。部分手机浏览器会从封面打开，可按表中页码跳转。编辑稿沿用书内编号，早期 51 篇收入一份合稿，可用网址里的篇目标识查找。','']
        seen=[]
        for title,items in groups:
            lines.extend(['## '+title,''])
            if q=='tang':
                for form,part in groupby(items,lambda p:p[1]['form']):
                    lines+=['### '+form,'']
                    table(lines,list(part),books,tracks)
            else:table(lines,items,books,tracks)
            seen.extend(k for k,x in items)
        assert seen==[k for k,x in rows]
        (out/(q+'.md')).write_text('\n'.join(lines))
if __name__=='__main__':write()
