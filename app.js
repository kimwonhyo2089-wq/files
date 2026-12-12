'use strict';
const $=s=>document.querySelector(s);
const E=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const NA='미확인',DIS='입력 데이터 기반 우선순위 점수이며 성공을 보장하지 않습니다.',SAMP='샘플(가상) 데이터',REF='사용자 조사 데이터 기반 참고 자료(성공 보장 아님)';
const LS={g(k,d){try{const v=localStorage.getItem(k);return v==null?d:JSON.parse(v)}catch(e){return d}},s(k,v){try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}}};
let db=[],idb=null,busy=false,lastWarn=0,sv=false;
const S={tab:'cand',sel:null,chk:new Set(),dtab:'ov',min:80,q:[],qi:0,map:null,
 f:Object.assign({sido:'',gu:'',dong:'',dae:'',jung:'',so:'',kw:'',addr:'',limit:100,open:true,hide:true},LS.g('cond',{})),recent:LS.g('recent',[])};
/* ---------- storage ---------- */
const idbOpen=()=>new Promise(r=>{try{const q=indexedDB.open('daangn-biz',1);q.onupgradeneeded=()=>q.result.createObjectStore('biz',{keyPath:'id'});q.onsuccess=()=>{idb=q.result;r()};q.onerror=()=>r()}catch(e){r()}});
const idbAll=()=>new Promise(r=>{if(!idb)return r([]);try{const q=idb.transaction('biz').objectStore('biz').getAll();q.onsuccess=()=>r(q.result||[]);q.onerror=()=>r([])}catch(e){r([])}});
const idbPut=a=>new Promise(r=>{if(!idb)return r();try{const t=idb.transaction('biz','readwrite'),o=t.objectStore('biz');a.forEach(x=>o.put(x));t.oncomplete=t.onerror=()=>r()}catch(e){r()}});
const idbClear=()=>new Promise(r=>{if(!idb)return r();try{const t=idb.transaction('biz','readwrite');t.objectStore('biz').clear();t.oncomplete=t.onerror=()=>r()}catch(e){r()}});
let tt;const toast=m=>{const t=$('#toast');t.textContent=m;t.style.display='block';clearTimeout(tt);tt=setTimeout(()=>t.style.display='none',3000)};
const modal=h=>{const m=$('#modal');m.innerHTML='<div class="mbox">'+h+'</div>';m.classList.add('on')};
const closeM=()=>{sv=false;const m=$('#modal');m.classList.remove('on');m.innerHTML=''};
const today=()=>new Date().toISOString().slice(0,10);
const num=v=>v!=null&&v!==''&&!isNaN(v);
const show=v=>num(v)||(v&&v!==NA)?E(v):'<span class="badge b-warn">미확인</span>';
/* ---------- data ---------- */
const blank=o=>Object.assign({id:'b'+Date.now().toString(36)+Math.random().toString(36).slice(2,7),origin:'manual',상호:'',지점명:'',도로명주소:'',시도:'',시군구:'',읍면동:'',대표자:NA,전화:NA,업종대:'',업종중:'',업종소:'',업태:'',영업상태:NA,영업상태확인일:'',조사상태:'미조사',광고:{진행여부:NA,채널:[],집행개월:0,추정월예산:0,최근소재문구:'',소재노출기간주:0,확인일:''},평판:{리뷰수:null,평점:null,최근30일신규리뷰:null,미답변리뷰수:null},검색:{월검색수:null},지표:{월노출수:[],ctr:[],월라벨:[]},페인포인트:[],반복질문:[],긍정키워드:[],메모:'',연락제외:false,마지막통화일:'',통화결과:''},o);
let sid=0;
const SM=[['라온 필라테스','경기','성남시 분당구','정자동','스포츠·여가','필라테스·요가','필라테스','체육시설 운영업','영업중','조사완료','진행중',5,['홈피드','업체검색 상단'],4,88,4.7,6,4,620,['소재 장기 동일','가격 미공개']],
['모아 인테리어','서울','마포구','합정동','생활서비스','인테리어·시공·설비','인테리어','실내건축 공사업','영업중','조사완료','진행중',3,['홈피드'],2,14,4.2,1,3,210,['텍스트 위주 썸네일','응답 지연']],
['하루 베이커리카페','경기','수원시 영통구','영통동','음식','카페·디저트','베이커리','제과점업','영업중','조사완료','진행중',8,['홈피드','동네생활','쿠폰·소식'],9,230,4.5,12,1,1500,['후기 이벤트 없음','품절·재고 공지 지연']],
['코딩숲 학원','인천','연수구','송도동','학문/교육','코딩·예체능학원','코딩학원','교습학원','영업중','조사완료','미진행',0,[],0,31,4.1,2,0,150,[]],
['밝은 치과','서울','강남구','역삼동','의료','치과','치과의원','치과 의원','영업중','미조사',NA,0,[],0,null,null,null,null,null,[]],
['헤어온 미용실','경기','고양시 일산동구','장항동','생활서비스','미용','미용실','두발 미용업','영업중','조사완료','진행중',2,['홈피드'],1,40,4.4,0,0,90,['주차·위치 문의 반복']],
['든든 카센터','인천','부평구','부평동','생활서비스','자동차','정비','자동차 종합 수리업',NA,'미조사',NA,0,[],0,null,null,null,null,null,[]],
['소담 한식당','서울','종로구','사직동','음식','한식','백반','한식 음식점업','영업중','미조사',NA,0,[],0,null,null,null,null,null,[]],
['네일포레','경기','안양시 동안구','호계동','생활서비스','미용','네일','기타 미용업','영업중','조사완료','진행중',4,['홈피드','동네생활'],6,61,4.8,8,5,340,['소재 장기 동일','가격 미공개'],true],
['결 피부관리','서울','서초구','방배동','생활서비스','미용','피부관리','피부 미용업','영업중','조사완료','진행중',6,['홈피드','업체검색 상단','쿠폰·소식'],10,72,4.3,9,2,410,['응답 지연','텍스트 위주 썸네일']],
['우리동네 공인중개','인천','남동구','구월동','부동산','공인중개','공인중개','부동산 중개업','영업중','미조사',NA,0,[],0,null,null,null,null,null,[]],
['멍멍살롱','경기','부천시 원미구','중동','생활서비스','반려동물 미용','반려동물 미용','기타 개인 서비스업','영업중','조사완료','진행중',3,['동네생활'],3,33,4.9,3,0,180,['후기 이벤트 없음']]];
const samples=()=>SM.map((x,i)=>{const d=x[9]==='조사완료';return blank({id:'s'+(++sid),origin:'sample',상호:x[0],도로명주소:x[1]+' '+x[2]+' '+x[3]+' (가상)',시도:x[1],시군구:x[2],읍면동:x[3],업종대:x[4],업종중:x[5],업종소:x[6],업태:x[7],영업상태:x[8],영업상태확인일:d?today():'',조사상태:x[9],전화:'010-0000-'+String(i+1).padStart(4,'0'),대표자:'가상대표'+(i+1),
 광고:{진행여부:x[10],채널:x[12],집행개월:x[11],추정월예산:x[10]==='진행중'?300000:0,최근소재문구:x[10]==='진행중'?'우리동네 '+x[6]+' 이벤트':'',소재노출기간주:x[13],확인일:d?today():''},
 평판:{리뷰수:x[14],평점:x[15],최근30일신규리뷰:x[16],미답변리뷰수:x[17]},검색:{월검색수:x[18]},페인포인트:x[19],연락제외:!!x[20]})});
