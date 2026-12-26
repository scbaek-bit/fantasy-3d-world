/* P1-13 campaign planning registry — read only. Never grants rewards or unlocks future levels. */
(function(D){
'use strict';
const ids=['rush','petdoku','survival','match3','suika','mole','bungeo','blockblast','arrow','potionsort','helix','tidy','tileking','tetris'];
const regions=[
 ['forest','첫 친구의 숲','잃어버린 길잡이 조각을 찾아 마을에 첫 축제를 연다.'],
 ['snow','눈꽃 고개','얼어붙은 보급로를 열고 눈꽃 주민을 돕는다.'],
 ['desert','태양의 시장','길을 잃은 상단과 희귀 재료를 구하러 간다.'],
 ['volcano','불꽃 대장간','꺼져 가는 대장간을 되살리고 용암 수호자의 시험에 도전한다.'],
 ['swamp','속삭이는 늪','수몰된 옛 기록을 발견하고 주민의 오해를 푼다.'],
 ['sky','별구름 성채','잃어버린 기억의 종을 되찾고 하늘 다리를 연결한다.'],
 ['forest','봄빛 재건 축제','돌아온 주민과 새로운 마을을 세운다.'],
 ['snow','극야의 탐험','별빛이 사라진 밤의 길을 밝힌다.'],
 ['volcano','붉은 달 원정','불꽃과 서리의 균형을 되돌린다.'],
 ['sky','큐브별 대축제','모든 지역의 주민을 연결하고 축제를 완성한다.']
];
const games={
rush:['성문 전령','달리기·병력 증감·충돌','전령 휘장 조각','세 갈래 게이트, 갑옷 해골, 장애물 리듬','게이트 통과 파동, 병력 합류 팝, 무거운 충돌','경비대장이 지름길을 자꾸 막다른 길로 안내한다.'],
petdoku:['기억의 유적','드래그·논리 배치·정답 확정','기억의 문양석','색 영역, 잠긴 단서, 복합 영역','정답 스냅, 짧은 종소리, 오답은 작은 탄성','지도 연구원의 지도는 항상 거꾸로 들려 있다.'],
survival:['숲의 수호대','회피·실탄 명중·무기 진화','수호 결정','방패 적, 추적자, 보스 예고와 패턴 변주','실제 충돌에 강한 저역, 피격 반동, 진화 폭발','숲 수호대가 치즈 냄새에 홀린 해골을 돌려보낸다.'],
match3:['별빛 디저트 공방','교환·낙하·연쇄 폭발','별빛 설탕','얼음층, 자물쇠, 포장 상자, 배달 목표','연쇄 피치 상승, 로켓 궤적, 폭탄 충격파','카페 주인이 별빛 설탕 대신 소금을 넣었다!'],
suika:['햇살 과수원','낙하·물리 합체·공간 전략','황금 씨앗','크기 변화, 경계선, 씨앗 목표, 특별 상자','말랑한 충돌, 압축·복원, 거대 펫 탄생','과수원의 큐브 수박이 자기보다 작은 농부를 굴린다.'],
mole:['두더지 광산','탭·반응·표적 구별','반짝 광석','갑옷 해골, 페이크, 황금 펫, 폭탄 예고','망치 접촉, 탄성 반동, 황금 타격 보너스','해골이 헬멧을 두 겹 쓰고 몰래 나타난다.'],
bungeo:['따끈한 붕어빵 가게','붓기·뒤집기·익힘·주문','별밀가루','VIP, 속 재료 요구, 복합 주문, 온도 관리','철판 찰칵, 뽀글, 봉투 사각, 완벽 굽기 반짝','곰 손님이 자신의 얼굴 모양 붕어빵을 주문한다.'],
blockblast:['보석 건축 공방','블록 드래그·스냅·라인 제거','건축 보석','다중 라인, 석재 장애물, 제한 블록, 목표 문양','묵직한 스냅, 줄 폭발, 깨끗한 보드 보너스','장인이 집을 지으려다가 커다란 의자를 쌓았다.'],
arrow:['마을 셔틀 정류장','차량 경로·색 승객·탑승','여행 승차권','좌석 조합, 색 순서, 좁은 차로, 우선 승객','차량 출발, 발걸음, 탑승 바운스, 귀여운 경적','펭귄 손님이 계절이 다른 마을로 잘못 탔다.'],
potionsort:['연금술 공방','액체 이동·색 정렬·완성','연금 결정','다층 용량, 막힌 병, 추가 병, 이동 예산','유리 따각, 액체 흐름, 코르크 펑','연금술사가 투명 포션을 찾다가 자기 병을 잃는다.'],
helix:['하늘 풍차 탑','회전·낙하·연속 통과','바람 결정','반동, 이동 장애물, 약한 발판, 위험 구간','낙하 휘잉, 바운스, 파이어 슬램 저역','풍차 관리인이 바람 대신 재채기로 풍차를 돌린다.'],
tidy:['펫 하숙집','집기·분류·수납 콤보','수납 목재','혼합 물품, 좁은 트레이, 특별 상자, 숨은 물건','물건별 가벼운 접촉, 수납 딱, 완성 정리 파동','토끼 손님이 당근을 옷장에 숨겨 놓았다.'],
tileking:['고대 도감 보관소','타일 선택·트레이·3매치','도감 파편','다층 쌓임, 얼음, 연결 타일, 트레이 제한','타일 탁, 삼중 매치 연쇄, 도감 복원','고대 도감에서 펫이 하품하는 그림만 자꾸 나온다.'],
tetris:['별빛 벽돌 공방','회전·낙하·라인 전략','성채 벽돌','장애 행, 목표 행, 제한 블록, 속도 구간','착지 묵직, 라인 파열, 다중 라인 강한 음색','성채 벽이 너무 높아져 주민이 작은 사다리를 빌린다.']
};
function info(id,n,progress={}){
 if(!ids.includes(id)||!Number.isInteger(n)||n<1||n>300)return null;
 const chapter=Math.floor((n-1)/30), position=(n-1)%30+1, [biome,title,story]=regions[chapter];
 const liveCap=Math.max(0,Math.min(300,Number(D.ARCADE_STAGES)||30));
 const stars=progress.stars||{};const bestCleared=Object.keys(stars).filter(k=>Number.isInteger(+k)&&+k>=1&&+k<=liveCap&&+stars[k]>0).reduce((m,k)=>Math.max(m,+k),0);
 const available=n<=liveCap&&n<=bestCleared+1;
 const milestone=position===30?'chapter':position===20?'event':position%10===0?'special':position%5===0?'supply':'stage';
 return {id:`${id}:stage:${n}`,game:id,stage:n,chapter:chapter+1,position,biome,title,story,milestone,planned:n>liveCap,available,stars:Math.max(0,Math.min(3,+stars[n]||0)),x:[.50,.26,.20,.36,.68,.79,.65,.39,.23,.50][(position-1)%10],y:(position-1)*112+65,rewardPreview:milestone==='chapter'?'지역 도감·한정 외형 후보':milestone==='event'?'상점 또는 이벤트 후보':milestone==='special'?'전용 부스터 후보':milestone==='supply'?'재료 상자 후보':null};
}
function page(id,chapter,progress){if(!Number.isInteger(chapter)||chapter<1||chapter>10||!ids.includes(id))return [];return Array.from({length:30},(_,i)=>info(id,(chapter-1)*30+i+1,progress));}
function profile(id){return ids.includes(id)?{id,place:games[id][0],loop:games[id][1],material:games[id][2],challenge:games[id][3],feedback:games[id][4],humor:games[id][5]}:null;}
D.Campaign=Object.freeze({ids:Object.freeze(ids.slice()),targetPerGame:300,info,page,profile,chapters:()=>regions.map((a,i)=>({chapter:i+1,biome:a[0],title:a[1],story:a[2]}))});
})(window.CPL=window.CPL||{});
