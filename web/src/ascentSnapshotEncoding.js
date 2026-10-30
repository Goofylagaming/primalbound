// Lossless, bounded snapshot delta. Tags are persistence values, never catalog indexes.
const object=x=>x!==null&&typeof x==='object'&&!Array.isArray(x);
const fail=()=>{throw Error('Invalid Ascent snapshot encoding. Original save retained.');};
export function packSnapshot(value,base){
 if(JSON.stringify(value)===JSON.stringify(base))return [0];
 const literal=[1,value];let delta=literal;
 if(Array.isArray(value)&&Array.isArray(base))delta=[3,value.map((v,i)=>packSnapshot(v,base[i]))];
 else if(object(value)&&object(base))delta=[2,Object.entries(value).filter(([k,v])=>JSON.stringify(v)!==JSON.stringify(base[k])).map(([k,v])=>[k,packSnapshot(v,base[k])]),Object.keys(base).filter(k=>!Object.hasOwn(value,k))];
 return JSON.stringify(delta).length<JSON.stringify(literal).length?delta:literal;
}
export function unpackSnapshot(row,base,depth=0){
 if(depth>20||!Array.isArray(row)||row.length<1||row.length>3)fail();
 if(row[0]===0){if(row.length!==1||base===undefined)fail();return structuredClone(base);}
 if(row.length!==(row[0]===2?3:2))fail();
 if(row[0]===1)return structuredClone(row[1]);
 if(!Array.isArray(row[1])||row[1].length>128)fail();
 if(row[0]===3){if(!Array.isArray(base))fail();return row[1].map((r,i)=>unpackSnapshot(r,base[i],depth+1));}
 if(row[0]!==2||!object(base))fail();
 if(!Array.isArray(row[2])||row[2].length>128||row[2].some(k=>typeof k!=='string'||!Object.hasOwn(base,k)))fail();const result=structuredClone(base),seen=new Set();for(const k of row[2])delete result[k];for(const pair of row[1]){if(!Array.isArray(pair)||pair.length!==2||typeof pair[0]!=='string'||['__proto__','constructor','prototype'].includes(pair[0])||seen.has(pair[0]))fail();seen.add(pair[0]);result[pair[0]]=unpackSnapshot(pair[1],base[pair[0]],depth+1);}return result;
}