/* ---------- score ---------- */
const NEED={'소재 장기 동일':'소재 교체 주기 개선(소재 피로도)','가격 미공개':'가격·조건 공개형 소재 테스트','응답 지연':'채팅 응답 자동화·응답률 개선','텍스트 위주 썸네일':'썸네일 시각 소재 개선','품절·재고 공지 지연':'재고·공지 운영 체계 정비','주차·위치 문의 반복':'위치·주차 안내 소재/FAQ','후기 이벤트 없음':'후기 이벤트·단골 쿠폰 설계'};
const needs=b=>{const n=(b.페인포인트||[]).map(p=>NEED[p]||p);if((b.평판.미답변리뷰수||0)>=3)n.push('미답변 리뷰 응대 정비');if((b.광고.소재노출기간주||0)>=4)n.push(NEED['소재 장기 동일']);(b.반복질문||[]).forEach(q=>n.push('반복 질문 FAQ 정리: '+q));return [...new Set(n)]};
function score(b){const a=b.광고,r=b.평판,P=[],add=(k,max,pts,why)=>P.push({k,max,v:Math.min(max,Math.max(0,pts)),why});
 if(a.진행여부==='진행중'){const m=+a.집행개월||0,c=(a.채널||[]).length,bu=+a.추정월예산||0;const x=(m>=6?10:m>=3?6:m>0?3:0),y=(c>=3?7:c==2?5:c==1?2:0),z=bu>=500000?8:bu>0?4:0;add('광고 지불의사·규모',25,x+y+z,`집행 ${m}개월 +${x}, 채널 ${c}개 +${y}, ${bu?'추정예산 +'+z:'예산 미확인 +0'}`)}else add('광고 지불의사·규모',25,0,`광고 ${a.진행여부||NA} → 엄선 제외`);
 let n=0,w=[];if((a.소재노출기간주||0)>=4){n+=6;w.push(`소재 ${a.소재노출기간주}주 동일 → +6`)}const pp=Math.min(15,(b.페인포인트||[]).length*5);if(pp){n+=pp;w.push(`페인포인트 ${(b.페인포인트||[]).length}건 → +${pp}`)}if((r.미답변리뷰수||0)>=3){n+=5;w.push('미답변 리뷰 3건 이상 → +5')}if((b.반복질문||[]).length){n+=4;w.push('반복 질문 → +4')}
 add('개선 여지(needs)',30,n,w.join(', ')||'근거 데이터 없음(미확인) → 0');
 let g=0;w=[];if(num(r.리뷰수)){const x=r.리뷰수>=50?6:r.리뷰수>=10?3:0;g+=x;w.push(`리뷰 ${r.리뷰수}개 +${x}`)}if(num(r.평점)){const x=r.평점>=4.5?4:r.평점>=4?2:0;g+=x;w.push(`평점 ${r.평점} +${x}`)}if(num(r.최근30일신규리뷰)){const x=r.최근30일신규리뷰>=5?5:r.최근30일신규리뷰>=1?2:0;g+=x;w.push(`신규 ${r.최근30일신규리뷰}건 +${x}`)}
 add('평판·성장',15,g,w.join(', ')||'미확인 → 0');
 const ms=b.검색.월검색수;add('검색·수요',10,num(ms)?(ms>=1000?10:ms>=300?6:ms>0?3:0):0,num(ms)?`월 검색 ${ms}회`:'미확인 → 0');
 const tel=b.전화&&b.전화!==NA;add('연락 가능성',10,(tel?7:0)+(/재연락|연결/.test(b.통화결과)?3:0),tel?'전화번호 있음 +7':'전화번호 미확인 → 0');
 const fl=[b.영업상태!==NA,a.진행여부!==NA,num(r.리뷰수),num(b.검색.월검색수),tel].filter(Boolean).length;const days=a.확인일?(Date.now()-new Date(a.확인일))/864e5:null;const fr=days!=null&&days<=90?4:0;
 add('데이터 신뢰도',10,Math.round(fl/5*6)+fr,`입력률 ${fl}/5, 확인일 ${days==null?'없음':days<=90?'90일 이내 +4':'90일 초과 +0'}`);
 const t=Math.round(P.reduce((s,p)=>s+p.v,0));return{t,P,g:t>=90?'S':t>=80?'A':t>=65?'B':'C',conf:Math.round(P[5].v/10*100)}}
