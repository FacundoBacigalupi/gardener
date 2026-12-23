"""Identification server for the phone: runs the plant model on this PC, over the local network.

Usage (from app/):
    python scripts/serve.py [--port 8765] [--host 0.0.0.0]

It prints the addresses to type in the app (Models tab -> Plant identifier -> PC server) and a
code. The code is saved in app/.serve-token so it stays the same between runs; delete the file
to get a new one. Anyone on the network with the code can use the server, nobody without it.

Plain HTTP on the local network: do not expose the port to the internet.
Needs: numpy, Pillow, ai-edge-litert.

API (all requests need the header `Authorization: Bearer <code>`):
    GET  /health    -> {"ok": true, "model": "iris9"}
    POST /identify  <- {"image": "<base64 jpeg or png>", "top": 5}
                    -> {"model": "iris9", "predictions": [{"label": "Crassula ovata", "score": 0.97}, ...]}
`model` tells the app whether the scores are the ones its confidence levels were measured with
(only "iris9"). To serve a better model, add a class to MODELS and pass --model.
"""
import argparse
import base64
import hmac
import io
import json
import secrets
import socket
import threading
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path

import numpy as np
from PIL import Image, ImageOps

import bench

APP = Path(__file__).resolve().parent.parent
TOKEN_FILE = APP / '.serve-token'
MAX_BODY = 20 * 1024 * 1024


class Iris9:
    """The model bundled in the app, with the same preprocessing as the phone (center view)."""

    name = 'iris9'

    def __init__(self):
        self.labels = json.load(open(APP / 'src/data/plantLabels.json', encoding='utf-8'))
        self.interpreter = bench.load_model()
        self.lock = threading.Lock()  # a TFLite interpreter is not thread safe

    def identify(self, photo, top):
        view = bench.views(photo)['center (now)']
        with self.lock:
            p = bench.probs(self.interpreter, view).mean(axis=0)
        best = np.argsort(p)[::-1][:top]
        return [{'label': self.labels[i], 'score': round(float(p[i]), 4)} for i in best]


MODELS = {'iris9': Iris9}


def get_token():
    if TOKEN_FILE.exists():
        return TOKEN_FILE.read_text().strip()
    token = secrets.token_urlsafe(9)
    TOKEN_FILE.write_text(token)
    return token


def addresses():
    found = set()
    try:
        found.update(a for a in socket.gethostbyname_ex(socket.gethostname())[2] if not a.startswith('127.'))
    except OSError:
        pass
    try:  # the address used to reach the network (nothing is sent)
        with socket.socket(socket.AF_INET, socket.SOCK_DGRAM) as s:
            s.connect(('10.255.255.255', 1))
            found.add(s.getsockname()[0])
    except OSError:
        pass
    return sorted(found)


def make_handler(model, token):
    class Handler(BaseHTTPRequestHandler):
        def log_message(self, fmt, *args):
            print(f'{self.client_address[0]} {fmt % args}')

        def send_json(self, status, body):
            data = json.dumps(body).encode()
            self.send_response(status)
            self.send_header('Content-Type', 'application/json')
            self.send_header('Content-Length', str(len(data)))
            self.end_headers()
            self.wfile.write(data)

        def authorized(self):
            given = self.headers.get('Authorization', '')
            if hmac.compare_digest(given.encode(), f'Bearer {token}'.encode()):
                return True
            self.send_json(401, {'error': 'wrong code'})
            return False

        def do_GET(self):
            if self.path == '/health' and self.authorized():
                self.send_json(200, {'ok': True, 'model': model.name})
            elif self.path != '/health':
                self.send_json(404, {'error': 'not found'})

        def do_POST(self):
            if self.path != '/identify':
                return self.send_json(404, {'error': 'not found'})
            if not self.authorized():
                return
            try:
                length = int(self.headers.get('Content-Length', 0))
                if not 0 < length <= MAX_BODY:
                    return self.send_json(413, {'error': 'body too large or empty'})
                body = json.loads(self.rfile.read(length))
                photo = ImageOps.exif_transpose(Image.open(io.BytesIO(base64.b64decode(body['image'])))).convert('RGB')
                top = max(1, min(int(body.get('top', 5)), 20))
            except Exception as e:
                return self.send_json(400, {'error': f'bad request: {e}'})
            self.send_json(200, {'model': model.name, 'predictions': model.identify(photo, top)})

    return Handler


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--host', default='0.0.0.0')
    ap.add_argument('--port', type=int, default=8765)
    ap.add_argument('--model', default='iris9', choices=sorted(MODELS))
    args = ap.parse_args()

    model = MODELS[args.model]()
    token = get_token()
    server = ThreadingHTTPServer((args.host, args.port), make_handler(model, token))
    print(f'Model: {model.name}')
    print('In the app, address (one of):')
    for a in addresses():
        print(f'    {a}:{args.port}')
    print(f'In the app, code: {token}')
    print('Stop with Ctrl+C. If the phone cannot connect, allow Python in the firewall for private networks.')
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        pass


if __name__ == '__main__':
    main()
