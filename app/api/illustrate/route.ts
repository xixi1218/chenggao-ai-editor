export async function POST(request:Request){
  try {
    const {key,model,prompt}=await request.json() as Record<string,string>;
    if(typeof key!=='string'||!key.trim()||typeof prompt!=='string'||!prompt.trim()||prompt.length>14000||typeof model!=='string'||!/^gpt-image-[\w.-]+$/.test(model))
      return Response.json({error:'请填写图像模型、密钥和绘图描述。'},{status:400});
    const response=await fetch('https://api.openai.com/v1/images/generations',{method:'POST',redirect:'error',headers:{'Content-Type':'application/json',Authorization:'Bearer '+key},body:JSON.stringify({model,prompt,size:'1536x1024',n:1,quality:'medium',output_format:'jpeg'}),signal:AbortSignal.timeout(180000)});
    if(!response.ok)return Response.json({error:'图像服务返回 '+response.status+'，请检查模型权限或账户额度。'},{status:502});
    const result=await response.json() as {data?:{b64_json?:string}[]};
    if(!result.data?.[0]?.b64_json)throw Error();
    return Response.json({src:'data:image/jpeg;base64,'+result.data[0].b64_json},{headers:{'Cache-Control':'no-store'}});
  }catch{return Response.json({error:'未能取得插图，请稍后重试。'},{status:502});}
}
