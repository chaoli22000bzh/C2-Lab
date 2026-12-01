// Adaptation Outlook : références fictives uniquement, l'état reste dans StorageCore.
export function listStorageAttachments(storage,assetId){
 return storage.listReaders(assetId).filter(r=>r.available).flatMap(r=>{
  const result=storage.listFiles({assetId,letter:r.letter});
  return result.success?result.files.map(name=>({name,label:r.letter+" "+name})): [];
 });
}
