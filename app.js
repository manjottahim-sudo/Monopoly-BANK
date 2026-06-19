let supabaseClient;
let currentGame=null, currentRole=null, currentPlayer=null;
const BANK='BANK';
const $=id=>document.getElementById(id);
const configKey='monopolyBankConfig';
const show=(id)=>document.querySelectorAll('main > section.card').forEach(s=>s.id===id?s.classList.remove('hidden'):s.classList.add('hidden'));
const toast=(msg)=>{const t=$('toast');t.textContent=msg;t.classList.remove('hidden');setTimeout(()=>t.classList.add('hidden'),2500)};
const money=n=>'$'+Number(n||0).toLocaleString();
const cleanCode=s=>(s||'').trim().toUpperCase().replace(/[^A-Z0-9]/g,'').slice(0,12);
async function sha(text){const data=new TextEncoder().encode(text); const buf=await crypto.subtle.digest('SHA-256',data); return [...new Uint8Array(buf)].map(b=>b.toString(16).padStart(2,'0')).join('')}
function loadConfig(){try{return JSON.parse(localStorage.getItem(configKey)||'{}')}catch{return {}}}
function saveConfig(){const url=$('supabaseUrl').value.trim(); const key=$('supabaseKey').value.trim(); if(!url||!key)return toast('Paste Supabase URL and anon key'); localStorage.setItem(configKey,JSON.stringify({url,key})); init(); toast('Setup saved')}
function init(){const c=loadConfig(); if(c.url&&c.key){supabaseClient=window.supabase.createClient(c.url,c.key); show('homeCard')}else show('setupCard')}
async function createGame(){
 const code=cleanCode($('newGameCode').value); const bankerPin=$('newBankerPin').value; const starting=Number($('startingMoney').value||1500);
 if(!code||!bankerPin)return toast('Add game code and banker PIN');
 const lines=$('playersText').value.split('\n').map(x=>x.trim()).filter(Boolean);
 const players=[]; for(const line of lines){const [name,pin]=line.split(',').map(x=>(x||'').trim()); if(name&&pin)players.push({name,pin_hash:await sha(code+':'+pin),balance:starting})}
 if(players.length<2)return toast('Add at least 2 players with PINs');
 const {error:gErr}=await supabaseClient.from('games').insert({code,banker_pin_hash:await sha(code+':'+bankerPin),starting_money:starting});
 if(gErr)return toast('Game code already exists or setup not complete');
 const {error:pErr}=await supabaseClient.from('players').insert(players.map(p=>({...p,game_code:code})));
 if(pErr)return toast('Could not create players');
 toast('Game created. Share code: '+code); $('gameCode').value=code;
}
async function fetchGame(code){const {data,error}=await supabaseClient.from('games').select('*').eq('code',code).single(); if(error||!data){toast('Game not found'); return null} return data}
async function loadPlayers(code){const {data,error}=await supabaseClient.from('players').select('*').eq('game_code',code).order('name'); if(error){toast('Could not load players');return []} return data}
async function openLogin(role){const code=cleanCode($('gameCode').value); if(!code)return toast('Enter game code'); currentGame=await fetchGame(code); if(!currentGame)return; currentRole=role; $('loginTitle').textContent=role==='banker'?'Banker Login':'Player Login'; $('pinInput').value='';
 if(role==='player'){const players=await loadPlayers(code); $('playerSelect').innerHTML=players.map(p=>`<option value="${p.id}">${p.name}</option>`).join(''); $('playerSelectWrap').classList.remove('hidden')} else $('playerSelectWrap').classList.add('hidden'); show('loginCard')}
async function confirmLogin(){const pin=$('pinInput').value; if(!pin)return toast('Enter PIN'); const hash=await sha(currentGame.code+':'+pin);
 if(currentRole==='banker'){if(hash!==currentGame.banker_pin_hash)return toast('Wrong banker PIN'); await openBanker()} else {const players=await loadPlayers(currentGame.code); const p=players.find(x=>String(x.id)===$('playerSelect').value); if(!p||hash!==p.pin_hash)return toast('Wrong player PIN'); currentPlayer=p; await openPlayer()}}
