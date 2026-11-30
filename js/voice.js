export class VoiceController{
 constructor(onResult,onState){this.onResult=onResult;this.onState=onState;this.recognition=null;this.active=false}
 supported(){return Boolean(window.SpeechRecognition||window.webkitSpeechRecognition)}
 setState(s){this.onState?.(s)}
 start(){
  if(!this.supported()){this.setState("Recognition unavailable");return false}
  const Recognition=window.SpeechRecognition||window.webkitSpeechRecognition;
  if(!this.recognition){
   this.recognition=new Recognition();this.recognition.lang="hi-IN";this.recognition.interimResults=true;this.recognition.continuous=false;
   this.recognition.onresult=e=>{let finalText="",interimText="";for(let i=e.resultIndex;i<e.results.length;i++){const t=e.results[i][0].transcript;if(e.results[i].isFinal)finalText+=t;else interimText+=t}if(finalText){this.active=false;this.onResult?.(finalText)}else if(interimText)this.onResult?.(interimText,true)};
   this.recognition.onstart=()=>this.setState("Listening");
   this.recognition.onend=()=>{if(this.active)this.setState("No speech detected")};
   this.recognition.onerror=e=>{this.active=false;if(e.error==="not-allowed"||e.error==="service-not-allowed")this.setState("Microphone denied");else if(e.error==="network")this.setState("Network error");else if(e.error==="no-speech")this.setState("No speech detected");else this.setState("Recognition unavailable")};
  }
  this.active=true;this.setState("Requesting microphone permission");
  try{this.recognition.start();return true}catch{return false}
 }
 stop(){this.active=false;try{this.recognition?.stop()}catch{};this.setState("Ready")}
 speak(text,lang,onDone){
  if(!("speechSynthesis" in window)){onDone?.();return}
  this.active=false;this.setState("Speaking");const u=new SpeechSynthesisUtterance(text);u.lang=lang==="hi"?"hi-IN":"en-IN";u.rate=.95;u.onend=()=>onDone?.();u.onerror=()=>onDone?.();speechSynthesis.cancel();speechSynthesis.speak(u)
 }
}
