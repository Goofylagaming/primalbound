import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';

const PNG_SIGNATURE=Buffer.from([137,80,78,71,13,10,26,10]);
export const sha256=bytes=>createHash('sha256').update(bytes).digest('hex');

/** Validate the actual image container, not its filename. Native acceptance also
 * decodes every image and measures the new cutouts' actual alpha pixels. */
export function inspectPortraitImage(bytes,label='portrait'){
 assert.ok(Buffer.isBuffer(bytes)&&bytes.length>=32,label+': image is truncated');
 if(bytes.subarray(0,8).equals(PNG_SIGNATURE))return inspectPng(bytes,label);
 assert.equal(bytes.toString('ascii',0,4),'RIFF',label+': expected PNG or WebP bytes');
 assert.equal(bytes.toString('ascii',8,12),'WEBP',label+': expected WebP signature');
 assert.equal(bytes.readUInt32LE(4)+8,bytes.length,label+': incomplete RIFF container');
 let canvas=null,pixels=null,alphaChunk=false,animated=false,offset=12;
 while(offset<bytes.length){
  assert.ok(offset+8<=bytes.length,label+': truncated WebP chunk');
  const type=bytes.toString('ascii',offset,offset+4),length=bytes.readUInt32LE(offset+4),start=offset+8,end=start+length;
  assert.ok(end<=bytes.length,label+': WebP chunk exceeds file');
  const data=bytes.subarray(start,end);
  if(type==='VP8X'){
   assert.equal(length,10,label+': invalid VP8X header');
   assert.equal(canvas,null,label+': duplicate VP8X header');
   canvas={width:data.readUIntLE(4,3)+1,height:data.readUIntLE(7,3)+1,alpha:!!(data[0]&0x10)};
   animated=!!(data[0]&0x02);
  }else if(type==='VP8 '){
   assert.equal(pixels,null,label+': multiple image frames');
   assert.ok(length>=10&&data.subarray(3,6).equals(Buffer.from([0x9d,0x01,0x2a])),label+': invalid VP8 frame');
   pixels={width:data.readUInt16LE(6)&0x3fff,height:data.readUInt16LE(8)&0x3fff,alpha:false};
  }else if(type==='VP8L'){
   assert.equal(pixels,null,label+': multiple image frames');
   assert.ok(length>=5&&data[0]===0x2f,label+': invalid VP8L frame');
   pixels={width:1+(data[1]|((data[2]&0x3f)<<8)),height:1+((data[2]>>6)|(data[3]<<2)|((data[4]&0x0f)<<10)),alpha:!!(data[4]&0x10)};
  }else if(type==='ALPH'){
   assert.ok(length>1&&!alphaChunk,label+': invalid alpha chunk');alphaChunk=true;
  }else if(type==='ANIM'||type==='ANMF')animated=true;
  offset=end+(length&1);
 }
 assert.equal(offset,bytes.length,label+': invalid WebP chunk padding');
 assert.equal(animated,false,label+': portraits must be static images');
 assert.ok(pixels&&pixels.width>0&&pixels.height>0,label+': missing image frame');
 if(canvas){
  assert.equal(canvas.width,pixels.width,label+': frame/canvas width mismatch');
  assert.equal(canvas.height,pixels.height,label+': frame/canvas height mismatch');
  assert.equal(canvas.alpha,alphaChunk||pixels.alpha,label+': alpha header does not match image data');
 }
 return {format:'webp',width:pixels.width,height:pixels.height,alpha:alphaChunk||pixels.alpha};
}

function inspectPng(bytes,label){
 let offset=8,header=null,alpha=false,data=false,ended=false;
 while(offset<bytes.length){
  assert.ok(offset+12<=bytes.length,label+': truncated PNG chunk');
  const length=bytes.readUInt32BE(offset),type=bytes.toString('ascii',offset+4,offset+8),start=offset+8,end=start+length;
  assert.ok(end+4<=bytes.length,label+': PNG chunk exceeds file');
  if(type==='IHDR'){
   assert.equal(offset,8,label+': PNG must begin with IHDR');assert.equal(length,13,label+': invalid IHDR');
   header={width:bytes.readUInt32BE(start),height:bytes.readUInt32BE(start+4)};
   alpha=[4,6].includes(bytes[start+9]);
  }else if(type==='tRNS')alpha=true;
  else if(type==='IDAT')data=true;
  else if(type==='IEND'){assert.equal(length,0,label+': invalid IEND');ended=true;}
  else assert.notEqual(type,'acTL',label+': portraits must be static images');
  offset=end+4;
  if(ended)break;
 }
 assert.ok(header&&header.width>0&&header.height>0&&data&&ended,label+': incomplete PNG image');
 assert.equal(offset,bytes.length,label+': bytes after PNG end');
 return {format:'png',...header,alpha};
}
