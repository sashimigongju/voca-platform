export function normalizeName(value) {return String(value ?? '').normalize('NFKC').replace(/\u200b/g,'').replace(/\s+/g,'').toLowerCase().replace(/^day0*(\d+)$/i,(_,n)=>'day'+Number(n));}

export function resolveImportNames(bookId,names,entries) {
  const aliases={neunglyulBase:{'접사에따른혼동어휘':'접사에따른혼동어휘1','ly,s가붙은혼동어휘':'능률ly,s가붙은혼동어휘'}};
  const byKey=new Map();
  for(const entry of entries){const key=normalizeName(entry.name);if(!byKey.has(key))byKey.set(key,[]);byKey.get(key).push(entry.name);}
  const unknown=[],selected=new Set();
  for(const name of names){const key=normalizeName(name),matches=byKey.get(aliases[bookId]?.[key]??key);if(matches?.length===1)selected.add(matches[0]);else unknown.push(name);}
  return {names:entries.filter(e=>selected.has(e.name)).map(e=>e.name),unknown};
}

export function validateImport(data,books) {
  if(data?.type!=='ONLYONE_VOCA_DATA_V1'||typeof data.nonce!=='string'||!data.nonce.length||data.nonce.length>128||!Array.isArray(data.students)||data.students.length<1||data.students.length>100)return false;
  return data.students.every(item=>{
    if(!item||typeof item.name!=='string'||!item.name.trim()||item.name.length>50||!Object.prototype.hasOwnProperty.call(books,item.bookId)||!Array.isArray(item.names)||!item.names.length||item.names.length>80||item.names.some(x=>typeof x!=='string'||!x.trim()||x.length>90)||typeof item.examDate!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(item.examDate)||(item.school!==undefined&&(typeof item.school!=='string'||item.school.length>100)))return false;
    const d=new Date(item.examDate+'T00:00:00Z');return Number.isFinite(d.getTime())&&d.toISOString().slice(0,10)===item.examDate;
  });
}

export function importDisplayName(item,students) {
  const schools=new Set(students.filter(x=>x.name===item.name).map(x=>x.school||''));
  return schools.size>1&&item.school?`${item.name} (${item.school})`:item.name;
}
