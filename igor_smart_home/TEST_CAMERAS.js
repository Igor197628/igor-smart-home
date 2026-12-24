const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const script=fs.readFileSync('web/app.js','utf8');
const parser=script.slice(script.indexOf('async function readCameraFrames('),script.indexOf('function cameraCard('));
const read=vm.runInNewContext(parser+';readCameraFrames',{Uint8Array,Error});
(async()=>{
 const jpeg=Uint8Array.from([255,216,1,2,3,255,217]),prefix=Buffer.from('--boundary\nContent-Type: image/jpeg\n\n');
 const bytes=Buffer.concat([prefix,jpeg,Buffer.from('\r\n'),prefix,jpeg]);let pos=0,frames=[];
 const stream=new ReadableStream({pull(c){if(pos>=bytes.length){c.close();return}c.enqueue(new Uint8Array(bytes.subarray(pos,pos+3)));pos+=3}});
 await read(new Response(stream,{headers:{'Content-Type':'multipart/x-mixed-replace; boundary=--boundary'}}),frame=>frames.push([...frame]));
 assert.deepEqual(frames,[[...jpeg],[...jpeg]]);
 await assert.rejects(read(new Response('bad',{status:502,headers:{'Content-Type':'application/json'}}),()=>{}),/502/);
 console.log('OK: MJPEG fragmentado, límites y error HTTP.');
})().catch(e=>{console.error(e);process.exit(1)});
