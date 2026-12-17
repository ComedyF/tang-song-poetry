"""Build the small cross-book index from the same readings used by each poem."""
from itertools import chain
from pathlib import Path
import json
import re

HERE = Path(__file__).resolve().parent


def profile_lines(articles):
    samples = {}
    for source in (HERE / 'text/portraits.txt').read_text().splitlines():
        if not source.strip():
            continue
        key, quote = source.split(' ', 1)
        work = articles[key]
        assert quote in ''.join(work['poem'].splitlines()), (key, quote)
        assert work['author'] not in samples
        samples[work['author']] = [key, quote]
    # Fall back to the opening sentence, including both halves of a couplet.
    for key, work in articles.items():
        author = work['author']
        if author in samples:
            continue
        poem = ''.join(work['poem'].splitlines())
        first = re.match(r'[^。！？；]+[。！？；]?', poem).group()
        if len(first) > 19:
            stop = max(first.rfind(c, 0, 19) for c in '，、')
            if stop > 5:
                first = first[:stop]
        samples[author] = [key, first]
    return samples


def make_index(root, leaves, lore):
    articles = {a['id']: a for a in chain(*leaves.values())}
    assert articles.keys() == lore.keys()
    samples = profile_lines(articles)
    records = {}
    for key, work in articles.items():
        info = lore[key]
        # Avoid attaching an author's whole biography to each work.
        author, label, name, note = info['tie']
        link = [name, label, note] if author == work['author'] and name in samples and name != author else None
        records[key] = [info['times'], info['refs'][:2], link]
    data = {'sample': samples, 'records': records}
    (root / 'explore.json').write_text(json.dumps(data, ensure_ascii=False, separators=(',', ':')) + '\n')
    return data


def rebuild(site, thumbnails=False):
    """Also works directly from an already compiled static site."""
    root = site / 'reader'
    head = (root / 'lore.js').read_text().splitlines()
    leaves, lore = (json.loads(row.partition('=')[2].removesuffix(';')) for row in head[:2])
    for pack in sorted({a['pack'] for a in chain(*leaves.values()) if a.get('pack')}):
        lore.update(json.loads((root / 'pages' / (pack + '.json')).read_text()))
    data = make_index(root, leaves, lore)
    if not thumbnails:
        return
    # Images are ordered by first appearance, independently of the current sort.
    # Make web thumbnails only when the chosen works, art or printed order change.
    from subprocess import run
    for book, works in leaves.items():
        names = dict.fromkeys(work['author'] for work in works)
        images = [site / 'paint' / (data['sample'][name][0] + '.webp') for name in names]
        run(['magick', 'montage', *images, '-thumbnail', '152x152^', '-gravity', 'center',
             '-extent', '152x152', '-tile', '8x', '-geometry', '+0+0',
             '-background', '#efe3ce', '-strip', '-quality', '81',
             site / 'art' / ('readings-' + book + '.webp')], check=True)


def names_font(site, font):
    """Isolate names not covered by the existing calligraphy subsets."""
    from fontTools.ttLib import TTFont
    import subprocess
    import sys

    t = site / 'type'
    rows = (site / 'reader/lore.js').read_text().splitlines()
    objects = [json.loads(row.partition('=')[2].removesuffix(';')) for row in rows[2:4]]
    names = ''.join(''.join(obj) for obj in objects)
    labels = '唐宋人物诗词地图年表名录纪事舆图其他线索相关篇目生平与关系资料出处入选作品'
    glyphs = set(map(ord, names + labels))
    for subset in ('ink613', 'titles613', 'essay613'):
        glyphs.difference_update(TTFont(t / (subset + '.woff2')).getBestCmap())
    active = set(TTFont(font).getBestCmap())
    print('Set these names in Shu:', ''.join(map(chr, sorted(glyphs - active))))
    text = ''.join(map(chr, sorted(glyphs & active)))
    if text:
        subprocess.run([sys.executable, '-m', 'fontTools.subset', str(font), '--flavor=woff2',
                        '--text=' + text, '--output-file=' + str(t / 'names613.woff2'),
                        '--layout-features=*'], check=True)


if __name__ == '__main__':
    import argparse
    parser = argparse.ArgumentParser()
    parser.add_argument('--names-font', type=Path, help='path to Ma Shan Zheng TTF')
    parser.add_argument('--thumbnails', action='store_true')
    args = parser.parse_args()
    site = HERE.parents[2] / 'docs'
    rebuild(site, args.thumbnails)
    if args.names_font:
        names_font(site, args.names_font)
