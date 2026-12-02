/** Local preparation only. No file reads, URLs, credentials or network calls. */
export interface UploadPart {number:number;offset:number;length:number}
const MiB=1024*1024;
export function multipartPlan(size:number,partSize=32*MiB):UploadPart[]{
 if(!Number.isSafeInteger(size)||size<=0||size>5*1024**4||!Number.isSafeInteger(partSize)||partSize<5*MiB||partSize>5*1024**3||Math.ceil(size/partSize)>10000)throw Error('Invalid multipart dimensions');
 return Array.from({length:Math.ceil(size/partSize)},(_,i)=>({number:i+1,offset:i*partSize,length:Math.min(partSize,size-i*partSize)}));
}
export function pendingParts(plan:readonly UploadPart[],receipts:readonly {number:number;length:number;etag:string}[]):UploadPart[]{
 if(new Set(receipts.map(r=>r.number)).size!==receipts.length)throw Error('Duplicate part receipt');
 for(const r of receipts){const p=plan.find(p=>p.number===r.number);if(!p||p.length!==r.length||typeof r.etag!=='string'||!r.etag.trim()||r.etag.length>512)throw Error('Invalid part receipt');}
 return plan.filter(p=>!receipts.some(r=>r.number===p.number)).map(p=>({...p}));
}
