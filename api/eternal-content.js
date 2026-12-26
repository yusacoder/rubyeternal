/* Read-only Vercel function: exact host locked at source, no secrets, no writes. */
const cms = require("../eternal-cms.js");
const HOST = "ruby.eternalproduction.net";
module.exports = async function handler(req,res) {
  res.setHeader("Cache-Control","private, no-store");
  res.setHeader("X-Content-Type-Options","nosniff");
  res.setHeader("Content-Type","application/json; charset=utf-8");
  if (req.method !== "GET") {res.setHeader("Allow","GET");return res.status(405).json({error:"Method not allowed"});}
  const controller = new AbortController();
  const timer = setTimeout(()=>controller.abort(),5000);
  try {
    const url = new URL("/api/public/site",cms.portal);
    url.searchParams.set("hostname",HOST);
    const upstream=await fetch(url,{redirect:"error",cache:"no-store",signal:controller.signal,headers:{Accept:"application/json"}});
    if (!upstream.ok) return res.status(upstream.status===404?404:503).json({error:"Approved content unavailable"});
    if (Number(upstream.headers.get("content-length"))>65536 || !upstream.body) return res.status(503).json({error:"Invalid content"});
    const reader=upstream.body.getReader();const chunks=[];let received=0;
    for (;;) {const {done,value}=await reader.read();if(done)break;received+=value.byteLength;if(received>65536){await reader.cancel();return res.status(503).json({error:"Invalid content"});}chunks.push(Buffer.from(value));}
    const approved=cms.publicProjection(JSON.parse(Buffer.concat(chunks).toString("utf8")),HOST);
    if (!approved) return res.status(503).json({error:"Invalid approved content"});
    // Return only content; no revision metadata, owner IDs, drafts or server credentials.
    return res.status(200).json(approved);
  } catch (_) {return res.status(503).json({error:"Approved content unavailable"});}
  finally {clearTimeout(timer);}
};
