(() => {
 let decoder;
 window.decodeModel=async ({parts,bytes})=>{
  decoder??=new Promise((resolve,reject)=>{
   const tag=document.createElement('script');
   tag.src='assets/fflate.min.js';tag.onload=()=>resolve(window.fflate);tag.onerror=reject;
   document.head.append(tag);
  });
  const lib=await decoder,output=new Uint8Array(bytes);
  let offset=0;
  for(const [path,length] of parts){
   const result=await fetch(path,{cache:'reload'});
   if(!result.ok)throw Error('Missing model part');
   const data=lib.gunzipSync(new Uint8Array(await result.arrayBuffer()));
   if(data.length!==length)throw Error('Incomplete model part');
   output.set(data,offset);offset+=length;
  }
  if(offset!==bytes)throw Error('Incomplete model');
  return output.buffer;
 };
})();