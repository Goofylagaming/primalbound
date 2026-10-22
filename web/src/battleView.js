// Pure presentation helpers; battle balance and saved progress stay in App.jsx.
const themes=[
 ["#9dcf79","#284d37","#b9cfa5"],
 ["#f9aa69","#553a30","#ffb77c"],
 ["#79d6bc","#204c58","#96ebd7"],
 ["#b8d9f7","#344d6a","#a4d5f2"],
 ["#c79ff7","#43335b","#a9a1db"],
 ["#c9a8ff","#34435f","#9bd4f0"],
 ["#e8c57b","#6c5630","#fbd792"],
 ["#6fcbb6","#24485b","#91d9d7"],
 ["#a1c5ff","#343f67","#bdd3fa"],
 ["#ab98d4","#263b37","#91bbb1"],
 ["#e3b99a","#4e3a31","#edd6af"],
 ["#d4d3fc","#36446d","#c9d3fe"],
 ["#92d9a5","#1b504b","#90e3c4"],
 ["#79bede","#2b4c60","#93bcca"],
 ["#e39ddb","#4e325c","#c3a1ed"],
 ["#e6c56e","#554b2c","#dfb76a"],
 ["#93c67b","#234c31","#a2c798"],
 ["#ed9870","#683b26","#e6ac7c"],
 ["#a9bcef","#314763","#c6d3ee"],
 ["#e5c28c","#583c2a","#e5cb96"]
];
export function battleAppearance(index){
 const i=Number.isFinite(index)?Math.min(19,Math.max(0,Math.floor(index))):0;
 const [glow,sky,mist]=themes[i];
 return {glow,sky,mist};
}
export function healthPercent(value,max){
 if(!Number.isFinite(value)||!Number.isFinite(max)||max<=0)return 0;
 return Math.min(100,Math.max(0,value/max*100));
}
export function battleHeadline(event,species){
 if(!event)return "YOUR PACK TAKES THE FIELD";
 if(event.stunned)return "ENEMY STUNNED · "+(species?.ability||"WARPACK STRIKE").toUpperCase();
 if(event.heal>0)return (species?.ability||"WARPACK").toUpperCase()+" · PACK RECOVERY";
 if(event.reply===0)return "WARPACK ATTACK · ENEMY CANNOT RETALIATE";
 return (species?.ability||"WARPACK STRIKE").toUpperCase()+" · ENEMY RETALIATES";
}
