const $ = id => document.getElementById(id);
const API = (window.NEXUS_CONFIG?.API_BASE_URL || "").replace(/\/$/, "");
const messagesEl = $("messages"), welcome = $("welcome"), promptEl = $("prompt");
let chats = JSON.parse(localStorage.getItem("nexus_chats") || "[]");
let activeId = null, busy = false;

function persist(){ localStorage.setItem("nexus_chats", JSON.stringify(chats)); renderHistory(); }
function activeChat(){ return chats.find(c => c.id === activeId); }
function newChat(){
  const chat = { id: crypto.randomUUID(), title: "New conversation", messages: [] };
  chats.unshift(chat); activeId = chat.id; persist(); renderMessages();
  promptEl.focus();
}
function renderHistory(){
  $("history").innerHTML = "";
  chats.slice(0,30).forEach(chat => {
    const b = document.createElement("button");
    b.textContent = chat.title || "New conversation";
    b.className = chat.id === activeId ? "active" : "";
    b.onclick = () => { activeId = chat.id; renderHistory(); renderMessages(); $("sidebar").classList.remove("open"); };
    $("history").appendChild(b);
  });
}
function renderMessages(){
  messagesEl.innerHTML = "";
  const chat = activeChat();
  welcome.hidden = Boolean(chat?.messages.length);
  if(!chat) return;
  chat.messages.forEach((m,i) => addMessage(m.role,m.content,i));
}
function addMessage(role, content, index){
  const wrap = document.createElement("article");
  wrap.className = `message ${role}`;
  const avatar = document.createElement("div"); avatar.className = "avatar"; avatar.textContent = role === "user" ? "Y" : "N";
  const body = document.createElement("div");
  const bubble = document.createElement("div"); bubble.className = "bubble"; bubble.textContent = content;
  body.appendChild(bubble);
  if(role === "assistant"){
    const actions = document.createElement("div"); actions.className = "message-actions";
    const copy = document.createElement("button"); copy.textContent = "Copy";
    copy.onclick = () => navigator.clipboard?.writeText(content);
    actions.appendChild(copy); body.appendChild(actions);
  }
  wrap.append(avatar,body); messagesEl.appendChild(wrap);
  $("chatArea").scrollTop = $("chatArea").scrollHeight;
  return wrap;
}
async function loadModels(){
  try{
    if(!API || API.includes("YOUR-RENDER")) throw new Error("Set your Render URL in public/config.js");
    const r = await fetch(`${API}/api/models`); if(!r.ok) throw new Error("Models unavailable");
    const data = await r.json(); const select = $("modelSelect"); select.innerHTML = "";
    if(!data.models?.length) throw new Error("No free models currently listed");
    data.models.forEach(m => { const o=document.createElement("option"); o.value=m.id; o.textContent=m.name; select.appendChild(o); });
    $("connectionText").textContent = "OpenRouter connected";
    document.querySelector(".status-dot").classList.add("online");
  }catch(e){
    $("modelSelect").innerHTML = `<option value="">Models unavailable</option>`;
    $("connectionText").textContent = "Backend not connected";
    $("composerHint").textContent = e.message;
  }
}
async function sendMessage(text){
  if(busy || !text.trim()) return;
  if(!activeChat()) newChat();
  const chat = activeChat();
  chat.messages.push({role:"user",content:text.trim()});
  if(chat.messages.length === 1) chat.title = text.trim().slice(0,34);
  persist(); renderMessages(); promptEl.value = ""; promptEl.style.height = "auto";
  busy = true; $("sendBtn").disabled = true;
  const typing = document.createElement("div"); typing.className="typing"; typing.textContent="NEXUS is thinking…"; messagesEl.appendChild(typing);
  try{
    const model = $("modelSelect").value;
    if(!model) throw new Error("No model selected. Check the backend connection.");
    const response = await fetch(`${API}/api/chat`,{
      method:"POST",headers:{"Content-Type":"application/json"},
      body:JSON.stringify({model,messages:chat.messages})
    });
    const data = await response.json();
    if(!response.ok) throw new Error(data.error || "Request failed");
    chat.messages.push({role:"assistant",content:data.reply});
    persist();
  }catch(e){
    chat.messages.push({role:"assistant",content:`Sorry, I couldn't complete that request.\n\n${e.message}`});
    persist();
  }finally{
    busy=false; $("sendBtn").disabled=false; renderMessages(); promptEl.focus();
  }
}
$("chatForm").addEventListener("submit",e=>{e.preventDefault();sendMessage(promptEl.value);});
promptEl.addEventListener("input",()=>{promptEl.style.height="auto";promptEl.style.height=Math.min(promptEl.scrollHeight,170)+"px";});
promptEl.addEventListener("keydown",e=>{if(e.key==="Enter"&&!e.shiftKey){e.preventDefault();$("chatForm").requestSubmit();}});
$("newChat").onclick=newChat;
$("themeBtn").onclick=()=>{document.body.classList.toggle("light");localStorage.setItem("nexus_theme",document.body.classList.contains("light")?"light":"dark");};
if(localStorage.getItem("nexus_theme")==="light") document.body.classList.add("light");
$("menuBtn").onclick=()=>$("sidebar").classList.toggle("open");
document.querySelectorAll(".suggestion").forEach(b=>b.onclick=()=>sendMessage(b.dataset.prompt));
$("voiceBtn").onclick=()=>{
  const SpeechRecognition=window.SpeechRecognition||window.webkitSpeechRecognition;
  if(!SpeechRecognition){$("composerHint").textContent="Voice input is not supported by this browser.";return;}
  const recognition=new SpeechRecognition(); recognition.lang="en-IN"; recognition.onresult=e=>{promptEl.value=e.results[0][0].transcript;promptEl.dispatchEvent(new Event("input"));}; recognition.start();
};
if(chats.length){activeId=chats[0].id;} else {newChat();}
renderHistory();renderMessages();loadModels();
if("serviceWorker" in navigator) window.addEventListener("load",()=>navigator.serviceWorker.register("./sw.js").catch(()=>{}));
