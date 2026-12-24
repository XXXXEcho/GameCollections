import http.server,os,sys,socketserver
P=os.path.abspath(sys.argv[1]);S=os.path.abspath(sys.argv[2])
class H(http.server.SimpleHTTPRequestHandler):
    def translate_path(self,p):
        p=p.split('?')[0].lstrip('/')
        b=os.path.basename(p); return os.path.join(S,b) if b in ('support.js','sheet.html') else os.path.join(P,b)
    def end_headers(self):
        self.send_header('Cache-Control','no-store');super().end_headers()
    def log_message(self,*a):pass
socketserver.ThreadingTCPServer(('127.0.0.1',8767),H).serve_forever()
