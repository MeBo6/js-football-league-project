import { League, scoreError } from './models.js';
import { fetchLeagueData, restoreResults, saveResults, clearResults, debounce } from './storage.js';
import * as view from './views.js';

const $ = window.jQuery;
const main = document.querySelector('#main');
const pageNames = { overview:'მიმოხილვა', standings:'სატურნირო ცხრილი', matches:'მატჩები და ისტორია', teams:'გუნდები', players:'ფეხბურთელები', compare:'გუნდების შედარება', stats:'სტატისტიკა' };
const filters = {
  standings:{search:''}, matches:{search:'',status:'all',round:'all'},
  teams:{search:''}, players:{search:'',team:'all',position:'all'},
  compare:{first:'',second:''}
};
let data, league, page='overview';
let toastTimer;

function notify(message, error=false) {
  clearTimeout(toastTimer);
  const toast=$('#toast');
  toast.stop(true,true).attr('hidden',false).toggleClass('toast-error',error).text(message).hide().fadeIn(160);
  toastTimer=setTimeout(()=>toast.fadeOut(200,()=>toast.attr('hidden',true)),3600);
}
function currentPage() {
  const name=location.hash.slice(1);
  return Object.hasOwn(pageNames,name)?name:'overview';
}
function render(animate=false) {
  if (!league) return;
  page=currentPage();
  document.title=pageNames[page]+' · Pitchside';
  document.querySelector('#breadcrumb').textContent=pageNames[page];
  $('.navigation a').each(function(){
    const active=this.dataset.page===page;
    $(this).toggleClass('active',active);
    if(active) this.setAttribute('aria-current','page'); else this.removeAttribute('aria-current');
  });
  main.innerHTML=view[page](league,filters[page]);
  if (animate && !matchMedia('(prefers-reduced-motion: reduce)').matches) $(main).stop(true,true).hide().fadeIn(180);
}
function navigate() {
  render(true);
  document.querySelector('#sidebar').classList.remove('mobile-open');
  document.querySelector('#menu-button').setAttribute('aria-expanded','false');
  window.scrollTo({top:0,behavior:'instant'});
}
function updateFiltered(targetPage=page) {
  if (page!==targetPage || !league) return;
  const target=document.querySelector('#filtered-content');
  if(!target) return;
  const f=filters[page];
  if(page==='standings'){
    const term=f.search.toLowerCase();
    const rows=league.standings().filter(({team})=>view.matchesTeam(team,term));
    target.innerHTML=rows.length?view.standingsTable(rows):'<div class="empty-state">გუნდი ვერ მოიძებნა.</div>';
  } else if(page==='matches') target.innerHTML=view.matchList(league,f);
  else if(page==='teams') target.innerHTML=view.teamCards(league,f);
  else if(page==='players') target.innerHTML=view.playerList(league,f);
  else if(page==='compare') target.innerHTML=view.comparison(league,f);
}
const debouncedUpdate=debounce(targetPage=>updateFiltered(targetPage));
function initDialog(id,width) {
  // jQuery UI Dialog is the required external jQuery plugin.
  // It manages modal focus, keyboard escape, overlay and close button.
  $(id).dialog({autoOpen:false,modal:true,width:Math.min(width,window.innerWidth-30),resizable:false,
    draggable:false,show:{effect:'fade',duration:140},hide:{effect:'fade',duration:100},
    closeText:'დახურვა',open:function(){$(this).removeAttr('hidden');}});
}
function updateDialogWidth() {
  for (const [id,width] of [['#result-dialog',520],['#team-dialog',580],['#reset-dialog',440]]) {
    $(id).dialog('option','width',Math.min(width,window.innerWidth-30));
  }
}
function clearErrors() {
  $('#fixture-error,#home-error,#away-error').text('');
  $('#result-form input,#fixture-select').removeAttr('aria-invalid');
}
function showMatch(id) {
  const match=league.match(id);
  if(!match) return;
  $('#home-label').text(league.team(match.homeId).name);
  $('#away-label').text(league.team(match.awayId).name);
  $('#home-score').val(match.played?match.homeScore:'');
  $('#away-score').val(match.played?match.awayScore:'');
  clearErrors();
  preview();
}
function openResult(id=null) {
  if(!league) return;
  const matches=id?league.matches:[...league.upcoming,...league.played];
  const fixtureSelect=document.querySelector('#fixture-select');
  fixtureSelect.replaceChildren();
  matches.forEach(m=>{
    const option=document.createElement('option');
    option.value=m.id;
    option.textContent='ტური '+m.round+' · '+league.team(m.homeId).name+' — '+league.team(m.awayId).name+(m.played?' ('+m.homeScore+':'+m.awayScore+')':'');
    fixtureSelect.append(option);
  });
  const selected=id||matches[0]?.id;
  if(!selected){notify('მატჩები ვერ მოიძებნა.',true);return;}
  fixtureSelect.value=selected;
  $('#result-dialog').dialog('option','title',id && league.match(id).played?'შედეგის რედაქტირება':'მატჩის შედეგი');
  showMatch(selected);
  $('#result-dialog').dialog('open');
}
function preview() {
  const home=$('#home-score').val(),away=$('#away-score').val(), match=league.match($('#fixture-select').val());
  let message='მოგება — 3 ქულა · ფრე — 1 ქულა';
  if(match&&!scoreError(home)&&!scoreError(away)){
    const h=Number(home),a=Number(away);
    message=h===a?'ფრე · ორივე გუნდს +1 ქულა':league.team(h>a?match.homeId:match.awayId).name+' · +3 ქულა';
  }
  $('#result-preview').text(message);
}
function validateForm() {
  clearErrors();
  const id=$('#fixture-select').val(), home=$('#home-score').val(), away=$('#away-score').val();
  const homeError=scoreError(home), awayError=scoreError(away), fixtureError=league.match(id)?'':'აირჩიე მატჩი';
  for(const [field,errorId,error] of [['#fixture-select','#fixture-error',fixtureError],['#home-score','#home-error',homeError],['#away-score','#away-error',awayError]]){
    if(error){$(field).attr('aria-invalid','true');$(errorId).text(error);}
  }
  if(fixtureError||homeError||awayError){
    $('#result-form [aria-invalid="true"]').first().trigger('focus');
    return null;
  }
  return {id,home:Number(home),away:Number(away)};
}
function handleResult(event) {
  event.preventDefault();
  const result=validateForm();
  if(!result) return;
  const match=league.match(result.id);
  const old={home:match.homeScore,away:match.awayScore};
  const wasPlayed=match.played;
  // Restore previous in-memory state if persistence fails.
  try {
    league.setResult(result.id,result.home,result.away);
    saveResults(league);
  } catch(error){
    match.homeScore=old.home; match.awayScore=old.away;
    notify('შენახვა ვერ მოხერხდა. '+error.message,true);
    return;
  }
  $('#result-dialog').dialog('close');
  render();
  notify(wasPlayed?'შედეგი განახლდა.':'შედეგი შენახულია.');
}
function registerEvents() {
  $(window).on('hashchange',navigate).on('resize',debounce(updateDialogWidth,120));
  $('#menu-button').on('click',function(){
    const open=$('#sidebar').toggleClass('mobile-open').hasClass('mobile-open');
    this.setAttribute('aria-expanded',String(open));
  });
  // Delegated jQuery events keep working after dynamic DOM updates.
  $(document).on('click','.add-result',()=>openResult())
    .on('click','.edit-result',function(){openResult(this.dataset.match);})
    .on('click','.close-result',()=>$('#result-dialog').dialog('close'))
    .on('click','.team-detail',function(){
      if(!league.team(this.dataset.team)) return;
      $('#team-dialog').html(view.teamDetail(league,this.dataset.team)).dialog('open');
    }).on('click','.close-team',()=>$('#team-dialog').dialog('close'))
    .on('input','#search-input',function(){
      filters[page].search=this.value; debouncedUpdate(page);
    }).on('click','.match-filter',function(){
      filters.matches.status=this.dataset.status;
      $('.match-filter').removeClass('active').attr('aria-pressed','false');
      $(this).addClass('active').attr('aria-pressed','true');
      updateFiltered();
    }).on('change','#round-filter,#player-team,#position-filter,#compare-first,#compare-second',function(){
      const props={'round-filter':'round','player-team':'team','position-filter':'position','compare-first':'first','compare-second':'second'};
      filters[page][props[this.id]]=this.value;
      updateFiltered();
    });
  $('#fixture-select').on('change',function(){showMatch(this.value);});
  $('#home-score,#away-score').on('input',function(){
    $(this).removeAttr('aria-invalid');
    $('#'+(this.id==='home-score'?'home':'away')+'-error').text('');
    preview();
  });
  $('#result-form').on('submit',handleResult);
  $('#reset-button').on('click',()=>{if(league)$('#reset-dialog').dialog('open');});
  $('#cancel-reset').on('click',()=>$('#reset-dialog').dialog('close'));
  $('#confirm-reset').on('click',()=>{
    try{
      const restored=new League(data);
      clearResults();
      league=restored;
      $('#reset-dialog').dialog('close');
      render();
      notify('საწყისი სეზონი აღდგენილია.');
    }catch(error){notify('განულება ვერ მოხერხდა. '+error.message,true);}
  });
}
async function initialize() {
  try {
    initDialog('#result-dialog',520); initDialog('#team-dialog',580); initDialog('#reset-dialog',440);
    registerEvents();
    data=await fetchLeagueData();
    league=new League(data);
    try {restoreResults(league);}
    catch(error){notify('შენახული მონაცემები ვერ ჩაიტვირთა. ნაჩვენებია საწყისი სეზონი.',true); league=new League(data);}
    filters.compare.first=league.teams[0].id;
    filters.compare.second=league.teams[1].id;
    render();
  } catch(error) {
    main.innerHTML='';
    const box=document.createElement('div');
    box.className='error-state';
    const title=document.createElement('h1');title.textContent='ჩატვირთვის შეცდომა';
    const message=document.createElement('p');message.textContent=error.message;
    const retry=document.createElement('button');retry.className='btn primary';retry.textContent='თავიდან ცდა';retry.addEventListener('click',()=>location.reload());
    box.append(title,message,retry);main.append(box);
  }
}
initialize();
