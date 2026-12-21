"""Receitas do Tim: ler uma receita a partir de um link.

Usado pelo servidor local (servidor.py) e pela função do Vercel (api/importar.py).
Aqui não se lê nem grava nada em disco: quem chama trata disso.
"""
import html
import json
import re
import unicodedata
import urllib.error
import urllib.parse
import urllib.request
from datetime import date

UA = ('Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 '
      '(KHTML, like Gecko) Chrome/124.0 Safari/537.36')


class ImportError_(Exception):
    pass


# ---------- ler a página ----------
def fetch(url):
    req = urllib.request.Request(url, headers={
        'User-Agent': UA,
        'Accept': 'text/html,application/xhtml+xml',
        'Accept-Language': 'pt-PT,pt;q=0.9,en;q=0.8',
        'Accept-Encoding': 'identity',
    })
    try:
        with urllib.request.urlopen(req, timeout=20) as res:
            raw = res.read(6_000_000)
            charset = res.headers.get_content_charset() or 'utf-8'
            final = res.geturl()
    except urllib.error.HTTPError as e:
        raise ImportError_(f'O site respondeu com um erro ({e.code}). Tenta outra vez ou manda-me o link no chat.')
    except Exception:
        raise ImportError_('Não consegui abrir esta página. Confirma o link e a ligação à internet.')
    return raw.decode(charset, errors='replace'), final


def text(v):
    if v is None:
        return ''
    if isinstance(v, list):
        v = ' '.join(text(x) for x in v)
    if isinstance(v, dict):
        v = v.get('text') or v.get('name') or ''
    v = re.sub(r'<[^>]+>', ' ', str(v))
    v = html.unescape(html.unescape(v))
    return re.sub(r'\s+', ' ', v).strip()


def find_recipe(node):
    if isinstance(node, list):
        for x in node:
            r = find_recipe(x)
            if r:
                return r
        return None
    if isinstance(node, dict):
        t = node.get('@type')
        types = t if isinstance(t, list) else [t]
        if 'Recipe' in types:
            return node
        for key in ('@graph', 'mainEntity', 'itemListElement'):
            if key in node:
                r = find_recipe(node[key])
                if r:
                    return r
    return None


def jsonld_blocks(page):
    for m in re.finditer(r'<script[^>]+application/ld\+json[^>]*>(.*?)</script>', page, re.S | re.I):
        raw = m.group(1).strip()
        raw = re.sub(r'^\s*<!\[CDATA\[|\]\]>\s*$', '', raw)
        try:
            yield json.loads(raw)
        except json.JSONDecodeError:
            try:
                yield json.loads(re.sub(r'[\x00-\x1f]', ' ', raw))
            except json.JSONDecodeError:
                continue


def meta(page, prop):
    m = re.search(r'<meta[^>]+(?:property|name)=["\']%s["\'][^>]+content=["\']([^"\']+)' % re.escape(prop), page, re.I) \
        or re.search(r'<meta[^>]+content=["\']([^"\']+)["\'][^>]+(?:property|name)=["\']%s["\']' % re.escape(prop), page, re.I)
    return html.unescape(m.group(1)).strip() if m else ''


def duration(iso):
    m = re.match(r'P(?:(\d+)D)?T?(?:(\d+)H)?(?:(\d+)M)?', str(iso or ''))
    if not m:
        return ''
    d, h, mi = (int(x) if x else 0 for x in m.groups())
    total = d * 1440 + h * 60 + mi
    if not total:
        return ''
    h, mi = divmod(total, 60)
    if h and mi:
        return f'{h}h {mi} min'
    return f'{h}h' if h else f'{mi} min'


def minutes(iso):
    m = re.match(r'P(?:(\d+)D)?T?(?:(\d+)H)?(?:(\d+)M)?', str(iso or ''))
    if not m:
        return 0
    d, h, mi = (int(x) if x else 0 for x in m.groups())
    return d * 1440 + h * 60 + mi


def image(v):
    if isinstance(v, list):
        v = v[-1] if v and isinstance(v[-1], str) else (v[0] if v else '')
    if isinstance(v, dict):
        v = v.get('url') or v.get('contentUrl') or ''
    return str(v or '').strip()


