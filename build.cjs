'use strict';
const fs=require('fs'),path=require('path');
const src=f=>fs.readFileSync(path.join(__dirname,'src',f),'utf8');
// Kaynak: src/ · Çıktı: index.html (GitHub Pages bunu yayınlar). Çalıştırma: node build.cjs
const safe=x=>x.replace(/<\/script/gi,'<\\/script');
// src/music/*.mp3 varsa (56 kbps mono'ya sıkıştırılmış) base64 olarak gömülür; yoksa oyun kod müziğiyle çalışır.
function musicScript(){
 const dir=path.join(__dirname,'src','music'),out={};
 for(const [k,f] of [['title','acilis.mp3'],['boss','boss.mp3'],['explore','kesif.mp3'],['battle','savas.mp3'],['elite','elit.mp3']]){const p=path.join(dir,f);if(fs.existsSync(p))out[k]=fs.readFileSync(p).toString('base64');}
 return Object.keys(out).length?'<script id="music">window.KG_MUSIC='+JSON.stringify(out)+';</script>\n':'';
}
// src/ses/*.mp3 (ozanın sesi, 32 kbps mono) varsa KG_VOICE olarak gömülür; yoksa ozan yalnızca yazıyla konuşur.
function voiceScript(){
 const dir=path.join(__dirname,'src','ses'),out={};
 if(fs.existsSync(dir))for(const f of fs.readdirSync(dir).sort())if(f.endsWith('.mp3'))out[f.slice(0,-4)]=fs.readFileSync(path.join(dir,f)).toString('base64');
 return Object.keys(out).length?'<script id="voice">window.KG_VOICE='+JSON.stringify(out)+';</script>\n':'';
}
const b64=f=>fs.readFileSync(path.join(__dirname,'ikon',f)).toString('base64');
const html='<!doctype html>\n<html lang="tr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><meta name="theme-color" content="#110d0b"><title>Kül Geçidi</title>\n<meta name="apple-mobile-web-app-capable" content="yes"><meta name="mobile-web-app-capable" content="yes"><meta name="apple-mobile-web-app-status-bar-style" content="black-translucent"><meta name="apple-mobile-web-app-title" content="Kül Geçidi">\n<link rel="icon" type="image/png" href="data:image/png;base64,'+b64('icon-32.png')+'"><link rel="apple-touch-icon" href="data:image/png;base64,'+b64('icon-180.png')+'"><link rel="manifest" href="manifest.webmanifest">\n<style>\n'+src('style.css')+'</style></head><body>\n'+
'<div id="game"><header class="top" id="top"></header><div id="stage"><div id="title"></div><div id="plates"></div><div id="fx" aria-hidden="true"></div><div id="banner" role="status" aria-live="polite"></div><div id="toast" role="status" aria-live="polite"></div></div><div id="panel"></div></div>\n'+
'<script id="rules">'+src('rules.js')+'</script>\n'+
'<script id="hikaye">'+src('hikaye.js')+'</script>\n'+
musicScript()+voiceScript()+'<script id="three">/* three.js r187 · MIT lisansı · github.com/mrdoob/three.js */\n'+safe(src('vendor/three.min.js'))+'</script>\n'+
'<script id="scene">\n'+safe(src('scene.js'))+'</script>\n'+
'<script id="ui">\n'+safe(src('ui.js'))+'</script>\n</body></html>\n';
fs.writeFileSync(path.join(__dirname,'index.html'),html);
console.log('index.html',(html.length/1024).toFixed(0)+' KB');
