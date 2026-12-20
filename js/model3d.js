/* 도안 예미지 106동 605호 3D 집 모델 (Three.js r147 로컬 번들)
 *
 * 대상: 대전광역시 서구 도안북로 125 (도안동 965) 대전도안신도시13블럭금성백조예미지
 *       106동 605호 · 확장형 116.58B3㎡ (전용 84.82㎡)
 *
 * 좌표: 모든 치수는 밀리미터(mm). X=동쪽(+), Z=남쪽(+), Y=높이.
 *   - 출처: downloads/doan-yemiji-106-605-floorplan-ext-2x.png (네이버 부동산 확장형 평면도)
 *     상단 체인 2010·3200·645·3785·4770·1020 / 하단 1400·3210·5000·4450
 *     좌측 1000·1500·2350·1600·1650·2200 / 우측 1500·3350·3850·1800
 *   - 도면은 개략도(눈금 위치와 비율이 구간마다 조금 다름)라, 벽선이 이어지는 부분은
 *     방 치수를 기준으로 맞추고 도면 인쇄값을 그대로 사용했다.
 *
 * 개인정보는 이 파일에 없다. 가구 배치·메모는 app.js가 localStorage에서 읽어 넘긴다.
 */
(function () {
  'use strict';

  var THREE = window.THREE;
  if (!THREE) { throw new Error('THREE is not loaded'); }

  /* ------------------------------------------------------------------ */
  /* 기본 좌표 · 상수                                                    */
  /* ------------------------------------------------------------------ */

  var CX = 7415;   /* mm 중심 (x: -600 ~ 15430) */
  var CZ = 5250;   /* mm 중심 (z: 0 ~ 10500) */
  var H = 2.5;     /* 벽 높이 (m) */
  var SPLIT = 1.1; /* 반높이 모드에서 자르는 높이 (m) */
  var TH_EXT = 200;
  var TH_INT = 120;

  function wx(mm) { return (mm - CX) / 1000; }
  function wz(mm) { return (mm - CZ) / 1000; }
  function m(mm) { return mm / 1000; }

  /* 방(바닥 + 라벨) */
  var ROOMS = [
    { id: 'living',  name: '거실',          x1: 5980,  z1: 4850, x2: 10980, z2: 10300, tex: 'wood',     lx: 8480,  lz: 7300, area: 27.3 },
    { id: 'kitchen', name: '주방·식당',      x1: 5855,  z1: 0,    x2: 9640,  z2: 4850,  tex: 'wood',     lx: 7900,  lz: 2350, area: 18.4 },
    { id: 'corridor', name: '복도',          x1: 800,   z1: 4850, x2: 5980,  z2: 6450,  tex: 'wood',     lx: 3350,  lz: 5650, area: 8.3 },
    { id: 'bed2',    name: '침실 2',         x1: 2010,  z1: 1000, x2: 5210,  z2: 4850,  tex: 'wood',     lx: 3610,  lz: 2925, area: 12.3 },
    { id: 'bed3',    name: '침실 3',         x1: 2645,  z1: 6450, x2: 5855,  z2: 10300, tex: 'wood',     lx: 4250,  lz: 8375, area: 12.4 },
    { id: 'bed1',    name: '안방 (침실 1)',   x1: 10980, z1: 4850, x2: 15430, z2: 8700,  tex: 'wood',     lx: 13205, lz: 6775, area: 17.1 },
    { id: 'bath',    name: '공용욕실',        x1: 0,     z1: 2500, x2: 2010,  z2: 4850,  tex: 'bathtile', lx: 1005,  lz: 3675, area: 4.7 },
    { id: 'mbath',   name: '부부욕실',        x1: 10090, z1: 2500, x2: 12240, z2: 4850,  tex: 'bathtile', lx: 11165, lz: 3675, area: 5.1 },
    { id: 'dress',   name: '드레스룸',        x1: 12240, z1: 2500, x2: 14410, z2: 4850,  tex: 'wood',     lx: 13325, lz: 3700, area: 5.1 },
    { id: 'balcN',   name: '발코니 (주방측)', x1: 9640,  z1: 1000, x2: 14410, z2: 2500,  tex: 'baltile',  lx: 12025, lz: 1750, area: 7.2 },
    { id: 'balcE',   name: '소발코니',        x1: 14410, z1: 2500, x2: 15430, z2: 4850,  tex: 'baltile',  lx: 14920, lz: 3675, area: 2.4 },
    { id: 'balcS',   name: '발코니 (안방측)', x1: 10980, z1: 8700, x2: 15430, z2: 10500, tex: 'baltile',  lx: 13205, lz: 9600, area: 8.0 },
    { id: 'entry',   name: '현관',            x1: -600,  z1: 6450, x2: 800,   z2: 8100,  tex: 'gray',     lx: 100,   lz: 7275, area: 2.3 },
    { id: 'hall',    name: '현관 홀',         x1: 800,   z1: 6450, x2: 2645,  z2: 8100,  tex: 'checker',  lx: 1500,  lz: 7275, area: 3.0 }
  ];

  /* 바닥 (방 외에 복도 연장·주방 좌측 스트립·수납장 자리 포함) */
  var FLOORS = [
    { x1: -600,  z1: 6450, x2: 800,   z2: 8100,  tex: 'gray' },
    { x1: 800,   z1: 6450, x2: 2645,  z2: 8100,  tex: 'checker' },
    { x1: 0,     z1: 4850, x2: 800,   z2: 6450,  tex: 'wood' },
    { x1: 800,   z1: 4850, x2: 5980,  z2: 6450,  tex: 'wood' },
    { x1: 5980,  z1: 4850, x2: 10980, z2: 10300, tex: 'wood' },
    { x1: 10980, z1: 4850, x2: 15430, z2: 8700,  tex: 'wood' },
    { x1: 2010,  z1: 1000, x2: 5210,  z2: 4850,  tex: 'wood' },
    { x1: 2645,  z1: 6450, x2: 5855,  z2: 10300, tex: 'wood' },
    { x1: 5210,  z1: 0,    x2: 9640,  z2: 4850,  tex: 'wood' },
    { x1: 12240, z1: 2500, x2: 14410, z2: 4850,  tex: 'wood' },
    { x1: 0,     z1: 2500, x2: 2010,  z2: 4850,  tex: 'bathtile' },
    { x1: 10090, z1: 2500, x2: 12240, z2: 4850,  tex: 'bathtile' },
    { x1: 9640,  z1: 1000, x2: 14410, z2: 2500,  tex: 'baltile' },
    { x1: 14410, z1: 2500, x2: 15430, z2: 4850,  tex: 'baltile' },
    { x1: 10980, z1: 8700, x2: 15430, z2: 10500, tex: 'baltile' }
  ];

  /* 치수선 (mm) — chain: 도면 외곽 치수 체인, room: 방 안쪽 치수 */
  var DIMS = [];
  (function () {
    function c(ax, az, bx, bz, label) { DIMS.push({ ax: ax, az: az, bx: bx, bz: bz, label: label, chain: true }); }
    function r(ax, az, bx, bz, label) { DIMS.push({ ax: ax, az: az, bx: bx, bz: bz, label: label, chain: false }); }
    /* 상단 체인 (도면 인쇄값) */
    c(0, -350, 2010, -350, '2010');
    c(2010, -350, 5210, -350, '3200');
    c(5210, -350, 5855, -350, '645');
    c(5855, -350, 9640, -350, '3785');
    c(9640, -350, 14410, -350, '4770');
    c(14410, -350, 15430, -350, '1020');
    /* 하단 체인 */
    c(-600, 10850, 800, 10850, '1400');
    c(800, 10850, 2645, 10850, '1845');
    c(2645, 10850, 5855, 10850, '3210');
    c(5855, 10850, 5980, 10850, '125');
    c(5980, 10850, 10980, 10850, '5000');
    c(10980, 10850, 15430, 10850, '4450');
    /* 좌측 체인 */
    c(-1100, 0, -1100, 1000, '1000');
    c(-1100, 1000, -1100, 2500, '1500');
    c(-1100, 2500, -1100, 4850, '2350');
    c(-1100, 4850, -1100, 6450, '1600');
    c(-1100, 6450, -1100, 8100, '1650');
    c(-1100, 8100, -1100, 10300, '2200');
    /* 우측 체인 */
    c(15950, 1000, 15950, 2500, '1500');
    c(15950, 2500, 15950, 4850, '2350');
    c(15950, 4850, 15950, 8700, '3850');
    c(15950, 8700, 15950, 10500, '1800');

    /* 방 안쪽 치수 (외벽에서 220mm 안쪽에 폭·깊이 선) */
    function roomDims(x1, z1, x2, z2, wLabel, dLabel, lx1, lz1, lx2, lz2) {
      var a = (lx1 === undefined) ? x1 : lx1, b = (lz1 === undefined) ? z1 : lz1;
      var cc = (lx2 === undefined) ? x2 : lx2, d = (lz2 === undefined) ? z2 : lz2;
      if (wLabel) r(a + 40, b + 220, cc - 40, b + 220, wLabel);
      if (dLabel) r(a + 220, b + 40, a + 220, d - 40, dLabel);
    }
    roomDims(5980, 4850, 10980, 10300, '5000', '5450');      /* 거실 */
    roomDims(5855, 0, 9640, 4850, '3785', '4850', 5980);      /* 주방·식당 */
    roomDims(2010, 1000, 5210, 4850, '3200', '3850');         /* 침실 2 */
    roomDims(2645, 6450, 5855, 10300, '3210', '3850');        /* 침실 3 */
    roomDims(10980, 4850, 15430, 8700, '4450', '3850');       /* 안방 */
    roomDims(0, 2500, 2010, 4850, '2010', '2350');            /* 공용욕실 */
    roomDims(10090, 2500, 12240, 4850, '2150', '2350');       /* 부부욕실 */
    roomDims(12240, 2500, 14410, 4850, '2170', '2350');       /* 드레스룸 */
    roomDims(9640, 1000, 14410, 2500, '4770', '1500');        /* 우상 발코니 */
    roomDims(14410, 2500, 15430, 4850, '1020', '2350');       /* 소발코니 */
    roomDims(10980, 8700, 15430, 10500, '4450', '1800');      /* 안방 하단 발코니 */
    roomDims(-600, 6450, 800, 8100, '1400', '1650');          /* 현관 */
    roomDims(800, 6450, 2645, 8100, '1845', '1650');          /* 현관 홀 */
    r(800 + 220, 4890, 800 + 220, 6410, '1600');              /* 복도 깊이 */
    r(5250, 300, 5815, 300, '645');                           /* 샤프트 스트립 폭 */
  })();

  /* 벽 (중심선 mm, 두께 mm, 개구부: a·b = 벽 시작점에서 거리 mm) */
  var WALLS = [
    /* --- 좌상: 공용욕실 · 침실2 · 샤프트 --- */
    { x1: 0, z1: 2500, x2: 0, z2: 4850, t: TH_EXT, ext: true, openings: [
      { a: 850, b: 1550, sill: 1.3, head: 2.0, type: 'window', mullions: 1 } ] },           /* 욕실 서벽 창(작은 창) */
    { x1: 0, z1: 2500, x2: 2010, z2: 2500, t: TH_EXT, ext: true },                          /* 욕실 북벽(외부) */
    { x1: 0, z1: 4850, x2: 2010, z2: 4850, t: TH_INT, openings: [
      { a: 1140, b: 1940, sill: 0, head: 2.05, type: 'door', hinge: 'b', swing: -1 } ] },     /* 욕실 문 */
    { x1: 2010, z1: 1000, x2: 2010, z2: 2500, t: TH_EXT, ext: true },                        /* 침실2 서벽(외부 구간) */
    { x1: 2010, z1: 2500, x2: 2010, z2: 4850, t: TH_INT },                                   /* 침실2/욕실 경계 */
    { x1: 2010, z1: 1000, x2: 5210, z2: 1000, t: TH_EXT, ext: true, openings: [
      { a: 740, b: 2440, sill: 0.9, head: 2.1, type: 'window', mullions: 2 } ] },            /* 침실2 북벽 창 */
    { x1: 5210, z1: 0, x2: 5210, z2: 4850, t: 160, ext: true },                              /* 침실2 동벽(샤프트 서벽) */
    { x1: 5210, z1: 0, x2: 9640, z2: 0, t: TH_EXT, ext: true, openings: [
      { a: 1740, b: 2940, sill: 1.1, head: 2.15, type: 'window', mullions: 1 } ] },          /* 주방 북벽 + 개수대 창 */
    { x1: 2010, z1: 4850, x2: 5210, z2: 4850, t: TH_INT, openings: [
      { a: 2080, b: 2930, sill: 0, head: 2.05, type: 'door', hinge: 'b', swing: -1 } ] },    /* 침실2 문 */

    /* --- 중앙: 주방 · 우상 발코니 --- */
    { x1: 9640, z1: 0, x2: 9640, z2: 4850, t: 180, ext: true, openings: [
      { a: 1770, b: 2470, sill: 0, head: 2.05, type: 'door', hinge: 'a', swing: -1 } ] },    /* 주방 → 발코니 문 */
    { x1: 9640, z1: 1000, x2: 14410, z2: 1000, t: TH_EXT, ext: true, openings: [
      { a: 560, b: 4280, sill: 0.15, head: 2.35, type: 'window', mullions: 3 } ] },          /* 우상 발코니 북벽 큰 창 */
    { x1: 14410, z1: 1000, x2: 14410, z2: 2500, t: TH_EXT, ext: true, openings: [
      { a: 250, b: 1250, sill: 0.9, head: 2.1, type: 'window', mullions: 1 } ] },            /* 우상 발코니 동벽 창 */
    { x1: 9640, z1: 2500, x2: 14410, z2: 2500, t: TH_INT },                                  /* 발코니 ↔ 욕실·드레스룸 경계 */

    /* --- 우측: 부부욕실 · 드레스룸 · 소발코니 --- */
    { x1: 10090, z1: 2500, x2: 10090, z2: 4850, t: TH_INT },                                 /* 부부욕실 서벽(덕트 옆) */
    { x1: 12240, z1: 2500, x2: 12240, z2: 4850, t: TH_INT },                                 /* 부부욕실/드레스룸 경계 */
    { x1: 9640, z1: 4850, x2: 12240, z2: 4850, t: TH_INT, openings: [
      { a: 1700, b: 2600, sill: 0, head: 2.05, type: 'door', hinge: 'b', swing: -1 } ] },    /* 부부욕실 문 (안방에서) */
    { x1: 14410, z1: 2500, x2: 14410, z2: 4850, t: TH_INT, openings: [
      { a: 1400, b: 2150, sill: 0, head: 2.05, type: 'door', hinge: 'b', swing: -1 } ] },    /* 드레스룸 → 소발코니 문 */
    { x1: 14410, z1: 2500, x2: 15430, z2: 2500, t: TH_EXT, ext: true },                      /* 소발코니 북벽(외부) */
    { x1: 15430, z1: 2500, x2: 15430, z2: 4850, t: TH_EXT, ext: true, openings: [
      { a: 450, b: 1950, sill: 0.9, head: 2.1, type: 'window', mullions: 1 } ] },            /* 소발코니 동벽 창 */
    { x1: 14410, z1: 4850, x2: 15430, z2: 4850, t: 160 },                                    /* 소발코니 남벽(안방과) */

    /* --- 우하: 안방 · 안방 하단 발코니 --- */
    { x1: 10980, z1: 4850, x2: 10980, z2: 8700, t: TH_INT, openings: [
      { a: 0, b: 800, sill: 0, head: 2.05, type: 'door', hinge: 'a', swing: -1 } ] },        /* 거실 → 안방 문 */
    { x1: 15430, z1: 4850, x2: 15430, z2: 8700, t: TH_EXT, ext: true },                      /* 안방 동벽(외부) */
    { x1: 10980, z1: 8700, x2: 15430, z2: 8700, t: 160, openings: [
      { a: 270, b: 4070, sill: 0.15, head: 2.3, type: 'window', mullions: 3 } ] },           /* 안방 ↔ 발코니 큰 창 */
    { x1: 10980, z1: 8700, x2: 10980, z2: 10500, t: 160, ext: true, openings: [
      { a: 250, b: 950, sill: 0, head: 2.05, type: 'door', hinge: 'a', swing: -1 } ] },      /* 거실 → 안방 하단 발코니 문 */

    /* --- 하단: 거실 · 침실3 --- */
    { x1: 5980, z1: 10300, x2: 10980, z2: 10300, t: TH_EXT, ext: true, openings: [
      { a: 320, b: 4670, sill: 0.15, head: 2.35, type: 'window', mullions: 3 } ] },          /* 거실 확장 전면 창 */
    { x1: 2645, z1: 10300, x2: 5855, z2: 10300, t: TH_EXT, ext: true, openings: [
      { a: 705, b: 2505, sill: 0.9, head: 2.1, type: 'window', mullions: 2 } ] },            /* 침실3 남벽 창 */
    { x1: 2645, z1: 6450, x2: 2645, z2: 10300, t: 180, ext: true },                          /* 침실3 서벽 */
    { x1: 2645, z1: 6450, x2: 5855, z2: 6450, t: TH_INT, openings: [
      { a: 2255, b: 3105, sill: 0, head: 2.05, type: 'door', hinge: 'b', swing: 1 } ] },     /* 침실3 문 */
    { x1: 5917.5, z1: 6450, x2: 5917.5, z2: 10300, t: 125 },                                 /* 침실3/거실 사이 벽기둥 */

    /* --- 좌하: 복도 · 수납 · 현관 · 현관 홀 --- */
    { x1: 0, z1: 4850, x2: 0, z2: 6450, t: TH_EXT, ext: true },                              /* 수납 서벽(외부) */
    { x1: -600, z1: 6450, x2: 800, z2: 6450, t: TH_EXT, ext: true },                         /* 현관 북벽(외부) */
    { x1: -600, z1: 6450, x2: -600, z2: 8100, t: TH_EXT, ext: true },                        /* 현관 서벽(외부) */
    { x1: -600, z1: 8100, x2: 2645, z2: 8100, t: TH_EXT, ext: true, openings: [
      { a: 1600, b: 2640, sill: 0.9, head: 2.0, type: 'window', mullions: 1 } ] },           /* 현관 홀 남벽 + 창 */
    { x1: 800, z1: 6450, x2: 800, z2: 8100, t: 140, openings: [
      { a: 50, b: 850, sill: 0, head: 2.05, type: 'door', hinge: 'a', swing: 1 } ] },        /* 현관(외부) → 현관 홀 문 */
    /* 거실 북쪽(덕트·부부욕실 아래)은 위의 9640→12240 벽이 맡고, 5855~9640 구간은 주방과 열린 구조 */
    /* 침실3/현관홀 사이 2645 벽은 위 침실3 서벽이 6450~10300 전체를 맡음 */
  ];

  /* 가구 프리셋 */
  var PRESETS = [
    { id: 'sofa',       builder: 'sofa',       name: '소파 (3인)',  w: 2000, d: 900,  h: 0.95, icon: '🛋️' },
    { id: 'table4',     builder: 'table',      name: '식탁 (4인)',  w: 1400, d: 800,  h: 0.76, icon: '🍽️' },
    { id: 'table6',     builder: 'table',      name: '식탁 (6인)',  w: 1900, d: 900,  h: 0.76, icon: '🍽️' },
    { id: 'bedQ',       builder: 'bed',        name: '퀸 침대',      w: 1600, d: 2100, h: 0.95, icon: '🛏️', pillows: 2 },
    { id: 'bedS',       builder: 'bed',        name: '싱글 침대',    w: 1100, d: 2000, h: 0.95, icon: '🛌', pillows: 1 },
    { id: 'desk',       builder: 'desk',       name: '책상',        w: 1200, d: 600,  h: 0.76, icon: '🖥️' },
    { id: 'wardrobe',   builder: 'wardrobe',   name: '옷장',        w: 1200, d: 600,  h: 2.0,  icon: '👔' },
    { id: 'tvstand',    builder: 'tvstand',    name: 'TV장',        w: 1800, d: 400,  h: 1.15, icon: '📺' },
    { id: 'fridge',     builder: 'fridge',     name: '냉장고',       w: 900,  d: 700,  h: 1.85, icon: '🧊' },
    { id: 'washer',     builder: 'washer',     name: '세탁기',       w: 600,  d: 650,  h: 0.86, icon: '🧺' },
    { id: 'bookcase',   builder: 'bookcase',   name: '책장',        w: 800,  d: 300,  h: 1.8,  icon: '📚' },
    { id: 'nightstand', builder: 'nightstand', name: '협탁',        w: 450,  d: 450,  h: 0.5,  icon: '🗄️' },
    { id: 'dresser',    builder: 'dresser',    name: '화장대',       w: 1000, d: 450,  h: 1.3,  icon: '🪞' },
    { id: 'storage',    builder: 'storage',    name: '수납장',       w: 800,  d: 400,  h: 0.9,  icon: '📦' }
  ];

  function presetById(id) {
    for (var i = 0; i < PRESETS.length; i++) if (PRESETS[i].id === id) return PRESETS[i];
    return PRESETS[0];
  }

  /* ------------------------------------------------------------------ */
  /* 캔버스 텍스처                                                       */
  /* ------------------------------------------------------------------ */

  function mkCanvas(w, h) {
    var c = document.createElement('canvas');
    c.width = w; c.height = h;
    return c;
  }

  function makeCanvasTex(canvas, repeatX, repeatY) {
    var t = new THREE.CanvasTexture(canvas);
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(repeatX, repeatY);
    t.encoding = THREE.sRGBEncoding;
    t.anisotropy = 4;
    return t;
  }

  function woodCanvas() {
    /* 2.4m × 2.4m 한 판: 가로 방향 마루 12줄 (한 줄 200mm) */
    var c = mkCanvas(512, 512), g = c.getContext('2d');
    var seed = 20261220;
    function rnd() { seed = (seed * 1664525 + 1013904223) % 4294967296; return seed / 4294967296; }
    var rows = 12, rh = 512 / rows;
    var base = ['#cf9a5e', '#c48c50', '#d4a166', '#bb8247', '#c99457', '#d09c60', '#be864b'];
    for (var r = 0; r < rows; r++) {
      var x = -Math.floor(rnd() * 140);
      while (x < 512) {
        var len = 120 + Math.floor(rnd() * 150);
        g.fillStyle = base[Math.floor(rnd() * base.length)];
        g.fillRect(x, r * rh, len, rh);
        /* 결 */
        g.strokeStyle = 'rgba(90,55,20,0.10)';
        g.lineWidth = 1;
        for (var k = 0; k < 4; k++) {
          var yy = r * rh + 4 + rnd() * (rh - 8);
          g.beginPath(); g.moveTo(x + 2, yy);
          g.bezierCurveTo(x + len * 0.3, yy + (rnd() - 0.5) * 5, x + len * 0.7, yy + (rnd() - 0.5) * 5, x + len - 2, yy);
          g.stroke();
        }
        g.fillStyle = 'rgba(70,40,10,0.26)';
        g.fillRect(x, r * rh, 1.5, rh);
        x += len;
      }
      g.fillStyle = 'rgba(70,40,10,0.28)';
      g.fillRect(0, r * rh, 512, 1.5);
      g.fillStyle = 'rgba(255,255,255,0.06)';
      g.fillRect(0, r * rh + 1.5, 512, 2);
    }
    return c;
  }

  function tileCanvas(base, grout, shade) {
    var c = mkCanvas(256, 256), g = c.getContext('2d');
    g.fillStyle = grout; g.fillRect(0, 0, 256, 256);
    for (var i = 0; i < 2; i++) for (var j = 0; j < 2; j++) {
      g.fillStyle = (i + j) % 2 ? shade : base;
      g.fillRect(i * 128 + 2, j * 128 + 2, 124, 124);
      var gr = g.createLinearGradient(i * 128, j * 128, i * 128 + 128, j * 128 + 128);
      gr.addColorStop(0, 'rgba(255,255,255,0.16)');
      gr.addColorStop(1, 'rgba(0,0,0,0.04)');
      g.fillStyle = gr;
      g.fillRect(i * 128 + 2, j * 128 + 2, 124, 124);
    }
    return c;
  }

  function checkerCanvas() {
    var c = mkCanvas(256, 256), g = c.getContext('2d');
    for (var i = 0; i < 4; i++) for (var j = 0; j < 4; j++) {
      g.fillStyle = (i + j) % 2 ? '#dfe3e6' : '#fafbfc';
      g.fillRect(i * 64, j * 64, 64, 64);
    }
    g.strokeStyle = 'rgba(120,130,140,0.35)'; g.lineWidth = 1;
    for (var k = 0; k <= 4; k++) {
      g.beginPath(); g.moveTo(k * 64, 0); g.lineTo(k * 64, 256); g.stroke();
      g.beginPath(); g.moveTo(0, k * 64); g.lineTo(256, k * 64); g.stroke();
    }
    return c;
  }

  function grayCanvas() {
    var c = mkCanvas(128, 128), g = c.getContext('2d');
    g.fillStyle = '#d9dbde'; g.fillRect(0, 0, 128, 128);
    var seed = 7;
    function rnd() { seed = (seed * 1103515245 + 12345) % 2147483648; return seed / 2147483648; }
    for (var i = 0; i < 500; i++) {
      g.fillStyle = rnd() > 0.5 ? 'rgba(255,255,255,0.25)' : 'rgba(90,95,105,0.16)';
      g.fillRect(rnd() * 128, rnd() * 128, 1.5, 1.5);
    }
    return c;
  }

  /* ------------------------------------------------------------------ */
  /* 라벨 스프라이트                                                     */
  /* ------------------------------------------------------------------ */

  var FONT = '"Malgun Gothic","Apple SD Gothic Neo","Noto Sans KR",system-ui,sans-serif';

  function roundRect(g, x, y, w, h, r) {
    g.beginPath();
    g.moveTo(x + r, y);
    g.arcTo(x + w, y, x + w, y + h, r);
    g.arcTo(x + w, y + h, x, y + h, r);
    g.arcTo(x, y + h, x, y, r);
    g.arcTo(x, y, x + w, y, r);
    g.closePath();
  }

  function fitFont(g, text, maxW, startPx, weight) {
    var px = startPx;
    while (px > 16) {
      g.font = (weight || 800) + ' ' + px + 'px ' + FONT;
      if (g.measureText(text).width <= maxW) break;
      px -= 2;
    }
    return px;
  }

  function roomLabelSprite(name, area) {
    var c = mkCanvas(512, 256), g = c.getContext('2d');
    g.clearRect(0, 0, 512, 256);
    g.fillStyle = 'rgba(24,36,52,0.84)';
    roundRect(g, 10, 22, 492, 212, 46); g.fill();
    g.strokeStyle = 'rgba(255,255,255,0.22)'; g.lineWidth = 4; g.stroke();
    g.textAlign = 'center'; g.textBaseline = 'middle';
    fitFont(g, name, 440, 70, 800);
    g.fillStyle = '#ffffff';
    g.fillText(name, 256, 106);
    g.font = '700 44px ' + FONT;
    g.fillStyle = '#ffc468';
    g.fillText('약 ' + area.toFixed(1) + '㎡', 256, 180);
    var tex = new THREE.CanvasTexture(c);
    tex.encoding = THREE.sRGBEncoding;
    tex.anisotropy = 4;
    var mat = new THREE.SpriteMaterial({ map: tex, transparent: true, depthTest: false, depthWrite: false, toneMapped: false });
    var sp = new THREE.Sprite(mat);
    sp.scale.set(1.72, 0.86, 1);
    sp.renderOrder = 20;
    return sp;
  }

  function dimLabelSprite(text, chain) {
    var c = mkCanvas(256, 128), g = c.getContext('2d');
    g.clearRect(0, 0, 256, 128);
    g.fillStyle = chain ? 'rgba(180,83,9,0.94)' : 'rgba(30,64,175,0.90)';
    roundRect(g, 8, 26, 240, 76, 26); g.fill();
    g.strokeStyle = 'rgba(255,255,255,0.35)'; g.lineWidth = 3; g.stroke();
    g.textAlign = 'center'; g.textBaseline = 'middle';
    fitFont(g, text, 210, 56, 800);
    g.fillStyle = '#ffffff';
    g.fillText(text, 128, 66);
    var tex = new THREE.CanvasTexture(c);
    tex.encoding = THREE.sRGBEncoding;
    tex.anisotropy = 4;
    var mat = new THREE.SpriteMaterial({ map: tex, transparent: true, depthTest: false, depthWrite: false, toneMapped: false });
    var sp = new THREE.Sprite(mat);
    sp.scale.set(0.74, 0.37, 1);
    sp.renderOrder = 18;
    return sp;
  }

  /* ------------------------------------------------------------------ */
  /* 재질                                                               */
  /* ------------------------------------------------------------------ */

  function std(color, extra) {
    var o = { color: color, roughness: 0.9, metalness: 0.0 };
    if (extra) for (var k in extra) o[k] = extra[k];
    return new THREE.MeshStandardMaterial(o);
  }

  var MAT = {
    ext: std(0xddd4c2, { roughness: 0.94 }),
    int: std(0xece7da, { roughness: 0.96 }),
    extX: std(0xddd4c2, { transparent: true, opacity: 0.14, depthWrite: false, roughness: 0.94 }),
    intX: std(0xece7da, { transparent: true, opacity: 0.14, depthWrite: false, roughness: 0.96 }),
    frame: std(0xf7f7f5, { roughness: 0.6 }),
    doorWood: std(0xcaa16d, { roughness: 0.75 }),
    glass: new THREE.MeshStandardMaterial({ color: 0x8fc6e6, transparent: true, opacity: 0.36, roughness: 0.08, metalness: 0.05, depthWrite: false, side: THREE.DoubleSide }),
    glassRail: new THREE.MeshStandardMaterial({ color: 0xbfe3f2, transparent: true, opacity: 0.28, roughness: 0.06, metalness: 0.05, depthWrite: false, side: THREE.DoubleSide }),
    metal: std(0x9aa4b0, { roughness: 0.4, metalness: 0.55 }),
    counter: std(0xf3efe6, { roughness: 0.7 }),
    counterTop: std(0xd9d3c7, { roughness: 0.5 }),
    steel: std(0xb9c2cb, { roughness: 0.35, metalness: 0.6 }),
    white: std(0xfafaf8, { roughness: 0.55 }),
    ceramic: std(0xf4f7fa, { roughness: 0.3 }),
    black: std(0x1d232c, { roughness: 0.35 }),
    blackGlass: std(0x14181f, { roughness: 0.15, metalness: 0.2 }),
    woodDark: std(0x7a5636, { roughness: 0.8 }),
    woodMid: std(0xa87848, { roughness: 0.8 }),
    woodLight: std(0xd8c3a0, { roughness: 0.8 }),
    whiteCab: std(0xefe9dd, { roughness: 0.75 }),
    cabinetLine: std(0xb8ad99, { roughness: 0.8 }),
    slate: std(0x64748b, { roughness: 0.95 }),
    cushion: std(0xcbd5e1, { roughness: 0.98 }),
    mattress: std(0xf8fafc, { roughness: 0.98 }),
    blanket: std(0x8aa8c4, { roughness: 0.98 }),
    pillow: std(0xffffff, { roughness: 0.98 }),
    silver: std(0xc3ccd6, { roughness: 0.35, metalness: 0.5 }),
    darkPanel: std(0x334155, { roughness: 0.5 }),
    mirror: std(0xc7e3f2, { roughness: 0.05, metalness: 0.6 }),
    water: std(0xd6ecf5, { roughness: 0.2 }),
    red: std(0xb91c1c, { roughness: 0.5 })
  };

  /* ------------------------------------------------------------------ */
  /* Home3D                                                            */
  /* ------------------------------------------------------------------ */

  function Home3D(stageEl, opts) {
    if (!(this instanceof Home3D)) return new Home3D(stageEl, opts);
    this.stage = stageEl;
    this.opts = opts || {};
    this.items = [];
    this.itemGroups = {};
    this.selectedId = null;
    this.drag = null;
    this.tween = null;
    this.isReady = false;
    this._init();
  }

  Home3D.prototype._init = function () {
    var self = this;
    var stage = this.stage;
    var w = stage.clientWidth || 800, h = stage.clientHeight || 600;

    this.renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.setSize(w, h);
    this.renderer.outputEncoding = THREE.sRGBEncoding;
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.setClearColor(0xa9c3da, 1);
    stage.appendChild(this.renderer.domElement);

    this.scene = new THREE.Scene();
    this.scene.fog = new THREE.Fog(0xa9c3da, 48, 90);

    this.camera = new THREE.PerspectiveCamera(42, w / h, 0.1, 200);
    this.camera.position.set(11, 12, 13);

    this.root = new THREE.Group();
    /* 자식들이 이미 wx()/wz()로 중심 기준 좌표에 놓이므로 root는 원점 */
    this.scene.add(this.root);

    this.lowerGroups = [];
    this.upperGroups = [];
    this.wallMeshes = [];
    this.doorUpper = [];
    this.columnUpper = [];

    this._lights();
    this._ground();
    this._buildFloors();
    this._buildWalls();
    this._buildFixtures();
    this._buildLabels();
    this._buildDims();

    this.furnitureGroup = new THREE.Group();
    this.root.add(this.furnitureGroup);
    this.selGroup = new THREE.Group();
    this.root.add(this.selGroup);

    /* 포인터(선택·드래그) */
    this.raycaster = new THREE.Raycaster();
    this.pointer = new THREE.Vector2();
    this.floorPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
    this._bindPointer();

    /* 카메라 컨트롤 (포인터 핸들러를 먼저 붙여야 가구 드래그 때 컨트롤이 안 돌아감) */
    this.controls = new THREE.OrbitControls(this.camera, this.renderer.domElement);
    this.controls.enableDamping = true;
    this.controls.dampingFactor = 0.09;
    this.controls.maxPolarAngle = Math.PI / 2 - 0.03;
    this.controls.minDistance = 1.2;
    this.controls.maxDistance = 46;
    this.controls.target.set(0, 0.2, 0.4);
    this.controls.update();

    this.wallMode = 'full';
    this._applyWallMode();

    this._onResize = function () { self._resize(); };
    window.addEventListener('resize', this._onResize);
    if (window.ResizeObserver) {
      this._ro = new ResizeObserver(function () { self._resize(); });
      this._ro.observe(stage);
    }

    this.clock = new THREE.Clock();
    this.isReady = true;
    this._tick();
    this.setPreset('iso', true);
  };

  Home3D.prototype._lights = function () {
    var scene = this.scene;
    scene.add(new THREE.HemisphereLight(0xffffff, 0xb9a98f, 0.60));
    scene.add(new THREE.AmbientLight(0xffffff, 0.12));
    var sun = new THREE.DirectionalLight(0xfff2df, 0.86);
    sun.position.set(9, 17, 11);
    sun.castShadow = true;
    sun.shadow.mapSize.width = 1024;
    sun.shadow.mapSize.height = 1024;
    sun.shadow.camera.left = -13;
    sun.shadow.camera.right = 13;
    sun.shadow.camera.top = 13;
    sun.shadow.camera.bottom = -13;
    sun.shadow.camera.near = 1;
    sun.shadow.camera.far = 60;
    sun.shadow.bias = -0.0012;
    scene.add(sun);
    scene.add(sun.target);
    this.sun = sun;
  };

  Home3D.prototype._ground = function () {
    var geo = new THREE.PlaneGeometry(90, 90);
    var mat = new THREE.MeshStandardMaterial({ color: 0x6e8399, roughness: 1 });
    var g = new THREE.Mesh(geo, mat);
    g.rotation.x = -Math.PI / 2;
    g.position.y = -0.145;
    g.receiveShadow = true;
    this.scene.add(g);
  };

  Home3D.prototype._texFor = function (kind, wmm, dmm) {
    var key, cw, ch;
    if (!this._canvases) {
      this._canvases = {
        wood: woodCanvas(),
        bathtile: tileCanvas('#d7ebf1', '#a9c4cf', '#c9e1e9'),
        baltile: tileCanvas('#f6eedc', '#d9cfba', '#efe5d0'),
        checker: checkerCanvas(),
        gray: grayCanvas()
      };
    }
    if (kind === 'wood') {
      key = 'wood'; cw = 2400; ch = 2400;
    } else if (kind === 'bathtile') {
      key = 'bathtile'; cw = 600; ch = 600;
    } else if (kind === 'baltile') {
      key = 'baltile'; cw = 600; ch = 600;
    } else if (kind === 'checker') {
      key = 'checker'; cw = 600; ch = 600;
    } else {
      key = 'gray'; cw = 800; ch = 800;
    }
    var canvas = this._canvases[key];
    var tex = new THREE.CanvasTexture(canvas);
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    tex.encoding = THREE.sRGBEncoding;
    tex.anisotropy = 8;
    tex.repeat.set((wmm / cw), (dmm / ch));
    return tex;
  };

  Home3D.prototype._buildFloors = function () {
    var slabMat = new THREE.MeshStandardMaterial({ color: 0xd6cfc2, roughness: 0.95 });
    for (var i = 0; i < FLOORS.length; i++) {
      var f = FLOORS[i];
      var w = m(f.x2 - f.x1), d = m(f.z2 - f.z1);
      var cx = wx((f.x1 + f.x2) / 2), cz = wz((f.z1 + f.z2) / 2);
      /* 바닥 슬래브 */
      var slab = new THREE.Mesh(new THREE.BoxGeometry(w, 0.14, d), slabMat);
      slab.position.set(cx, -0.075, cz);
      slab.receiveShadow = true;
      this.root.add(slab);
      /* 마감 바닥 */
      var tex = this._texFor(f.tex, f.x2 - f.x1, f.z2 - f.z1);
      var mat = new THREE.MeshStandardMaterial({ map: tex, roughness: f.tex === 'bathtile' ? 0.45 : 0.82, metalness: 0.0 });
      var plane = new THREE.Mesh(new THREE.PlaneGeometry(w, d), mat);
      plane.rotation.x = -Math.PI / 2;
      plane.position.set(cx, 0.004, cz);
      plane.receiveShadow = true;
      this.root.add(plane);
    }
  };

  /* 벽 한 조각: 벽 로컬 좌표계(x: 벽 시작→끝, y: 높이, z: 두께) */
  Home3D.prototype._addWallBox = function (wG, x0, x1, y0, y1, zLen, cx, cz, material, mtype, opts) {
    opts = opts || {};
    var self = this;
    function piece(yA, yB, grp) {
      if (yB - yA < 0.004) return;
      var geo = new THREE.BoxGeometry(Math.max(0.004, x1 - x0), yB - yA, zLen);
      var mesh = new THREE.Mesh(geo, material);
      mesh.position.set(cx, (yA + yB) / 2, cz);
      mesh.castShadow = opts.noShadow ? false : true;
      mesh.receiveShadow = true;
      if (mtype) { mesh.userData.mtype = mtype; self.wallMeshes.push(mesh); }
      grp.add(mesh);
    }
    if (y0 >= SPLIT - 0.002) {
      piece(y0, y1, wG.upper);
    } else if (y1 <= SPLIT + 0.002) {
      piece(y0, y1, wG.lower);
    } else {
      piece(y0, SPLIT, wG.lower);
      piece(SPLIT, y1, wG.upper);
    }
  };

  Home3D.prototype._buildWall = function (spec) {
    var dx = spec.x2 - spec.x1, dz = spec.z2 - spec.z1;
    var len = Math.sqrt(dx * dx + dz * dz) / 1000;
    var ang = Math.atan2(dz, dx);
    var outer = new THREE.Group();
    outer.position.set(wx(spec.x1), 0, wz(spec.z1));
    outer.rotation.y = -ang;
    var lower = new THREE.Group(), upper = new THREE.Group();
    outer.add(lower); outer.add(upper);
    this.root.add(outer);
    this.lowerGroups.push(lower);
    this.upperGroups.push(upper);
    var G = { outer: outer, lower: lower, upper: upper, len: len };

    var t = m(spec.t || TH_INT);
    var mat = spec.ext ? MAT.ext : MAT.int;
    var mtype = spec.ext ? 'ext' : 'int';
    var ops = (spec.openings || []).slice().sort(function (a, b) { return a.a - b.a; });
    var self = this;

    function solid(x0, x1, y0, y1) {
      if (x1 - x0 < 0.002) return;
      self._addWallBox(G, x0, x1, y0, y1, t, (x0 + x1) / 2, 0, mat, mtype);
    }

    var cur = 0;
    for (var i = 0; i < ops.length; i++) {
      var o = ops[i];
      var a = m(o.a), b = m(o.b);
      var ext = (cur === 0) ? t / 2 : 0;
      solid(cur - (cur === 0 ? ext : 0), a, 0, H);
      var sill = o.sill || 0, head = o.head == null ? 2.05 : o.head;
      /* 창 아래·위 벽 */
      if (sill > 0.01) solid(a, b, 0, sill);
      if (head < H - 0.01) solid(a, b, head, H);
      if (o.type === 'window') this._addWindow(G, a, b, sill, head, t, o.mullions || 0);
      else if (o.type === 'door') this._addDoor(G, a, b, head, t, o.hinge, o.swing || 1);
      cur = b;
    }
    solid(cur, len + t / 2, 0, H);
  };

  Home3D.prototype._addWindow = function (G, a, b, sill, head, t, mullions) {
    var self = this;
    var fw = 0.055;
    var ft = t + 0.03;
    /* 유리 (두께 0.02) */
    this._addWallBox(G, a, b, sill, head, 0.02, (a + b) / 2, 0, MAT.glass, null, { noShadow: true });
    /* 프레임 */
    this._addWallBox(G, a, b, sill, sill + fw, ft, (a + b) / 2, 0, MAT.frame, null, { noShadow: true });
    this._addWallBox(G, a, b, head - fw, head, ft, (a + b) / 2, 0, MAT.frame, null, { noShadow: true });
    this._addWallBox(G, a, a + fw, sill, head, ft, a + fw / 2, 0, MAT.frame, null, { noShadow: true });
    this._addWallBox(G, b - fw, b, sill, head, ft, b - fw / 2, 0, MAT.frame, null, { noShadow: true });
    for (var i = 1; i <= mullions; i++) {
      var x = a + (b - a) * i / (mullions + 1);
      this._addWallBox(G, x - 0.022, x + 0.022, sill, head, ft * 0.7, x, 0, MAT.frame, null, { noShadow: true });
    }
    /* 창틀 (안쪽으로 살짝 튀어나온 선반) */
    if (sill > 0.05) {
      this._addWallBox(G, a, b, sill - 0.025, sill, t + 0.08, (a + b) / 2, 0, MAT.frame, null, { noShadow: true });
    }
  };

  Home3D.prototype._addDoor = function (G, a, b, head, t, hinge, swing) {
    var self = this;
    var fw = 0.05, ft = t + 0.025;
    /* 문틀 */
    this._addWallBox(G, a, a + fw, 0, head, ft, a + fw / 2, 0, MAT.frame, null, { noShadow: true });
    this._addWallBox(G, b - fw, b, 0, head, ft, b - fw / 2, 0, MAT.frame, null, { noShadow: true });
    this._addWallBox(G, a, b, head - fw, head, ft, (a + b) / 2, 0, MAT.frame, null, { noShadow: true });

    /* 문짝 (65° 열린 상태) */
    var L = (b - a) - fw * 2 - 0.01;
    var lh = head - fw - 0.01;
    var th = 0.04;
    var pivot = new THREE.Group();
    var hx = (hinge === 'b') ? (b - fw) : (a + fw);
    pivot.position.set(hx, 0, 0);
    var openAngle = 72 * Math.PI / 180;
    var theta = (hinge === 'b') ? (swing * openAngle) : (-swing * openAngle);
    pivot.rotation.y = theta;
    var dir = (hinge === 'b') ? -1 : 1;
    var cxL = dir * (L / 2 + 0.005);
    /* 두 쪽(아래/위)으로 나눠 반높이 모드에서도 잘리게 */
    function leafPiece(y0, y1, grp) {
      var mesh = new THREE.Mesh(new THREE.BoxGeometry(L, y1 - y0, th), MAT.doorWood);
      mesh.position.set(cxL, (y0 + y1) / 2, 0);
      mesh.castShadow = true; mesh.receiveShadow = true;
      grp.add(mesh);
    }
    leafPiece(0, Math.min(SPLIT, lh), pivot);
    if (lh > SPLIT) {
      var upLeaf = new THREE.Mesh(new THREE.BoxGeometry(L, lh - SPLIT, th), MAT.doorWood);
      upLeaf.position.set(cxL, (SPLIT + lh) / 2, 0);
      upLeaf.castShadow = true; upLeaf.receiveShadow = true;
      pivot.add(upLeaf);
      this.doorUpper.push(upLeaf);
    }
    /* 손잡이 */
    var hMat = MAT.metal;
    var hd = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.11, 8), hMat);
    hd.rotation.z = Math.PI / 2;
    hd.position.set(dir * (L - 0.09), 1.02, th / 2 + 0.05);
    pivot.add(hd);
    /* 피벗을 lower/upper에 모두 넣지 않고 별도로: 상위 그룹에 넣고 반높이에서도 유지 */
    G.outer.add(pivot);
    G.pivot = pivot;
  };

  Home3D.prototype._buildWalls = function () {
    for (var i = 0; i < WALLS.length; i++) this._buildWall(WALLS[i]);
  };

  /* ------------------------------------------------------------------ */
  /* 고정 설비 (주방·욕실·수납·난간·샤프트)                              */
  /* ------------------------------------------------------------------ */

  Home3D.prototype._box = function (parent, w, h, d, x, y, z, mat, shadow) {
    var mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
    mesh.position.set(x, y, z);
    mesh.castShadow = shadow !== false;
    mesh.receiveShadow = true;
    parent.add(mesh);
    return mesh;
  };

  Home3D.prototype._cyl = function (parent, r, h, x, y, z, mat, seg) {
    var mesh = new THREE.Mesh(new THREE.CylinderGeometry(r, r, h, seg || 20), mat);
    mesh.position.set(x, y, z);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    parent.add(mesh);
    return mesh;
  };

  Home3D.prototype._buildFixtures = function () {
    var g = new THREE.Group();
    this.root.add(g);
    this.fixedGroup = g;
    var B = this._box.bind(this);
    var C = this._cyl.bind(this);

    /* --- 주방: ㄷ자 싱크대 (상단 개수대 · 좌측 인덕션 · 하단 반환) --- */
    var CH = 0.86; /* 캐비닛 높이 */
    /* 상단(북벽) 카운터: x 5855..9640, z 0..600 */
    B(g, m(3785), CH, 0.58, wx(7747.5), CH / 2, wz(300), MAT.counter);
    B(g, m(3785), 0.045, 0.62, wx(7747.5), CH + 0.022, wz(302), MAT.counterTop);
    /* 좌측 카운터: x 5210..5855, z 600..4850 */
    B(g, 0.625, CH, m(4850 - 600), wx(5532.5), CH / 2, wz(2725), MAT.counter);
    B(g, 0.66, 0.045, m(4850 - 600) + 0.02, wx(5535), CH + 0.022, wz(2725), MAT.counterTop);
    /* 하단 반환: x 5210..7220, z 4250..4850 */
    B(g, m(7220 - 5210), CH, 0.58, wx(6215), CH / 2, wz(4550), MAT.counter);
    B(g, m(7220 - 5210) + 0.02, 0.045, 0.62, wx(6215), CH + 0.022, wz(4550), MAT.counterTop);
    /* 도어 이음선 */
    for (var i = 1; i < 5; i++) {
      B(g, 0.012, CH - 0.1, 0.012, wx(5855 + 3785 * i / 5), CH / 2, wz(592), MAT.cabinetLine, false);
    }
    for (var j = 1; j < 5; j++) {
      B(g, 0.012, CH - 0.1, 0.012, wx(5848), CH / 2, wz(600 + 4250 * j / 5), MAT.cabinetLine, false);
    }
    for (var k = 1; k < 4; k++) {
      B(g, 0.012, 0.11, 0.012, wx(5210 + 2010 * k / 4), CH - 0.13, wz(4842), MAT.cabinetLine, false);
    }
    /* 개수대(스테인리스) — 상단 카운터 가운데 */
    B(g, 0.66, 0.012, 0.42, wx(7475), CH + 0.052, wz(300), MAT.steel, false);
    B(g, 0.58, 0.01, 0.34, wx(7475), CH + 0.062, wz(300), MAT.darkPanel, false);
    /* 수도꼭지 */
    C(g, 0.014, 0.24, wx(7475), CH + 0.16, wz(120), MAT.steel, 10);
    var spout = B(g, 0.03, 0.03, 0.18, wx(7475), CH + 0.28, wz(200), MAT.steel, false);
    /* 인덕션 (좌측 카운터 위, 흰색 → 검은 유리) */
    B(g, 0.40, 0.014, 0.56, wx(5545), CH + 0.052, wz(2730), MAT.blackGlass, false);
    var b1 = C(g, 0.085, 0.006, wx(5470), CH + 0.061, wz(2580), MAT.red, 20);
    var b2 = C(g, 0.085, 0.006, wx(5470), CH + 0.061, wz(2870), MAT.red, 20);
    var b3 = C(g, 0.05, 0.008, wx(5470), CH + 0.062, wz(2580), MAT.black, 20);
    var b4 = C(g, 0.05, 0.008, wx(5470), CH + 0.062, wz(2870), MAT.black, 20);

    /* 샤프트 박스 (주방 좌상 구석) · 덕트 샤프트 (부부욕실 왼쪽)
       벽과 같이 반높이에서 잘리고 투시 모드에서 반투명이 되도록 두 토막으로 만든다 */
    var self = this;
    function column(w, d, cx, cz) {
      var lo = B(g, w, SPLIT, d, cx, SPLIT / 2, cz, MAT.int);
      var hi = B(g, w, H - SPLIT, d, cx, (SPLIT + H) / 2, cz, MAT.int);
      lo.userData.mtype = 'int'; hi.userData.mtype = 'int';
      self.wallMeshes.push(lo); self.wallMeshes.push(hi);
      self.columnUpper.push(hi);
    }
    column(0.645, 0.6, wx(5532.5), wz(300));
    column(0.45, m(4850 - 2500), wx(9865), wz(3675));

    /* --- 공용욕실 (x 0..2010, z 2500..4850) --- */
    /* 욕조: 북벽 따라 x 100..1650, z 2550..3300 */
    B(g, 1.55, 0.56, 0.75, wx(875), 0.28, wz(2925), MAT.white);
    B(g, 1.40, 0.02, 0.60, wx(875), 0.565, wz(2925), MAT.water, false);
    B(g, 0.06, 0.70, 0.06, wx(140), 0.35, wz(2570), MAT.metal, false); /* 수전 */
    /* 세면대 (서벽): x 100..650, z 3200..3900 */
    B(g, 0.52, 0.78, 0.70, wx(360), 0.39, wz(3550), MAT.whiteCab);
    B(g, 0.56, 0.04, 0.74, wx(380), 0.80, wz(3550), MAT.ceramic);
    C(g, 0.17, 0.03, wx(380), 0.83, wz(3550), MAT.ceramic, 24);
    C(g, 0.12, 0.035, wx(380), 0.835, wz(3550), MAT.water, 24);
    C(g, 0.013, 0.18, wx(360), 0.93, wz(3550), MAT.steel, 10);
    /* 변기 (서벽 아래쪽): z 4050..4650 */
    B(g, 0.18, 0.78, 0.42, wx(190), 0.39, wz(4350), MAT.ceramic);
    C(g, 0.19, 0.40, wx(520), 0.20, wz(4350), MAT.ceramic, 24);
    C(g, 0.20, 0.03, wx(520), 0.415, wz(4350), MAT.white, 24);
    /* 바닥 배수구 */
    C(g, 0.05, 0.006, wx(1000), 0.012, wz(4300), MAT.metal, 12);

    /* --- 부부욕실 (x 10090..12240, z 2500..4850) --- */
    /* 샤워부스 (서쪽, x 10150..10850) 유리 파티션 */
    B(g, 0.70, 0.035, m(4750 - 2550), wx(10500), 0.02, wz(3650), MAT.ceramic);
    B(g, 0.018, 2.0, m(4750 - 3650), wx(10850), 1.0, wz(3100), MAT.glassRail, false);
    C(g, 0.05, 0.006, wx(10500), 0.04, wz(3600), MAT.metal, 12);
    /* 샤워기 (북벽) */
    C(g, 0.016, 0.5, wx(10500), 1.7, wz(2600), MAT.steel, 10);
    B(g, 0.18, 0.02, 0.14, wx(10500), 1.97, wz(2670), MAT.steel, false);
    /* 세면대 (북벽): x 10900..11500 */
    B(g, 0.60, 0.78, 0.58, wx(11200), 0.39, wz(2820), MAT.whiteCab);
    B(g, 0.64, 0.04, 0.62, wx(11200), 0.80, wz(2830), MAT.ceramic);
    C(g, 0.17, 0.03, wx(11200), 0.83, wz(2840), MAT.ceramic, 24);
    C(g, 0.12, 0.035, wx(11200), 0.835, wz(2840), MAT.water, 24);
    C(g, 0.013, 0.18, wx(11200), 0.93, wz(2800), MAT.steel, 10);
    /* 변기 (북벽, x 11600..12100) */
    B(g, 0.42, 0.78, 0.18, wx(11850), 0.39, wz(2640), MAT.ceramic);
    C(g, 0.19, 0.40, wx(11850), 0.20, wz(3020), MAT.ceramic, 24);
    C(g, 0.20, 0.03, wx(11850), 0.415, wz(3020), MAT.white, 24);

    /* --- 드레스룸 붙박이장 (북벽): x 12240..14400, z 2550..3150 --- */
    B(g, m(14400 - 12250), 2.2, 0.58, wx(13325), 1.1, wz(2850), MAT.whiteCab);
    for (var d = 1; d < 5; d++) {
      B(g, 0.012, 2.1, 0.012, wx(12250 + (14400 - 12250) * d / 5), 1.1, wz(3142), MAT.cabinetLine, false);
    }
    for (var d2 = 0; d2 < 5; d2++) {
      B(g, 0.02, 0.22, 0.02, wx(12250 + (14400 - 12250) * (d2 + 0.5) / 5 + 0.12), 1.1, wz(3150), MAT.metal, false);
    }

    /* --- 복도 붙박이 수납 (x 0..800, z 4850..6450) --- */
    B(g, 0.72, 2.35, m(6400 - 4900), wx(390), 1.175, wz(5650), MAT.whiteCab);
    B(g, 0.012, 2.25, 0.012, wx(755), 1.175, wz(5650), MAT.cabinetLine, false);
    B(g, 0.02, 0.24, 0.02, wx(760), 1.15, wz(5480), MAT.metal, false);
    B(g, 0.02, 0.24, 0.02, wx(760), 1.15, wz(5820), MAT.metal, false);

    /* --- 현관 홀 신발장 (동벽): x 2345..2645, z 6500..8080 --- */
    B(g, 0.30, 1.05, m(8080 - 6500), wx(2495), 0.525, wz(7290), MAT.whiteCab);
    B(g, 0.012, 0.95, 0.012, wx(2345), 0.52, wz(7290), MAT.cabinetLine, false);
    B(g, 0.26, 0.03, m(8080 - 6500), wx(2495), 1.065, wz(7290), MAT.woodLight, false);

    /* --- 안방 하단 발코니 유리난간 (남쪽 z=10500, 동쪽 x=15430) --- */
    this._railing(g, [[10980 + 60, 10460], [15430 - 60, 10460]]);
    this._railing(g, [[15430 - 60, 8700 + 60], [15430 - 60, 10460]]);
  };

  Home3D.prototype._railing = function (g, pts) {
    var a = pts[0], b = pts[1];
    var x1 = wx(a[0]), z1 = wz(a[1]);
    var len = Math.hypot(m(b[0] - a[0]), m(b[1] - a[1]));
    var ang = Math.atan2(m(b[1] - a[1]), m(b[0] - a[0]));
    var grp = new THREE.Group();
    grp.position.set(x1, 0, z1);
    grp.rotation.y = -ang;
    g.add(grp);
    var HH = 1.1;
    /* 상단 손잡이 · 하단 레일 */
    var top = new THREE.Mesh(new THREE.BoxGeometry(len, 0.05, 0.06), MAT.metal);
    top.position.set(len / 2, HH - 0.025, 0); top.castShadow = true; grp.add(top);
    var bot = new THREE.Mesh(new THREE.BoxGeometry(len, 0.05, 0.05), MAT.metal);
    bot.position.set(len / 2, 0.05, 0); grp.add(bot);
    /* 기둥 */
    var n = Math.max(2, Math.round(len / 1.1) + 1);
    for (var i = 0; i < n; i++) {
      var x = len * i / (n - 1);
      var p = new THREE.Mesh(new THREE.BoxGeometry(0.05, HH, 0.05), MAT.metal);
      p.position.set(x, HH / 2, 0); p.castShadow = true; grp.add(p);
    }
    /* 유리 */
    var glass = new THREE.Mesh(new THREE.BoxGeometry(len - 0.1, HH - 0.14, 0.018), MAT.glassRail);
    glass.position.set(len / 2, (HH - 0.05) / 2 + 0.03, 0);
    grp.add(glass);
  };

  /* ------------------------------------------------------------------ */
  /* 방 라벨 · 치수선                                                    */
  /* ------------------------------------------------------------------ */

  Home3D.prototype._buildLabels = function () {
    this.labelGroup = new THREE.Group();
    this.labelGroup.visible = true;
    this.root.add(this.labelGroup);
    for (var i = 0; i < ROOMS.length; i++) {
      var r = ROOMS[i];
      var sp = roomLabelSprite(r.name, r.area);
      sp.position.set(wx(r.lx), 1.95, wz(r.lz));
      this.labelGroup.add(sp);
    }
  };

  Home3D.prototype._buildDims = function () {
    this.dimGroup = new THREE.Group();
    this.dimGroup.visible = true;
    this.root.add(this.dimGroup);
    var chainPts = [], roomPts = [];
    var y = 0.04;
    for (var i = 0; i < DIMS.length; i++) {
      var d = DIMS[i];
      var ax = wx(d.ax), az = wz(d.az), bx = wx(d.bx), bz = wz(d.bz);
      var arr = d.chain ? chainPts : roomPts;
      arr.push(ax, y, az, bx, y, bz);
      var dx = bx - ax, dz = bz - az;
      var L = Math.hypot(dx, dz) || 1;
      var px = -dz / L * 0.075, pz = dx / L * 0.075;
      /* 양 끝 눈금 */
      arr.push(ax - px, y, az - pz, ax + px, y, az + pz);
      arr.push(bx - px, y, bz - pz, bx + px, y, bz + pz);
      if (d.label) {
        var sp = dimLabelSprite(d.label, d.chain);
        sp.position.set((ax + bx) / 2, 0.34, (az + bz) / 2);
        this.dimGroup.add(sp);
      }
    }
    function lines(pts, color) {
      var geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3));
      var mat = new THREE.LineBasicMaterial({ color: color, transparent: true, opacity: 0.95 });
      return new THREE.LineSegments(geo, mat);
    }
    this.dimGroup.add(lines(chainPts, 0xb45309));
    this.dimGroup.add(lines(roomPts, 0x1e40af));
  };

  /* ------------------------------------------------------------------ */
  /* 가구                                                                */
  /* ------------------------------------------------------------------ */

  function buildFurnitureGroup(item) {
    var p = presetById(item.preset);
    var grp = new THREE.Group();
    grp.userData.w = item.w;
    grp.userData.d = item.d;
    grp.userData.preset = item.preset;
    var w = item.w / 1000, d = item.d / 1000;
    var B = function (bw, bh, bd, x, y, z, mat) {
      var mesh = new THREE.Mesh(new THREE.BoxGeometry(bw, bh, bd), mat);
      mesh.position.set(x, y, z);
      mesh.castShadow = true; mesh.receiveShadow = true;
      grp.add(mesh);
      return mesh;
    };
    var CY = function (r, h, x, y, z, mat, seg) {
      var mesh = new THREE.Mesh(new THREE.CylinderGeometry(r, r, h, seg || 18), mat);
      mesh.position.set(x, y, z);
      mesh.castShadow = true;
      grp.add(mesh);
      return mesh;
    };
    var b = p.builder;
    if (b === 'sofa') {
      for (var lx = -1; lx <= 1; lx += 2) for (var lz = -1; lz <= 1; lz += 2) {
        B(0.06, 0.08, 0.06, lx * (w / 2 - 0.08), 0.04, lz * (d / 2 - 0.08), MAT.woodDark);
      }
      B(w, 0.30, d, 0, 0.08 + 0.15, 0, MAT.slate);
      B(w, 0.46, 0.20, 0, 0.38 + 0.23, -d / 2 + 0.10, MAT.slate);
      B(0.16, 0.34, d, -w / 2 + 0.08, 0.38 + 0.17, 0, MAT.slate);
      B(0.16, 0.34, d, w / 2 - 0.08, 0.38 + 0.17, 0, MAT.slate);
      var cw = (w - 0.34) / 3;
      for (var i = 0; i < 3; i++) {
        B(cw - 0.03, 0.09, d - 0.26, -w / 2 + 0.17 + cw * (i + 0.5), 0.45, 0.06, MAT.cushion);
      }
    } else if (b === 'table') {
      B(w, 0.045, d, 0, 0.72, 0, MAT.woodMid);
      for (var tx = -1; tx <= 1; tx += 2) for (var tz = -1; tz <= 1; tz += 2) {
        B(0.06, 0.71, 0.06, tx * (w / 2 - 0.07), 0.355, tz * (d / 2 - 0.07), MAT.woodDark);
      }
    } else if (b === 'bed') {
      B(w, 0.22, d, 0, 0.11, 0, MAT.woodMid);
      B(w, 0.95, 0.07, 0, 0.475, -d / 2 + 0.035, MAT.woodDark);
      B(w - 0.06, 0.24, d - 0.08, 0, 0.34, 0.01, MAT.mattress);
      B(w - 0.06, 0.05, d * 0.60, 0, 0.48, d / 2 - d * 0.30 - 0.02, MAT.blanket);
      var pil = p.pillows || 2;
      if (pil === 2) {
        B(w / 2 - 0.10, 0.11, 0.42, -w / 4 + 0.03, 0.51, -d / 2 + 0.36, MAT.pillow);
        B(w / 2 - 0.10, 0.11, 0.42, w / 4 - 0.03, 0.51, -d / 2 + 0.36, MAT.pillow);
      } else {
        B(w - 0.2, 0.11, 0.42, 0, 0.51, -d / 2 + 0.36, MAT.pillow);
      }
    } else if (b === 'desk') {
      B(w, 0.04, d, 0, 0.73, 0, MAT.woodLight);
      B(0.04, 0.71, d - 0.04, -w / 2 + 0.03, 0.355, 0, MAT.whiteCab);
      B(0.04, 0.71, d - 0.04, w / 2 - 0.03, 0.355, 0, MAT.whiteCab);
      B(0.42, 0.34, d - 0.10, w / 2 - 0.27, 0.52, 0, MAT.whiteCab);
      B(0.16, 0.02, 0.02, w / 2 - 0.27, 0.52, d / 2 - 0.04, MAT.metal);
      /* 모니터 */
      B(0.52, 0.32, 0.03, 0, 0.93, -d / 2 + 0.14, MAT.black);
      B(0.16, 0.02, 0.12, 0, 0.76, -d / 2 + 0.15, MAT.black);
      B(0.05, 0.16, 0.04, 0, 0.83, -d / 2 + 0.15, MAT.black);
    } else if (b === 'wardrobe') {
      B(w, 2.0, d, 0, 1.0, 0, MAT.whiteCab);
      B(w / 2 - 0.03, 1.92, 0.02, -w / 4, 1.0, d / 2 + 0.011, MAT.whiteCab);
      B(w / 2 - 0.03, 1.92, 0.02, w / 4, 1.0, d / 2 + 0.011, MAT.whiteCab);
      B(0.02, 0.25, 0.02, -0.05, 1.05, d / 2 + 0.03, MAT.metal);
      B(0.02, 0.25, 0.02, 0.05, 1.05, d / 2 + 0.03, MAT.metal);
    } else if (b === 'tvstand') {
      B(w, 0.42, d, 0, 0.21, 0, MAT.woodMid);
      B(0.05, 0.06, 0.05, -w / 2 + 0.08, 0.03, 0, MAT.woodDark);
      B(0.05, 0.06, 0.05, w / 2 - 0.08, 0.03, 0, MAT.woodDark);
      B(w * 0.72, 0.62, 0.045, 0, 0.80, -d / 2 + 0.18, MAT.black);
      B(w * 0.66, 0.56, 0.01, 0, 0.80, -d / 2 + 0.155, MAT.blackGlass);
      B(0.30, 0.04, 0.18, 0, 0.44, -d / 2 + 0.18, MAT.black);
    } else if (b === 'fridge') {
      B(w, 1.85, d, 0, 0.925, 0, MAT.silver);
      B(w - 0.03, 0.012, 0.012, 0, 1.08, d / 2 + 0.008, MAT.darkPanel);
      B(0.025, 0.32, 0.03, -w / 4, 1.30, d / 2 + 0.02, MAT.metal);
      B(0.025, 0.32, 0.03, w / 4 - 0.22, 1.30, d / 2 + 0.02, MAT.metal);
      B(0.025, 0.28, 0.03, -w / 4, 0.85, d / 2 + 0.02, MAT.metal);
    } else if (b === 'washer') {
      B(w, 0.86, d, 0, 0.43, 0, MAT.white);
      var door = CY(0.24, 0.03, 0, 0.45, d / 2 + 0.01, MAT.darkPanel, 24);
      door.rotation.x = Math.PI / 2;
      var glass = CY(0.17, 0.035, 0, 0.45, d / 2 + 0.012, MAT.blackGlass, 24);
      glass.rotation.x = Math.PI / 2;
      B(w - 0.10, 0.10, 0.02, 0, 0.79, d / 2 + 0.011, MAT.slate);
    } else if (b === 'bookcase') {
      B(w, 0.03, d, 0, 1.785, 0, MAT.woodMid);
      B(w, 1.8, 0.02, 0, 0.9, -d / 2 + 0.01, MAT.woodLight);
      B(0.03, 1.8, d, -w / 2 + 0.015, 0.9, 0, MAT.woodMid);
      B(0.03, 1.8, d, w / 2 - 0.015, 0.9, 0, MAT.woodMid);
      var books = [MAT.red, MAT.slate, MAT.woodMid, MAT.blanket, MAT.woodDark, MAT.woodLight];
      for (var s = 0; s < 4; s++) {
        var sy = 0.34 + s * 0.42;
        B(w - 0.06, 0.03, d - 0.02, 0, sy, 0, MAT.woodMid);
        /* 책 몇 권 */
        var n = 2 + (s % 2);
        for (var q = 0; q < n; q++) {
          var bw2 = 0.035 + ((s * 7 + q * 3) % 4) * 0.008;
          var bh2 = 0.20 + ((s + q * 5) % 3) * 0.035;
          B(bw2, bh2, d - 0.10, -w / 2 + 0.10 + q * 0.075 + (s % 2) * 0.15, sy + 0.015 + bh2 / 2, 0, books[(s + q) % books.length]);
        }
      }
    } else if (b === 'nightstand') {
      B(w, 0.5, d, 0, 0.25, 0, MAT.woodMid);
      B(w + 0.02, 0.025, d + 0.02, 0, 0.512, 0, MAT.woodDark);
      B(w - 0.06, 0.012, 0.012, 0, 0.34, d / 2 + 0.006, MAT.darkPanel);
      B(0.12, 0.02, 0.02, 0, 0.39, d / 2 + 0.02, MAT.metal);
    } else if (b === 'dresser') {
      B(w, 0.78, d, 0, 0.39, 0, MAT.whiteCab);
      B(w - 0.06, 0.02, 0.012, 0, 0.5, d / 2 + 0.006, MAT.cabinetLine);
      B(w * 0.68, 0.88, 0.03, 0, 1.22, -d / 2 + 0.05, MAT.mirror);
      B(w * 0.72, 0.04, 0.05, 0, 0.8, -d / 2 + 0.05, MAT.woodDark);
    } else if (b === 'storage') {
      B(w, 0.9, d, 0, 0.45, 0, MAT.whiteCab);
      B(w + 0.02, 0.03, d + 0.02, 0, 0.915, 0, MAT.woodLight);
      B(0.012, 0.8, 0.012, 0, 0.46, d / 2 + 0.006, MAT.cabinetLine);
      B(0.02, 0.18, 0.02, w / 4 - 0.06, 0.5, d / 2 + 0.02, MAT.metal);
      B(0.02, 0.18, 0.02, -w / 4 + 0.06, 0.5, d / 2 + 0.02, MAT.metal);
    }

    /* 선택·드래그용 투명 박스 */
    var pickH = p.h || 1.0;
    var pickMat = new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false, colorWrite: false });
    var pick = new THREE.Mesh(new THREE.BoxGeometry(w, pickH, d), pickMat);
    pick.position.set(0, pickH / 2, 0);
    pick.userData.itemId = item.id;
    grp.add(pick);
    grp.userData.itemId = item.id;
    grp.userData.pickH = pickH;
    return grp;
  }

  Home3D.prototype._rebuildItem = function (item) {
    var old = this.itemGroups[item.id];
    if (old) {
      this.furnitureGroup.remove(old);
      old.traverse(function (o) { if (o.geometry) o.geometry.dispose(); });
    }
    var grp = buildFurnitureGroup(item);
    grp.position.set(wx(item.x), 0, wz(item.z));
    grp.rotation.y = (item.rot || 0) * Math.PI / 180;
    this.furnitureGroup.add(grp);
    this.itemGroups[item.id] = grp;
  };

  Home3D.prototype.setFurniture = function (items) {
    /* 전체 재구성 */
    while (this.furnitureGroup.children.length) {
      var c = this.furnitureGroup.children.pop();
      c.traverse(function (o) { if (o.geometry) o.geometry.dispose(); });
    }
    this.itemGroups = {};
    this.items = items || [];
    for (var i = 0; i < this.items.length; i++) this._rebuildItem(this.items[i]);
    this._updateSelectionRing();
  };

  Home3D.prototype.updateItem = function (item) {
    var old = this.itemGroups[item.id];
    var p = presetById(item.preset);
    if (!old) { this._rebuildItem(item); return; }
    /* 크기가 바뀌었으면 다시 만든다 */
    if (Math.abs(old.userData.w - item.w) > 0.5 || Math.abs(old.userData.d - item.d) > 0.5 || old.userData.preset !== item.preset) {
      this._rebuildItem(item);
    }
    var grp = this.itemGroups[item.id];
    grp.position.set(wx(item.x), 0, wz(item.z));
    grp.rotation.y = (item.rot || 0) * Math.PI / 180;
    if (item.id === this.selectedId) this._updateSelectionRing();
  };

  Home3D.prototype._updateSelectionRing = function () {
    while (this.selGroup.children.length) {
      var c = this.selGroup.children.pop();
      if (c.geometry) c.geometry.dispose();
      if (c.material && c.material.dispose) c.material.dispose();
    }
    if (!this.selectedId) return;
    var item = null;
    for (var i = 0; i < this.items.length; i++) if (this.items[i].id === this.selectedId) item = this.items[i];
    if (!item) return;
    var w = item.w / 1000, d = item.d / 1000;
    var p = presetById(item.preset);
    var h = p.h || 1.0;
    var grp = new THREE.Group();
    grp.position.set(wx(item.x), 0, wz(item.z));
    grp.rotation.y = (item.rot || 0) * Math.PI / 180;
    /* 바닥 선택 사각형 */
    var ringGeo = new THREE.EdgesGeometry(new THREE.BoxGeometry(w + 0.08, 0.02, d + 0.08));
    var ring = new THREE.LineSegments(ringGeo, new THREE.LineBasicMaterial({ color: 0xffb020 }));
    ring.position.y = 0.03;
    grp.add(ring);
    /* 외곽 박스 */
    var boxGeo = new THREE.EdgesGeometry(new THREE.BoxGeometry(w - 0.02, h - 0.02, d - 0.02));
    var box = new THREE.LineSegments(boxGeo, new THREE.LineBasicMaterial({ color: 0xffb020, transparent: true, opacity: 0.75 }));
    box.position.y = h / 2;
    grp.add(box);
    this.selGroup.add(grp);
  };

  Home3D.prototype.setSelected = function (id) {
    this.selectedId = id || null;
    this._updateSelectionRing();
  };

  /* ------------------------------------------------------------------ */
  /* 포인터: 클릭 선택 · 바닥 드래그 이동                                */
  /* ------------------------------------------------------------------ */

  Home3D.prototype._setPointer = function (ev) {
    var rect = this.renderer.domElement.getBoundingClientRect();
    this.pointer.x = ((ev.clientX - rect.left) / rect.width) * 2 - 1;
    this.pointer.y = -((ev.clientY - rect.top) / rect.height) * 2 + 1;
  };

  Home3D.prototype._pickItem = function () {
    this.raycaster.setFromCamera(this.pointer, this.camera);
    var picks = [];
    for (var i = 0; i < this.furnitureGroup.children.length; i++) {
      var grp = this.furnitureGroup.children[i];
      for (var j = 0; j < grp.children.length; j++) {
        if (grp.children[j].userData.itemId) picks.push(grp.children[j]);
      }
    }
    if (!picks.length) return null;
    var hits = this.raycaster.intersectObjects(picks, false);
    if (hits.length) return hits[0].object.userData.itemId;
    return null;
  };

  Home3D.prototype._pointOnFloor = function () {
    this.raycaster.setFromCamera(this.pointer, this.camera);
    var pt = new THREE.Vector3();
    var hit = this.raycaster.ray.intersectPlane(this.floorPlane, pt);
    if (!hit) return null;
    return { x: pt.x * 1000 + CX, z: pt.z * 1000 + CZ };
  };

  Home3D.prototype._bindPointer = function () {
    var self = this;
    var el = this.renderer.domElement;
    var downX = 0, downY = 0, moved = false;

    el.addEventListener('pointerdown', function (ev) {
      if (ev.button !== undefined && ev.button !== 0) return;
      self._setPointer(ev);
      var id = self._pickItem();
      downX = ev.clientX; downY = ev.clientY; moved = false;
      if (id) {
        var item = null;
        for (var i = 0; i < self.items.length; i++) if (self.items[i].id === id) item = self.items[i];
        if (!item) return;
        self.setSelected(id);
        if (self.opts.onSelect) self.opts.onSelect(id);
        var fp = self._pointOnFloor();
        if (fp && self.controls) {
          self.controls.enabled = false;
          self.drag = { id: id, offX: item.x - fp.x, offZ: item.z - fp.z };
          self.renderer.domElement.style.cursor = 'grabbing';
          try { el.setPointerCapture(ev.pointerId); } catch (e) {}
        }
        ev.preventDefault();
      }
    });

    el.addEventListener('pointermove', function (ev) {
      self._setPointer(ev);
      if (self.drag) {
        moved = true;
        var fp = self._pointOnFloor();
        if (!fp) return;
        var item = null;
        for (var i = 0; i < self.items.length; i++) if (self.items[i].id === self.drag.id) item = self.items[i];
        if (!item) return;
        var nx = fp.x + self.drag.offX, nz = fp.z + self.drag.offZ;
        nx = Math.round(nx / 10) * 10; nz = Math.round(nz / 10) * 10;
        nx = Math.max(-500, Math.min(15330, nx));
        nz = Math.max(100, Math.min(10400, nz));
        if (nx !== item.x || nz !== item.z) {
          item.x = nx; item.z = nz;
          var grp = self.itemGroups[item.id];
          if (grp) grp.position.set(wx(nx), 0, wz(nz));
          self._updateSelectionRing();
          if (self.opts.onMove) self.opts.onMove(item.id, nx, nz);
        }
        return;
      }
      /* 호버 커서 */
      if (ev.pointerType === 'mouse') {
        var hid = self._pickItem();
        el.style.cursor = hid ? 'grab' : '';
      }
    });

    function endDrag(ev) {
      if (self.drag) {
        var id = self.drag.id;
        self.drag = null;
        if (self.controls) self.controls.enabled = true;
        el.style.cursor = '';
        if (self.opts.onDragEnd) self.opts.onDragEnd(id);
      }
    }
    el.addEventListener('pointerup', endDrag);
    el.addEventListener('pointercancel', endDrag);

    /* 빈 바닥 클릭 → 선택 해제 */
    el.addEventListener('click', function (ev) {
      if (moved) return;
      self._setPointer(ev);
      if (!self.drag && !self._pickItem()) {
        if (self.selectedId) {
          self.setSelected(null);
          if (self.opts.onSelect) self.opts.onSelect(null);
        }
      }
    });
  };

  /* ------------------------------------------------------------------ */
  /* 벽체 모드 · 토글 · 카메라                                           */
  /* ------------------------------------------------------------------ */

  Home3D.prototype.setWallMode = function (mode) {
    this.wallMode = mode;
    this._applyWallMode();
  };

  Home3D.prototype._applyWallMode = function () {
    var mode = this.wallMode;
    var xray = (mode === 'xray');
    for (var i = 0; i < this.wallMeshes.length; i++) {
      var mesh = this.wallMeshes[i];
      var isExt = mesh.userData.mtype === 'ext';
      mesh.material = xray ? (isExt ? MAT.extX : MAT.intX) : (isExt ? MAT.ext : MAT.int);
    }
    var showUpper = (mode !== 'half');
    for (var j = 0; j < this.upperGroups.length; j++) this.upperGroups[j].visible = showUpper;
    for (var k = 0; k < this.doorUpper.length; k++) this.doorUpper[k].visible = showUpper;
    for (var q = 0; q < this.columnUpper.length; q++) this.columnUpper[q].visible = showUpper;
  };

  Home3D.prototype.setShowDims = function (v) { this.dimGroup.visible = !!v; };
  Home3D.prototype.setShowLabels = function (v) { this.labelGroup.visible = !!v; };

  Home3D.prototype._fitDist = function (needW, needH) {
    var vfov = THREE.MathUtils.degToRad(this.camera.fov);
    var dv = (needH / 2) / Math.tan(vfov / 2);
    var dh = (needW / 2) / (Math.tan(vfov / 2) * this.camera.aspect);
    return Math.max(dv, dh) * 1.03;
  };

  Home3D.prototype._presetView = function (name) {
    var aspect = this.camera.aspect;
    var vfov = THREE.MathUtils.degToRad(this.camera.fov);
    var tanv = Math.tan(vfov / 2);
    var top = false, pos, target;
    if (name === 'top') {
      top = true;
      target = new THREE.Vector3(0.55, 0, 0.15);
      var needW = 18.6, needH = 13.2;
      var dist = Math.max((needH / 2) / tanv, (needW / 2) / (tanv * aspect)) * 1.03;
      pos = new THREE.Vector3(target.x, dist, target.z + 0.002);
    } else {
      var defs = {
        iso:      { target: [0.3, 0.3, 0.9],    dir: [0.50, 0.68, 0.62], dist: 20.9 },
        living:   { target: [0.0, 0.5, -0.6],   dir: [0.34, 0.68, 0.65], dist: 10.4 },
        bed1:     { target: [5.75, 0.5, 1.5],   dir: [-0.42, 0.66, 0.62], dist: 8.4 },
        bed2:     { target: [-3.78, 0.3, -2.3], dir: [0.30, 0.82, 0.48], dist: 8.0 },
        bed3:     { target: [-3.15, 0.3, 3.10], dir: [0.34, 0.80, 0.50], dist: 8.2 }
      };
      var d = defs[name] || defs.iso;
      target = new THREE.Vector3(d.target[0], d.target[1], d.target[2]);
      var dir = new THREE.Vector3(d.dir[0], d.dir[1], d.dir[2]).normalize();
      var dd = d.dist;
      if (name === 'iso') {
        /* 화면 비율에 맞춰 거리 보정 (모바일 세로 화면에서도 전체가 보이게) */
        var base = this._fitDist(17.8, 13.6);
        dd = Math.max(d.dist, base);
      }
      pos = target.clone().add(dir.multiplyScalar(dd));
      /* 아래로 파고들지 않게 */
      if (pos.y < 0.7) pos.y = 0.7;
    }
    return { pos: pos, target: target, top: top, name: name };
  };

  Home3D.prototype.setPreset = function (name, instant) {
    var v = this._presetView(name);
    this.currentPreset = name;
    /* 화면 위쪽 벡터: 탑뷰는 북쪽(-Z)이 위로 */
    var upGoal = new THREE.Vector3(0, v.top ? 0 : 1, v.top ? -1 : 0);
    if (instant) {
      this.camera.up.copy(upGoal);
      this.camera.position.copy(v.pos);
      this.controls.target.copy(v.target);
      this.controls.update();
      this.tween = null;
      return;
    }
    this.tween = {
      t: 0, dur: 0.75,
      p0: this.camera.position.clone(), p1: v.pos,
      t0: this.controls.target.clone(), t1: v.target,
      u0: this.camera.up.clone(), u1: upGoal
    };
  };

  Home3D.prototype.getSpawnPoint = function () {
    var t = this.controls.target;
    var x = t.x * 1000 + CX, z = t.z * 1000 + CZ;
    x = Math.max(-300, Math.min(15100, x));
    z = Math.max(300, Math.min(10200, z));
    return { x: Math.round(x / 10) * 10, z: Math.round(z / 10) * 10 };
  };

  Home3D.prototype._resize = function () {
    var stage = this.stage;
    var w = stage.clientWidth, h = stage.clientHeight;
    if (w < 10 || h < 10) return;
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h);
  };

  Home3D.prototype._tick = function () {
    var self = this;
    requestAnimationFrame(function () { self._tick(); });
    var dt = Math.min(0.05, this.clock.getDelta());
    if (this.tween) {
      var tw = this.tween;
      tw.t += dt / tw.dur;
      var k = Math.min(1, tw.t);
      var e = k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2;
      this.camera.position.lerpVectors(tw.p0, tw.p1, e);
      this.controls.target.lerpVectors(tw.t0, tw.t1, e);
      if (tw.u1) this.camera.up.lerpVectors(tw.u0, tw.u1, e).normalize();
      if (k >= 1) {
        if (tw.u1) this.camera.up.copy(tw.u1);
        this.tween = null;
      }
    }
    this.controls.update();
    /* 라벨 스프라이트: 거리에 비례해 커지지 않게 화면 기준 일정 크기로 보정 */
    var tanH = Math.tan(THREE.MathUtils.degToRad(this.camera.fov) / 2);
    var camPos = this.camera.position;
    var small = this.stage.clientWidth < 640;
    var fRoom = small ? 0.034 : 0.050;
    var fDim = small ? 0.023 : 0.032;
    var i, sp, hh, dd;
    if (this.labelGroup && this.labelGroup.visible) {
      for (i = 0; i < this.labelGroup.children.length; i++) {
        sp = this.labelGroup.children[i];
        if (!sp.isSprite) continue;
        dd = camPos.distanceTo(sp.position);
        hh = 2 * dd * tanH * fRoom;
        sp.scale.set(hh * 2, hh, 1);
      }
    }
    if (this.dimGroup && this.dimGroup.visible) {
      for (i = 0; i < this.dimGroup.children.length; i++) {
        sp = this.dimGroup.children[i];
        if (!sp.isSprite) continue;
        dd = camPos.distanceTo(sp.position);
        hh = 2 * dd * tanH * fDim;
        sp.scale.set(hh * 2, hh, 1);
      }
    }
    this.renderer.render(this.scene, this.camera);
  };

  window.Home3D = Home3D;
  window.HOME3D_DATA = { ROOMS: ROOMS, PRESETS: PRESETS, presetById: presetById };
})();
