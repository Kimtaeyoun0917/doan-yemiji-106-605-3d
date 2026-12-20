/* 도안 예미지 106동 605호 · 3D 집 모델 — 앱 UI/상태 (localStorage 저장 · JSON 백업) */
(function () {
  'use strict';

  var LS_KEY = 'doan106605.v1';
  var DATA = window.HOME3D_DATA || { ROOMS: [], PRESETS: [] };
  var ROOMS = DATA.ROOMS;
  var PRESETS = DATA.PRESETS;

  function $(sel, root) { return (root || document).querySelector(sel); }
  function $$(sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); }
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }

  var state = {
    furniture: [],
    notes: {},
    selectedId: null,
    tab: 'goods',
    wallMode: 'full',
    showDims: true,
    showLabels: true,
    preset: 'iso',
    nextId: 1
  };

  var h3d = null;
  var saveTimer = null;

  /* ---------------- 저장 · 불러오기 ---------------- */

  function loadState() {
    try {
      var raw = localStorage.getItem(LS_KEY);
      if (!raw) return;
      var obj = JSON.parse(raw);
      if (!obj || typeof obj !== 'object') return;
      if (Array.isArray(obj.furniture)) {
        state.furniture = obj.furniture.filter(function (f) {
          return f && typeof f.id === 'string' && f.x != null && f.z != null;
        }).map(function (f) {
          var p = presetById(f.preset);
          return {
            id: f.id,
            preset: p.id,
            name: f.name || p.name,
            x: Number(f.x) || 0, z: Number(f.z) || 0,
            w: Number(f.w) || p.w, d: Number(f.d) || p.d,
            rot: ((Number(f.rot) || 0) % 360 + 360) % 360
          };
        });
      }
      if (obj.notes && typeof obj.notes === 'object') {
        state.notes = {};
        for (var k in obj.notes) if (typeof obj.notes[k] === 'string') state.notes[k] = obj.notes[k];
      }
      if (obj.nextId) state.nextId = Number(obj.nextId) || 1;
      if (obj.wallMode) state.wallMode = obj.wallMode;
      if (typeof obj.showDims === 'boolean') state.showDims = obj.showDims;
      if (typeof obj.showLabels === 'boolean') state.showLabels = obj.showLabels;
    } catch (e) { /* 손상된 저장값은 무시 */ }
  }

  function persist() {
    try {
      localStorage.setItem(LS_KEY, JSON.stringify({
        v: 1,
        furniture: state.furniture,
        notes: state.notes,
        nextId: state.nextId,
        wallMode: state.wallMode,
        showDims: state.showDims,
        showLabels: state.showLabels
      }));
    } catch (e) {
      toast('저장하지 못했습니다 — 브라우저 저장 공간을 확인해 주세요');
    }
  }

  function scheduleSave() {
    clearTimeout(saveTimer);
    saveTimer = setTimeout(persist, 250);
  }

  function presetById(id) {
    for (var i = 0; i < PRESETS.length; i++) if (PRESETS[i].id === id) return PRESETS[i];
    return PRESETS[0];
  }

  function findItem(id) {
    for (var i = 0; i < state.furniture.length; i++) if (state.furniture[i].id === id) return state.furniture[i];
    return null;
  }

  /* ---------------- 토스트 / 모달 ---------------- */

  var toastTimer = null;
  function toast(msg) {
    var el = $('#toast');
    el.textContent = msg;
    el.classList.remove('hidden');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { el.classList.add('hidden'); }, 2600);
  }

  var pendingConfirm = null;
  function openModal(html, onBind) {
    var root = $('#modal-root');
    root.innerHTML = '<div class="modal-card">' + html + '</div>';
    root.classList.remove('hidden');
    if (onBind) onBind(root.firstChild);
  }
  function closeModal() {
    var root = $('#modal-root');
    root.classList.add('hidden');
    root.innerHTML = '';
    if (pendingConfirm) { var res = pendingConfirm; pendingConfirm = null; res(false); }
  }
  function confirmDialog(title, msg, okLabel, danger) {
    return new Promise(function (resolve) {
      pendingConfirm = resolve;
      var html = '<h3>' + esc(title) + '</h3><p>' + esc(msg) + '</p>'
        + '<div class="m-actions"><button type="button" class="btn" data-cancel>취소</button>'
        + '<button type="button" class="btn ' + (danger ? 'btn-danger' : 'btn-primary') + '" data-ok>' + esc(okLabel || '확인') + '</button></div>';
      openModal(html, function (card) {
        $('[data-cancel]', card).addEventListener('click', function () { closeModal(); });
        $('[data-ok]', card).addEventListener('click', function () {
          pendingConfirm = null;
          $('#modal-root').classList.add('hidden');
          $('#modal-root').innerHTML = '';
          resolve(true);
        });
      });
    });
  }

  /* ---------------- 가구 프리셋 버튼 ---------------- */

  function renderPresets() {
    var html = PRESETS.map(function (p) {
      return '<button type="button" class="preset-btn" data-preset-id="' + esc(p.id) + '" title="' + esc(p.name + ' ' + p.w + '×' + p.d + 'mm') + '">'
        + '<span class="pi">' + p.icon + '</span>'
        + '<span class="pn">' + esc(p.name.replace(' (3인)', '').replace(' (4인)', '').replace(' (6인)', '')) + '</span>'
        + '<span class="pd">' + p.w + '×' + p.d + '</span>'
        + '</button>';
    }).join('');
    $('#preset-grid').innerHTML = html;
  }

  function addFurniture(presetId) {
    var p = presetById(presetId);
    var sp = h3d ? h3d.getSpawnPoint() : { x: 8400, z: 7300 };
    /* 같은 자리에 겹치지 않게 살짝 비켜 놓기 */
    var tries = 0, x = sp.x, z = sp.z;
    while (tries < 12) {
      var clash = state.furniture.some(function (f) { return Math.abs(f.x - x) < 150 && Math.abs(f.z - z) < 150; });
      if (!clash) break;
      x += 150; z += 150; tries++;
    }
    var item = {
      id: 'f' + (state.nextId++),
      preset: p.id,
      name: p.name,
      x: Math.max(-500, Math.min(15330, x)),
      z: Math.max(100, Math.min(10400, z)),
      w: p.w, d: p.d,
      rot: 0
    };
    state.furniture.push(item);
    if (h3d) { h3d.setFurniture(state.furniture); selectItem(item.id, true); }
    else { selectItem(item.id, true); }
    scheduleSave();
    toast('“' + p.name + '” 추가 — 끌어서 옮기거나 오른쪽에서 조절하세요');
  }

  /* ---------------- 선택 · 편집기 ---------------- */

  function selectItem(id, fromApp) {
    state.selectedId = id || null;
    if (h3d && (!fromApp || h3d.selectedId !== state.selectedId)) h3d.setSelected(state.selectedId);
    renderEditor();
  }

  function itemCenterText(it) { return 'X ' + Math.round(it.x) + ' · Z ' + Math.round(it.z) + ' mm'; }

  function renderEditor() {
    var it = state.selectedId ? findItem(state.selectedId) : null;
    var empty = $('#sel-empty'), ed = $('#sel-editor');
    if (!it) {
      empty.classList.remove('hidden');
      ed.classList.add('hidden');
      return;
    }
    empty.classList.add('hidden');
    ed.classList.remove('hidden');
    $('#sel-name').textContent = it.name;
    $('#sel-coord').textContent = itemCenterText(it);
    $('#f-w').value = Math.round(it.w);
    $('#f-d').value = Math.round(it.d);
    var fx = $('#f-x'), fz = $('#f-z');
    if (document.activeElement !== fx) fx.value = Math.round(it.x);
    if (document.activeElement !== fz) fz.value = Math.round(it.z);
    $('#f-x-val').textContent = Math.round(it.x) + ' mm';
    $('#f-z-val').textContent = Math.round(it.z) + ' mm';
    $('#f-rot-val').textContent = Math.round(it.rot) + '°';
  }

  function applyItemChange(it, opts) {
    opts = opts || {};
    if (h3d) h3d.updateItem(it);
    renderEditor();
    scheduleSave();
  }

  /* ---------------- 메모 ---------------- */

  function renderNotes() {
    var html = ROOMS.map(function (r) {
      var v = state.notes[r.id] || '';
      return '<div class="note-row">'
        + '<label for="note-' + esc(r.id) + '">' + esc(r.name) + ' <span class="ar">약 ' + r.area.toFixed(1) + '㎡</span></label>'
        + '<textarea id="note-' + esc(r.id) + '" data-room="' + esc(r.id) + '" rows="2" placeholder="이 방에 대한 메모 (예: 붙박이장 리모델링, 콘센트 위치 …)">' + esc(v) + '</textarea>'
        + '</div>';
    }).join('');
    $('#notes-list').innerHTML = html;
  }

  /* ---------------- 백업 ---------------- */

  function exportJSON() {
    var data = {
      app: 'doan-yemiji-106-605-3d',
      version: 1,
      exportedAt: new Date().toISOString(),
      furniture: state.furniture,
      notes: state.notes,
      nextId: state.nextId
    };
    var blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    var a = document.createElement('a');
    var d = new Date();
    var stamp = d.getFullYear() + ('0' + (d.getMonth() + 1)).slice(-2) + ('0' + d.getDate()).slice(-2);
    a.href = URL.createObjectURL(blob);
    a.download = 'doan-106-605-furniture-' + stamp + '.json';
    document.body.appendChild(a);
    a.click();
    setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 400);
    toast('JSON 백업을 내려받았습니다 (가구 ' + state.furniture.length + '개 · 메모 ' + Object.keys(state.notes).length + '건)');
  }

  function importJSONFile(file) {
    var reader = new FileReader();
    reader.onload = function () {
      var obj;
      try { obj = JSON.parse(String(reader.result)); } catch (e) { toast('JSON 파일을 읽을 수 없습니다 — 형식을 확인해 주세요'); return; }
      if (!obj || !Array.isArray(obj.furniture)) { toast('가구 목록(furniture)이 없는 JSON 파일입니다'); return; }
      var incoming = obj.furniture.filter(function (f) {
        return f && typeof f.id === 'string' && f.x != null && f.z != null;
      }).map(function (f) {
        var p = presetById(f.preset);
        return {
          id: f.id, preset: p.id, name: f.name || p.name,
          x: Number(f.x) || 0, z: Number(f.z) || 0,
          w: Number(f.w) || p.w, d: Number(f.d) || p.d,
          rot: ((Number(f.rot) || 0) % 360 + 360) % 360
        };
      });
      state.furniture = incoming;
      if (obj.notes && typeof obj.notes === 'object') {
        state.notes = {};
        for (var k in obj.notes) if (typeof obj.notes[k] === 'string' && obj.notes[k].trim()) state.notes[k] = obj.notes[k];
      }
      var maxId = 0;
      incoming.forEach(function (f) { var n = parseInt(String(f.id).replace(/[^0-9]/g, ''), 10) || 0; if (n > maxId) maxId = n; });
      state.nextId = Math.max(Number(obj.nextId) || 1, maxId + 1);
      state.selectedId = null;
      if (h3d) { h3d.setFurniture(state.furniture); h3d.setSelected(null); }
      renderEditor();
      renderNotes();
      persist();
      toast('가구 ' + incoming.length + '개를 불러왔습니다');
    };
    reader.onerror = function () { toast('파일을 읽지 못했습니다'); };
    reader.readAsText(file);
  }

  function resetAll() {
    confirmDialog('가구·메모 초기화', '배치한 가구 ' + state.furniture.length + '개와 방별 메모를 모두 지우고 빈 상태로 돌립니다. 계속할까요?', '초기화', true)
      .then(function (ok) {
        if (!ok) return;
        state.furniture = [];
        state.notes = {};
        state.nextId = 1;
        state.selectedId = null;
        if (h3d) { h3d.setFurniture([]); h3d.setSelected(null); }
        renderEditor();
        renderNotes();
        persist();
        toast('가구·메모를 초기화했습니다');
      });
  }

  /* 예시 배치 */
  function sampleLayout() {
    function it(preset, x, z, rot, w, d) {
      var p = presetById(preset);
      return {
        id: 'f' + (state.nextId++), preset: p.id, name: p.name,
        x: x, z: z, w: w || p.w, d: d || p.d, rot: rot || 0
      };
    }
    return [
      /* 거실 */
      it('tvstand', 6300, 7500, 90),
      it('sofa', 8500, 7500, 270),
      it('storage', 8500, 10200 - 250, 180),
      /* 주방·식당 */
      it('table4', 8100, 3100, 0),
      it('fridge', 9150, 1500, 0),
      /* 안방 */
      it('bedQ', 13200, 6300, 0),
      it('nightstand', 12150, 5320, 0),
      it('nightstand', 14250, 5320, 0, 450, 450),
      it('dresser', 14950, 6000, 270),
      /* 침실 2 */
      it('bedS', 2900, 2350, 0),
      it('desk', 4500, 1450, 0),
      it('bookcase', 2300, 4000, 90),
      /* 침실 3 */
      it('bedS', 3600, 8300, 0),
      it('desk', 4700, 9800, 180),
      it('storage', 3200, 9700, 90, 800, 400),
      /* 발코니 */
      it('washer', 11700, 9600, 0)
    ];
  }

  function applySample() {
    var run = function () {
      state.furniture = sampleLayout();
      state.selectedId = null;
      if (h3d) { h3d.setFurniture(state.furniture); h3d.setSelected(null); }
      renderEditor();
      persist();
      toast('예시 배치 ' + state.furniture.length + '개를 채웠습니다 — 마음껏 옮겨 보세요');
    };
    if (state.furniture.length) {
      confirmDialog('예시 배치로 바꾸기', '지금 배치한 가구 ' + state.furniture.length + '개가 예시 배치로 바뀝니다. 계속할까요?', '바꾸기', true)
        .then(function (ok) { if (ok) run(); });
    } else run();
  }

  /* ---------------- 3D 초기화 · 모드 ---------------- */

  function init3D() {
    var stage = $('#stage');
    if (!window.THREE || !window.Home3D) {
      show3DFallback('3D 라이브러리를 불러오지 못했습니다. 새로고침해 주세요.');
      return;
    }
    try {
      h3d = new window.Home3D(stage, {
        onSelect: function (id) {
          state.selectedId = id;
          renderEditor();
        },
        onMove: function (id, x, z) {
          var it = findItem(id);
          if (it) { it.x = x; it.z = z; }
          renderEditor();
        },
        onDragEnd: function () { scheduleSave(); }
      });
      h3d.setFurniture(state.furniture);
      h3d.setWallMode(state.wallMode || 'full');
      h3d.setShowDims(state.showDims);
      h3d.setShowLabels(state.showLabels);
      syncModeChips();
    } catch (e) {
      if (window.console && console.error) console.error('3D 초기화 실패: ' + (e && e.message ? e.message : e));
      show3DFallback('이 브라우저에서 3D(WebGL)를 시작하지 못했습니다. 브라우저를 최신 버전으로 업데이트해 주세요.');
    }
  }

  function show3DFallback(msg) {
    var fb = $('#stage-fallback');
    fb.textContent = msg;
    fb.classList.remove('hidden');
  }

  function syncModeChips() {
    $$('.chip.mode').forEach(function (b) { b.classList.toggle('active', b.getAttribute('data-wmode') === state.wallMode); });
    $$('.chip.toggle').forEach(function (b) {
      var on = b.getAttribute('data-toggle') === 'dims' ? state.showDims : state.showLabels;
      b.classList.toggle('active', !!on);
      b.setAttribute('aria-pressed', on ? 'true' : 'false');
    });
  }

  function setWallMode(mode) {
    state.wallMode = mode;
    if (h3d) h3d.setWallMode(mode);
    syncModeChips();
    scheduleSave();
  }

  function setPreset(name) {
    state.preset = name;
    $$('.chip.cam').forEach(function (b) { b.classList.toggle('active', b.getAttribute('data-preset') === name); });
    if (h3d) h3d.setPreset(name);
  }

  function setTab(tab) {
    state.tab = tab;
    var goods = tab === 'goods';
    $('#pane-goods').classList.toggle('hidden', !goods);
    $('#pane-notes').classList.toggle('hidden', goods);
    $('#stab-goods').classList.toggle('active', goods);
    $('#stab-notes').classList.toggle('active', !goods);
    $('#stab-goods').setAttribute('aria-selected', goods ? 'true' : 'false');
    $('#stab-notes').setAttribute('aria-selected', goods ? 'false' : 'true');
  }

  /* ---------------- 앱 설치 ---------------- */

  function openInstallGuide() {
    var standalone = (window.matchMedia && window.matchMedia('(display-mode: standalone)').matches) || window.navigator.standalone;
    var html = '<h3>📲 앱으로 설치하기</h3>'
      + (standalone ? '<p>이미 앱(standalone) 모드로 실행 중입니다.</p>' : '')
      + '<p>브라우저 메뉴에서 <b>앱 설치 · 홈 화면에 추가</b>를 선택하면 일반 앱처럼 아이콘이 생기고 오프라인에서도 열립니다.</p>'
      + '<ul class="install-steps">'
      + '<li><b>Android Chrome</b>: 주소창 오른쪽 ⋮ 메뉴 → <b>앱 설치</b>(또는 홈 화면에 추가)</li>'
      + '<li><b>iPhone Safari</b>: 공유(⬆️) 버튼 → <b>홈 화면에 추가</b></li>'
      + '<li><b>PC Chrome · Edge</b>: 주소창 오른쪽의 설치 아이콘(⊕/💻) 또는 메뉴 → 앱 설치</li>'
      + '</ul>'
      + '<p style="margin-top:10px">설치한 뒤 새 버전이 올라오면 앱을 새로고침할 때 자동으로 최신 화면을 받아옵니다.</p>'
      + '<div class="m-actions"><button type="button" class="btn btn-primary" data-close>확인</button></div>';
    openModal(html, function (card) {
      $('[data-close]', card).addEventListener('click', closeModal);
    });
  }

  var deferredPrompt = null;
  window.addEventListener('beforeinstallprompt', function (e) {
    e.preventDefault();
    deferredPrompt = e;
    var b = $('#btn-install');
    if (b) b.classList.add('ready');
  });
  window.addEventListener('appinstalled', function () {
    deferredPrompt = null;
    var b = $('#btn-install');
    if (b) b.classList.remove('ready');
    toast('앱이 설치되었습니다 🎉');
  });

  function registerSW() {
    if (!('serviceWorker' in navigator)) return;
    window.addEventListener('load', function () {
      navigator.serviceWorker.register('./sw.js').then(function (reg) {
        reg.addEventListener('updatefound', function () {
          var nw = reg.installing;
          if (!nw) return;
          nw.addEventListener('statechange', function () {
            if (nw.state === 'installed' && navigator.serviceWorker.controller) {
              toast('새 버전이 준비되었습니다 — 새로고침하면 최신 화면으로 바뀝니다');
            }
          });
        });
      }).catch(function () {});
    });
  }

  /* ---------------- 이벤트 ---------------- */

  function bindUI() {
    /* 가구 프리셋 */
    $('#preset-grid').addEventListener('click', function (e) {
      var btn = e.target.closest ? e.target.closest('.preset-btn') : null;
      if (!btn) return;
      addFurniture(btn.getAttribute('data-preset-id'));
    });
    $('#btn-sample').addEventListener('click', applySample);

    /* 편집기 */
    $('#f-w').addEventListener('change', function () {
      var it = findItem(state.selectedId); if (!it) return;
      var v = Math.max(100, Math.min(6000, Math.round((Number(this.value) || it.w) / 10) * 10));
      it.w = v; applyItemChange(it);
    });
    $('#f-d').addEventListener('change', function () {
      var it = findItem(state.selectedId); if (!it) return;
      var v = Math.max(100, Math.min(6000, Math.round((Number(this.value) || it.d) / 10) * 10));
      it.d = v; applyItemChange(it);
    });
    $('#f-x').addEventListener('input', function () {
      var it = findItem(state.selectedId); if (!it) return;
      it.x = Number(this.value); applyItemChange(it);
    });
    $('#f-z').addEventListener('input', function () {
      var it = findItem(state.selectedId); if (!it) return;
      it.z = Number(this.value); applyItemChange(it);
    });
    $$('.rot-btns .btn-dark').forEach(function (b) {
      b.addEventListener('click', function () {
        var it = findItem(state.selectedId); if (!it) return;
        rotateItem(it, Number(b.getAttribute('data-rot')) || 0);
      });
    });
    $('#f-dup').addEventListener('click', function () {
      var it = findItem(state.selectedId); if (!it) return;
      var copy = {
        id: 'f' + (state.nextId++), preset: it.preset, name: it.name,
        x: it.x + 120, z: it.z + 120, w: it.w, d: it.d, rot: it.rot
      };
      copy.x = Math.min(15330, copy.x); copy.z = Math.min(10400, copy.z);
      state.furniture.push(copy);
      if (h3d) h3d.setFurniture(state.furniture);
      selectItem(copy.id);
      scheduleSave();
      toast('복제했습니다');
    });
    $('#f-del').addEventListener('click', function () { deleteSelected(); });

    /* 탭 */
    $('#stab-goods').addEventListener('click', function () { setTab('goods'); });
    $('#stab-notes').addEventListener('click', function () { setTab('notes'); });

    /* 메모 */
    $('#notes-list').addEventListener('input', function (e) {
      var ta = e.target;
      if (!ta || !ta.getAttribute) return;
      var id = ta.getAttribute('data-room');
      if (!id) return;
      var v = ta.value;
      if (v.trim()) state.notes[id] = v; else delete state.notes[id];
      scheduleSave();
    });

    /* 벽 모드 · 토글 */
    $$('.chip.mode').forEach(function (b) {
      b.addEventListener('click', function () { setWallMode(b.getAttribute('data-wmode')); });
    });
    $$('.chip.toggle').forEach(function (b) {
      b.addEventListener('click', function () {
        var t = b.getAttribute('data-toggle');
        if (t === 'dims') { state.showDims = !state.showDims; if (h3d) h3d.setShowDims(state.showDims); }
        else { state.showLabels = !state.showLabels; if (h3d) h3d.setShowLabels(state.showLabels); }
        syncModeChips();
        scheduleSave();
      });
    });

    /* 카메라 프리셋 */
    $$('.chip.cam').forEach(function (b) {
      b.addEventListener('click', function () { setPreset(b.getAttribute('data-preset')); });
    });

    /* 백업 메뉴 */
    var menu = $('#backup-menu'), btnBackup = $('#btn-backup');
    btnBackup.addEventListener('click', function (e) {
      e.stopPropagation();
      var open = menu.classList.contains('hidden');
      menu.classList.toggle('hidden', !open);
      btnBackup.setAttribute('aria-expanded', open ? 'true' : 'false');
    });
    document.addEventListener('click', function (e) {
      if (!menu.classList.contains('hidden') && !menu.contains(e.target) && e.target !== btnBackup) {
        menu.classList.add('hidden');
        btnBackup.setAttribute('aria-expanded', 'false');
      }
    });
    menu.addEventListener('click', function (e) {
      var act = e.target && e.target.getAttribute ? e.target.getAttribute('data-act') : null;
      if (!act) return;
      menu.classList.add('hidden');
      btnBackup.setAttribute('aria-expanded', 'false');
      if (act === 'export-json') exportJSON();
      else if (act === 'import-json') $('#file-import').click();
      else if (act === 'reset') resetAll();
    });
    $('#file-import').addEventListener('change', function (e) {
      var f = e.target.files && e.target.files[0];
      if (f) importJSONFile(f);
      e.target.value = '';
    });

    /* 설치 */
    $('#btn-install').addEventListener('click', function () {
      if (deferredPrompt) {
        deferredPrompt.prompt();
        deferredPrompt.userChoice.then(function () {
          deferredPrompt = null;
          $('#btn-install').classList.remove('ready');
        });
      } else openInstallGuide();
    });

    /* 모달 */
    $('#modal-root').addEventListener('click', function (e) {
      if (e.target === $('#modal-root')) closeModal();
    });

    /* 키보드: 방향키 이동 · Q/E 회전 · Delete 삭제 · Esc */
    document.addEventListener('keydown', function (e) {
      var tag = (e.target && e.target.tagName || '').toLowerCase();
      var typing = (tag === 'input' || tag === 'textarea' || tag === 'select');
      if (e.key === 'Escape') {
        if (!$('#modal-root').classList.contains('hidden')) closeModal();
        else if (!menu.classList.contains('hidden')) { menu.classList.add('hidden'); btnBackup.setAttribute('aria-expanded', 'false'); }
        else if (state.selectedId) { selectItem(null); if (h3d) h3d.setSelected(null); }
        return;
      }
      if (typing) return;
      var it = findItem(state.selectedId);
      if (!it) return;
      var step = e.shiftKey ? 250 : 50;
      var handled = true;
      if (e.key === 'ArrowLeft') it.x = Math.max(-500, it.x - step);
      else if (e.key === 'ArrowRight') it.x = Math.min(15330, it.x + step);
      else if (e.key === 'ArrowUp') it.z = Math.max(100, it.z - step);
      else if (e.key === 'ArrowDown') it.z = Math.min(10400, it.z + step);
      else if (e.key === 'q' || e.key === 'Q') rotateItem(it, 15, true);
      else if (e.key === 'e' || e.key === 'E') rotateItem(it, -15, true);
      else if (e.key === 'Delete' || e.key === 'Backspace') { deleteSelected(); handled = false; }
      else handled = false;
      if (handled) { e.preventDefault(); it.x = Math.round(it.x / 10) * 10; it.z = Math.round(it.z / 10) * 10; applyItemChange(it); }
    });
  }

  function rotateItem(it, deg, silent) {
    it.rot = ((Math.round((it.rot + deg) / 15) * 15) % 360 + 360) % 360;
    applyItemChange(it);
    if (!silent) toast('회전 ' + it.rot + '°');
  }

  function deleteSelected() {
    var it = findItem(state.selectedId);
    if (!it) return;
    state.furniture = state.furniture.filter(function (f) { return f.id !== it.id; });
    state.selectedId = null;
    if (h3d) { h3d.setFurniture(state.furniture); h3d.setSelected(null); }
    renderEditor();
    persist();
    toast('“' + it.name + '” 삭제');
  }

  /* ---------------- 시작 ---------------- */

  function init() {
    loadState();
    renderPresets();
    renderNotes();
    bindUI();
    init3D();
    renderEditor();
    setTab('goods');
    syncModeChips();
    $$('.chip.cam').forEach(function (b) { b.classList.toggle('active', b.getAttribute('data-preset') === 'iso'); });
    registerSW();

    window.__HOME = {
      state: state,
      h3d: h3d,
      persist: persist,
      addFurniture: addFurniture,
      selectItem: selectItem,
      setPreset: setPreset,
      setWallMode: setWallMode,
      setTab: setTab,
      applySample: applySample,
      sampleLayout: sampleLayout,
      exportJSON: exportJSON,
      LS_KEY: LS_KEY
    };
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
