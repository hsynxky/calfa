// Türkçe metni Kokoro'nun okuyacağı IPA seslerine çevirir. Kendi yazdığımız kurallar (espeak kullanılmaz).
function trLower(s){return s.replace(/I/g,'ı').replace(/İ/g,'i').toLowerCase();}
var ONES=['','bir','iki','üç','dört','beş','altı','yedi','sekiz','dokuz'],TENS=['','on','yirmi','otuz','kırk','elli','altmış','yetmiş','seksen','doksan'];
function num3(n){var h=Math.floor(n/100),r=n%100,s=[];if(h)s.push((h>1?ONES[h]+' ':'')+'yüz');if(r>=10)s.push(TENS[Math.floor(r/10)]);if(r%10)s.push(ONES[r%10]);return s.join(' ');}
function numWords(n){if(n===0)return 'sıfır';var units=['','bin','milyon','milyar'],out=[],i=0;while(n>0&&i<4){var c=n%1000;if(c){var w=(i===1&&c===1)?'bin':(num3(c)+(units[i]?' '+units[i]:''));out.unshift(w);}n=Math.floor(n/1000);i++;}return out.join(' ');}
var LET={a:'a',b:'be',c:'ce',ç:'çe',d:'de',e:'e',f:'fe',g:'ge',ğ:'yumuşak ge',h:'he',ı:'ı',i:'i',j:'je',k:'ke',l:'le',m:'me',n:'ne',o:'o',ö:'ö',p:'pe',q:'kü',r:'re',s:'se',ş:'şe',t:'te',u:'u',ü:'ü',v:'ve',w:'çift ve',x:'iks',y:'ye',z:'ze'};
var ABBR={'tl':'lira','₺':'lira','kdv':'ka de ve','vb':'ve benzeri','vs':'vesaire','sn':'saniye','dk':'dakika','e-fatura':'e fatura','ai':'yapay zekâ','buybox':'bay boks','api':'a pe i','whatsapp':'vatsap','trendyol':'trendyol','hepsiburada':'hepsiburada','calfa':'kalfa'};
function normText(t){
  t=t.replace(/https?:\/\/\S+/g,'').replace(/[*_#`>\[\]()]/g,' ');
  t=t.replace(/%\s?(\d+(?:[.,]\d+)?)/g,'yüzde $1');
  t=t.replace(/(\d+(?:[.,]\d+)?)\s?%/g,'yüzde $1');
  t=t.replace(/₺\s?([\d.,]+)/g,'$1 lira');
  t=t.replace(/(^|[^A-Za-zÇĞİÖŞÜçğıöşü])([A-ZÇĞİÖŞÜ]{2,4})(?=$|[^A-Za-zÇĞİÖŞÜçğıöşü])/g,function(m0,pre,m){var l=m.toLowerCase();if(ABBR[l])return pre+ABBR[l];return pre+m.replace(/I/g,'i').replace(/İ/g,'i').toLowerCase().split('').map(function(c){return LET[c]||c;}).join(' ');});
  t=trLower(t);
  t=t.replace(/(\d{1,3}(?:\.\d{3})+)(?![\d])/g,function(m){return m.replace(/\./g,'');});
  t=t.replace(/(\d+),(\d+)/g,function(m,a,b){return numWords(+a)+' virgül '+(b.length<=2?numWords(+b):b.split('').map(function(d){return numWords(+d);}).join(' '));});
  t=t.replace(/\d+/g,function(m){return m.length>12?m.split('').map(function(d){return numWords(+d);}).join(' '):numWords(+m);});
  t=t.replace(/[a-zçğıöşüâîû₺\-]+/g,function(w){return ABBR[w]!=null?ABBR[w]:w;});
  return t.replace(/\s+/g,' ').trim();
}
var V='aeıioöuüâîû',FRONT='eiöüâî';
function wordIPA(w){
  var o='',vi=[];
  for(var i=0;i<w.length;i++){
    var c=w[i],n=w[i+1]||'',p=w[i-1]||'';
    var nf=(n&&FRONT.indexOf(n)>=0)||(p&&FRONT.indexOf(p)>=0&&(!n||V.indexOf(n)<0));
    switch(c){
      case 'a':vi.push(o.length);o+='a';break;case 'â':vi.push(o.length);o+='aː';break;
      case 'e':vi.push(o.length);o+='e';break;case 'ı':vi.push(o.length);o+='ɯ';break;
      case 'i':case 'î':vi.push(o.length);o+='i';break;case 'o':vi.push(o.length);o+='o';break;
      case 'ö':vi.push(o.length);o+='ø';break;case 'u':case 'û':vi.push(o.length);o+='u';break;
      case 'ü':vi.push(o.length);o+='y';break;
      case 'c':o+='ʤ';break;case 'ç':o+='ʧ';break;
      case 'g':o+=(nf?'ɟ':'ɡ');break;case 'k':o+=(nf?'c':'k');break;
      case 'ğ':if(n&&V.indexOf(n)>=0){o+=(p&&FRONT.indexOf(p)>=0?'j':'');}else{o+='ː';}break;
      case 'j':o+='ʒ';break;case 'r':o+='ɾ';break;case 'ş':o+='ʃ';break;case 'y':o+='j';break;
      case 'l':o+='l';break;
      default: if('bdfhmnpstvz'.indexOf(c)>=0)o+=c;
    }
  }
  if(vi.length>1){var k=vi[vi.length-1];var s=k;if(s>0&&V.indexOf(o[s-1])<0&&'ːˈ'.indexOf(o[s-1])<0)s--;o=o.slice(0,s)+'ˈ'+o.slice(s);}
  else if(vi.length===1){o='ˈ'+o;}
  return o;
}
function phonemize(text){
  var t=normText(text);
  return t.replace(/[a-zçğıöşüâîû]+/g,wordIPA).replace(/[^\sˈːa-zɯøyʤʧɟɡcʒɾʃj.,!?;:—…'-]/g,'').replace(/\s*([.,!?;:])\s*/g,'$1 ').replace(/\s+/g,' ').trim();
}

export { phonemize, normText, numWords };
