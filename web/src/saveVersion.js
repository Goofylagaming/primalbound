export const SAVE_FORMAT_VERSION=35;

export function getSaveFormatVersion(save){
 if(!save||typeof save!=="object"||Array.isArray(save))return null;
 if(!Object.prototype.hasOwnProperty.call(save,"version"))return 0;
 const version=save.version;
 return typeof version==="number"&&Number.isSafeInteger(version)&&version>=0?version:null;
}

export function assertSupportedSaveVersion(save){
 const version=getSaveFormatVersion(save);
 if(version===null){
  throw Object.assign(new Error("Invalid save format version. No progress changed."),{code:"INVALID_SAVE_VERSION"});
 }
 if(version>SAVE_FORMAT_VERSION){
  throw Object.assign(new Error("Update Primalbound to load this newer save (format "+version+"). No progress changed."),{code:"UNSUPPORTED_SAVE_VERSION",saveVersion:version});
 }
 return version;
}
