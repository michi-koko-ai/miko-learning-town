// Print the editable, standalone HTML edition with its CJK fonts and links.
// In the repository root run python3 build.py, then npm run workbook.
const {chromium}=require('playwright');
const fs=require('node:fs');
const path=require('node:path');
const assert=require('node:assert/strict');

(async()=>{
  const root=path.resolve(__dirname,'..');
  const html=path.join(root,'dist/voyage/workbook.html');
  const pdf=path.resolve(process.argv[2]||path.join(root,'output/pdf/Miko-Agent-Workbook.pdf'));
  const binary=process.env.CHROMIUM_PATH||'/usr/bin/chromium';
  const browser=await chromium.launch({headless:true,...(fs.existsSync(binary)?{executablePath:binary}:{})});
  try{
    const page=await browser.newPage({viewport:{width:1000,height:1250},locale:'zh-CN'});
    await page.route('https://**/*',route=>route.abort());
    await page.emulateMedia({media:'print'});
    await page.setContent(fs.readFileSync(html,'utf8'));
    await page.evaluate(()=>document.fonts.ready);
    const report=await page.evaluate(()=>{
      const sheets=[...document.querySelectorAll('.sheet')];
      const invalid=[...document.querySelectorAll('a[href^="#"]')].filter(e=>!document.getElementById(e.hash.slice(1))).map(e=>e.hash);
      const bad=sheets.flatMap((sheet,i)=>{
        const body=sheet.querySelector('.inside')||sheet;
        const clipped=body.scrollHeight-body.clientHeight;
        const narrow=[...sheet.querySelectorAll('.space')].filter(e=>e.clientHeight<48).map(e=>e.clientHeight);
        const horizontal=[...sheet.querySelectorAll('h1,h2,div,a,p')].filter(e=>e.clientWidth>0&&e.scrollWidth>e.clientWidth+2);
        return (clipped>2||narrow.length||horizontal.length)?[{page:i+1,clipped,narrow,horizontal:horizontal.map(e=>e.className)}]:[];
      });
      return {pages:sheets.length,invalid,bad};
    });
    console.log(JSON.stringify(report));
    assert.equal(report.pages,100);
    assert.deepEqual(report.invalid,[]);
    assert.deepEqual(report.bad,[],'Adjust print layout before exporting');
    fs.mkdirSync(path.dirname(pdf),{recursive:true});
    await page.pdf({path:pdf,printBackground:true,preferCSSPageSize:true,tagged:true,outline:true});
    console.log(pdf);
  } finally {await browser.close();}
})().catch(e=>{console.error(e);process.exit(1);});