def steps(instr):
    out = []

    def walk(x, section=''):
        if isinstance(x, str):
            for part in re.split(r'\n+', x):
                t = text(part)
                if t:
                    out.append((section, t))
        elif isinstance(x, list):
            for y in x:
                walk(y, section)
        elif isinstance(x, dict):
            t = x.get('@type')
            if t == 'HowToSection' or 'itemListElement' in x:
                walk(x.get('itemListElement', []), text(x.get('name')) or section)
            else:
                body = text(x.get('text') or x.get('description') or x.get('name'))
                if body:
                    out.append((section, body))
    walk(instr)
    passos = []
    for section, body in out:
        # título curto: a primeira frase, quando é curta; senão o nome da secção
        lead = re.match(r'^([^:.]{3,40}):\s+(.+)$', body)
        sentences = re.split(r'(?<=[.!?])\s+', body, maxsplit=1)
        if lead:
            title, desc = lead.group(1), lead.group(2)
        elif len(sentences) == 2 and len(sentences[0]) <= 60:
            title, desc = sentences[0].rstrip('.'), sentences[1]
        else:
            title, desc = section or '', body
        passos.append([title, desc])
    return passos


def html_list(page, heading):
    """Quando a receita não traz os dados estruturados: lê as listas que vêm a seguir ao título
    (ex.: Ingredients, Directions), até ao título seguinte. Os subtítulos curtos entre listas
    (ex.: "Whipped Cream:") viram partes, como '# Whipped Cream'. As notas no fim ficam de fora."""
    for m in re.finditer(r'<h[1-6][^>]*>\s*(?:<[^>]+>\s*)*(?:' + heading + r')\s*:?\s*(?:<[^>]+>\s*)*</h[1-6]>', page, flags=re.I):
        rest = page[m.end():m.end() + 60000]
        nxt = re.search(r'<h[1-6]\b', rest, flags=re.I)
        block = rest[:nxt.start()] if nxt else rest
        first = re.search(r'<(ul|ol)\b', block, flags=re.I)
        if not first:
            continue
        items, label = [], ''
        for tok in re.finditer(r'<li\b[^>]*>(.*?)</li>|<(p|strong|b|h[1-6])\b[^>]*>(.*?)</\2>', block, flags=re.S | re.I):
            if tok.group(1) is not None:
                t = text(tok.group(1)).replace('\u200d', '').strip()
                if t:
                    if label:
                        items.append('# ' + label)
                        label = ''
                    items.append(t)
                continue
            t = re.sub(r'\*\s*see notes\s*\*', '', text(tok.group(3)), flags=re.I).replace('\u200d', '').strip(' *')
            if not t or len(t) > 60:
                continue
            if re.match(r'notes?\b|notas?\b', t, flags=re.I):
                break
            if t.endswith(':') or tok.group(2).lower() in ('strong', 'b'):
                label = t.rstrip(': ').strip()
        if sum(1 for i in items if i.startswith('# ')) < 2:
            items = [i for i in items if not i.startswith('# ')]
        if any(not i.startswith('# ') for i in items):
            return items
    return []


def steps_with_parts(lista):
    """Como steps(), mas mantém as partes ('# Parte') entre os passos."""
    out = []
    for i in lista:
        out.extend([i] if i.startswith('# ') else steps([i]))
    return out


def slug(s):
    s = unicodedata.normalize('NFKD', s).encode('ascii', 'ignore').decode()
    s = re.sub(r'[^a-zA-Z0-9]+', '-', s).strip('-').lower()
    return s[:60] or 'receita'


def site_name(page, recipe, url):
    pub = recipe.get('publisher') if recipe else None
    name = text(pub) if pub else ''
    if not name:
        name = meta(page, 'og:site_name')
    if not name:
        name = urllib.parse.urlparse(url).hostname.replace('www.', '')
    return name