/* ---------- filtering ---------- */
const cands=()=>{const f=S.f,k=f.kw.toLowerCase(),ad=f.addr.toLowerCase();return db.filter(b=>(!f.sido||b.시도===f.sido)&&(!f.gu||b.시군구===f.gu)&&(!f.dong||b.읍면동===f.dong)&&(!f.dae||b.업종대===f.dae)&&(!f.jung||b.업종중===f.jung)&&(!f.so||b.업종소===f.so)&&(!k||(b.상호+b.업종소+b.업태).toLowerCase().includes(k))&&(!ad||(b.도로명주소+b.시군구+b.읍면동).toLowerCase().includes(ad))&&(!f.open||(b.영업상태!=='휴업'&&b.영업상태!=='폐업'))&&(!f.hide||!b.연락제외)).slice(0,+f.limit||100)};
const picks=()=>cands().filter(b=>b.조사상태==='조사완료'&&b.영업상태==='영업중'&&b.광고.진행여부==='진행중').map(b=>({b,s:score(b)})).filter(x=>x.s.t>=S.min).sort((a,c)=>c.s.t-a.s.t);
const uniq=(a,k)=>[...new Set(a.map(b=>b[k]).filter(v=>v&&v!==NA))].sort();
const regionTxt=()=>S.f.dong||S.f.gu||S.f.sido||'전체',indTxt=()=>S.f.so||S.f.jung||S.f.dae||S.f.kw||'전체';
/* ---------- scenario / share ---------- */
function scen(b){const a=b.광고,r=b.평판,n=needs(b).slice(0,3),med=/의료|법률/.test(b.업종대),
 fact=a.최근소재문구?`최근 소재 문구("${a.최근소재문구}")`:num(r.리뷰수)?`리뷰 ${r.리뷰수}개`:'당근 비즈프로필';
 const st=[];if(num(r.평점)&&r.평점>=4.5)st.push(`평점 ${r.평점}`);if(num(r.리뷰수)&&r.리뷰수>=50)st.push(`리뷰 ${r.리뷰수}개`);if((a.채널||[]).length>=2)st.push('다채널 운영');
 return{opening:`안녕하세요, 당근 지역광고 운영을 돕는 담당자입니다. ${b.상호}의 ${fact}를 확인해 보니 ${(a.채널||[]).join('·')||'당근'} 채널을 운영 중이신 것으로 보였습니다. 1분만 통화 가능하실까요?`,
 questions:['현재 광고에서 가장 아쉬운 점이 무엇인가요?','소재는 얼마나 자주 바꾸시나요?','문의가 들어오면 어떻게 응대하고 계신가요?'],
 pitch:`${st.length?st.join(', ')+'은 이미 강점으로 보였습니다. ':''}보완 후보: ${n.join(' / ')||'조사 필요(근거 데이터 없음)'}. 효과는 소규모 테스트로 검증할 가설로 제안드립니다.${med?' 의료·법률 업종이므로 광고 심의 기준에 맞춰 표현을 점검합니다.':''}`,
 objections:[{q:'바빠요',a:'바쁘신 시간 죄송합니다. 10분 무료 진단 자료를 메시지로 먼저 보내드리고, 편한 시간에 다시 연락드려도 될까요?'},{q:'이미 하고 있어요',a:'확인해 보니 이미 운영 중이신 것으로 보였습니다. 현재 소재를 기준으로 1~2가지만 테스트해 보는 제안입니다.'},{q:'비용 부담',a:'추가 예산 없이 현재 예산 안에서 소재·운영 방식을 점검해 보는 것부터 제안드립니다.'}],
 closing:'부담 없이 10분 무료 진단을 해드리겠습니다. 이번 주 중 편하신 요일을 알려주시면 그때 다시 연락드리겠습니다.',
 follow:`안녕하세요, 방금 통화드린 당근 지역광고 담당자입니다. ${b.상호}의 광고 현황을 확인해 보니 ${n[0]||'소재 운영'} 부분에서 테스트해 볼 만한 점이 보였습니다. 10분 무료 진단 자료를 정리해 두었습니다. 편하신 시간을 알려주시면 맞춰 연락드리겠습니다. 감사합니다.`}}
function shareTxt(list,pii){const lines=list.slice(0,10).map(({b,s},i)=>{const sc=scen(b);return`${i+1}. ${b.상호}(${b.읍면동||NA}) · ${b.업종소||b.업종대||NA}\n 적합도 ${s.t}% ${s.g}등급\n needs: ${needs(b).slice(0,3).join(', ')||'조사 필요'}\n 오프닝: ${sc.opening}\n 후속: ${sc.follow}${pii?`\n 대표자 ${b.대표자} / 전화 ${b.전화} / ${b.도로명주소}`:''}`+(b.origin==='sample'?`\n [${SAMP}]`:'')});
 return`[오늘의 콜 리스트]\n`+lines.join('\n\n')+`\n\n※ ${DIS}\n※ ${REF}`}
