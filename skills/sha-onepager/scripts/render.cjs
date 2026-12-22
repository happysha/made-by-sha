// Local, offline typesetting. No account, network or image-generation service.
const fs = require('node:fs');
const path = require('node:path');
const os = require('node:os');
const {execFileSync} = require('node:child_process');
const deps = path.join(os.homedir(), '.cache/codex-runtimes/codex-primary-runtime/dependencies');
const {chromium} = require(require.resolve('playwright', {paths:[__dirname,path.join(deps,'node')]}));
const env = {...process.env, LC_ALL:'C', PATH:[path.join(deps,'bin/override'),path.join(deps,'python/bin'),process.env.PATH].join(path.delimiter)};
const css = fs.readFileSync(path.join(__dirname,'../assets/onepager.css'),'utf8');
function check(ok,msg) { if (!ok) throw Error(msg); }
function esc(s) {
  check(typeof s==='string','内容字段应为字符串');
  return s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
}
const text = s => typeof s==='string' && s.trim().length>0;
function tag(s) {
  if (!s) return '';
  const color = /暂缓|搁置|推迟/.test(s)?'later':/核实|测量|待|风险|阻塞|异常/.test(s)?'verify':
    /通过|采纳$|完成|已合并|正常/.test(s) && !s.startsWith('分步')?'yes':'step';
  return '<span class="decision '+color+'">'+esc(s)+'</span>';
}
function pageHTML(d) {
  const rows=d.items;
  const header='<header><span>'+esc(text(d.brand)?d.brand:({release:'版本复盘',list:'逐项评审'}[d.layout]||d.category||'项目简报'))+'</span><time>'+esc(d.date)+'</time></header>';
  check(text(d.title)&&text(d.date)&&Array.isArray(rows)&&rows.length,'必须给出 title、date 和非空 items');
  check(!d.layout||['list','brief','release'].includes(d.layout),'layout 只支持 list、brief 或 release');
  const refs=(d.sources||[]).map(r=>{
    if(!r.url)return esc(r.label);
    const u=new URL(r.url);
    check(['https:','http:'].includes(u.protocol)&&!u.username&&!u.password,'请使用不含凭据的网页链接');
    return '<a href="'+esc(u.href)+'">'+esc(r.label)+'</a>';
  }).join('　/　');
  if(d.layout==='release'){
    const page=require('./release.cjs')(d,refs,{check,esc,text,header});
    return '<!doctype html><html lang="zh-CN"><meta charset="utf-8"><title>'+esc(d.title)+'</title><style>'+css+'</style><body>'+page+'</body></html>';
  }
  const tags=rows.some(r=>r.tag), priorities=rows.some(r=>r.priority||r.old);
  const list=d.layout==='list'||priorities||!!d.columns||(!d.layout&&rows.length>6);
  const count=[0,0,0];
  const entries=rows.map((r,i)=>{
    check(text(r.title)&&text(r.text),'第 '+(i+1)+' 条缺少标题或正文');
    for (const p of [r.old,r.priority]) if(p)check(/^P[012]$/.test(p),'优先级必须为 P0、P1 或 P2');
    check(!r.old||r.priority,'给出原级别时需要提供复核级别');
    const num='<div class="number">'+String(i+1).padStart(2,'0')+'</div>';
    if (!list) return '<article class="story"><h2>'+num+'<span>'+esc(r.title)+'</span>'+tag(r.tag)+'</h2><p>'+esc(r.text)+'</p></article>';
    let priority='';
    if(r.priority){
      count[Number(r.priority[1])]++;
      priority='<span class="prio">'+(r.old?'<small>'+r.old+'</small><i>→</i>':'')+'<b class="'+r.priority.toLowerCase()+'">'+r.priority+'</b></span>';
    }
    return '<div class="grid item'+(tags?'':' no-tag')+'">'+num+'<div class="title">'+esc(r.title)+priority+'</div>'+(tags?(tag(r.tag)||'<span></span>'):'')+'<div class="reason">'+esc(r.text)+'</div></div>';
  }).join('');
  let details='';
  if (list) {
    const c=d.columns||['事项','进展','说明与下一步'];
    check(Array.isArray(c)&&c.length===3,'columns 应包含三列表头');
    const key=count.map((n,i)=>n?'<span><b class="p'+i+'">P'+i+'</b>'+['优先推进','近期安排','后续维护'][i]+' · '+n+' 项</span>':'').join('');
    details='<div class="key">'+key+(rows.some(r=>r.old)?'<span class="explain">优先级按「原建议 → 复核」标注</span>':'')+'</div>'+
      '<section><div class="grid titles'+(tags?'':' no-tag')+'"><div>编号</div><div>'+esc(c[0])+'</div>'+(tags?'<div>'+esc(c[1])+'</div>':'')+'<div>'+esc(c[2])+'</div></div>'+entries+'</section>';
  } else details='<section class="stories'+(rows.length<4?' short':'')+'">'+entries+'</section>';
  const metrics=d.metrics?.length?'<div class="metrics">'+d.metrics.map(m=>'<div><b>'+esc(m.value)+'</b>'+esc(m.label)+'</div>').join('')+'</div>':'';
  return '<!doctype html><html lang="zh-CN"><head><meta charset="utf-8"><title>'+esc(d.title)+'</title><style>'+css+'</style></head><body><div class="paper">'+
    header+
    '<main><h1>'+esc(d.title)+'</h1>'+(d.focus||d.summary?'<p class="lead"><strong>'+esc(d.focus||'')+'</strong>'+esc(d.summary||'')+'</p>':'')+
    metrics+details+(d.next?'<div class="bottom"><b>'+esc(d.nextTitle||'下一步')+'　</b>'+esc(d.next)+'</div>':'')+
    '</main><footer><div class="foot"><span>'+(refs?'依据　'+refs:'')+'</span><span>'+esc(d.category||'项目简报')+'　01 / 01</span></div></footer></div></body></html>';
}
async function render(){
  const [input,stem]=process.argv.slice(2);
  check(input&&stem,'用法：node render.cjs 输入.json 输出文件前缀');
  const data=JSON.parse(fs.readFileSync(input,'utf8'));
  const html=pageHTML(data);
  const file=path.resolve(stem);
  const exts=['pdf','png'];
  for(const e of exts)check(!fs.existsSync(file+'.'+e),'文件已存在，请改用新文件名');
  const copy=file+'-微信配文.txt';
  if(data.wechat!==undefined){
    check(text(data.wechat),'微信配文应为非空文字');
    check(!fs.existsSync(copy),'配文文件已存在，请改用新文件名');
  }
  const tmp=fs.mkdtempSync(path.join(os.tmpdir(),'onepager-'));
  const pdf=path.join(tmp,'page.pdf');
  const png=path.join(tmp,'page.png');
  let browser;
  try {
    const chrome='/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
    browser=await chromium.launch({headless:true,executablePath:process.env.SHA_ONEPAGER_CHROME||(fs.existsSync(chrome)?chrome:undefined)});
    const page=await browser.newPage({viewport:{width:794,height:1123}});
    await page.route('**/*',r=>r.abort());
    await page.emulateMedia({media:'print'});
    await page.setContent(html);
    const result=await page.evaluate(async()=>{
      await document.fonts.ready;
      const root=document.querySelector('.paper');
      const isRelease=root.hasAttribute('data-release');
      const rows=[...root.querySelectorAll(isRelease?'.module':'.item,.story')];
      const h=e=>e.getBoundingClientRect().height;
      const pageHeight=296.4*96/25.4;
      const fits=()=>h(root)<=pageHeight && [...root.querySelectorAll('*')].every(e=>e.scrollWidth<=e.clientWidth+2||!e.clientWidth);
      for(const flavor of ['','tight','tight dense']){
        root.className='paper '+flavor;
        if(!fits())continue;
        if(rows.length&&!isRelease){
          const footer=root.querySelector('footer'),main=root.querySelector('main');
          const gap=footer.getBoundingClientRect().top-main.getBoundingClientRect().bottom;
          const spare=Math.max(0,gap-18)/rows.length;
          const card=rows[0].classList.contains('story');
          for(const row of rows)row.style.minHeight=(h(row)+Math.min(spare,card?78:65))+'px';
          if(!fits())for(const row of rows)row.style.minHeight='';
        }
        return {ok:true,items:rows.length,layout:flavor||'normal'};
      }
      return {ok:false,tall:rows.map((e,i)=>[i+1,h(e)]).sort((a,b)=>b[1]-a[1]).slice(0,3).map(x=>x[0])};
    });
    check(result.ok,'单页空间不足。请精简标题、摘要或第 '+result.tall?.join('、')+' 条，保留全部项目。');
    check(result.items===data.items.length,'条目不完整');
    await page.pdf({path:pdf,format:'A4',preferCSSPageSize:true,printBackground:true});
    await browser.close();browser=null;
    const opt={env,encoding:'utf8',stdio:['ignore','pipe','pipe']};
    const info=execFileSync('pdfinfo',[pdf],opt);
    check(/^Pages:\s+1\s*$/m.test(info)&&/Page size:.*A4/.test(info),'PDF 未通过单页 A4 校验，请精简内容');
    const python = require('node:child_process').spawnSync('python3',['-B','-c','import pypdf'],opt);
    if(python.status===0) execFileSync('python3',['-B',path.join(__dirname,'normalize.py'),pdf],opt);
    execFileSync('pdftoppm',['-png','-scale-to','2600','-singlefile',pdf,path.join(tmp,'page')],opt);
    const b=fs.readFileSync(png);
    check(b.readUInt32BE(20)===2600&&b.readUInt32BE(16)>1800,'PNG 尺寸异常');
    fs.mkdirSync(path.dirname(file),{recursive:true});
    fs.copyFileSync(pdf,file+'.pdf',fs.constants.COPYFILE_EXCL);
    fs.copyFileSync(png,file+'.png',fs.constants.COPYFILE_EXCL);
    const files=exts.map(e=>file+'.'+e);
    if(data.wechat){
      fs.writeFileSync(copy,data.wechat.trim()+'\n',{flag:'wx'});
      files.push(copy);
    }
    console.log(JSON.stringify({...result,pages:1,png:[b.readUInt32BE(16),b.readUInt32BE(20)],files}));
  } finally {
    if(browser)await browser.close();
    fs.rmSync(tmp,{recursive:true,force:true});
  }
}
render().catch(err=>{console.error(err.message);process.exitCode=1});
