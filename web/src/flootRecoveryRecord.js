export function restoreFlootRecord(raw){
 const m=raw?.flootMigration;
 if(!m)return {};
 if(m.format!==1||typeof m.original!=='string'||new TextEncoder().encode(m.original).length>100000)throw Error('Invalid legacy recovery archive');
 JSON.parse(m.original);
 return {flootMigration:structuredClone(m)};
}
