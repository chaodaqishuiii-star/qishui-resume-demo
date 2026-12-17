(function(root,factory){
  if(typeof module==='object'&&module.exports)module.exports=factory(require('./pdf-font'),require('./image-data'),require('./resume-readiness'));
  else root.ResumePDF=factory(root.QishuiPDFFont,root.ResumeImage,root.ResumeReadiness);
})(typeof globalThis!=='undefined'?globalThis:this,function(font,images,readiness){
  'use strict';
  var PAGE_W=595.28,PAGE_H=841.89,MARGIN=38,BOTTOM=40;
  var headings=/^(自我介绍|个人简介|个人概况|个人信息|基本信息|个人优势|求职意向|教育经历|教育背景|工作经历|职业经历|实习经历|项目经历|项目经验|专业技能|技能|技能证书|技能特长|职业技能|相关技能|荣誉奖项|获奖经历|校园经历|在校经历|社会实践|实践经历|资格证书|证书|语言能力|其他信息|补充信息)$/;
  var experience=/教育|工作|职业经历|实习|项目|校园|在校|实践/;
  var dateRange=/(?:19|20)\d{2}(?:[.\/年-]\s*\d{1,2})?月?\s*[-—–~至]\s*(?:至今|现在|(?:19|20)\d{2}(?:[.\/年-]\s*\d{1,2})?月?)(?:[（(]预计[）)])?/;
  var supported=font&&font.supported||'';
  var glyphBits=font&&font.supportedBitmap?b64binary(font.supportedBitmap.replace(/~([0-9a-z]+)~/g,function(_,n){return 'A'.repeat(parseInt(n,36));})):null;
  function supportsGlyph(c){var n=c.codePointAt(0);return glyphBits?n<65536&&!!(glyphBits.charCodeAt(n>>>3)&(1<<(n&7))):supported.includes(c);}
  function width(text,size){return Array.from(text).reduce(function(sum,c){var n=c.charCodeAt(0),w=font&&font.widths&&font.widths[n];return sum+(w===undefined?1000:w)*size/1000;},0);}
  function wrap(text,max,size){
    var words=String(text).match(/[\x21-\x7E]+|[^\x21-\x7E]/gu)||[],lines=[],line='';
    function append(c){
      if(line&&width(line+c,size)>max){
        if(/^[，。！？；：、）》】」』,.!?;:]/.test(c)&&line.length>1){var last=Array.from(line).pop();lines.push(line.slice(0,-last.length));line=last;}
        else{lines.push(line.replace(/\s+$/,''));line='';}
      }
      if(line||c.trim())line+=c;
    }
    words.forEach(function(w){
      if(width(w,size)>max){Array.from(w).forEach(append);return;}
      if(line&&width(line+w,size)>max&&w.length>1){lines.push(line.replace(/\s+$/,''));line='';}
      if(w.length===1)append(w);else line+=w;
    });
    if(line||!lines.length)lines.push(line.replace(/\s+$/,''));return lines;
  }
  function parse(text){
    var raw=String(text||'').replace(/\r/g,'').split('\n').map(function(x){return x.trim();});
    while(raw.length&&!raw[0])raw.shift();while(raw.length&&!raw[raw.length-1])raw.pop();
    if(!raw.length)throw new Error('请先填写简历内容。');
    var firstIsExperience=!!readiness&&readiness.assess(raw[0]).canOptimize;
    var blocks=[],section='',inHeader=!firstIsExperience,previous='';
    if(!firstIsExperience&&raw[0].length<=40&&!headings.test(raw[0])&&!/[：:@]/.test(raw[0]))blocks.push({kind:'name',text:raw.shift()});
    raw.forEach(function(line,i){
      if(!line){previous='blank';return;}
      var clean=line.replace(/^#+\s*/,'').replace(/[：:]$/,'').replace(/\s/g,'');
      if(headings.test(clean)){section=clean;inHeader=false;blocks.push({kind:'section',text:clean});previous='section';return;}
      var match=line.match(dateRange),at=match?line.indexOf(match[0]):-1;
      if(section&&experience.test(section)&&match){
        var left=line.slice(0,at).trim().replace(/[|｜]+\s*$/,'').trim(),right=line.slice(at+match[0].length).trim().replace(/^[|｜]+\s*/,'').trim();
        if(!left&&blocks.length&&blocks[blocks.length-1].kind==='body'&&!blocks[blocks.length-1].bullet&&blocks[blocks.length-1].text.length<85){
          var prior=blocks.pop();blocks.push({kind:'entry',text:prior.text.replace(/[|｜]+\s*$/,'').trim(),date:match[0],suffix:right});
        }else if(left){blocks.push({kind:'entry',text:left,date:match[0],suffix:right});}
        else blocks.push({kind:'meta',text:line});
        previous='entry';return;
      }
      var explicit=/^[•●▪◦·\-*]\s*/.test(line),body=explicit?line.replace(/^[•●▪◦·\-*]\s*/,''):line;
      var next=raw[i+1]||'',hasNextDate=!!next.match(dateRange)&&next.match(dateRange).index===0;
      if(section&&experience.test(section)&&hasNextDate&&!explicit){blocks.push({kind:'body',text:line,bullet:false});previous='pendingEntry';return;}
      if(inHeader){blocks.push({kind:'meta',text:line});previous='meta';return;}
      if(section&&experience.test(section)&&(previous==='entry')&&line.length<58&&!/[。；;！!？?]/.test(line)&&!explicit){blocks.push({kind:'meta',text:line});previous='meta';return;}
      if(line.length<16&&/[：:]$/.test(line)){blocks.push({kind:'subhead',text:line});previous='subhead';return;}
      var last=blocks[blocks.length-1],priorSource=raw[i-1]||'';
      if(last&&last.kind==='body'&&previous==='body'&&!explicit&&!/[。！？；;?!]$/.test(last.text)&&width(priorSource.replace(/^[•●▪◦·\-*]\s*/,''),10.1)>(PAGE_W-MARGIN*2)*.6){
        var join=/[A-Za-z0-9]$/.test(last.text)&&/^[A-Za-z0-9]/.test(body)?' ':'';last.text+=join+body;previous='body';return;
      }
      var bullet=explicit||!!section&&(/技能/.test(section)||experience.test(section));
      blocks.push({kind:'body',text:body,bullet:bullet});previous='body';
    });
    return{blocks:blocks};
  }
  function photoSpec(options){var p=options&&options.photo;if(!p)return null;var result=images&&images.spec(p);if(!result)throw Error('照片无法读取，请重新添加照片。');return result;}
  function layout(text,options){
    var doc=parse(text),dense=String(text).replace(/\s/g,'').length>1400,pages=[{items:[]}],y=39,page=pages[0],usable=PAGE_W-MARGIN*2;
    var photo=photoSpec(options),photoBottom=0,header=true;
    if(photo){var imageScale=Math.min(58/photo.width,76/photo.height),imageW=photo.width*imageScale,imageH=photo.height*imageScale;page.items.push({type:'image',x:PAGE_W-MARGIN-58+(58-imageW)/2,y:39,width:imageW,height:imageH,src:photo.src});photoBottom=39+imageH;}
    function textWidth(){return photo&&pages.length===1&&header?usable-76:usable;}
    function nextPage(){page={items:[]};pages.push(page);y=39;}
    function ensure(h){if(y+h>PAGE_H-BOTTOM&&page.items.length)nextPage();}
    function put(t,x,size,bold,kind){page.items.push({type:'text',text:t,x:x,y:y,size:size,bold:!!bold,width:width(t,size),kind:kind||'body'});}
    doc.blocks.forEach(function(b,index){
      if(b.kind==='name'){
        var name=wrap(b.text,textWidth(),21);ensure(name.length*28+25);name.forEach(function(t){put(t,MARGIN,21,true,'name');y+=28;});y+=3;return;
      }
      if(b.kind==='section'){
        if(header){if(photo&&pages.length===1)y=Math.max(y,photoBottom+8);header=false;}
        var after=doc.blocks[index+1],need=82;
        if(after&&after.kind==='entry'){var dw=width(after.date||'',9.4);need=42+wrap(after.text,Math.max(150,usable-dw-18),10.3).length*15.5+50;}
        else if(after&&after.text){need=42+Math.min(wrap(after.text,usable-(after.bullet?12:0),dense?9.5:10.1).length,3)*(dense?14:15.5)+5;}
        ensure(need);if(page.items.length)y+=13;
        put(b.text,MARGIN,11.8,true,'section');y+=19;
        page.items.push({type:'rule',x:MARGIN,y:y-3,width:usable,weight:.6});y+=7;return;
      }
      if(b.kind==='entry'){
        var size=10.3,dateSize=9.4,date=b.date||'',dateWidth=width(date,dateSize);
        var max=Math.max(150,usable-dateWidth-18),titles=wrap(b.text,max,size);
        // A heading and its first body line travel together.
        ensure(titles.length*15.5+50);if(page.items.length)y+=3;
        titles.forEach(function(t,i){put(t,MARGIN,size,true,'entry');if(i===0&&date)put(date,PAGE_W-MARGIN-dateWidth,dateSize,false,'date');y+=15.5;});
        if(b.suffix){wrap(b.suffix,usable,9.6).forEach(function(t){ensure(14);put(t,MARGIN,9.6,false,'meta');y+=14;});}return;
      }
      var meta=b.kind==='meta',sub=b.kind==='subhead',fontSize=meta?9.4:(dense?9.5:10.1),lineHeight=meta?14.5:(dense?14:15.5),indent=b.bullet?12:0;
      var lines=wrap(b.text,textWidth()-indent,fontSize);
      ensure(Math.min(lines.length,3)*lineHeight+(sub?5:0));
      if(sub)y+=3;
      lines.forEach(function(t,i){
        ensure((lines.length-i===2?2:1)*lineHeight);if(b.bullet&&i===0)put('•',MARGIN+2,fontSize,false,'bullet');put(t,MARGIN+indent,fontSize,sub,b.kind);y+=lineHeight;
      });
      y+=meta?1:(dense?2:3);
    });
    return{width:PAGE_W,height:PAGE_H,pages:pages,name:doc.blocks[0]&&doc.blocks[0].kind==='name'?doc.blocks[0].text:'',template:'classic'};
  }
  function hex(text){var out='';for(var i=0;i<text.length;i++)out+=('0000'+text.charCodeAt(i).toString(16)).slice(-4);return out.toUpperCase();}
  function b64binary(str){
    var alphabet='ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/',acc=0,bits=0,out='';
    for(var i=0;i<str.length;i++){var n=alphabet.indexOf(str[i]);if(n<0)continue;acc=(acc<<6)|n;bits+=6;if(bits>=8){bits-=8;out+=String.fromCharCode((acc>>bits)&255);}}
    return out;
  }
  function binaryString(bytes){
    if(typeof bytes==='string')return bytes;
    var data=bytes instanceof Uint8Array?bytes:new Uint8Array(bytes),out='';
    for(var i=0;i<data.length;i+=8192)out+=String.fromCharCode.apply(null,data.subarray(i,i+8192));return out;
  }
  function fontBinary(){
    if(font.font)return b64binary(font.font);
    if(font.bytes)return binaryString(font.bytes);
    if(typeof wx!=='undefined'&&wx.getFileSystemManager)return binaryString(wx.getFileSystemManager().readFileSync(font.asset));
    if(typeof module==='object'&&module.require&&typeof __dirname==='string')return module.require('node:fs').readFileSync(module.require('node:path').resolve(__dirname,'../'+font.asset)).toString('latin1');
    throw new Error('字体正在准备，请稍后再导出。');
  }
  function build(text,options){
    if(/【待补充：[^】]*】/.test(String(text)))throw new Error('请先填写或删除参考结构中的待补充项。');
    var model=layout(text,options),photo=photoSpec(options),objects=[null],fontName=font&&font.name||'QishuiSans';
    function add(value){objects.push(value||'');return objects.length-1;}
    function stream(data,extra){return '<< /Length '+data.length+(extra?' '+extra:'')+' >>\nstream\n'+data+'\nendstream';}
    var catalog=add(),pagesId=add(),unicode=add(stream('/CIDInit /ProcSet findresource begin\n12 dict begin\nbegincmap\n/CIDSystemInfo << /Registry (Adobe) /Ordering (UCS) /Supplement 0 >> def\n/CMapName /QishuiUnicode def\n/CMapType 2 def\n1 begincodespacerange\n<0000> <FFFF>\nendcodespacerange\n1 beginbfrange\n<0000> <FFFF> <0000>\nendbfrange\nendcmap\nCMapName currentdict /CMap defineresource pop\nend\nend'));
    var embeddedFontId=add(),fallbackFontId=add();
    if(font&&(font.font||font.asset)){
      var file=add(stream(fontBinary(),'/Filter /FlateDecode /Length1 '+font.fontLength));
      var map=add(stream(b64binary(font.cidMap),'/Filter /FlateDecode'));
      var desc=add('<< /Type /FontDescriptor /FontName /'+fontName+' /Flags 4 /FontBBox ['+font.bbox.join(' ')+'] /ItalicAngle 0 /Ascent '+font.ascent+' /Descent '+font.descent+' /CapHeight 733 /StemV 80 /FontFile2 '+file+' 0 R >>');
      var ws=Object.keys(font.widths).sort(function(a,b){return +a-+b;}).map(function(n){return n+' ['+font.widths[n]+']';}).join(' ');
      var cid=add('<< /Type /Font /Subtype /CIDFontType2 /BaseFont /'+fontName+' /CIDSystemInfo << /Registry (Adobe) /Ordering (Identity) /Supplement 0 >> /FontDescriptor '+desc+' 0 R /DW 1000 /W ['+ws+'] /CIDToGIDMap '+map+' 0 R >>');
      objects[embeddedFontId]='<< /Type /Font /Subtype /Type0 /BaseFont /'+fontName+' /Encoding /Identity-H /DescendantFonts ['+cid+' 0 R] /ToUnicode '+unicode+' 0 R >>';
    }
    var fallbackDesc=add('<< /Type /FontDescriptor /FontName /STSong-Light /Flags 6 /FontBBox [0 -200 1000 900] /ItalicAngle 0 /Ascent 880 /Descent -120 /CapHeight 700 /StemV 80 >>');
    var fallbackCid=add('<< /Type /Font /Subtype /CIDFontType0 /BaseFont /STSong-Light /CIDSystemInfo << /Registry (Adobe) /Ordering (GB1) /Supplement 4 >> /FontDescriptor '+fallbackDesc+' 0 R /DW 1000 >>');
    objects[fallbackFontId]='<< /Type /Font /Subtype /Type0 /BaseFont /STSong-Light /Encoding /UniGB-UCS2-H /DescendantFonts ['+fallbackCid+' 0 R] /ToUnicode '+unicode+' 0 R >>';
    if(!objects[embeddedFontId])objects[embeddedFontId]=objects[fallbackFontId];
    var imageId=photo?add(stream(binaryString(photo.bytes),'/Type /XObject /Subtype /Image /Width '+photo.width+' /Height '+photo.height+' /ColorSpace /'+photo.colorSpace+' /BitsPerComponent 8'+(photo.filter?' /Filter /'+photo.filter:''))):null;
    var kids=[];
    model.pages.forEach(function(page,index){
      var commands=['0 g 0 G'];
      page.items.forEach(function(item){
        if(item.type==='image'){commands.push('q '+item.width.toFixed(3)+' 0 0 '+item.height.toFixed(3)+' '+item.x.toFixed(3)+' '+(PAGE_H-item.y-item.height).toFixed(3)+' cm /Im1 Do Q');return;}
        if(item.type==='rule'){commands.push(item.weight+' w '+item.x.toFixed(3)+' '+(PAGE_H-item.y).toFixed(3)+' m '+(item.x+item.width).toFixed(3)+' '+(PAGE_H-item.y).toFixed(3)+' l S');return;}
        var x=item.x;
        Array.from(item.text).forEach(function(c){
          var f=supportsGlyph(c)?'F1':'F2',y=PAGE_H-item.y-item.size*.88;
          commands.push('BT /'+f+' '+item.size+' Tf '+(item.bold?'2 Tr 0.22 w':'0 Tr')+' 1 0 0 1 '+x.toFixed(3)+' '+y.toFixed(3)+' Tm <'+hex(c)+'> Tj ET');x+=width(c,item.size);
        });
      });
      if(model.pages.length>1){var label=String(index+1)+' / '+model.pages.length,x=PAGE_W-MARGIN-width(label,8);commands.push('0.5 g BT /F1 8 Tf 1 0 0 1 '+x.toFixed(3)+' 21 Tm <'+hex(label)+'> Tj ET');}
      var content=add(stream(commands.join('\n'))),pageId=add('<< /Type /Page /Parent '+pagesId+' 0 R /MediaBox [0 0 '+PAGE_W+' '+PAGE_H+'] /Resources << /Font << /F1 '+embeddedFontId+' 0 R /F2 '+fallbackFontId+' 0 R >>'+(imageId?' /XObject << /Im1 '+imageId+' 0 R >>':'')+' >> /Contents '+content+' 0 R >>');kids.push(pageId+' 0 R');
    });
    objects[catalog]='<< /Type /Catalog /Pages '+pagesId+' 0 R >>';objects[pagesId]='<< /Type /Pages /Kids ['+kids.join(' ')+'] /Count '+kids.length+' >>';
    var pdf='%PDF-1.4\n',offsets=[0];
    for(var i=1;i<objects.length;i++){offsets[i]=pdf.length;pdf+=i+' 0 obj\n'+objects[i]+'\nendobj\n';}
    var xref=pdf.length;pdf+='xref\n0 '+objects.length+'\n0000000000 65535 f \n';
    for(var j=1;j<objects.length;j++)pdf+=('0000000000'+offsets[j]).slice(-10)+' 00000 n \n';
    pdf+='trailer\n<< /Size '+objects.length+' /Root '+catalog+' 0 R >>\nstartxref\n'+xref+'\n%%EOF\n';
    var bytes=new Uint8Array(pdf.length);for(var k=0;k<pdf.length;k++)bytes[k]=pdf.charCodeAt(k);return bytes;
  }
  return{build:build,layout:layout,parse:parse};
});
