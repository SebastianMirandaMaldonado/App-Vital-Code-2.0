const $ = (s, root=document) => root.querySelector(s);
const $$ = (s, root=document) => [...root.querySelectorAll(s)];
const series = window.VITAL_EXERCISES || [];
const orientationTools = window.VITAL_ORIENTATION_TOOLS || [];
let currentSeries=null, frameId=null, running=false, remaining=0;
let elapsedInStep=0, stepIndex=0, stepElapsedMs=0, stepStartedAt=null;
let lastPhaseIndex=-1, lastProgressSecond=-1;
const orientationGuideState = Object.create(null);
const prefersReducedMotion=window.matchMedia ? window.matchMedia("(prefers-reduced-motion: reduce)").matches : false;

function showPage(id){
  if(id !== "exercise" && running) pauseTimer();
  $$(".screen").forEach(x=>x.classList.toggle("active",x.id===id));
  window.scrollTo(0,0);
}
$$("[data-page]").forEach(b=>b.addEventListener("click",()=>showPage(b.dataset.page)));
$("#settingsBtn").onclick=()=>showPage("settings");
$("#statsBtn").onclick=()=>showPage("stats");

function escapeHTML(value=""){
  return String(value).replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
}
function imageMarkup(src,alt,cls){
  if(!src) return "";
  return `<img class="${cls}" src="${escapeHTML(src)}" alt="${escapeHTML(alt||"")}" onerror="this.remove()">`;
}
function renderSeries(){
  $("#seriesList").innerHTML=series.map(s=>`
    <article class="series-card">
      ${imageMarkup(s.cover,s.coverAlt||s.title,"series-image")}
      <div class="series-top"><div><h2>${escapeHTML(s.title)}</h2><p>${escapeHTML(s.desc)}</p></div><span class="duration">${escapeHTML(s.duration)}</span></div>
      <div class="series-meta"><span>▤ ${s.steps.length} ${s.steps.length===1?"ejercicio":"ejercicios"}</span>${s.level?`<span>${escapeHTML(s.level)}</span>`:""}</div>
      <div class="recommendation"><b>Recomendado para:</b><div class="symptom-tags">${(s.recommendedFor||[]).map(v=>`<span>${escapeHTML(v)}</span>`).join("")}</div></div>
      <button class="action-btn" data-series="${escapeHTML(s.id)}">Comenzar serie →</button>
    </article>`).join("");
  $$('[data-series]').forEach(b=>b.onclick=()=>openSeries(b.dataset.series));
}
function getGuideSteps(tool){
  return Array.isArray(tool.guideSteps) && tool.guideSteps.length
    ? tool.guideSteps
    : (tool.steps||[]).map((instruction,index)=>({title:`Paso ${index+1}`,instruction}));
}
function getGuideState(tool){
  if(!orientationGuideState[tool.id]) orientationGuideState[tool.id]={index:0,values:{},completed:false};
  return orientationGuideState[tool.id];
}
function guideFieldMarkup(field,value,index){
  if(!field)return "";
  const label=escapeHTML(field.label||"Tu respuesta (opcional)");
  const placeholder=escapeHTML(field.placeholder||"");
  const rows=Math.max(2,Math.min(8,Number(field.rows)||3));
  return `<div class="guide-field"><label for="guide-answer-${index}">${label}</label><textarea id="guide-answer-${index}" data-guide-input rows="${rows}" maxlength="1200" placeholder="${placeholder}">${escapeHTML(value||"")}</textarea><small>Puedes escribir para organizar tus ideas. También puedes hacer el ejercicio mentalmente y dejarlo vacío.</small></div>`;
}
function renderGuidedToolStep(tool,card){
  const panel=card.querySelector(".orientation-guide");
  if(!panel)return;
  const guideSteps=getGuideSteps(tool);
  const state=getGuideState(tool);
  const index=Math.max(0,Math.min(state.index,guideSteps.length));
  state.index=index;
  if(index>=guideSteps.length){
    state.completed=true;
    panel.innerHTML=`
      <div class="guide-complete" role="status" aria-live="polite">
        <div class="guide-complete-mark" aria-hidden="true">✓</div>
        <div class="eyebrow">GUÍA FINALIZADA</div>
        <h3>Has recorrido todos los pasos</h3>
        <p>No necesitas sentirte diferente de inmediato. Quédate con el paso que te haya resultado más útil y elige qué hacer a continuación, sin exigirte resolver todo ahora.</p>
        <div class="guide-complete-actions"><button class="action-btn" type="button" data-guide-restart>Volver a realizar la guía</button><button class="secondary-btn" type="button" data-guide-close>Volver a orientación</button></div>
      </div>`;
    panel.querySelector("[data-guide-restart]").onclick=()=>{
      state.index=0;state.values={};state.completed=false;
      renderGuidedToolStep(tool,card);
      panel.scrollIntoView({behavior:prefersReducedMotion?"auto":"smooth",block:"nearest"});
    };
    panel.querySelector("[data-guide-close]").onclick=()=>closeOrientationGuide(card);
    return;
  }
  state.completed=false;
  const step=guideSteps[index]||{};
  const percent=Math.round(((index+1)/guideSteps.length)*100);
  panel.innerHTML=`
    <div class="guide-panel-top">
      <div><div class="eyebrow">GUÍA INTERACTIVA</div><span class="guide-counter">Paso ${index+1} de ${guideSteps.length}</span></div>
      <button class="guide-close" type="button" data-guide-close aria-label="Cerrar guía">Cerrar</button>
    </div>
    <div class="guide-progress-track" role="progressbar" aria-label="Avance de la guía" aria-valuemin="0" aria-valuemax="${guideSteps.length}" aria-valuenow="${index+1}"><div class="guide-progress-fill" style="width:${percent}%"></div></div>
    <section class="guide-step-card" aria-live="polite">
      <div class="guide-step-number">${index+1}</div>
      <h3>${escapeHTML(step.title||`Paso ${index+1}`)}</h3>
      <p>${escapeHTML(step.instruction||step.text||"")}</p>
      ${step.action?`<div class="guide-action-hint"><strong>Haz esto:</strong> ${escapeHTML(step.action)}</div>`:""}
      ${guideFieldMarkup(step.input,state.values[index],index)}
    </section>
    <div class="guide-navigation">
      <button class="secondary-btn" type="button" data-guide-prev ${index===0?"disabled":""}>← Anterior</button>
      <button class="action-btn" type="button" data-guide-next>${index===guideSteps.length-1?"Finalizar guía":"Siguiente paso →"}</button>
    </div>
    <p class="guide-footnote">Avanza cuando hayas realizado el paso. No hay un cronómetro: puedes tomarte el tiempo que necesites.</p>
    <p class="guide-privacy">Tus anotaciones se mantienen temporalmente en esta sesión y no se envían a un servidor.</p>`;
  const field=panel.querySelector("[data-guide-input]");
  if(field)field.addEventListener("input",()=>{state.values[index]=field.value;});
  const prev=panel.querySelector("[data-guide-prev]");
  if(prev)prev.onclick=()=>{
    if(index>0){state.index=index-1;renderGuidedToolStep(tool,card);panel.scrollIntoView({behavior:prefersReducedMotion?"auto":"smooth",block:"nearest"});}
  };
  panel.querySelector("[data-guide-next]").onclick=()=>{
    state.index=index+1;
    renderGuidedToolStep(tool,card);
    panel.scrollIntoView({behavior:prefersReducedMotion?"auto":"smooth",block:"nearest"});
  };
  panel.querySelector("[data-guide-close]").onclick=()=>closeOrientationGuide(card);
}
function closeOrientationGuide(card){
  const button=card.querySelector("[data-tool-toggle]");
  const panel=card.querySelector(".orientation-guide");
  if(panel)panel.hidden=true;
  if(button){
    button.setAttribute("aria-expanded","false");
    const tool=orientationTools.find(item=>item.id===button.dataset.toolToggle);
    const state=tool?getGuideState(tool):null;
    button.textContent=state?.completed?"Ver guía completada":(state?.index>0?"Continuar guía":"Iniciar guía paso a paso");
  }
}
function renderOrientationTools(){
  const container=$("#orientationTools");
  if(!container)return;
  container.innerHTML=orientationTools.map((tool,index)=>`
    <article class="orientation-card" data-orientation-card="${escapeHTML(tool.id)}">
      <div class="orientation-card-top">
        <span class="orientation-icon" aria-hidden="true">${escapeHTML(tool.icon||"✧")}</span>
        <span class="orientation-duration">${escapeHTML(tool.duration||"Breve")}</span>
      </div>
      <div class="orientation-label">${escapeHTML(tool.situation)}</div>
      <h2>${escapeHTML(tool.title)}</h2>
      <p class="orientation-target"><strong>Aborda:</strong> ${escapeHTML(tool.target)}</p>
      <p class="orientation-summary">${escapeHTML(tool.summary)}</p>
      <div class="orientation-meta">${getGuideSteps(tool).length} pasos guiados · A tu propio ritmo</div>
      <button class="action-btn orientation-toggle" type="button" data-tool-toggle="${escapeHTML(tool.id)}" aria-expanded="false" aria-controls="tool-details-${index}">Iniciar guía paso a paso</button>
      <div class="orientation-guide" id="tool-details-${index}" hidden></div>
    </article>`).join("");
  $$('[data-tool-toggle]',container).forEach(button=>{
    button.addEventListener("click",()=>{
      const tool=orientationTools.find(item=>item.id===button.dataset.toolToggle);
      const card=button.closest(".orientation-card");
      const panel=card?.querySelector(".orientation-guide");
      if(!tool||!card||!panel)return;
      const opening=button.getAttribute("aria-expanded")!=="true";
      button.setAttribute("aria-expanded",String(opening));
      if(!opening){closeOrientationGuide(card);return;}
      panel.hidden=false;
      button.textContent="Cerrar guía";
      renderGuidedToolStep(tool,card);
      panel.scrollIntoView({behavior:prefersReducedMotion?"auto":"smooth",block:"nearest"});
    });
  });
}
function openSeries(id){
  const selected=series.find(s=>s.id===id);
  if(!selected || !selected.steps?.length) return;
  pauseTimer();
  currentSeries=selected;stepIndex=0;stepElapsedMs=0;elapsedInStep=0;
  renderExercise();showPage("exercise");
}
function format(seconds){
  const value=Math.max(0,Math.ceil(Number(seconds)||0));
  return `${Math.floor(value/60).toString().padStart(2,"0")}:${(value%60).toString().padStart(2,"0")}`;
}
function stepDuration(step){return Math.max(0,Number(step.seconds)||0);}
function scaleTarget(motion, previousScale){
  switch(motion){
    case "inhale": return 1.22;
    case "exhale": return 0.82;
    case "hold": return previousScale;
    case "neutral": return 1;
    default: return previousScale;
  }
}

