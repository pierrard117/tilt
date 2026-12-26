# Regroupe tout le site dans un seul fichier HTML. Usage, depuis le dossier du site : python3 source/un_seul_fichier.py sortie.html
import base64,re,sys
b=lambda p:base64.b64encode(open(p,'rb').read()).decode()
t=lambda p:open(p,encoding='utf8').read()
h,c=t('index.html'),t('style.css')
c=re.sub(r'url\((fonts/[^)]+)\)',lambda m:f"url(data:font/woff2;base64,{b(m[1])})",c).replace('modele/secours.webp','data:image/webp;base64,'+b('modele/secours.webp'))
esc=lambda s:s.replace('</script','<\\/script').replace('<!--','<\\!--')
def r(a,x):
    global h
    assert a in h,a
    h=h.replace(a,x)
r('<link rel="stylesheet" href="style.css">','<style>'+c+'</style>')
r('href="icone.svg"','href="data:image/svg+xml;base64,'+b('icone.svg')+'"')
r('href="icone-180.png"','href="data:image/png;base64,'+b('icone-180.png')+'"')
r('<script src="lib/three-gsap.js"></script>','<script>'+esc(t('lib/three-gsap.js'))+'</script><script>window.TILT_EMBARQUE={contours:'+t('modele/contours.json')+',glb:"'+b('modele/cerveau.glb')+'"}</script>')
for f in('defis.js','tilt.js'):r(f'<script src="{f}"></script>','<script>'+esc(t(f))+'</script>')
open(sys.argv[1],'w',encoding='utf8').write(h)