async function openBanker(){show('bankerCard'); $('bankerGameName').textContent=currentGame.code; await refreshBanker(); subscribe()}
async function openPlayer(){show('playerCard'); $('playerNameTitle').textContent=currentPlayer.name; await refreshPlayer(); subscribe()}
async function refreshBanker(){const players=await loadPlayers(currentGame.code); const opts=['<option value="BANK">BANK</option>',...players.map(p=>`<option value="${p.id}">${p.name}</option>`)].join(''); $('fromSelect').innerHTML=opts; $('toSelect').innerHTML=opts; $('bankerBalances').innerHTML=players.map(p=>`<div class="balance-card"><span>${p.name}</span><strong>${money(p.balance)}</strong></div>`).join(''); await renderHistory('banker',players)}
async function refreshPlayer(){const {data:p}=await supabaseClient.from('players').select('*').eq('id',currentPlayer.id).single(); currentPlayer=p; $('playerBalance').textContent=money(p.balance); await renderHistory('player',[p])}
async function renderHistory(mode,players){const {data=[]}=await supabaseClient.from('transactions').select('*').eq('game_code',currentGame.code).order('created_at',{ascending:false}).limit(60); const map=Object.fromEntries(players.map(p=>[p.id,p.name])); const name=v=>v===BANK?'BANK':(map[v]||'Player'); const list=mode==='player'?data.filter(t=>String(t.from_player_id)===String(currentPlayer.id)||String(t.to_player_id)===String(currentPlayer.id)):data; const html=list.map(t=>`<div class="history-item"><strong>${name(t.from_player_id)} → ${name(t.to_player_id)}: ${money(t.amount)}</strong><div>${t.note||'No note'}</div><small>${new Date(t.created_at).toLocaleString()}</small></div>`).join('')||'<div class="history-item">No transactions yet.</div>'; $(mode==='player'?'playerHistory':'bankerHistory').innerHTML=html}
async function sendPayment(){const from=$('fromSelect').value,to=$('toSelect').value,amount=Number($('amountInput').value),note=$('noteInput').value.trim(); if(!amount||amount<=0)return toast('Enter amount'); if(from===to)return toast('From and To cannot be same');
 const players=await loadPlayers(currentGame.code); const byId=Object.fromEntries(players.map(p=>[p.id,p])); if(from!==BANK&&byId[from].balance<amount&&!confirm('This player will go negative. Continue?'))return;
 for(const [id,delta] of [[from,-amount],[to,amount]]){if(id!==BANK){const p=byId[id]; const {error}=await supabaseClient.from('players').update({balance:Number(p.balance)+delta}).eq('id',id); if(error)return toast('Payment failed')}}
 const {error}=await supabaseClient.from('transactions').insert({game_code:currentGame.code,from_player_id:from,to_player_id:to,amount,note}); if(error)return toast('History failed'); $('amountInput').value=''; $('noteInput').value=''; toast('Payment recorded'); await refreshBanker()}
function subscribe(){if(!currentGame)return; supabaseClient.channel('game-'+currentGame.code).on('postgres_changes',{event:'*',schema:'public',table:'players',filter:`game_code=eq.${currentGame.code}`},()=> currentRole==='banker'?refreshBanker():refreshPlayer()).on('postgres_changes',{event:'*',schema:'public',table:'transactions',filter:`game_code=eq.${currentGame.code}`},()=> currentRole==='banker'?refreshBanker():refreshPlayer()).subscribe()}
async function resetGame(){if(!confirm('Reset balances and delete history for this game?'))return; const players=await loadPlayers(currentGame.code); for(const p of players){await supabaseClient.from('players').update({balance:currentGame.starting_money}).eq('id',p.id)} await supabaseClient.from('transactions').delete().eq('game_code',currentGame.code); toast('Game reset'); await refreshBanker()}
document.addEventListener('click',e=>{if(e.target.id==='saveConfigBtn')saveConfig(); if(e.target.id==='changeConfigBtn'){localStorage.removeItem(configKey);show('setupCard')} if(e.target.id==='createGameBtn')createGame(); if(e.target.id==='bankerLoginBtn')openLogin('banker'); if(e.target.id==='playerLoginBtn')openLogin('player'); if(e.target.id==='confirmLoginBtn')confirmLogin(); if(e.target.id==='sendPaymentBtn')sendPayment(); if(e.target.id==='resetGameBtn')resetGame(); if(e.target.classList.contains('backBtn'))show('homeCard'); if(e.target.classList.contains('logoutBtn')){currentRole=null;currentPlayer=null;show('homeCard')} if(e.target.dataset.action==='salary'){ $('fromSelect').value=BANK; $('amountInput').value=200; $('noteInput').value='Passed GO salary'; } if(e.target.dataset.action==='bankfee'){ $('toSelect').value=BANK; $('noteInput').value='Bank payment / tax'; } if(e.target.dataset.action==='bankpay'){ $('fromSelect').value=BANK; $('noteInput').value='Bank pays player'; }});
init();