/* Calcula la fase desde el tiempo real transcurrido, no contando ticks. */
function phaseAtTime(step, elapsed){
  const phases=Array.isArray(step.phases)?step.phases:[];
  const stepSeconds=stepDuration(step);
  if(!phases.length){
    return {phase:["Respira naturalmente",stepSeconds,"Sigue a tu propio ritmo."],left:Math.max(0,stepSeconds-elapsed),duration:stepSeconds,index:0,progress:0,fromScale:1,toScale:1,motion:"hold"};
  }
  const durations=phases.map(p=>Math.max(0.1,Number(p[1])||1));
  const cycle=durations.reduce((a,b)=>a+b,0);
  const repeats=step.repeatPhases===true;
  const cycleIndex=repeats?Math.floor(elapsed/cycle):0;
  const position=repeats?(elapsed-(cycleIndex*cycle)):Math.min(elapsed,Math.max(0,cycle-0.000001));

  const targets=[];
  let previousScale=1;
  for(const phase of phases){
    const motion=String(phase[3]||"hold").toLowerCase();
    previousScale=scaleTarget(motion,previousScale);
    targets.push(previousScale);
  }

  let cursor=0,index=phases.length-1;
  for(let i=0;i<durations.length;i++){
    if(position<cursor+durations[i]){index=i;break;}
    cursor+=durations[i];
  }
  const duration=durations[index];
  const offset=Math.max(0,Math.min(duration,position-cursor));
  const motion=String(phases[index][3]||"hold").toLowerCase();
  const fromScale=index===0?(repeats && cycleIndex>0?targets[targets.length-1]:1):targets[index-1];
  const toScale=targets[index];
  return {
    phase:phases[index],left:Math.max(0,duration-offset),duration,index,
    progress:Math.max(0,Math.min(1,offset/duration)),fromScale,toScale,motion
  };
}
function updateProgress(){
  if(!currentSeries)return;
  const total=currentSeries.steps.reduce((n,s)=>n+stepDuration(s),0);
  const completed=currentSeries.steps.slice(0,stepIndex).reduce((n,s)=>n+stepDuration(s),0)+elapsedInStep;
  const pct=total?Math.min(100,Math.round(completed/total*100)):0;
  const bar=$("#seriesProgress");
  if(bar){bar.style.width=`${pct}%`;bar.parentElement.setAttribute("aria-valuenow",String(pct));}
  const label=$("#progressLabel");if(label)label.textContent=`Progreso de la serie: ${pct}%`;
  const stepBar=$("#stepProgress");
  if(stepBar){const stepPct=stepDuration(currentSeries.steps[stepIndex])?Math.min(100,Math.round(elapsedInStep/stepDuration(currentSeries.steps[stepIndex])*100)):0;stepBar.style.width=`${stepPct}%`;}
}
function updatePhase(elapsed,animateOrb=true){
  const step=currentSeries.steps[stepIndex];
  const state=phaseAtTime(step,elapsed);
  const {phase,left,index,progress,fromScale,toScale,motion}=state;
  if(index!==lastPhaseIndex){
    $("#phase").textContent=phase[0];
    $("#instruction").textContent=phase[2]||"Sigue la indicación a tu propio ritmo.";
    $("#orbPhase").textContent=phase[0];
    lastPhaseIndex=index;
  }
  const orb=$("#orb"),orbCount=$("#orbCount");
  if(orb){
    const breathing=step.orbMode==="breathing";
    orb.dataset.motion=breathing?motion:"still";
    let scale=1;
    if(breathing && animateOrb && !prefersReducedMotion){
      const eased=0.5-(Math.cos(Math.PI*progress)/2);
      scale=fromScale+(toScale-fromScale)*eased;
    }
    orb.style.transform=`scale(${scale.toFixed(4)})`;
    orb.setAttribute("aria-label",breathing?`Orbe respiratorio: ${phase[0]}`:`Indicador de fase: ${phase[0]}`);
  }
  if(orbCount)orbCount.textContent=`${Math.max(0,Math.ceil(left-0.000001))} s`;
}
function renderExercise(){
  const step=currentSeries.steps[stepIndex];
  remaining=stepDuration(step);elapsedInStep=0;stepElapsedMs=0;stepStartedAt=null;
  lastPhaseIndex=-1;lastProgressSecond=-1;
  const phase=(step.phases||[])[0]||["Respira naturalmente",remaining,"Sigue a tu propio ritmo."];
  const visual=step.image?imageMarkup(step.image,step.imageAlt||step.name,"exercise-image"):"";
  const breathing=step.orbMode==="breathing";
  const orbCaption=breathing?"RITMO RESPIRATORIO":"ATENCIÓN A LA FASE";
  const orbHint=breathing
    ?"Crece al inhalar, se reduce al exhalar y permanece estable durante las pausas."
    :"El orbe indica el tiempo de cada fase. Respira naturalmente, sin seguir un ritmo impuesto.";
  $("#exerciseContent").innerHTML=`
    <div class="eyebrow">${escapeHTML(currentSeries.title.toUpperCase())}</div>
    <div class="progress-block"><div class="progress-caption"><span>Ejercicio ${stepIndex+1} de ${currentSeries.steps.length}</span><span id="progressLabel">Progreso de la serie: 0%</span></div><div class="progress-track" role="progressbar" aria-label="Progreso de la serie" aria-valuemin="0" aria-valuemax="100" aria-valuenow="0"><div id="seriesProgress" class="progress-fill"></div></div></div>
    <div class="exercise-panel">
      <div class="eyebrow">GUÍA VISUAL · EJERCICIO ${stepIndex+1}</div><h2>${escapeHTML(step.name)}</h2><p>${escapeHTML(step.description||currentSeries.desc)}</p>
      <div class="exercise-visual">${visual}</div>
      <div class="orb-area"><div class="orb-caption">${orbCaption}</div><div class="breath-orb" id="orb" data-motion="still" role="img" aria-label="Indicador visual de fase"><span id="orbPhase">${escapeHTML(phase[0])}</span><strong id="orbCount">—</strong></div><div class="orb-hint">${orbHint}</div></div>
      <div class="step-progress-track"><div id="stepProgress" class="progress-fill"></div></div>
      <div class="timer" id="timer">${format(remaining)}</div><div class="phase" id="phase">${escapeHTML(phase[0])}</div><p class="instruction" id="instruction">${escapeHTML(phase[2]||"")}</p>
      <div class="timer-controls"><button class="action-btn" id="startBtn">Iniciar ejercicio</button><button class="secondary-btn" id="resetBtn">Reiniciar ejercicio</button></div>
      <div class="step-navigation"><button class="secondary-btn" id="prevBtn" ${stepIndex===0?"disabled":""}>← Anterior</button><button class="secondary-btn" id="nextBtn">${stepIndex===currentSeries.steps.length-1?"Finalizar":"Siguiente →"}</button></div>
      <button class="exit-session" id="exitBtn">Salir de la sesión</button>
      <p class="footnote" style="text-align:center">Respira sin forzar. Si sientes mareo, falta de aire o malestar, detén el ejercicio y vuelve a respirar naturalmente.</p>
    </div>`;
  $("#startBtn").onclick=toggleTimer;
  $("#resetBtn").onclick=()=>{pauseTimer();renderExercise();};
  $("#prevBtn").onclick=()=>goToStep(stepIndex-1);
  $("#nextBtn").onclick=()=>stepIndex===currentSeries.steps.length-1?completeSeries():goToStep(stepIndex+1);
  $("#exitBtn").onclick=exitSession;
  $("#exerciseBack").onclick=exitSession;
  $("#orb").style.transform="scale(1)";
  updatePhase(0,false);updateProgress();
}
function updateFrame(elapsedMs){
  const step=currentSeries.steps[stepIndex];
  const totalMs=stepDuration(step)*1000;
  const safeElapsed=Math.max(0,Math.min(totalMs,elapsedMs));
  elapsedInStep=safeElapsed/1000;
  remaining=Math.ceil(Math.max(0,(totalMs-safeElapsed)/1000));
  const timerLabel=$("#timer");
  const formattedTime=format(remaining);
  if(timerLabel && timerLabel.textContent!==formattedTime)timerLabel.textContent=formattedTime;
  updatePhase(elapsedInStep,true);
  const wholeSecond=Math.floor(elapsedInStep);
  if(wholeSecond!==lastProgressSecond){updateProgress();lastProgressSecond=wholeSecond;}
}
function pauseTimer(){
  if(running && stepStartedAt!==null){
    stepElapsedMs+=performance.now()-stepStartedAt;
  }
  running=false;stepStartedAt=null;
  if(frameId!==null){cancelAnimationFrame(frameId);frameId=null;}
  if(currentSeries){
    const totalMs=stepDuration(currentSeries.steps[stepIndex])*1000;
    stepElapsedMs=Math.min(totalMs,stepElapsedMs);
    updateFrame(stepElapsedMs);
  }
  const btn=$("#startBtn");if(btn)btn.textContent=remaining>0?"Continuar":"Iniciar ejercicio";
}
function goToStep(index){
  if(index<0||index>=currentSeries.steps.length)return;
  pauseTimer();stepIndex=index;renderExercise();
}
function animationLoop(now){
  if(!running || !currentSeries)return;
  const totalMs=stepDuration(currentSeries.steps[stepIndex])*1000;
  const elapsedMs=Math.min(totalMs,stepElapsedMs+(now-stepStartedAt));
  updateFrame(elapsedMs);
  if(elapsedMs>=totalMs){
    stepElapsedMs=totalMs;running=false;stepStartedAt=null;frameId=null;
    if(stepIndex<currentSeries.steps.length-1){stepIndex++;renderExercise();}
    else completeSeries();
    return;
  }
  frameId=requestAnimationFrame(animationLoop);
}
function toggleTimer(){
  if(running){pauseTimer();return;}
  const totalMs=stepDuration(currentSeries.steps[stepIndex])*1000;
  if(stepElapsedMs>=totalMs)return;
  running=true;stepStartedAt=performance.now();
  $("#startBtn").textContent="Pausar";
  frameId=requestAnimationFrame(animationLoop);
}
function completeSeries(){
  pauseTimer();
  $("#exerciseContent").innerHTML=`<div class="exercise-panel completion-panel"><div class="completion-mark">✓</div><div class="eyebrow">PRÁCTICA FINALIZADA</div><h2>Serie completada</h2><p>Terminaste ${escapeHTML(currentSeries.title)}. Tómate unos segundos para observar cómo te encuentras.</p><button class="action-btn" id="backToSeries">Volver a las series</button></div>`;
  $("#backToSeries").onclick=()=>showPage("breathing");
}
function exitSession(){
  if(window.confirm("¿Quieres salir de esta sesión? El ejercicio actual se interrumpirá.")){pauseTimer();showPage("breathing");}
}
function validateExerciseCatalog(){
  for(const s of series){
    for(const step of (s.steps||[])){
      const seconds=stepDuration(step);
      const phaseSeconds=(step.phases||[]).reduce((sum,p)=>sum+Math.max(0,Number(p[1])||0),0);
      if(step.repeatPhases!==true && Math.abs(phaseSeconds-seconds)>0.01){
        console.warn(`[Vital Code] ${s.id}/${step.name}: las fases suman ${phaseSeconds}s y el paso dura ${seconds}s. Define repeatPhases:true o ajusta las duraciones.`);
      }
      if(step.repeatPhases===true && phaseSeconds>0 && Math.abs(seconds-Math.round(seconds/phaseSeconds)*phaseSeconds)>0.01){
        console.warn(`[Vital Code] ${s.id}/${step.name}: la duración no completa un número entero de ciclos; la última fase quedará recortada.`);
      }
      if(step.orbMode==="breathing" && (step.phases||[]).some(p=>!["inhale","exhale","hold","neutral"].includes(p[3]))){
        console.warn(`[Vital Code] ${s.id}/${step.name}: cada fase respiratoria debe declarar su movimiento (inhale, exhale, hold o neutral).`);
      }
    }
  }
}
document.addEventListener("visibilitychange",()=>{
  // No continuar guiando respiraciones mientras la pantalla está oculta.
  if(document.hidden && running)pauseTimer();
});

