export function normalizeTrainingProject(project,dinos){
 if(!project||!dinos.some(dino=>dino.owned&&dino.id===project.id))return null;
 const {id,growth,gear}=project;
 if(!Number.isInteger(growth)||growth<1||growth>100||!Number.isInteger(gear)||gear<0||gear>3)return null;
 return {id,growth,gear};
}

