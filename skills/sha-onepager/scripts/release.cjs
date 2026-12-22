// Same-scope timing rows only. No fallback data or cross-release calculations.
module.exports=function release(d,refs,{esc,text,check,header}){
  const link=d.homepage?new URL(d.homepage):null;
  if(link)check(link.protocol==='https:'&&!link.username&&!link.password,'请使用无凭据的 HTTPS 入口');
  const subtitle=d.subtitle?'<span>'+esc(d.subtitle)+'</span>':'';
  const intro='<div><h1>'+esc(d.title)+subtitle+'</h1><p class="lead"><strong>'+esc(d.focus||'')+'</strong>'+esc(d.summary||'')+'</p></div>';
  let number=0;
  const section=(title,body)=>'<section><h2><em>0'+(++number)+'</em>'+esc(title)+'</h2>'+body+'</section>';
  let parts='';
  const c=d.comparison;
  if(c){
    check(text(c.before)&&text(c.after)&&text(c.scope)&&Array.isArray(c.rows)&&c.rows.length,'请注明两版名称、测试口径和毫秒数据');
    const body=c.rows.map(({label,before:a,after:b})=>{
      check(text(label)&&Number.isFinite(a)&&a>0&&Number.isFinite(b)&&b>=0,'耗时须为毫秒数，基准必须大于零');
      const delta=Number((a-b).toFixed(3)), rate=Math.abs(a-b)*100/a;
      const amount=(delta>0?'省 ':delta<0?'多 ':'')+Math.abs(delta)+' 毫秒';
      const pct=a===b?'持平':(a<b?'↑ ':'↓ ')+(rate<1?'＜1':Math.round(rate))+'%';
      return '<div class="timing'+(b>a?' slower':'')+'"><strong>'+esc(label)+'</strong><span>'+a+'</span><b>'+b+'</b><span>'+amount+'</span><div class="bar"><i style="width:'+Math.min(rate,100)+'%"></i></div><b>'+pct+'</b></div>';
    }).join('');
    parts+=section(c.title||'相比上一版，等待时间有何变化？','<div class="timings"><div class="timing th"><span>'+esc(c.role||'操作')+'</span><span>'+esc(c.before)+'</span><span>'+esc(c.after)+'</span><span>用时差</span><span>耗时变化</span></div>'+body+'</div><p class="note">'+esc(c.scope)+'</p>');
  }
  const cards=d.items.map(row=>{
    check(text(row.title)&&text(row.text),'每个模块需提供标题和说明');
    return '<div class="module"><h3>'+esc(row.title)+'</h3>'+esc(row.text)+'</div>';
  }).join('');
  parts+=section(d.itemsTitle||'日常使用有哪些变化？','<div class="modules">'+cards+'</div>'+(d.itemsNote?'<p class="note">'+esc(d.itemsNote)+'</p>':''));
  const p=d.process;
  if(p){
    check(text(p.title)&&Array.isArray(p.steps)&&p.steps.length&&p.steps.every(text),'请核对流程标题及步骤');
    const steps=p.steps.map(esc).join(' <span>→</span> ');
    const lines=(p.notes||[]).map(r=>'<p class="line"><b>'+esc(r.title)+'</b>'+esc(r.text)+'</p>').join('');
    parts+=section(p.title,'<div class="flow">'+steps+'</div>'+lines);
  }
  const tip=d.next?'<div class="tip">'+esc(d.next)+'</div>':'';
  const access=link?'<a class="access" href="'+esc(link.href)+'"><strong>'+esc(d.homeLabel||'查看详情')+' ↗</strong><div>'+esc(link.href)+'</div>'+tip+'</a>':(tip?'<div class="bottom">'+esc(d.next)+'</div>':'');
  return '<div class="paper" data-release>'+header+'<main>'+intro+parts+access+'</main><footer><div class="foot"><span>'+(refs?'依据　'+refs:'')+'</span><span>'+esc(d.category||'版本复盘')+'　01 / 01</span></div></footer></div>';
};
