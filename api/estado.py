"""Vercel: GET /api/estado — diz ao site se a importação online está pronta."""
import json
import os
from http.server import BaseHTTPRequestHandler


class handler(BaseHTTPRequestHandler):
    def do_GET(self):
        pronto = bool(os.environ.get('GITHUB_TOKEN') and os.environ.get('IMPORT_SENHA'))
        body = json.dumps({'ok': pronto, 'online': True, 'senha': True}).encode('utf-8')
        self.send_response(200)
        self.send_header('Content-Type', 'application/json; charset=utf-8')
        self.send_header('Cache-Control', 'no-store')
        self.send_header('Content-Length', str(len(body)))
        self.end_headers()
        self.wfile.write(body)
