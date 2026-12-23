// A null phase identifies a clear. Preserve the points and grade at submission.
// Never group by initials, build, simulation or scoring version.
const order='(phase IS NULL) DESC, total DESC, ms, hits, perfect DESC, id';
const ranking='ROW_NUMBER() OVER (PARTITION BY boss, owner ORDER BY '+order+') AS place';
const topTen=`SELECT name, total, grade AS rank, phase, ms FROM (
  SELECT *, ${ranking} FROM scores WHERE boss=?
) WHERE place=1 ORDER BY ${order} LIMIT 10`;
const prune=`DELETE FROM scores WHERE id IN (
  SELECT id FROM (SELECT id, created, ${ranking} FROM scores)
  WHERE place>1 AND created < unixepoch('now','-30 days')
)`;
const insert=`INSERT INTO scores
  (owner,submission,build,simulation,scoring,boss,name,total,grade,phase,ms,hits,perfect)
  VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?) ON CONFLICT(owner,submission) DO NOTHING`;

const matches=(pattern,value)=>typeof value==='string'&&pattern.test(value);
const count=n=>Number.isSafeInteger(n)&&n>=0;
// Only constrain the wire format. No fight rules, grade thresholds or replay validation.
function scoreFields(s){
  if(!s||!matches(/^[a-f0-9]{32}$/,s.submission)||!matches(/^[A-Z]{3}$/,s.name)||
    ![s.build,s.simulation].every(id=>matches(/^[\w.-]{1,64}$/,id))||
    ![s.scoring,s.total,s.ms,s.hits,s.perfect].every(count)||
    !(s.phase===null?matches(/^[A-Z]{1,4}$/,s.rank):count(s.phase)&&s.rank===null))return null;
  return [s.submission,s.build,s.simulation,s.scoring,s.name,s.total,s.rank,s.phase,s.ms,s.hits,s.perfect];
}
async function ownerKey(request){
  const token=request.headers.get('Authorization')?.match(/^Bearer ([a-f0-9]{64})$/)?.[1];
  if(!token)return null;
  const digest=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(token));
  return Array.from(new Uint8Array(digest),n=>n.toString(16).padStart(2,'0')).join('');
}

export default {
  async scheduled(event,env){
    await env.DB.prepare(prune).run();
  },
  async fetch(request,env){
    const origin=request.headers.get('Origin');
    if(origin&&!['https://amueller-89.github.io','null'].includes(origin))return new Response(null,{status:403});
    const headers={
      'Access-Control-Allow-Origin':origin||'*',
      'Access-Control-Allow-Methods':'GET, POST, DELETE, OPTIONS',
      'Access-Control-Allow-Headers':'Authorization, Content-Type',
      'Access-Control-Max-Age':'86400',
      'Cache-Control':'no-store',
      'Vary':'Origin'
    };
    const empty=status=>new Response(null,{status,headers});
    const method=request.method;
    if(method==='OPTIONS')return empty(204);
    const path=new URL(request.url).pathname;
    const boss=path.match(/^\/v1\/scores\/([a-z0-9_-]{1,48})$/)?.[1];
    const remove=method==='DELETE'&&path==='/v1/scores';
    if(!remove&&(!boss||!['GET','POST'].includes(method)))return empty(404);
    try{
      if(method==='GET'){
        const {results}=await env.DB.prepare(topTen).bind(boss).all();
        return Response.json(results,{headers});
      }
      const owner=await ownerKey(request);
      if(!owner)return empty(401);
      if(remove){
        await env.DB.prepare('DELETE FROM scores WHERE owner=?').bind(owner).run();
      }else{
        if(Number(request.headers.get('Content-Length'))>2048)return empty(413);
        const fields=scoreFields(await request.json().catch(()=>null));
        if(!fields)return empty(400);
        const [submission,build,simulation,scoring,...stats]=fields;
        await env.DB.prepare(insert).bind(owner,submission,build,simulation,scoring,boss,...stats).run();
      }
      return empty(204);
    }catch{return empty(503)}
  }
};