/* ---------- render ---------- */
const badge=(t,c)=>`<span class="badge ${c||''}">${E(t)}</span>`;
function render(){
 const c=cands(),m=c.filter(b=>b.조사상태==='조사완료').length,pk=picks(),f=S.f;
 $('#steps').innerHTML=[['1단계 후보 추출',c.length+'개'],['2단계 조사 완료',m+'개'],['3단계 엄선',pk.length+'개']].map(x=>`<div class="step">${x[0]}<br><b>${x[1]}</b></div>`).join('');
 $('#sampleTag').hidden=!db.some(b=>b.origin==='sample');
 const op=(arr,v)=>'<option value="">전체</option>'+arr.map(x=>`<option${x===v?' selected':''}>${E(x)}</option>`).join('');
 const R=db.filter(b=>(!f.sido||b.시도===f.sido)&&(!f.gu||b.시군구===f.gu)),I=db.filter(b=>(!f.dae||b.업종대===f.dae)&&(!f.jung||b.업종중===f.jung));
 const q=encodeURIComponent((regionTxt()==='전체'?'':regionTxt())+' '+(indTxt()==='전체'?'':indTxt())).replace(/%20/g,' ').trim(),qq=encodeURIComponent(q);
 const list=S.tab==='cand'?c.map(b=>({b,s:score(b)})):pk;
 const sel=db.find(b=>b.id===S.sel);
 $('#app').innerHTML=`
 ${db.some(b=>b.origin==='sample')?`<div class="warn"><b>${SAMP}</b>입니다. 사용법 체험용이며 실제 업체가 아닙니다.</div>`:''}
 <div class="warn">CSV 받는 방법: ① 공공데이터포털 → "소상공인시장진흥공단_상가(상권)정보" 검색 ② 지역별 CSV 다운로드 ③ 아래 [CSV 업로드]. 이 앱은 당근·숨고·네이버를 자동 조회하지 않으며, 아래 링크로 직접 확인한 값을 입력해 주세요.</div>
 <div class="dl"><b>PDF</b><select id="scope" aria-label="PDF 범위"><option value="pick">엄선 결과만</option><option value="all">현재 결과 전체</option><option value="chk">체크한 업체만</option></select>
  <button class="btn" data-act="pdf">PDF 다운로드</button><button class="btn sec" data-act="share">공유</button><span style="font-size:12px;color:var(--mut)">${DIS}</span></div>
 <section class="panel"><div class="grid">
  <label class="f">시도<select data-f="sido">${op(uniq(db,'시도'),f.sido)}</select></label>
  <label class="f">시/구(군)<select data-f="gu">${op(uniq(R,'시군구'),f.gu)}</select></label>
  <label class="f">동(읍·면·리)<select data-f="dong">${op(uniq(R.filter(b=>!f.gu||b.시군구===f.gu),'읍면동'),f.dong)}</select></label>
  <label class="f">주소 검색<input data-f="addr" value="${E(f.addr)}" placeholder="예: 정자동"></label>
  <label class="f">업종 대<select data-f="dae">${op(uniq(db,'업종대'),f.dae)}</select></label>
  <label class="f">업종 중<select data-f="jung">${op(uniq(I.filter(b=>!f.dae||b.업종대===f.dae),'업종중'),f.jung)}</select></label>
  <label class="f">업종 소<select data-f="so">${op(uniq(I.filter(b=>!f.jung||b.업종중===f.jung),'업종소'),f.so)}</select></label>
  <label class="f">키워드<input data-f="kw" value="${E(f.kw)}" placeholder="상호·업종"></label>
  <label class="f">후보 수<select data-f="limit">${[50,100,150,200,250,300,350,400,450,500].map(n=>`<option${n==f.limit?' selected':''}>${n}</option>`).join('')}</select></label></div>
  <p><label><input type="checkbox" data-f="open"${f.open?' checked':''}> 현재 영업중(휴업·폐업 제외)</label> <label><input type="checkbox" checked disabled> 현재 광고 진행중 (엄선 탭에서만 적용)</label> <label><input type="checkbox" data-f="hide"${f.hide?' checked':''}> 연락제외 숨기기</label></p>
  <p style="font-size:13px;color:var(--mut)">광고 진행 여부는 2단계 조사 후에만 확인됩니다. 조사 전에는 "광고 미확인 후보"로 보이고, "엄선 보기"에서만 영업중+광고중 확인 업체가 나옵니다.</p>
  <p>${S.recent.map(x=>`<button class="chip" data-act="recent" data-v="${E(x)}">${E(x)}</button>`).join('')}</p>
  <p><button class="btn sec" data-act="reset">검색 초기화</button> <button class="btn sec" data-act="csv">CSV 업로드</button> <button class="btn sec" data-act="sample">샘플 불러오기</button> <button class="btn sec" data-act="paste">조사결과 일괄 붙여넣기</button> <button class="btn" data-act="survey">조사 시작</button> <button class="btn sec" data-act="wipe">전체 데이터 삭제</button></p>
  <p style="font-size:13px"><b>직접 확인 링크</b>(내 조건으로 새 탭에서 열림, 앱이 자동 수집하지 않음): <a target="_blank" rel="noopener" href="https://www.daangn.com/kr/search/${qq}/">당근</a> · <a target="_blank" rel="noopener" href="https://soomgo.com/search?q=${qq}">숨고</a> · <a target="_blank" rel="noopener" href="https://map.naver.com/p/search/${qq}">네이버지도</a> · <a target="_blank" rel="noopener" href="https://map.kakao.com/?q=${qq}">카카오맵</a></p>
  <input type="file" id="csvf" accept=".csv,text/csv" hidden></section>
 <div class="tabs" role="tablist"><button role="tab" aria-selected="${S.tab==='cand'}" data-act="tab" data-v="cand">후보(광고 미확인) ${c.length}</button><button role="tab" aria-selected="${S.tab==='pick'}" data-act="tab" data-v="pick">엄선 보기 ${pk.length}</button>
  ${S.tab==='pick'?`<label style="margin-left:auto">적합도 <b>${S.min}%</b> 이상 <input type="range" min="50" max="99" value="${S.min}" data-f="min"></label>`:''}</div>
 ${S.tab==='pick'&&pk.length<(+f.limit)?'<p class="warn">조건에 맞는 업체가 요청 수보다 적습니다. 조사 완료 업체를 늘리거나 기준을 낮추세요.</p>':''}
 ${(()=>{const d={S:0,A:0,B:0,C:0};list.forEach(x=>d[x.s.g]++);const avg=list.length?Math.round(list.reduce((s,x)=>s+x.s.t,0)/list.length):0;return`<p>조건: ${E(regionTxt())} / ${E(indTxt())} · 평균 적합도 ${avg}% · S ${d.S} A ${d.A} B ${d.B} C ${d.C}</p>`})()}
 <div class="cols"><div>${list.length?list.map(({b,s})=>{const col=s.t>=80?'#0b5a26':s.t>=65?'#7a3a05':'#555';return`<div class="item${b.id===S.sel?' on':''}" data-act="sel" data-id="${E(b.id)}"><input type="checkbox" aria-label="선택" data-act="chk" data-id="${E(b.id)}"${S.chk.has(b.id)?' checked':''}>
  <div class="gauge" style="background:conic-gradient(var(--o) ${s.t*3.6}deg,#eee 0);"><span style="background:#fff;border-radius:50%;width:38px;height:38px;display:grid;place-items:center;color:${col}">${s.t}%</span></div>
  <div style="min-width:0"><b>${E(b.상호)}</b> ${badge(s.g+'등급')}<br><small>${E(b.도로명주소)} · ${E(b.업종소||b.업종대||NA)} / ${E(b.업태||NA)}</small><br>${badge('영업 '+b.영업상태,b.영업상태==='영업중'?'b-ok':'b-warn')}${badge('광고 '+b.광고.진행여부,b.광고.진행여부==='진행중'?'b-ok':b.광고.진행여부==='미진행'?'b-no':'b-warn')}${badge(b.조사상태)}${b.조사상태==='미조사'?badge('조사 필요','b-warn'):''}${badge('신뢰도 '+s.conf+'%')}${b.origin==='sample'?badge(SAMP,'b-warn'):''}${b.연락제외?badge('연락제외','b-no'):''}</div></div>`}).join(''):'<div class="panel">표시할 업체가 없습니다. 샘플을 불러오거나 CSV를 업로드하세요.</div>'}</div>
 <div class="panel" id="detail">${sel?detail(sel):'왼쪽에서 업체를 선택하세요.'}</div></div>`;
}
function detail(b){const s=score(b),sc=scen(b),a=b.광고,r=b.평판,n=needs(b),st=[];
 if(num(r.평점)&&r.평점>=4.5)st.push('높은 평점');if(num(r.리뷰수)&&r.리뷰수>=50)st.push('리뷰 축적');if((a.채널||[]).length>=2)st.push('다채널 운영');
 const T=[['ov','개요'],['ad','광고 현황'],['an','분석·needs'],['sc','영업 시나리오']];
 let body='';
 if(S.dtab==='ov')body=`<p><b>${E(b.상호)}</b> ${E(b.지점명)} ${b.origin==='sample'?badge(SAMP,'b-warn'):''}</p><p>${E(b.도로명주소)}<br>업종/업태: ${E(b.업종소||b.업종대||NA)} / ${E(b.업태||NA)}<br>영업상태: ${E(b.영업상태)} ${b.origin==='import'&&!b.영업상태확인일?'<small>(공공데이터 기준, 확인일 미상)</small>':''}<br>대표자: ${show(b.대표자)}<br>전화: ${b.전화&&b.전화!==NA?`<a href="tel:${E(b.전화)}" data-act="tel">${E(b.전화)} 전화 걸기</a>`:show(NA)}</p>
  <label class="f">통화 결과<select data-g="통화결과" data-id="${E(b.id)}">${['','연결','부재','재연락','성사'].map(x=>`<option${x===b.통화결과?' selected':''}>${x}</option>`).join('')}</select></label>
  <label class="f">메모<textarea rows="3" data-g="메모" data-id="${E(b.id)}">${E(b.메모)}</textarea></label>
  <p><label><input type="checkbox" data-g="연락제외" data-id="${E(b.id)}"${b.연락제외?' checked':''}> 연락 제외(수신거부)</label></p><p><button class="btn sec" data-act="survey1" data-id="${E(b.id)}">이 업체 조사 입력</button></p>`;
 else if(S.dtab==='ad')body=`<p>광고 진행: ${E(a.진행여부)}<br>채널: ${E((a.채널||[]).join(', ')||NA)}<br>집행 ${num(a.집행개월)?E(a.집행개월)+'개월':NA}<br>최근 소재: ${show(a.최근소재문구)}<br>리뷰 ${show(r.리뷰수)}개 · 평점 ${show(r.평점)} · 최근 30일 신규 ${show(r.최근30일신규리뷰)} · 미답변 ${show(r.미답변리뷰수)}<br>월 검색수 ${show(b.검색.월검색수)}</p><p>노출·CTR 추세: ${(b.지표.월노출수||[]).length?E(b.지표.월노출수.join(' → ')):'데이터 없음'}</p>`;
 else if(S.dtab==='an')body=`<h3>점수 산출 근거 <small>${s.t}% ${s.g}등급</small></h3>${s.P.map(p=>`<div style="margin:6px 0"><small>${E(p.k)} ${p.v}/${p.max} — ${E(p.why)}</small><div class="bar"><i style="width:${p.v/p.max*100}%"></i></div></div>`).join('')}<p><b>강점</b>: ${E(st.join(', ')||'확인된 강점 없음')}</p><p><b>needs Top3</b></p><ol>${n.slice(0,3).map(x=>`<li>${E(x)}</li>`).join('')||'<li>조사 필요</li>'}</ol><p style="font-size:12px">${DIS}</p>`;
 else body=`<p><b>① 오프닝</b><br>${E(sc.opening)}</p><p><b>② 핵심 질문</b></p><ol>${sc.questions.map(x=>`<li>${E(x)}</li>`).join('')}</ol><p><b>③ 제안</b><br>${E(sc.pitch)}</p><p><b>④ 거절 대응</b></p>${sc.objections.map(o=>`<p>“${E(o.q)}” → ${E(o.a)}</p>`).join('')}<p><b>⑤ 클로징</b><br>${E(sc.closing)}</p><p><b>⑥ 후속 메시지</b><br>${E(sc.follow)}</p>`;
 return`<div class="tabs" role="tablist">${T.map(t=>`<button role="tab" aria-selected="${S.dtab===t[0]}" data-act="dtab" data-v="${t[0]}">${t[1]}</button>`).join('')}</div><div role="tabpanel">${body}</div>`}