const infoText=`
  <h2>¿Por qué puede funcionar la respiración consciente?</h2>
  <p>La respiración es una de las pocas funciones automáticas del cuerpo que también podemos modificar voluntariamente. Cuando respiras de forma más lenta y cómoda, puedes influir en la actividad del sistema nervioso autónomo, que participa en regular el ritmo cardíaco, la alerta y la respuesta al estrés.</p>
  <p>Una exhalación algo más larga y tranquila puede favorecer una respuesta de relajación en algunas personas. No es un interruptor mágico ni elimina la causa del estrés: ofrece una forma concreta de reducir la activación física mientras afrontas la situación.</p>
  <h3>Respiración diafragmática</h3><p>El diafragma es un músculo situado debajo de los pulmones. Al contraerse desciende y permite que el abdomen se expanda suavemente. Practicar este patrón puede reducir el esfuerzo innecesario de respirar elevando los hombros y ayudar a regular el ritmo respiratorio.</p>
  <h3>Respiración cuadrada</h3><p>Organiza la respiración en cuatro momentos de duración similar. Contar y seguir una secuencia sencilla dirige la atención a una tarea concreta y puede ayudar a interrumpir la rumiación. Las pausas son opcionales: no debes contener el aire si resulta incómodo.</p>
  <h3>Relajación muscular guiada</h3><p>Alternar una tensión muscular suave con la relajación ayuda a reconocer la diferencia entre estar tenso y soltar los músculos. Evita contraer zonas lesionadas o doloridas.</p>
  <h3>Escaneo corporal</h3><p>Consiste en llevar la atención, paso a paso, a distintas partes del cuerpo. No busca eliminar sensaciones, sino reconocerlas sin reaccionar automáticamente. Esto puede mejorar la conciencia de señales tempranas de tensión.</p>
  <h3>Pausa para recuperar la calma</h3><p>Combina una postura estable, respiración natural y liberación de tensión en mandíbula y hombros. Es una pausa breve para observar cómo estás antes de retomar una actividad.</p>
  <div class="info-note"><b>En palabras simples:</b> estas técnicas ayudan a dirigir la atención, regular el ritmo respiratorio y reconocer la tensión corporal. Pueden aliviar momentáneamente el estrés, pero no sustituyen atención profesional cuando el malestar es persistente o intenso.</div>
  <p class="info-caution">Si una técnica produce mareo, hormigueo, sensación de ahogo o ansiedad, detente, respira con naturalidad y no fuerces las retenciones.</p>`;

