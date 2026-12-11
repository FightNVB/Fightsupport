const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const worker=fs.readFileSync(require('node:path').join(__dirname,'../ControlEngine/scrapers/fp_total/scraper_fp_refresh_queue.js'),'utf8');
const item=worker.slice(worker.indexOf('async function processItem('),worker.indexOf('async function main('));

test('NVB source-only processing skips Terminator and records completion after the source run',async()=>{
  for(const [role,status,expected] of [
    ['nvb_control_source','completed',['scrape','done']],
    ['nvb_control_source','failed',['scrape','error']],
    ['admin','completed',['scrape','terminator','done']],
  ]){
    const stages=[];
    const evaluate=vm.runInNewContext(item+'\nprocessItem',{
      QUEUE_ROLE:role,
      runTotalForVa:async()=>stages.push('scrape'),
      latestRetryRunForVa:async()=>({id:'fictieve-syncrun',status}),
      terminateVaNumbers:async()=>{stages.push('terminator');return {};},
      finishItem:async(_item,status)=>stages.push(status),
      console:{log(){},warn(){},error(){}},
    });
    await evaluate({id:'fictieve-queuepost',va:'12345'});
    assert.deepEqual(stages,expected);
  }
});