/* ---------- survey ---------- */
const PAIN=Object.keys(NEED);
function survey(){const b=db.find(x=>x.id===S.q[S.qi]);if(!b){closeM();toast('조사 큐를 모두 마쳤습니다');render();return}
 sv=true;const nm=encodeURIComponent((b.읍면동||'')+' '+b.상호),ch=['홈피드','동네생활','업체검색 상단','쿠폰·소식','기타'];
 modal(`<form id="sf"><p><b>${E(b.상호)}</b> (${S.qi+1}/${S.q.length}) ${b.origin==='sample'?badge(SAMP,'b-warn'):''}<br><small>${E(b.도로명주소)} · ${E(b.업종소||NA)} / ${E(b.업태||NA)}</small></p>
 <div class="pbar"><i style="width:${S.qi/S.q.length*100}%"></i></div>
 <p style="font-size:13px">직접 확인용 링크(자동 조회 아님): <a target="_blank" rel="noopener" href="https://www.daangn.com/kr/search/${nm}/">당근</a> · <a target="_blank" rel="noopener" href="https://map.naver.com/p/search/${nm}">네이버지도</a> · <a target="_blank" rel="noopener" href="https://map.kakao.com/?q=${nm}">카카오맵</a></p>
 <div class="big">영업 ${['영업중','휴업','폐업'].map(x=>`<label><input type="radio" name="st" value="${x}"${b.영업상태===x?' checked':''}>${x}</label>`).join('')}</div>
 <div class="big">광고 ${[['진행중','진행중'],['미진행','미진행'],['미확인','모름']].map(x=>`<label><input type="radio" name="ad" value="${x[0]}"${b.광고.진행여부===x[0]?' checked':''}>${x[1]}</label>`).join('')}</div>
 <div class="big">${ch.map(x=>`<label><input type="checkbox" name="ch" value="${x}"${(b.광고.채널||[]).includes(x)?' checked':''}>${x}</label>`).join('')}</div>
 <div class="grid"><label class="f">집행 개월<input type="number" name="mo" min="0" value="${E(b.광고.집행개월||'')}"></label><label class="f">소재 동일 주수<input type="number" name="wk" min="0" value="${E(b.광고.소재노출기간주||'')}"></label><label class="f">리뷰수<input type="number" name="rv" min="0" value="${E(b.평판.리뷰수??'')}"></label><label class="f">평점<input type="number" name="rt" step="0.1" min="0" max="5" value="${E(b.평판.평점??'')}"></label><label class="f">30일 신규 리뷰<input type="number" name="nw" min="0" value="${E(b.평판.최근30일신규리뷰??'')}"></label><label class="f">미답변 리뷰<input type="number" name="un" min="0" value="${E(b.평판.미답변리뷰수??'')}"></label><label class="f">월 검색수<input type="number" name="ms" min="0" value="${E(b.검색.월검색수??'')}"></label></div>
 <label class="f">최근 소재 문구<input name="tx" value="${E(b.광고.최근소재문구)}"></label>
 <p>${PAIN.map(x=>`<label class="chip"><input type="checkbox" name="pp" value="${E(x)}"${b.페인포인트.includes(x)?' checked':''}> ${E(x)}</label>`).join('')}</p>
 <label class="f">반복 질문(쉼표 구분)<input name="rq" value="${E((b.반복질문||[]).join(', '))}"></label>
 <div class="grid"><label class="f">전화(업체가 공개한 영업용 번호만)<input name="tel" value="${b.전화===NA?'':E(b.전화)}"></label><label class="f">대표자(선택)<input name="ow" value="${b.대표자===NA?'':E(b.대표자)}"></label></div>
 <p><button class="btn" type="submit">저장 후 다음 (Enter)</button> <button class="btn sec" type="button" data-act="skip">건너뛰기 (S)</button> <button class="btn sec" type="button" data-act="excl">조사제외 (X)</button> <button class="btn sec" type="button" data-act="closeM">닫기</button></p></form>`)}