const orientationInfoText=`
  <h2>Herramientas para momentos de ansiedad, angustia o sobrecarga académica</h2>
  <p>Las tres herramientas se eligieron porque son breves, se pueden practicar de forma autónoma y se relacionan con estrategias publicadas por organismos de salud o servicios universitarios. Son adaptaciones educativas para la aplicación; no son tratamientos ni permiten diagnosticar un problema.</p>
  <section class="rationale-block">
    <h3>1. Ansiedad: anclaje sensorial 5-4-3-2-1</h3>
    <p><b>Por qué se seleccionó:</b> materiales de servicios del NHS describen el ejercicio de los cinco sentidos para momentos de preocupación, ansiedad o pánico, y sugieren simplificarlo si resulta difícil completarlo.</p>
    <p><b>Por qué puede ayudar:</b> observar colores, sonidos, texturas y otros estímulos concretos redirige parte de la atención desde las preocupaciones hacia el entorno presente. Esto puede interrumpir momentáneamente el ciclo de preocupación; no elimina el origen de la ansiedad.</p>
    <p class="source-list"><b>Fuentes:</b> <a href="https://www.kentcht.nhs.uk/leaflet/panic-attacks/" target="_blank" rel="noopener noreferrer">Kent Community Health NHS Foundation Trust — Panic attacks y grounding</a>; <a href="https://www.southtees.nhs.uk/resources/brief-techniques-to-manage-anxiety/" target="_blank" rel="noopener noreferrer">South Tees Hospitals NHS Foundation Trust — Brief techniques to manage anxiety</a>.</p>
  </section>
  <section class="rationale-block">
    <h3>2. Angustia: hacer espacio a la emoción</h3>
    <p><b>Por qué se seleccionó:</b> es una adaptación sencilla de las habilidades grounding y making room incluidas en la guía de la Organización Mundial de la Salud «En tiempos de estrés, haz lo que importa», un recurso de autoayuda para manejar el estrés.</p>
    <p><b>Por qué puede ayudar:</b> poner nombre a la emoción, notar dónde se siente y volver a los apoyos del cuerpo puede reducir la reacción automática de luchar contra lo que se siente. La meta no es borrar la angustia, sino reconocerla y recuperar espacio para elegir una acción cuidadosa.</p>
    <p class="source-list"><b>Fuentes:</b> <a href="https://www.who.int/spain/publications/i/item/9789240003910" target="_blank" rel="noopener noreferrer">OMS — En tiempos de estrés, haz lo que importa (guía ilustrada en español)</a>; <a href="https://www.who.int/publications/i/item/9789240003927" target="_blank" rel="noopener noreferrer">OMS — Doing What Matters in Times of Stress</a>.</p>
  </section>
  <section class="rationale-block">
    <h3>3. Sobrecarga académica: descarga mental y siguiente paso</h3>
    <p><b>Por qué se seleccionó:</b> Monash University recomienda dividir tareas complejas, priorizar y planificar. El servicio de orientación de University of Iowa sugiere convertir una tarea grande en pasos muy pequeños para facilitar el inicio.</p>
    <p><b>Por qué puede ayudar:</b> escribir pendientes ayuda a externalizarlos; elegir una prioridad reduce las decisiones inmediatas y dividirla en acciones observables permite pasar de una preocupación general a un primer paso concreto. No disminuye automáticamente la cantidad de trabajo, pero facilita organizarlo.</p>
    <p class="source-list"><b>Fuentes:</b> <a href="https://www.monash.edu/student-academic-success/goal-setting-and-time-management/manage-complex-tasks" target="_blank" rel="noopener noreferrer">Monash University — Break down and track your tasks</a>; <a href="https://counseling.uiowa.edu/procrastination-self-help-workshop" target="_blank" rel="noopener noreferrer">University of Iowa — Procrastination Self-help Workshop</a>; <a href="https://www.nhs.uk/every-mind-matters/mental-health-issues/stress/" target="_blank" rel="noopener noreferrer">NHS — Stress: split up big tasks</a>.</p>
  </section>
  <div class="info-note"><b>Alcance:</b> estas estrategias son apoyos iniciales para situaciones puntuales. No sustituyen apoyo psicológico, médico o académico. Si el malestar se mantiene, empeora o afecta el sueño, estudio, relaciones o actividades diarias, es recomendable consultar con profesionales o servicios de apoyo estudiantil.</div>
  <p class="info-caution">Si una práctica aumenta el malestar, detente y vuelve a una actividad sencilla y segura. Ante peligro inmediato o riesgo de hacerte daño, busca ayuda urgente; no dependas únicamente de una aplicación.</p>`;

