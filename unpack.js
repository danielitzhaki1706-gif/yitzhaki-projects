// The model travels in losslessly transformed blocks. The native loader receives
// the exact source GLB, including its original index order, offsets and metadata.
function restore(data) {
  const n=new DataView(data).getUint32(0,true);
  const [len,method,table,other]=JSON.parse(new TextDecoder().decode(new Uint8Array(data,4,n)));
  if(method!=='delta'||len>80000000)throw Error('Invalid model layout');
  const output=new Uint8Array(len);
  let start=4+n;
  for(const [size,lanes,views] of table){
    const width=size*lanes;
    const total=views.reduce((sum,v)=>sum+v[1],0);
    const bytes=new Uint8Array(data,start,total);
    const flat=new Uint8Array(total);
    const count=total/width;
    for(let col=0;col<width;col++){
      for(let j=col,k=col*count;j<total;j+=width)flat[j]=bytes[k++];
    }
    const numbers=size===4?new Uint32Array(flat.buffer):size===2?new Uint16Array(flat.buffer):flat;
    for(let j=lanes;j<numbers.length;j++)numbers[j]+=numbers[j-lanes];
    let cursor=0;
    for(const [offset,length] of views){
      output.set(flat.subarray(cursor,cursor+length),offset);
      cursor+=length;
    }
    start+=total;
  }
  for(const [offset,length] of other){
    output.set(new Uint8Array(data,start,length),offset);
    start+=length;
  }
  if(start!==data.byteLength)throw Error('Incomplete model');
  return output.buffer;
}
self.onmessage=async ({data:{packed,record}})=>{
  try {
    const plain=await new Response(packed.stream().pipeThrough(new DecompressionStream('deflate'))).arrayBuffer();
    const bytes=record[4]?restore(plain):plain;
    if(bytes.byteLength!==record[3])throw Error('Incomplete model');
    if(self.crypto?.subtle){
      const digest=new Uint8Array(await crypto.subtle.digest('SHA-256',bytes));
      if(Array.from(digest,x=>x.toString(16).padStart(2,'0')).join('')!==record[5])throw Error('Incorrect model revision');
    }
    postMessage({bytes},[bytes]);
  } catch(err){postMessage({error:err.message})}
};