async function saveSurvey(){if(busy)return;busy=true;try{const b=db.find(x=>x.id===S.q[S.qi]),F=new FormData($('#sf')),g=k=>F.get(k),N=k=>g(k)===''||g(k)==null?null:+g(k);
 b.영업상태=g('st')||NA;b.영업상태확인일=today();b.광고.진행여부=g('ad')||NA;b.광고.채널=F.getAll('ch');b.광고.집행개월=N('mo')||0;b.광고.소재노출기간주=N('wk')||0;b.광고.최근소재문구=g('tx')||'';b.광고.확인일=today();
 b.평판.리뷰수=N('rv');b.평판.평점=N('rt');b.평판.최근30일신규리뷰=N('nw');b.평판.미답변리뷰수=N('un');b.검색.월검색수=N('ms');b.페인포인트=F.getAll('pp');b.반복질문=String(g('rq')||'').split(',').map(x=>x.trim()).filter(Boolean);
 b.전화=String(g('tel')||'').trim()||NA;b.대표자=String(g('ow')||'').trim()||NA;b.조사상태='조사완료';await idbPut([b]);toast(`예상 적합도 ${score(b).t}%`);S.qi++;survey();render()}catch(e){toast('저장 실패: 다시 시도하세요')}finally{busy=false}}
async function setSt(st){const b=db.find(x=>x.id===S.q[S.qi]);if(b&&st){b.조사상태=st;await idbPut([b])}S.qi++;survey();render()}
/* ---------- csv ---------- */
const GUESS={상호:/^상호명?$/,지점명:/지점명/,업종대:/업종.*대/,업종중:/업종.*중/,업종소:/업종.*소/,업태:/표준산업/,시도:/시도명/,시군구:/시군구명/,읍면동:/행정동명|법정동명/,도로명주소:/도로명주소/};
function csvHeaders(file){const enc=confirm('이 파일이 EUC-KR(CP949) 인코딩인가요? 공공데이터 CSV는 대부분 그렇습니다. [확인]=EUC-KR [취소]=UTF-8')?'euc-kr':'utf-8';
 Papa.parse(file,{header:true,preview:3,encoding:enc,complete:r=>{const h=r.meta.fields||[];if(!h.length)return toast('헤더를 읽지 못했습니다');S.map={file,enc,h};
 modal(`<h3>컬럼 매핑</h3><form id="mf">${Object.keys(GUESS).map(k=>{const g=h.find(x=>GUESS[k].test(x))||'';return`<label class="f">${k}<select name="${k}"><option value="">(없음→미확인)</option>${h.map(x=>`<option${x===g?' selected':''}>${E(x)}</option>`).join('')}</select></label>`}).join('')}<p><button class="btn" type="submit">후보 추출 시작</button> <button class="btn sec" type="button" data-act="closeM">취소</button></p><p id="prog"></p></form>`)},error:()=>toast('CSV를 읽지 못했습니다')})}
function csvImport(){if(busy)return;busy=true;const F=new FormData($('#mf')),M={};Object.keys(GUESS).forEach(k=>M[k]=F.get(k));const have=new Set(db.map(b=>b.상호+'|'+b.도로명주소));let add=[],n=0;const size=S.map.file.size;
 Papa.parse(S.map.file,{header:true,skipEmptyLines:true,encoding:S.map.enc,chunk:r=>{r.data.forEach(row=>{const v=k=>M[k]?String(row[M[k]]||'').trim():'';const key=v('상호')+'|'+v('도로명주소');if(!v('상호')||have.has(key))return;have.add(key);n++;add.push(blank({origin:'import',상호:v('상호'),지점명:v('지점명'),도로명주소:v('도로명주소'),시도:v('시도'),시군구:v('시군구'),읍면동:v('읍면동'),업종대:v('업종대'),업종중:v('업종중'),업종소:v('업종소'),업태:v('업태'),영업상태:'영업중'}))});const p=$('#prog');if(p)p.textContent=`읽는 중 ${Math.min(100,Math.round(r.meta.cursor/size*100))}% (${n}행)`},
 complete:async()=>{try{await idbPut(add);db=db.concat(add);toast(`${add.length}개 업체를 불러왔습니다. 영업상태는 공공데이터 기준(확인일 미상)입니다.`)}catch(e){toast('저장 실패')}busy=false;closeM();render()},error:()=>{busy=false;toast('CSV 처리 실패')}})}
