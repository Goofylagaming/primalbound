export const validCompanionName=name=>typeof name==='string'&&name.length>=2&&name.length<=24&&!/[<>\u0000-\u001f\u007f]/.test(name);
