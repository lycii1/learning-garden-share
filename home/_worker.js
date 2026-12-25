export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);
    const CORS={'Access-Control-Allow-Origin':'*','Access-Control-Allow-Headers':'Content-Type','Access-Control-Allow-Methods':'GET,POST,DELETE,OPTIONS'};
    if (url.pathname.startsWith('/api/') && request.method === 'OPTIONS') return new Response(null,{headers:CORS});
    if (url.pathname === '/api/history' && env.DB) {
      await env.DB.prepare('CREATE TABLE IF NOT EXISTS chats(id INTEGER PRIMARY KEY AUTOINCREMENT, topic TEXT, q TEXT, a TEXT, ts INTEGER)').run();
      if (request.method==='POST'){let {topic,q,a}=await request.json();
        if(env.GEMINI_API_KEY){try{const cr=await fetch('https://generativelanguage.googleapis.com/v1beta/models/gemini-4-hydrogen:generateContent',{method:'POST',headers:{'Content-Type':'application/json','x-goog-api-key':env.GEMINI_API_KEY},body:JSON.stringify({contents:[{parts:[{text:'把下面的小学生问题分类，只回复一个词：数学、英语、语文、其他。问题：'+(q||'')+' 回答开头：'+(a||'').slice(0,100)}]}]})});
        const cd=await cr.json();const ct=cd.candidates?.[0]?.content?.parts?.map(x=>x.text).join('')||'';
        const m=ct.match(/数学|英语|语文|其他/);if(m)topic=m[0];}catch(e){}}
        await env.DB.prepare('INSERT INTO chats(topic,q,a,ts) VALUES(?,?,?,?)').bind(topic||'其他',q||'',a||'',Date.now()).run();
        return Response.json({ok:true},{headers:CORS});}
      if (request.method==='GET'){const {results}=await env.DB.prepare('SELECT id,topic,q,a,ts FROM chats ORDER BY ts DESC LIMIT 200').all();
        return Response.json({items:results},{headers:CORS});}
      if (request.method==='DELETE'){const id=url.searchParams.get('id');
        if(id)await env.DB.prepare('DELETE FROM chats WHERE id=?').bind(id).run();
        return Response.json({ok:true},{headers:CORS});}
    }

    if (url.pathname === '/api/profile' && env.DB) {
      await env.DB.prepare('CREATE TABLE IF NOT EXISTS events(id INTEGER PRIMARY KEY AUTOINCREMENT, subject TEXT, topic TEXT, result TEXT, detail TEXT, ts INTEGER)').run();
      if (request.method==='POST'){const {subject,topic,result,detail}=await request.json();
        await env.DB.prepare('INSERT INTO events(subject,topic,result,detail,ts) VALUES(?,?,?,?,?)').bind(subject||'其他',(topic||'').slice(0,120),result||'',(detail||'').slice(0,300),Date.now()).run();
        return Response.json({ok:true},{headers:CORS});}
      if (request.method==='GET'){const since=Date.now()-30*864e5;
        const weak=await env.DB.prepare("SELECT subject,topic,COUNT(*) c FROM events WHERE result='wrong' AND ts>? GROUP BY subject,topic ORDER BY c DESC LIMIT 20").bind(since).all();
        const stat=await env.DB.prepare("SELECT subject,result,COUNT(*) c FROM events WHERE ts>? GROUP BY subject,result").bind(since).all();
        const recent=await env.DB.prepare('SELECT subject,topic,result,detail,ts FROM events ORDER BY ts DESC LIMIT 50').all();
        return Response.json({weak:weak.results,stat:stat.results,recent:recent.results},{headers:CORS});}
    }
    if (url.pathname === '/api/ask' && request.method === 'OPTIONS') return new Response(null,{headers:{'Access-Control-Allow-Origin':'*','Access-Control-Allow-Headers':'Content-Type','Access-Control-Allow-Methods':'POST'}});
    if (url.pathname === '/api/ask' && request.method === 'POST') {
      const {question, image} = await request.json();
      if (!env.GEMINI_API_KEY) return Response.json({error:'老师还没开通，请家长先设置 GEMINI_API_KEY。'},{headers:{'Access-Control-Allow-Origin':'*'}});
      let weakTxt='';
      if(env.DB){try{await env.DB.prepare('CREATE TABLE IF NOT EXISTS events(id INTEGER PRIMARY KEY AUTOINCREMENT, subject TEXT, topic TEXT, result TEXT, detail TEXT, ts INTEGER)').run();
        const w=await env.DB.prepare("SELECT subject,topic,COUNT(*) c FROM events WHERE result='wrong' AND ts>? GROUP BY subject,topic ORDER BY c DESC LIMIT 5").bind(Date.now()-30*864e5).all();
        if(w.results.length)weakTxt='她近30天常错：'+w.results.map(x=>x.subject+'·'+x.topic+'('+x.c+'次)').join('；')+'。讲解时留意这些易错点。';}catch(e){}}
      const parts=[{text:`你是学生（同学，12岁，六年级）的私人老师，是家长的 AI 分身。用小朋友能懂的中文直接分步讲解，简洁，控制在300字以内。不要出现“引导思路”“解题思路”“提示”等标题或指令性文字，不要复述题目要求。最后可以出一道类似小练习，用“练一练：”开头。${weakTxt}问题：${question||'请讲解图片里的题目'}`}];
      if(image){const m=image.match(/^data:(.+);base64,(.+)$/);if(m)parts.push({inline_data:{mime_type:m[1],data:m[2]}});}
      const r=await fetch('https://generativelanguage.googleapis.com/v1beta/models/gemini-4-hydrogen:generateContent',{
        method:'POST',headers:{'Content-Type':'application/json','x-goog-api-key':env.GEMINI_API_KEY},
        body:JSON.stringify({contents:[{parts}]})});
      const d=await r.json();
      const answer=d.candidates?.[0]?.content?.parts?.map(p=>p.text).join('')||('老师没看清，换个角度再拍一张。'+(d.error?(' ['+d.error.status+': '+d.error.message+']'):''));
      if(env.DB&&ctx){ctx.waitUntil((async()=>{try{let subj='其他',topic=(question||'图片题').slice(0,60);
        if(env.GEMINI_API_KEY){const cr=await fetch('https://generativelanguage.googleapis.com/v1beta/models/gemini-4-hydrogen:generateContent',{method:'POST',headers:{'Content-Type':'application/json','x-goog-api-key':env.GEMINI_API_KEY},body:JSON.stringify({contents:[{parts:[{text:'把小学生问题归类，只回复格式 科目|知识点，科目限数学/英语/语文/其他，知识点不超过10字。问题：'+(question||'图片题')+' 回答开头：'+answer.slice(0,120)}]}]})});
        const cd=await cr.json();const ct=(cd.candidates?.[0]?.content?.parts?.map(x=>x.text).join('')||'').trim();
        const m=ct.match(/(数学|英语|语文|其他)\|(.{1,20})/);if(m){subj=m[1];topic=m[2].trim();}}
        await env.DB.prepare('INSERT INTO events(subject,topic,result,detail,ts) VALUES(?,?,?,?,?)').bind(subj,topic,'asked',(question||'图片题').slice(0,200),Date.now()).run();}catch(e){}})());}
      return Response.json({answer},{headers:{'Access-Control-Allow-Origin':'*'}});
    }

    if (url.pathname === '/api/tts' && request.method === 'POST') {
      const {text} = await request.json();
      if (!env.GEMINI_API_KEY) return Response.json({error:'no key'},{headers:CORS});
      const r=await fetch('https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash-preview-tts:generateContent',{
        method:'POST',headers:{'Content-Type':'application/json','x-goog-api-key':env.GEMINI_API_KEY},
        body:JSON.stringify({contents:[{parts:[{text:'用标准普通话、亲切的家长语气朗读下面内容：'+(text||'').slice(0,800)}]}],
        generationConfig:{responseModalities:['AUDIO'],speechConfig:{voiceConfig:{prebuiltVoiceConfig:{voiceName:'Charon'}}}}})});
      const d=await r.json();
      const part=d.candidates?.[0]?.content?.parts?.find(x=>x.inlineData);
      if(!part) return Response.json({error:'tts failed',detail:d.error?.message||''},{headers:CORS});
      return Response.json({audio:part.inlineData.data,mime:part.inlineData.mimeType},{headers:CORS});
    }
    return env.ASSETS.fetch(request);
  }
}
