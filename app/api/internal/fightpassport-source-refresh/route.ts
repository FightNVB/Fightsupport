import {POST as queueRefresh} from '../fightpassport-refresh/route';

export const runtime='nodejs';
export const dynamic='force-dynamic';

export async function POST(req:Request){
  const body=await req.clone().json().catch(()=>null);
  if(body?.mode!=='source-only')return Response.json({ok:false,error:'Ongeldige vernieuwingsmodus.'},{status:400});
  return queueRefresh(req);
}