/* ---------- report / pdf ---------- */
function reportList(sc){return sc==='pick'?picks():sc==='chk'?db.filter(b=>S.chk.has(b.id)).map(b=>({b,s:score(b)})):cands().map(b=>({b,s:score(b)})).sort((a,c)=>c.s.t-a.s.t)}
function reportHtml(L,pii){const c=cands(),d={S:0,A:0,B:0,C:0};L.forEach(x=>d[x.s.g]++);const smp=L.some(x=>x.b.origin==='sample'),P=v=>pii?E(v):'(제외)';
 let h=`<div class="pg"><h1>당근 콜드콜 리스트</h1><p>조건: ${E(regionTxt())} / ${E(indTxt())}<br>생성일 ${today()}<br>후보 ${c.length} / 조사완료 ${c.filter(b=>b.조사상태==='조사완료').length} / 엄선 ${picks().length} / 본 리포트 ${L.length}개<br>등급 S ${d.S} · A ${d.A} · B ${d.B} · C ${d.C}</p>${smp?`<p><b>${SAMP}</b></p>`:''}<p>${DIS} 샘플/추정 값은 참고용입니다.</p></div>`;
 for(let i=0;i<L.length;i+=11){h+=`<div class="pg"><table><tr><th>순위</th><th>상호/주소</th><th>대표자·전화</th><th>업종/업태</th><th>영업·광고 요약</th><th>적합도</th><th>통화 결과</th></tr>${L.slice(i,i+11).map((x,j)=>{const b=x.b,a=b.광고;return`<tr><td>${i+j+1}</td><td>${E(b.상호)}<br>${E(b.도로명주소)}${b.origin==='sample'?'<br>['+SAMP+']':''}</td><td>${P(b.대표자)}<br>${P(b.전화)}</td><td>${E(b.업종소||NA)}/${E(b.업태||NA)}</td><td>영업 ${E(b.영업상태)} · 광고 ${E(a.진행여부)}<br>${E((a.채널||[]).join('·')||NA)} ${num(a.집행개월)?a.집행개월+'개월':NA} · 리뷰 ${num(b.평판.리뷰수)?b.평판.리뷰수:NA} · 검색 ${num(b.검색.월검색수)?b.검색.월검색수:NA}</td><td>${x.s.t}% ${x.s.g}</td><td>□연결 □부재<br>□재연락 □성사</td></tr>`}).join('')}</table></div>`}
 L.forEach(x=>{const b=x.b,sc=scen(b);h+=`<div class="pg"><h2>${E(b.상호)} — ${x.s.t}% ${x.s.g}등급</h2><p>${E(b.도로명주소)} · ${E(b.업종소||NA)} / ${E(b.업태||NA)} · 대표자 ${P(b.대표자)} · 전화 ${P(b.전화)}</p>${x.s.P.map(p=>`<div>${E(p.k)} ${p.v}/${p.max}: ${E(p.why)}</div>`).join('')}<p><b>needs Top3</b>: ${E(needs(b).slice(0,3).join(' / ')||'조사 필요')}</p><p><b>오프닝</b> ${E(sc.opening)}</p><p><b>질문</b> ${sc.questions.map(E).join(' / ')}</p><p><b>제안</b> ${E(sc.pitch)}</p><p><b>클로징</b> ${E(sc.closing)}</p><p><b>후속</b> ${E(sc.follow)}</p><p>메모: ______________________________<br>______________________________</p><small>${DIS}</small></div>`});
 return h+`<div class="pg"><h2>컴플라이언스·개인정보 안내</h2><p>대표자명·전화번호 등 개인정보 처리와 광고성 정보 전송·전화 영업 관련 법규 준수 책임은 사용자에게 있습니다. 영업 목적 외 사용 및 외부 공유를 금지하며, 수신거부 요청 시 즉시 연락을 중단하세요. 통화는 오전 9시~오후 6시에 하세요.</p></div>`}