def build(url, destino):
    host = urllib.parse.urlparse(url).hostname or ''
    if any(h in host for h in ('instagram.com', 'tiktok.com', 'youtube.com', 'youtu.be', 'facebook.com')):
        raise ImportError_('Instagram, TikTok e YouTube não têm a receita escrita na página. Manda-me este link no chat e eu escrevo-a.')
    page, final = fetch(url)
    recipe = None
    for block in jsonld_blocks(page):
        recipe = find_recipe(block)
        if recipe:
            break
    if not recipe:
        raise ImportError_('Não encontrei uma receita escrita nesta página. Manda-me o link no chat e eu escrevo-a.')

    nome = text(recipe.get('name')) or meta(page, 'og:title') or 'Receita sem nome'
    nome = re.sub(r'\s+(?:Recipe|Receita)(?:\s+(?:by|de|por)\s+.+)?$', '', nome, flags=re.I).strip() or nome
    ingredientes = [text(x) for x in (recipe.get('recipeIngredient') or recipe.get('ingredients') or []) if text(x)]
    passos = steps(recipe.get('recipeInstructions') or [])
    if not ingredientes:
        ingredientes = html_list(page, r'ingredients?|ingredientes')
    if not passos:
        passos = steps_with_parts(html_list(page, r'directions|instructions|method|preparation|steps|prepara[çc][ãa]o|modo de prepara[çc][ãa]o'))
    if not ingredientes and not passos:
        raise ImportError_('A página tem uma receita, mas sem ingredientes nem passos que eu consiga ler. Manda-me o link no chat.')

    total = minutes(recipe.get('totalTime')) or (minutes(recipe.get('prepTime')) + minutes(recipe.get('cookTime')))
    tempo = duration(f'PT{total}M') if total else ''
    rende = recipe.get('recipeYield')
    if isinstance(rende, list):
        rende = next((r for r in rende if not str(r).isdigit()), rende[0] if rende else '')
    categoria = recipe.get('recipeCategory')
    if isinstance(categoria, list):
        categoria = categoria[0] if categoria else ''
    video = recipe.get('video')
    video_url = ''
    if isinstance(video, list):
        video = video[0] if video else None
    if isinstance(video, dict):
        cand = video.get('contentUrl') or video.get('embedUrl') or video.get('url') or ''
        if 'youtu' in cand:
            video_url = cand.replace('/embed/', '/watch?v=')
    hoje = date.today().isoformat()
    item = {
        'id': slug(nome),
        'nome': nome,
        'estado': 'feita' if destino == 'Já fiz' else 'quero',
        'categoria': text(categoria) or 'Outras',
        'tempo': tempo,
        'porcoes': text(rende),
        'guardada': hoje,
        'fonte': site_name(page, recipe, final),
        'link': final,
        'foto': image(recipe.get('image')) or meta(page, 'og:image'),
        'galeria': [],
        'lembretes': [],
        'datas': [hoje] if destino == 'Já fiz' else [],
        'ingredientes': ingredientes,
        'passos': passos,
        'importada': True,
    }
    if video_url:
        item['video'] = video_url
    return item


def clean_video(v):
    v = str(v or '').strip()
    if not v:
        return ''
    if not re.match(r'https?://', v, re.I):
        v = 'https://' + v.lstrip('/')
    host = (urllib.parse.urlparse(v).hostname or '').lower()
    if not (host == 'youtu.be' or host == 'youtube.com' or host.endswith('.youtube.com')):
        raise ImportError_('O link do vídeo tem de ser do YouTube.')
    return v


def existing_links(src):
    out = {}
    ids = [(m.start(), m.group(1)) for m in re.finditer(r"\bid:\s*'([^']+)'", src)]
    names = {m.start(): m.group(1) for m in re.finditer(r"\bnome:\s*'([^']+)'", src)}
    for m in re.finditer(r"\b(?:link|video):\s*'([^']+)'", src):
        prev = [x for x in ids if x[0] < m.start()]
        if not prev:
            continue
        pos, rid = prev[-1]
        nome = next((v for k, v in sorted(names.items()) if k > pos), rid)
        out[norm(m.group(1))] = {'id': rid, 'nome': nome}
    return out


def norm(u):
    u = re.sub(r'^https?://(www\.|m\.)?', '', u.strip().lower()).split('#')[0]
    base, _, q = u.partition('?')
    v = re.search(r'(?:^|&)v=([^&]+)', q)
    return base.rstrip('/') + (f'?v={v.group(1)}' if v else '')


def existing_ids(src):
    return set(re.findall(r"\bid:\s*'([^']+)'", src or ''))


def prepare(url, video=''):
    url = str(url or '').strip()
    if not url:
        raise ImportError_('Cola primeiro o link da receita.')
    if not re.match(r'https?://', url, re.I):
        url = 'https://' + url.lstrip('/')
    return url, clean_video(video)


def merge(items, data_src, url, destino, video=''):
    """Junta a receita do link à lista `items` (alterada no sítio).
    Devolve (receita, nova, mudou): `mudou` diz se a lista tem de ser gravada."""
    url, video = prepare(url, video)
    known = existing_links(data_src).get(norm(url))
    if known:
        return known, False, False
    for it in items:
        if norm(it.get('link', '')) == norm(url):
            if video and it.get('video') != video:
                it['video'] = video
                return it, False, True
            return it, False, False
    item = build(url, destino)
    if video:
        item['video'] = video
    for it in items:
        if norm(it.get('link', '')) in (norm(url), norm(item['link'])):
            return it, False, False
    base, n = item['id'], 2
    taken = {it.get('id') for it in items} | existing_ids(data_src)
    while item['id'] in taken:
        item['id'] = f'{base}-{n}'
        n += 1
    items.insert(0, item)
    return item, True, True


def render_json(items):
    return json.dumps(items, ensure_ascii=False, indent=2) + '\n'


def render_js(items):
    return ('/* Gerado automaticamente: receitas importadas a partir de um link. */\n'
            'window.RECEITAS_IMPORTADAS = ' + json.dumps(items, ensure_ascii=False, indent=2) + ';\n')
