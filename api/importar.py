"""Vercel: POST /api/importar — lê a receita do link e grava-a no GitHub.

O Vercel vê o commit novo e atualiza o site sozinho (cerca de 30 s).
Precisa destas variáveis no projeto do Vercel (Settings › Environment Variables):
  GITHUB_TOKEN   token fine-grained só para o repositório, com Contents: Read and write
  IMPORT_SENHA   a palavra-passe que o site pede para importar
"""
import base64
import hmac
import json
import os
import sys
import urllib.error
import urllib.parse
import urllib.request
from http.server import BaseHTTPRequestHandler

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import _receitas as R  # noqa: E402

REPO = os.environ.get('GITHUB_REPO', 'martim-palhava/receitas-do-tim')
BRANCH = os.environ.get('GITHUB_BRANCH', 'main')
JSON_PATH = 'assets/js/receitas-importadas.json'
JS_PATH = 'assets/js/receitas-importadas.js'
DATA_PATH = 'assets/js/data.js'
AUTOR = {'name': 'martim-palhava', 'email': 'martim-palhava@users.noreply.github.com'}


class GitHubError(Exception):
    pass


def gh(method, path, body=None):
    req = urllib.request.Request(
        f'https://api.github.com/repos/{REPO}{path}',
        data=json.dumps(body).encode('utf-8') if body is not None else None,
        method=method,
        headers={
            'Authorization': f'Bearer {os.environ["GITHUB_TOKEN"]}',
            'Accept': 'application/vnd.github+json',
            'X-GitHub-Api-Version': '2022-11-28',
            'User-Agent': 'receitas-do-tim',
            'Content-Type': 'application/json',
        })
    try:
        with urllib.request.urlopen(req, timeout=20) as res:
            return json.loads(res.read() or b'{}')
    except urllib.error.HTTPError as e:
        raise GitHubError(f'{method} {path}: {e.code}') from e


def ler(path, ref):
    d = gh('GET', f'/contents/{urllib.parse.quote(path)}?ref={ref}')
    return base64.b64decode(d['content']).decode('utf-8')


def gravar(url, destino, video):
    """Lê o estado atual do GitHub, junta a receita e faz um único commit com o .json e o .js."""
    for tentativa in range(2):
        head = gh('GET', f'/git/ref/heads/{BRANCH}')['object']['sha']
        tree = gh('GET', f'/git/commits/{head}')['tree']['sha']
        try:
            items = json.loads(ler(JSON_PATH, head))
        except GitHubError:
            items = []
        data_src = ler(DATA_PATH, head)
        item, nova, mudou = R.merge(items, data_src, url, destino, video)
        if not mudou:
            return item, nova
        novo_tree = gh('POST', '/git/trees', {'base_tree': tree, 'tree': [
            {'path': JSON_PATH, 'mode': '100644', 'type': 'blob', 'content': R.render_json(items)},
            {'path': JS_PATH, 'mode': '100644', 'type': 'blob', 'content': R.render_js(items)},
        ]})['sha']
        msg = f'Receita nova: {item["nome"]}' if nova else f'Vídeo em {item["nome"]}'
        commit = gh('POST', '/git/commits', {'message': msg, 'tree': novo_tree, 'parents': [head],
                                             'author': AUTOR, 'committer': AUTOR})['sha']
        try:
            gh('PATCH', f'/git/refs/heads/{BRANCH}', {'sha': commit})
            return item, nova
        except GitHubError:
            if tentativa:  # alguém gravou entretanto: tenta outra vez com o estado novo
                raise
    raise GitHubError('não foi possível gravar')


class handler(BaseHTTPRequestHandler):
    def send_json(self, code, obj):
        body = json.dumps(obj, ensure_ascii=False).encode('utf-8')
        self.send_response(code)
        self.send_header('Content-Type', 'application/json; charset=utf-8')
        self.send_header('Cache-Control', 'no-store')
        self.send_header('Content-Length', str(len(body)))
        self.end_headers()
        self.wfile.write(body)

    def do_GET(self):
        return self.send_json(405, {'erro': 'Usa POST.'})

    def do_POST(self):
        token, senha = os.environ.get('GITHUB_TOKEN'), os.environ.get('IMPORT_SENHA')
        if not token or not senha:
            return self.send_json(503, {'erro': 'A importação online ainda não está configurada no Vercel.'})
        # só aceita pedidos do próprio site
        origin = self.headers.get('Origin', '')
        if origin and urllib.parse.urlparse(origin).hostname != (self.headers.get('Host', '').split(':')[0]):
            return self.send_json(403, {'erro': 'Pedido recusado.'})
        try:
            length = min(int(self.headers.get('Content-Length', 0)), 10_000)
            data = json.loads(self.rfile.read(length) or b'{}')
        except (ValueError, json.JSONDecodeError):
            return self.send_json(400, {'erro': 'Pedido inválido.'})
        if not hmac.compare_digest(str(data.get('senha', '')).encode('utf-8'), senha.encode('utf-8')):
            return self.send_json(401, {'erro': 'Palavra-passe errada.', 'senha': True})
        try:
            item, nova = gravar(str(data.get('url', '')), str(data.get('destino', 'Quero fazer')), str(data.get('video', '')))
            return self.send_json(200, {'id': item['id'], 'nome': item['nome'], 'nova': nova,
                                        'item': item if item.get('importada') else None})
        except R.ImportError_ as e:
            return self.send_json(422, {'erro': str(e)})
        except GitHubError as e:
            sys.stderr.write(f'GitHub: {e}\n')
            return self.send_json(502, {'erro': 'Li a receita, mas não a consegui gravar no GitHub. Confirma o token no Vercel.'})
        except Exception as e:  # noqa: BLE001
            sys.stderr.write(f'Erro ao importar: {e!r}\n')
            return self.send_json(500, {'erro': 'Algo correu mal ao ler esta receita. Manda-me o link no chat.'})
