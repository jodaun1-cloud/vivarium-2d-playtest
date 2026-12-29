
(() => {
 if(new URLSearchParams(location.search).get('playtest')!=='1')return
 const canonicalBuild='59083279f271dc2f83f5eed41d27625a19882bcb50e1510738a136d687cc9f80'
 const milestones={}, actions=[]
 let started,startedAt,startsFromNewWorld,home=null,latest=null
 const elapsed=()=>Math.round(performance.now()-started)
 function state(){
  const t=w.guild.trip,desk=document.getElementById('guildDesk')
  const inPlanner=desk.open&&document.getElementById('guildTravel').classList.contains('chosen')
  const planDest=inPlanner?TravelUI.destination:null
  return {phase:t?.phase??null,tick:w.tick,arrived:!!(t?.arrived||t?.firstStop),
   departedAt:t?.departedAt??null,tripDest:t?.dest??null,lastTripAt:w.guild.lastTrip?.at??null,
   planDest,planReady:inPlanner&&planDest>0&&!desk.querySelector('[data-do="waitRoute"]'),
   marketOpen:!!(t&&!Adventure.siege(w,t.dest))}
 }
 function record(event){
  if(started===undefined||!event.isTrusted)return
  const button=event.target.closest?.('button')
  if(!button)return
  const tab=button.id,desk=button.dataset.do,trip=Number(button.dataset.trip)
  if(['travelOpen','guildOpen','guildTravel','guildGo','guildExit'].includes(tab))actions.push({ms:elapsed(),tab})
  else if(desk&&/^(route|pick):\d+$|^(rotate|tripProvisions|waitRoute)$/.test(desk))actions.push({ms:elapsed(),desk})
  else if([241,242,243,244,245,246,248,287,350,351,352,353,354,404].includes(trip)){
   actions.push({ms:elapsed(),trip,arg:Number(button.dataset.item||0),goal:button.dataset.goal||null})
  }
 }
 function showResult(status){
  const data={mode:'participant-unconfirmed',canonicalBuild,status,startedAt,elapsedMs:elapsed(),
   startsFromNewWorld,seed:w.seed,viewport:[innerWidth,innerHeight],milestones,home,latest,actions}
  const dialog=document.createElement('dialog')
  const title=document.createElement('h2')
  const time=document.createElement('p')
  const link=document.createElement('a')
  const close=document.createElement('button')
  title.textContent=milestones.nextDestination===undefined?'30분 경과':'다음 여행 준비 완료'
  const seconds=Math.floor(data.elapsedMs/1000)
  time.textContent='걸린 시간 '+Math.floor(seconds/60)+'분 '+seconds%60+'초'
  link.textContent='플레이 기록 받기'
  link.download='vivarium-2d-playtest.json'
  link.href=URL.createObjectURL(new Blob([JSON.stringify(data,null,2)],{type:'application/json'}))
  link.style.marginRight='1rem'
  close.textContent='계속 플레이'
  close.onclick=()=>dialog.close()
  dialog.append(title,time,link,close)
  document.body.append(dialog)
  dialog.showModal()
 }
 function poll(){
  if(typeof ready==='undefined'||!ready||!River.active)return
  if(started===undefined){started=performance.now();startedAt=new Date().toISOString();startsFromNewWorld=w.tick===0&&!w.guild.trip&&!w.guild.lastTrip&&w.commands.length===1;milestones.ready=0}
  const ms=elapsed()
  latest=state()
  if(!home&&latest.planDest)milestones.planning??=ms
  if(!home&&latest.phase==='prepare')milestones.packing??=ms
  if(!home&&latest.phase==='out')milestones.departure??=ms
  if(!home&&latest.phase==='market')milestones.market??=ms
  if(!home&&latest.phase==='home'&&(latest.arrived||latest.departedAt!==null&&latest.tick>latest.departedAt)){
   home={ms,tick:latest.tick,dest:latest.tripDest}
   milestones.home=ms
  }
  if(home&&latest.lastTripAt!==null&&latest.lastTripAt>=home.tick){
   const decision=actions.some(a=>a.ms>=home.ms&&
    (a.trip===248&&a.arg>=3&&a.arg-2===latest.planDest||a.desk==='route:'+latest.planDest))
   if((latest.planReady&&decision)||(latest.phase==='prepare'&&latest.marketOpen)){
    milestones.nextDestination=ms
    finish(ms<=1800000?'route-selected-within-window':'route-selected-after-window')
    return
   }
  }
  if(ms>=1800000)finish('time-window-elapsed')
 }
 function finish(result){
  clearInterval(interval)
  document.removeEventListener('click',record,true)
  showResult(result)
 }
 document.addEventListener('click',record,true)
 const interval=setInterval(poll,150)
 poll()
})()

