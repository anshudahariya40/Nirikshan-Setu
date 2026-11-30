export const apiConfig={base:"/api",mode:"demo"};
export const demoApi={
 async createInspection(payload){
  await new Promise(r=>setTimeout(r,350));
  return {ok:true,record:{...payload, id:"INS-"+Math.floor(2000+Math.random()*7000)}};
 },
 async interpretVoice(text){
  await new Promise(r=>setTimeout(r,600));
  const t=text.toLowerCase();
  return {
   category:t.includes("road")||text.includes("सड़क")?"Road":"Other",
   issue:t.includes("pothole")||text.includes("गड्ढा")?"Pothole":"Infrastructure issue",
   location:text.includes("शंकर नगर")?"Shankar Nagar":"",
   landmark:text.includes("स्कूल")?"Near school":"",
   description:text||"",
   observation:t.includes("पानी")||t.includes("water")?"Water accumulation":"",
   severity:t.includes("दुर्घटना")||t.includes("accident")?"High":"Medium",
   risk:t.includes("दुर्घटना")||t.includes("accident")?"Accident":"Needs assessment"
  };
 }
};
