export const demoAdapter={
  key:"nirikshan-demo-v1",
  read(){try{const d=localStorage.getItem(this.key);return d?JSON.parse(d):null}catch{return null}},
  write(state){localStorage.setItem(this.key,JSON.stringify(state))}
};
export function createInitialState(){
 return demoAdapter.read()||{
  role:"inspector",language:"hi",draft:null,
  inspections:[
   {id:"INS-1042",category:"Road",issue:"Pothole",location:"Shankar Nagar",landmark:"Near School",severity:"High",status:"Reported",date:"2026-11-28",description:"Large pothole with water accumulation near the school entrance.",inspector:"Aarav Singh"},
   {id:"INS-1038",category:"Streetlight",issue:"Streetlight outage",location:"Ward 12 Market",landmark:"Bus stand",severity:"Medium",status:"Under Review",date:"2026-11-27",description:"Three consecutive streetlights are not functioning.",inspector:"Aarav Singh"},
   {id:"INS-1031",category:"Drainage",issue:"Blocked drain",location:"Azad Colony",landmark:"Community hall",severity:"Critical",status:"In Progress",date:"2026-11-25",description:"Drainage blocked and sewage water overflowing onto the road.",inspector:"Meera Patel"}
  ],
  workOrders:[{id:"WO-302",inspectionId:"INS-1031",worker:"Civil Maintenance Team A",priority:"Critical",due:"2026-11-30",status:"In Progress"}],
  notifications:[{id:1,text:"Inspection INS-1042 is awaiting review.",unread:true},{id:2,text:"Work order WO-302 was updated.",unread:true}]
 };
}