function bindInfoAccordion(buttonSelector,detailsSelector,content,openLabel,closedLabel){
  const button=$(buttonSelector),box=$(detailsSelector);
  if(!button||!box)return;
  button.onclick=()=>{
    const opening=box.hidden;
    box.hidden=!opening;
    button.setAttribute("aria-expanded",String(opening));
    button.querySelector("b").textContent=opening?openLabel:closedLabel;
    if(opening){box.innerHTML=content;box.scrollIntoView({behavior:prefersReducedMotion?"auto":"smooth",block:"start"});}
  };
}
bindInfoAccordion("#whyBreathingBtn","#infoDetails",infoText,"Ocultar explicación","¿Por qué funcionan estas técnicas?");
bindInfoAccordion("#whyOrientationBtn","#orientationInfoDetails",orientationInfoText,"Ocultar fundamento y fuentes","¿Por qué se seleccionaron estas herramientas?");
const toggle=$("#themeToggle");
function setTheme(dark){document.body.classList.toggle("dark",dark);toggle.checked=dark;localStorage.setItem("vc-theme",dark?"dark":"light");}
setTheme(localStorage.getItem("vc-theme")==="dark");
toggle.onchange=()=>setTheme(toggle.checked);
localStorage.removeItem("vc-completed-sessions");
validateExerciseCatalog();
renderSeries();
renderOrientationTools();
if("serviceWorker" in navigator && location.hostname!=="localhost" && !window.Capacitor){window.addEventListener("load",()=>navigator.serviceWorker.register("./sw.js").catch(()=>{}));}
