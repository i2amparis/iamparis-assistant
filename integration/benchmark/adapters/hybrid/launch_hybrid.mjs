// Dedicated engineering-pilot launcher. It imports the real server entry point,
// with a new DB and active hybrid routing enabled. Enforce loopback at TCP listen.
import fs from 'node:fs';
import path from 'node:path';
import net from 'node:net';
import { execFileSync } from 'node:child_process';
import { pathToFileURL, fileURLToPath } from 'node:url';

const PORT=3014, HOST='127.0.0.1';
const flags={IAM_HYBRID_DISCOVERY_ENABLED:'1',IAM_HYBRID_DISCOVERY_MODE:'active',IAM_DISCOVERY_ACTIVE_ENABLED:'1',IAM_DISCOVERY_SHADOW_ENABLED:'0',IAM_DISCOVERY_ACTIVE_LIVE:'0',IAM_DISCOVERY_SHADOW_LIVE:'0',IAM_DISCOVERY_BASE_URL:'http://127.0.0.1:8000',IAM_DISCOVERY_ACTIVE_BUDGET_MS:'5000'};
const git=(root,...args)=>execFileSync('git',['-C',root,...args],{encoding:'utf8'}).trim();
const require=(ok,msg)=>{if(!ok)throw new Error(msg)};
function outside(child,parent){const rel=path.relative(parent,child);return rel.startsWith('..'+path.sep)||rel==='..'||path.isAbsolute(rel)}

// Standard Node listen overloads used by HTTP servers; reject other binds.
export function loopbackArgs(args,port=PORT){
  const first=args[0], cb=args.findLast(x=>typeof x==='function');
  let opts;
  if(first&&typeof first==='object'&&!Array.isArray(first)){
    require(!('path' in first)&&!('fd' in first)&&Number(first.port)===port,'unexpected listen options');
    opts={...first,port,host:HOST};
  }else{
    require((typeof first==='number'||typeof first==='string')&&Number(first)===port,'unexpected listen port');
    const backlog=args.slice(1).find(x=>typeof x==='number');
    opts={port,host:HOST,...(backlog===undefined?{}:{backlog})};
  }
  return cb?[opts,cb]:[opts];
}

async function main(){
  const [rootArg,dirArg]=process.argv.slice(2);
  require(rootArg&&dirArg,'usage: node --experimental-strip-types launch_hybrid.mjs REPO FRESH_SERVER_DIR');
  const root=fs.realpathSync(rootArg),parent=fs.realpathSync(path.dirname(path.resolve(dirArg))),dir=path.join(parent,path.basename(dirArg));
  require(git(root,'rev-parse','--short=7','HEAD')==='3657462','unexpected TypeScript HEAD');
  const branch=git(root,'branch','--show-current');require(branch==='feature/hybrid-discovery-v1','unexpected branch');
  require(!git(root,'status','--porcelain'),'TypeScript worktree must be clean');
  require(outside(dir,root)&&outside(dir,path.join(path.dirname(root),'iam-data-chatbot')),'server directory must be outside repositories');
  require(!fs.existsSync(dir),'server directory must be fresh');
  const entry=path.join(root,'apps/server/src/index.ts');require(fs.statSync(entry).isFile(),'server entry missing');
  const key=process.env.IAM_DISCOVERY_API_KEY;require(key&&key.trim()===key,'local discovery key required');
  const preflight=await fetch(flags.IAM_DISCOVERY_BASE_URL+'/api/v1/capabilities',{headers:{'X-API-Key':key},redirect:'error',signal:AbortSignal.timeout(10000)});
  require(preflight.status===200,'discovery capabilities preflight HTTP '+preflight.status);
  const capabilities=await preflight.json();require(capabilities.schema_version==='1.0'&&capabilities.engine==='iam-data-chatbot'&&/^[a-f0-9]{64}$/.test(capabilities.source_digest),'invalid discovery capabilities preflight');
  console.log('DISCOVERY PREFLIGHT: HTTP 200; digest='+capabilities.source_digest);
  fs.mkdirSync(dir,{mode:0o700});
  const db=path.join(dir,'conversations.db'),receipt=path.join(dir,'receipt.json');
  process.umask(0o077);
  Object.assign(process.env,flags,{PORT:String(PORT),DATABASE_PATH:db,HOST,ALLOWED_HOSTS:'127.0.0.1,127.0.0.1:3014,localhost,localhost:3014'});
  process.chdir(root);
  const original=net.Server.prototype.listen;let listenCount=0;
  net.Server.prototype.listen=function(...args){
    require(++listenCount===1,'unexpected additional server listener');
    const safe=loopbackArgs(args);
    this.once('listening',()=>{
      const address=this.address();
      require(address&&address.address===HOST&&address.port===PORT,'loopback enforcement failed');
      require(Object.entries(flags).every(([k,v])=>process.env[k]===v),'hybrid flags changed');
      require(process.env.DATABASE_PATH===db,'database path changed');
      require(fs.existsSync(db)&&fs.statSync(db).isFile(),'isolated DB was not created');
      const record={status:'listening',root,head:git(root,'rev-parse','HEAD'),branch,pid:process.pid,address:HOST,port:PORT,database_path:db,flags,discovery_preflight_digest:capabilities.source_digest,started_at:new Date().toISOString()};
      fs.writeFileSync(receipt,JSON.stringify(record,null,2)+'\n',{flag:'wx',mode:0o600});
      console.log('HYBRID BENCHMARK SERVER READY: http://127.0.0.1:3014');
      console.log('RECEIPT: '+receipt);
    });
    return original.apply(this,safe);
  };
  console.log('Starting real TypeScript server; hybrid active; new private database.');
  await import(pathToFileURL(entry).href);
}
if(process.argv[1]&&path.resolve(process.argv[1])===path.resolve(fileURLToPath(import.meta.url))){
  main().catch(e=>{console.error('STARTUP FAILED:',e.message);process.exitCode=1;});
}
