// Common local static server for the browser tests.
const fs=require('node:fs');
const path=require('node:path');
const http=require('node:http');
const {chromium}=require('playwright');
const root=path.resolve(__dirname,'../dist');
const types={'.html':'text/html','.svg':'image/svg+xml','.css':'text/css','.js':'text/javascript','.mjs':'text/javascript','.woff2':'font/woff2','.json':'application/json','.png':'image/png','.jpg':'image/jpeg','.pdf':'application/pdf','.webp':'image/webp','.ttf':'font/ttf'};
let server;
async function start(){
  if(process.env.VOYAGE_BASE)return process.env.VOYAGE_BASE.replace(/\/?$/,'/');
  server=http.createServer((req,res)=>{
    let file;
    try {file=path.resolve(root,'.'+decodeURI(new URL(req.url,'http://127.0.0.1').pathname));}
    catch {res.writeHead(400).end();return;}
    if(!file.startsWith(root+path.sep)||!fs.statSync(file,{throwIfNoEntry:false})?.isFile()){
      res.writeHead(404).end();return;
    }
    res.writeHead(200,{'Content-Type':types[path.extname(file)]||'application/octet-stream'});
    fs.createReadStream(file).pipe(res);
  });
  await new Promise(done=>server.listen(0,'127.0.0.1',done));
  return 'http://127.0.0.1:'+server.address().port+'/';
}

async function run(verify){
  const base=await start(),binary=process.env.CHROMIUM_PATH||'/usr/bin/chromium';
  let browser;
  try {
    browser=await chromium.launch({
      headless:true, ...(fs.existsSync(binary)?{executablePath:binary}:{}),
      args:['--disable-dev-shm-usage']
    });
    await verify(browser,base);
  } finally {
    await browser?.close();
    server?.close();
  }
}
module.exports={run,root};
