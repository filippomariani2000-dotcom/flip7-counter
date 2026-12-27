import http.server
class H(http.server.SimpleHTTPRequestHandler):
    def translate_path(s,p): p=p.split('?')[0].split('#')[0]; return '/tmp/up/docs'+(p if p!='/' else '/index.html')
    def end_headers(s): s.send_header('Cache-Control','no-cache'); super().end_headers()
    def log_message(*a): pass
http.server.ThreadingHTTPServer(('',8090),H).serve_forever()