function confirmPdf(){const L=reportList($('#scope').value);if(!L.length)return toast('내보낼 업체가 없습니다. 엄선/체크 범위를 확인하세요.');S.pdfScope=$('#scope').value;modal(`<h3>PDF 내보내기</h3><p>대표자명·전화번호가 포함됩니다. 영업 목적 외 사용·외부 공유 금지.</p><label><input type="checkbox" id="nopii"> 개인정보 제외하고 내보내기</label><p><button class="btn" data-act="pdfgo">다운로드</button> <button class="btn sec" data-act="closeM">취소</button></p>`)}
async function pdfGo(){if(busy)return;busy=true;const pii=!$('#nopii').checked,L=reportList(S.pdfScope);closeM();const el=$('#report');el.innerHTML=reportHtml(L,pii);
 const nm=`당근콜드콜_${regionTxt()}_${indTxt()}_${today().replace(/-/g,'')}.pdf`.replace(/[\\/:*?"<>|\s]/g,'');
 try{await html2pdf().set({margin:8,filename:nm,html2canvas:{scale:2},jsPDF:{unit:'mm',format:'a4',orientation:'portrait'},pagebreak:{mode:['css','legacy']}}).from(el).save();toast('PDF를 저장했습니다')}
 catch(e){toast("PDF 생성 실패 → 인쇄창에서 'PDF로 저장'을 선택하세요");try{window.print()}catch(_){}}finally{busy=false}}
/* ---------- events ---------- */
const putOne=async b=>{try{await idbPut([b])}catch(e){}};
document.addEventListener('click',async e=>{const t=e.target.closest('[data-act]');if(!t)return;const a=t.dataset.act,id=t.dataset.id;
 if(a==='chk'){e.stopPropagation();t.checked?S.chk.add(id):S.chk.delete(id);return}
 if(a==='tel'){const h=new Date().getHours();if((h<9||h>=18)&&Date.now()-lastWarn>6000){e.preventDefault();lastWarn=Date.now();toast('통화 권장 시간(09~18시) 밖입니다. 다시 누르면 전화를 겁니다.')}return}
 if(a==='sel'){S.sel=id;S.dtab='ov';render();return}
 if(a==='tab'){S.tab=t.dataset.v;render()}else if(a==='dtab'){S.dtab=t.dataset.v;render()}
 else if(a==='reset'){S.f=Object.assign(S.f,{sido:'',gu:'',dong:'',dae:'',jung:'',so:'',kw:'',addr:'',limit:100});LS.s('cond',S.f);render()}
 else if(a==='recent'){S.f.kw=t.dataset.v;render()}
 else if(a==='csv')$('#csvf').click();
 else if(a==='sample'){if(db.some(b=>b.origin==='sample'))return toast('이미 불러왔습니다');const s=samples();await idbPut(s);db=db.concat(s);render()}
 else if(a==='survey'||a==='survey1'){S.q=a==='survey1'?[id]:cands().filter(b=>b.조사상태==='미조사').map(b=>b.id);S.qi=0;if(!S.q.length)return toast('조사할 미조사 후보가 없습니다');survey()}
 else if(a==='skip'){S.qi++;survey()}else if(a==='excl')setSt('조사제외');else if(a==='closeM'){closeM();render()}
 else if(a==='pdf')confirmPdf();else if(a==='pdfgo')pdfGo();
 else if(a==='share'){const L=reportList($('#scope').value).slice(0,10);if(!L.length)return toast('공유할 업체가 없습니다');S.shL=L;modal(`<h3>공유 (최대 10개)</h3><label><input type="checkbox" id="spii"> 대표자·전화·상세주소 포함(권장하지 않음)</label><textarea id="stxt" rows="12" style="width:100%">${E(shareTxt(L,false))}</textarea><p><button class="btn" data-act="nshare">공유</button> <button class="btn sec" data-act="copy">텍스트 복사</button> <a class="btn sec" id="sms" href="#" data-act="smsl">문자</a> <a class="btn sec" id="ml" href="#" data-act="mail">메일</a> <button class="btn sec" data-act="closeM">닫기</button></p>`)}
 else if(a==='nshare'){try{await navigator.share({text:$('#stxt').value})}catch(x){toast('공유가 취소되었거나 지원되지 않습니다. 복사를 이용하세요.')}}
 else if(a==='copy'){try{await navigator.clipboard.writeText($('#stxt').value);toast('복사했습니다')}catch(x){$('#stxt').select();toast('직접 복사해 주세요')}}
 else if(a==='smsl'){e.preventDefault();location.href='sms:?body='+encodeURIComponent($('#stxt').value)}
 else if(a==='mail'){e.preventDefault();location.href='mailto:?subject='+encodeURIComponent('오늘의 콜 리스트')+'&body='+encodeURIComponent($('#stxt').value)}
 else if(a==='paste')modal(`<h3>조사결과 일괄 붙여넣기</h3><p style="font-size:13px">첫 줄 헤더: 상호,광고진행,리뷰수,전화 (광고진행은 진행중/미진행)</p><textarea id="pt" rows="8" style="width:100%"></textarea><p><button class="btn" data-act="pastego">반영</button> <button class="btn sec" data-act="closeM">닫기</button></p>`);
 else if(a==='pastego'){const r=Papa.parse($('#pt').value.trim(),{header:true,skipEmptyLines:true}).data;let n=0;const ch=[];r.forEach(x=>{const b=db.find(y=>y.상호===String(x.상호||'').trim());if(!b)return;if(x.광고진행){b.광고.진행여부=x.광고진행.trim();b.광고.확인일=today()}if(x.리뷰수!==undefined&&x.리뷰수!=='')b.평판.리뷰수=+x.리뷰수;if(x.전화)b.전화=x.전화.trim();b.조사상태='조사완료';ch.push(b);n++});await idbPut(ch);closeM();toast(n+'개 업체를 반영했습니다');render()}
 else if(a==='wipe'){modal(`<p>이 기기에 저장된 모든 업체 데이터를 삭제합니다.</p><button class="btn" data-act="wipego">삭제</button> <button class="btn sec" data-act="closeM">취소</button>`)}
 else if(a==='wipego'){await idbClear();db=[];S.sel=null;S.chk.clear();closeM();toast('삭제했습니다');render()}
 else if(a==='ack'){LS.s('ack',1);closeM()}});
document.addEventListener('change',async e=>{const t=e.target;
 if(t.id==='csvf'&&t.files[0]){csvHeaders(t.files[0]);t.value='';return}
 if(t.dataset.g){const b=db.find(x=>x.id===t.dataset.id);if(!b)return;b[t.dataset.g]=t.type==='checkbox'?t.checked:t.value;if(t.dataset.g==='통화결과')b.마지막통화일=today();await putOne(b);if(t.dataset.g==='연락제외')render();return}
 const k=t.dataset.f;if(!k)return;if(k==='min'){S.min=+t.value}else{S.f[k]=t.type==='checkbox'?t.checked:t.value;if(k==='sido'){S.f.gu='';S.f.dong=''}if(k==='gu')S.f.dong='';if(k==='dae'){S.f.jung='';S.f.so=''}if(k==='jung')S.f.so='';
  if(k==='kw'&&t.value){S.recent=[t.value,...S.recent.filter(x=>x!==t.value)].slice(0,6);LS.s('recent',S.recent)}LS.s('cond',S.f)}render()});
document.addEventListener('input',e=>{if(e.target.dataset.f==='min'){S.min=+e.target.value;e.target.previousSibling&&0}});
document.addEventListener('submit',e=>{e.preventDefault();if(e.target.id==='sf')saveSurvey();else if(e.target.id==='mf')csvImport()});
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&$('#modal').classList.contains('on')){closeM();render();return}
 if(!sv)return;const tag=e.target.tagName;if(e.key==='Enter'&&tag!=='BUTTON'&&tag!=='TEXTAREA'){e.preventDefault();saveSurvey()}
 else if(tag!=='INPUT'&&tag!=='TEXTAREA'&&tag!=='SELECT'){if(e.key==='s'||e.key==='S'){S.qi++;survey()}else if(e.key==='x'||e.key==='X')setSt('조사제외')}});
document.addEventListener('input',e=>{if(e.target.id==='spii'){}});
document.addEventListener('change',e=>{if(e.target.id==='spii'){if(e.target.checked){toast('개인정보 포함 공유는 법적 책임이 따릅니다.')}$('#stxt').value=shareTxt(S.shL,e.target.checked)}});
/* ---------- init ---------- */
(async()=>{try{await idbOpen();db=await idbAll();if(!db.length){const s=samples();await idbPut(s);db=s}sid=db.length+100}catch(e){db=samples()}
 render();
 if(!LS.g('ack',0))modal(`<h3>사용 전 확인</h3><p>대표자명·전화번호 등 개인정보 처리와 광고성 정보 전송·전화 영업 관련 법규(개인정보 보호법, 정보통신망법 등) 준수 책임은 사용자에게 있습니다. 사용 전 법적 요건을 확인하세요.</p><p>데이터는 이 기기 브라우저에만 저장되며 서버로 전송되지 않습니다.</p><button class="btn" data-act="ack">확인했습니다</button>`);
 if('serviceWorker' in navigator)navigator.serviceWorker.register('./sw.js').catch(()=>{})})();
