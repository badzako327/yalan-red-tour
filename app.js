/**
 * 鸭兰红旅 · 数字向导 — 核心交互与 HTML5 Canvas 明信片渲染逻辑
 * 约束：纯原生 JavaScript，零外部依赖，兼容 file:// 离线双击运行。
 */
(function (global) {
  'use strict';

  var DATA = global.YALAN_DATA;
  var SVG = global.YALAN_SVG;

  /* ========================================================================
     全局运行态
     ======================================================================== */
  var state = {
    currentScene: 'hall',
    selectedQuestionId: null,
    favorites: [],
    craftViewMode: {},
    postcardSignature: '',
    hallContent: null,
    aiConfig: null,
    chatMessages: [],
    qaBusy: false,
    curatorOpen: false,
    curatorTab: 'story',      /* 'story' | 'qa' */
    editingQaId: null,        /* null | '__new__' | questionId */
    lastFocusedBeforeCurator: null,
    activeSpeechId: null,
    speechSession: 0,
    audioElement: null,
    toastTimer: null,
    postcardSaved: false,
    /* V5 新增交互状态：三段史料、分人群口吻、暗号核验、三站印章、盲区池、AI 纹样工作室 */
    hallChapterId: 'c-1928',
    hallAudienceMode: 'general',
    signalChoiceToken: null,
    signalChoiceAction: null,
    signalResult: null,
    stamps: { hall: false, craft: false, bus: false },
    blindSpots: [],
    prefillQaQuestion: '',
    studioMotif: 'lanmei',
    studioCarrier: 'handkerchief',
    studioPalette: 'teal',
    studioText: '鸭兰'
  };

  /* ========================================================================
     工具函数
     ======================================================================== */
  function escapeHtml(str) {
    return String(str == null ? '' : str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function formatTodayCN() {
    var now = new Date();
    var y = now.getFullYear();
    var m = String(now.getMonth() + 1).padStart(2, '0');
    var d = String(now.getDate()).padStart(2, '0');
    return y + '年' + m + '月' + d + '日';
  }

  function formatDuration(seconds) {
    if (!isFinite(seconds) || seconds <= 0) return '';
    var total = Math.max(1, Math.round(seconds));
    var mins = Math.floor(total / 60);
    var secs = total % 60;
    return mins + ':' + String(secs).padStart(2, '0');
  }

  function formatFileSize(bytes) {
    if (!bytes || bytes <= 0) return '';
    if (bytes < 1024) return bytes + ' B';
    if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + ' KB';
    return (bytes / (1024 * 1024)).toFixed(2) + ' MB';
  }

  function padIndex(i) {
    return String(i + 1).padStart(2, '0');
  }

  function showToast(message) {
    var toastEl = document.getElementById('toastMessage');
    if (!toastEl) return;
    toastEl.textContent = message;
    toastEl.hidden = false;
    if (state.toastTimer) {
      clearTimeout(state.toastTimer);
    }
    state.toastTimer = setTimeout(function () {
      toastEl.hidden = true;
    }, 2800);
  }

  /* ========================================================================
     离线原生 IndexedDB 媒体存储（保存馆员真人音频与展陈图片，受限环境自动内存降级）
     ======================================================================== */
  var MediaStore = {
    db: null,
    cache: {},
    storeName: 'media',

    init: function () {
      var self = this;
      return new Promise(function (resolve) {
        if (typeof global.indexedDB === 'undefined') {
          resolve(false);
          return;
        }
        try {
          var req = global.indexedDB.open(DATA.meta.mediaDbName, 1);
          req.onupgradeneeded = function (evt) {
            var db = evt.target.result;
            if (!db.objectStoreNames.contains(self.storeName)) {
              db.createObjectStore(self.storeName, { keyPath: 'key' });
            }
          };
          req.onsuccess = function (evt) {
            self.db = evt.target.result;
            self.loadAllToCache().then(function () {
              resolve(true);
            });
          };
          req.onerror = function () {
            resolve(false);
          };
        } catch (e) {
          resolve(false);
        }
      });
    },

    loadAllToCache: function () {
      var self = this;
      return new Promise(function (resolve) {
        if (!self.db) {
          resolve();
          return;
        }
        try {
          var tx = self.db.transaction(self.storeName, 'readonly');
          var store = tx.objectStore(self.storeName);
          var req = store.getAll();
          req.onsuccess = function () {
            var rows = req.result || [];
            rows.forEach(function (row) {
              if (!row || !row.key || !row.blob) return;
              self.setCacheItem(row.key, row);
            });
            resolve();
          };
          req.onerror = function () {
            resolve();
          };
        } catch (e) {
          resolve();
        }
      });
    },

    setCacheItem: function (key, record) {
      var prev = this.cache[key];
      if (prev && prev.url && prev.url.indexOf('blob:') === 0) {
        try {
          global.URL.revokeObjectURL(prev.url);
        } catch (e) {
          /* ignore */
        }
      }
      var url = '';
      try {
        url = global.URL.createObjectURL(record.blob);
      } catch (e) {
        url = '';
      }
      this.cache[key] = {
        key: key,
        blob: record.blob,
        url: url,
        name: record.name || '真人讲解录音',
        mimeType: record.mimeType || (record.blob && record.blob.type) || '',
        duration: record.duration || 0,
        updatedAt: record.updatedAt || Date.now()
      };
      return this.cache[key];
    },

    get: function (key) {
      return this.cache[key] || null;
    },

    has: function (key) {
      return Boolean(this.cache[key] && this.cache[key].url);
    },

    put: function (key, record) {
      var self = this;
      var item = self.setCacheItem(key, record);
      return new Promise(function (resolve) {
        if (!self.db) {
          resolve({ persisted: false, item: item });
          return;
        }
        try {
          var tx = self.db.transaction(self.storeName, 'readwrite');
          var store = tx.objectStore(self.storeName);
          store.put({
            key: key,
            blob: record.blob,
            name: item.name,
            mimeType: item.mimeType,
            duration: item.duration,
            updatedAt: item.updatedAt
          });
          tx.oncomplete = function () {
            resolve({ persisted: true, item: item });
          };
          tx.onerror = function () {
            resolve({ persisted: false, item: item });
          };
        } catch (e) {
          resolve({ persisted: false, item: item });
        }
      });
    },

    remove: function (key) {
      var self = this;
      var prev = self.cache[key];
      if (prev && prev.url && prev.url.indexOf('blob:') === 0) {
        try {
          global.URL.revokeObjectURL(prev.url);
        } catch (e) {
          /* ignore */
        }
      }
      delete self.cache[key];
      return new Promise(function (resolve) {
        if (!self.db) {
          resolve();
          return;
        }
        try {
          var tx = self.db.transaction(self.storeName, 'readwrite');
          tx.objectStore(self.storeName).delete(key);
          tx.oncomplete = function () { resolve(); };
          tx.onerror = function () { resolve(); };
        } catch (e) {
          resolve();
        }
      });
    },

    clearAll: function () {
      var self = this;
      Object.keys(self.cache).forEach(function (k) {
        var prev = self.cache[k];
        if (prev && prev.url && prev.url.indexOf('blob:') === 0) {
          try {
            global.URL.revokeObjectURL(prev.url);
          } catch (e) {
            /* ignore */
          }
        }
      });
      self.cache = {};
      return new Promise(function (resolve) {
        if (!self.db) {
          resolve();
          return;
        }
        try {
          var tx = self.db.transaction(self.storeName, 'readwrite');
          tx.objectStore(self.storeName).clear();
          tx.oncomplete = function () { resolve(); };
          tx.onerror = function () { resolve(); };
        } catch (e) {
          resolve();
        }
      });
    }
  };

  function probeAudioDuration(blob) {
    return new Promise(function (resolve) {
      try {
        var tempUrl = global.URL.createObjectURL(blob);
        var audio = new global.Audio();
        var settled = false;
        function finish(dur) {
          if (settled) return;
          settled = true;
          try { global.URL.revokeObjectURL(tempUrl); } catch (e) { /* ignore */ }
          resolve(isFinite(dur) && dur > 0 ? dur : 0);
        }
        audio.preload = 'metadata';
        audio.onloadedmetadata = function () { finish(audio.duration); };
        audio.onerror = function () { finish(0); };
        setTimeout(function () { finish(0); }, 2000);
        audio.src = tempUrl;
      } catch (e) {
        resolve(0);
      }
    });
  }

  function compressImageToBlob(file, maxWidth) {
    return new Promise(function (resolve, reject) {
      var reader = new FileReader();
      reader.onerror = function () { reject(new Error('图片读取失败')); };
      reader.onload = function () {
        var img = new Image();
        img.onerror = function () { reject(new Error('图片解析失败')); };
        img.onload = function () {
          try {
            var targetW = img.width;
            var targetH = img.height;
            if (targetW > maxWidth) {
              targetH = Math.round(targetH * (maxWidth / targetW));
              targetW = maxWidth;
            }
            var c = document.createElement('canvas');
            c.width = targetW;
            c.height = targetH;
            var ctx = c.getContext('2d');
            ctx.drawImage(img, 0, 0, targetW, targetH);
            if (typeof c.toBlob === 'function') {
              c.toBlob(function (blob) {
                resolve(blob || file);
              }, 'image/jpeg', 0.84);
            } else {
              resolve(file);
            }
          } catch (err) {
            resolve(file);
          }
        };
        img.src = reader.result;
      };
      reader.readAsDataURL(file);
    });
  }

  /* ========================================================================
     展馆馆藏资料与有界问答持久化（博物馆工作人员可随时维护）
     ======================================================================== */
  function getDefaultHallContent() {
    var h = DATA.hall;
    return {
      eyebrow: h.eyebrow,
      readTime: h.readTime,
      title: h.title,
      story: h.story,
      storySource: h.storySource,
      redlineNote: h.redlineNote,
      questions: h.questions.map(function (q) {
        return {
          id: q.id,
          question: q.question,
          answer: q.answer,
          source: q.source
        };
      }),
      archives: []
    };
  }

  function loadHallContent() {
    var defaults = getDefaultHallContent();
    try {
      var raw = global.localStorage.getItem(DATA.meta.hallStorageKey);
      if (!raw) return defaults;
      var parsed = JSON.parse(raw);
      if (!parsed || typeof parsed !== 'object') return defaults;
      return {
        eyebrow: typeof parsed.eyebrow === 'string' && parsed.eyebrow.trim() ? parsed.eyebrow : defaults.eyebrow,
        readTime: typeof parsed.readTime === 'string' && parsed.readTime.trim() ? parsed.readTime : defaults.readTime,
        title: typeof parsed.title === 'string' && parsed.title.trim() ? parsed.title : defaults.title,
        story: typeof parsed.story === 'string' && parsed.story.trim() ? parsed.story : defaults.story,
        storySource: typeof parsed.storySource === 'string' && parsed.storySource.trim() ? parsed.storySource : defaults.storySource,
        redlineNote: typeof parsed.redlineNote === 'string' && parsed.redlineNote.trim() ? parsed.redlineNote : defaults.redlineNote,
        questions: Array.isArray(parsed.questions)
          ? parsed.questions
              .filter(function (q) { return q && q.question && q.answer; })
              .map(function (q, idx) {
                return {
                  id: q.id || ('q-custom-' + Date.now() + '-' + idx),
                  question: String(q.question).trim(),
                  answer: String(q.answer).trim(),
                  source: String(q.source || '来源：展馆工作人员维护').trim()
                };
              })
          : defaults.questions,
        archives: Array.isArray(parsed.archives)
          ? parsed.archives.filter(function (a) { return a && a.name; })
          : []
      };
    } catch (e) {
      return defaults;
    }
  }

  function saveHallContent() {
    try {
      global.localStorage.setItem(DATA.meta.hallStorageKey, JSON.stringify(state.hallContent));
    } catch (e) {
      showToast('本地存储受限，本次修改已在当前会话生效。');
    }
  }

  function getStoryAudioKey() {
    return 'audio-hall-story';
  }

  function getQaAudioKey(questionId) {
    return 'audio-qa-' + questionId;
  }

  /* ========================================================================
     收藏持久化（localStorage 安全读写 + 内存兜底）
     ======================================================================== */
  function loadFavorites() {
    var validIds = DATA.craft.products.map(function (item) {
      return item.id;
    });
    try {
      var raw = global.localStorage.getItem(DATA.meta.storageKey);
      if (!raw) return [];
      var parsed = JSON.parse(raw);
      if (!Array.isArray(parsed)) return [];
      return parsed.filter(function (id) {
        return validIds.indexOf(id) !== -1;
      });
    } catch (e) {
      return [];
    }
  }

  function saveFavorites(list) {
    try {
      global.localStorage.setItem(DATA.meta.storageKey, JSON.stringify(list));
    } catch (e) {
      /* 隐私模式或受限本地环境静默降级为当次会话态 */
    }
  }

  function isFavorited(productId) {
    return state.favorites.indexOf(productId) !== -1;
  }

  function toggleFavorite(productId) {
    var idx = state.favorites.indexOf(productId);
    var product = DATA.craft.products.find(function (item) {
      return item.id === productId;
    });
    if (idx === -1) {
      state.favorites.push(productId);
      showToast('已收藏「' + (product ? product.name : '鸭兰绣品') + '」');
    } else {
      state.favorites.splice(idx, 1);
      showToast('已取消收藏「' + (product ? product.name : '鸭兰绣品') + '」');
    }
    saveFavorites(state.favorites);
    syncFavoriteUI();
  }

  function syncFavoriteUI() {
    var count = state.favorites.length;

    /* 1. 底部导航小角标 */
    var badge = document.getElementById('navFavoriteBadge');
    if (badge) {
      badge.textContent = String(count);
      badge.hidden = count === 0;
    }

    /* 2. 工坊页收藏按钮态 */
    var favButtons = document.querySelectorAll('[data-fav-id]');
    favButtons.forEach(function (btn) {
      var id = btn.getAttribute('data-fav-id');
      var active = isFavorited(id);
      btn.classList.toggle('is-favorited', active);
      btn.setAttribute('aria-pressed', active ? 'true' : 'false');
      btn.innerHTML =
        SVG.icon('heart', active) +
        '<span>' + (active ? '已收藏' : '收藏') + '</span>';
    });

    /* 3. 候车页底部轻量暖心小结 */
    var summaryEl = document.getElementById('busClosingSummaryText');
    if (summaryEl) {
      if (count === 0) {
        summaryEl.innerHTML =
          '本次体验已收藏 <strong>0</strong> 件鸭兰绣品，随时可回到工坊页细看绣娘手工针脚。';
      } else {
        var names = DATA.craft.products
          .filter(function (p) {
            return isFavorited(p.id);
          })
          .map(function (p) {
            return p.name;
          })
          .join('、');
        summaryEl.innerHTML =
          '本次体验已收藏 <strong>' + count + '</strong> 件鸭兰绣品（' + escapeHtml(names) + '），带走一段鸭兰水乡记忆。';
      }
    }
  }

  /* ========================================================================
     三站轻集章持久化与同步（展馆薪火章 · 工坊绣艺章 · 候车水乡章）
     ======================================================================== */
  function loadStamps() {
    var base = { hall: false, craft: false, bus: false };
    try {
      var raw = global.localStorage.getItem(DATA.meta.stampsStorageKey);
      if (!raw) return base;
      var parsed = JSON.parse(raw);
      if (parsed && typeof parsed === 'object') {
        base.hall = Boolean(parsed.hall);
        base.craft = Boolean(parsed.craft);
        base.bus = Boolean(parsed.bus);
      }
    } catch (e) {
      /* ignore */
    }
    return base;
  }

  function saveStamps() {
    try {
      global.localStorage.setItem(DATA.meta.stampsStorageKey, JSON.stringify(state.stamps));
    } catch (e) {
      /* ignore */
    }
  }

  function countEarnedStamps() {
    var n = 0;
    if (state.stamps.hall) n++;
    if (state.stamps.craft) n++;
    if (state.stamps.bus) n++;
    return n;
  }

  function earnStamp(stampId, options) {
    var opts = options || {};
    if (!stampId || !(stampId in state.stamps)) return false;
    var isNew = !state.stamps[stampId];
    state.stamps[stampId] = true;
    saveStamps();
    syncStampUI();
    if (isNew && !opts.silent) {
      var meta = (DATA.stamps || []).find(function (s) { return s.id === stampId; });
      if (meta) {
        showToast('已点亮「' + meta.name + '」，将自动印入候车明信片');
      }
    }
    return isNew;
  }

  function syncStampUI() {
    var dotHall = document.getElementById('navStampHall');
    var dotCraft = document.getElementById('navStampCraft');
    var dotBus = document.getElementById('navStampBus');
    if (dotHall) dotHall.hidden = !state.stamps.hall;
    if (dotCraft) dotCraft.hidden = !state.stamps.craft;
    if (dotBus) dotBus.hidden = !state.stamps.bus;

    /* 同步更新候车页集章条与电子明信片印章 */
    var countEl = document.getElementById('busStampCountText');
    if (countEl) {
      var c = countEarnedStamps();
      countEl.textContent = c === 3
        ? '已集齐 3/3 枚 · 全部印入明信片'
        : '已集 ' + c + '/3 枚 · 点未亮印章可前往打卡';
    }
    document.querySelectorAll('[data-stamp-pill]').forEach(function (el) {
      var sid = el.getAttribute('data-stamp-pill');
      el.classList.toggle('is-earned', Boolean(sid && state.stamps[sid]));
    });

    var hallPill = document.getElementById('hallStampPill');
    if (hallPill) {
      hallPill.classList.toggle('is-earned', Boolean(state.stamps.hall));
      hallPill.textContent = state.stamps.hall ? '已点亮「薪火章」' : '完成点亮「薪火章」';
    }
    var craftPill = document.getElementById('craftStampPill');
    if (craftPill) {
      craftPill.classList.toggle('is-earned', Boolean(state.stamps.craft));
      craftPill.textContent = state.stamps.craft ? '已点亮「绣艺章」' : '体验点亮「绣艺章」';
    }

    var postcardCanvas = document.getElementById('postcardCanvas');
    if (postcardCanvas) {
      drawPostcard(postcardCanvas);
    }
  }

  /* ========================================================================
     游客提问盲区沉淀池（解决“AI 用完即丢”，沉淀游客未命中问题供馆员一键补录）
     ======================================================================== */
  function loadBlindSpots() {
    try {
      var raw = global.localStorage.getItem(DATA.meta.blindSpotsStorageKey);
      if (!raw) return [];
      var parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed.slice(0, 20) : [];
    } catch (e) {
      return [];
    }
  }

  function saveBlindSpots() {
    try {
      global.localStorage.setItem(DATA.meta.blindSpotsStorageKey, JSON.stringify(state.blindSpots));
    } catch (e) {
      /* ignore */
    }
  }

  function recordBlindSpot(questionText) {
    var q = String(questionText || '').trim();
    if (q.length < 2) return;
    var existing = state.blindSpots.find(function (item) {
      return item.question === q;
    });
    var nowStr = formatTodayCN();
    if (existing) {
      existing.count = (existing.count || 1) + 1;
      existing.lastAskedAt = nowStr;
    } else {
      state.blindSpots.unshift({
        id: 'bs-' + Date.now() + '-' + Math.floor(Math.random() * 1000),
        question: q,
        count: 1,
        lastAskedAt: nowStr
      });
      if (state.blindSpots.length > 20) {
        state.blindSpots = state.blindSpots.slice(0, 20);
      }
    }
    saveBlindSpots();
  }

  function removeBlindSpotByText(questionText) {
    var q = String(questionText || '').trim();
    if (!q) return;
    var before = state.blindSpots.length;
    state.blindSpots = state.blindSpots.filter(function (item) {
      return item.question !== q;
    });
    if (state.blindSpots.length !== before) {
      saveBlindSpots();
    }
  }

  /* ========================================================================
     双通道语音讲解控制器（方案 A：优先播放馆员真人原声 + 拟真自然语音分句兜底）
     默认静音 · 切换自动停 · 不支持友好降级
     ======================================================================== */
  var SpeechController = {
    isTtsSupported: function () {
      return (
        typeof global.speechSynthesis !== 'undefined' &&
        typeof global.SpeechSynthesisUtterance !== 'undefined'
      );
    },

    /* 优先选择 Natural / Neural 拟真自然人声，避免机械旧版音色 */
    pickNaturalChineseVoice: function () {
      try {
        var voices = global.speechSynthesis.getVoices() || [];
        var zhVoices = voices.filter(function (v) {
          return /^zh/i.test(v.lang);
        });
        if (!zhVoices.length) return null;

        function scoreVoice(v) {
          var name = v.name || '';
          var score = 0;
          if (/zh[-_]CN/i.test(v.lang)) score += 30;
          if (/Natural|Neural/i.test(name)) score += 100;
          if (/Online/i.test(name)) score += 45;
          if (/Xiaoxiao|Yunxi|Xiaoyi|Yunjian|Yunyang|Xiaochen/i.test(name)) score += 40;
          if (/Enhanced|Premium|Siri/i.test(name)) score += 35;
          if (/Google/i.test(name)) score += 25;
          if (/Ting-?Ting|Meijia|Sin-?Ji/i.test(name)) score += 20;
          /* 降低传统较生硬的旧桌面引擎权重 */
          if (/Huihui|Kangkang|Yaoyao/i.test(name) && !/Natural|Online/i.test(name)) score -= 25;
          return score;
        }

        zhVoices.sort(function (a, b) {
          return scoreVoice(b) - scoreVoice(a);
        });
        return zhVoices[0] || null;
      } catch (e) {
        return null;
      }
    },

    /* 按自然语意标点分句，配合轻柔换气间隔降低朗读机械感 */
    splitIntoNaturalSegments: function (text) {
      var cleaned = String(text || '').replace(/\s+/g, ' ').trim();
      if (!cleaned) return [];
      var parts = cleaned.match(/[^。！？；!?;]+[。！？；!?;]?/g) || [cleaned];
      return parts
        .map(function (s) { return s.trim(); })
        .filter(Boolean);
    },

    updateButtonStates: function () {
      var buttons = document.querySelectorAll('[data-speech-id]');
      buttons.forEach(function (btn) {
        var id = btn.getAttribute('data-speech-id');
        var defaultLabel = btn.getAttribute('data-speech-label') || '听讲解';
        var stopLabel = btn.getAttribute('data-stop-label') || '停止朗读';
        var isSpeaking = state.activeSpeechId === id;
        btn.classList.toggle('is-speaking', isSpeaking);
        btn.setAttribute('aria-pressed', isSpeaking ? 'true' : 'false');
        var textSpan = btn.querySelector('.speech-btn-label');
        if (textSpan) {
          textSpan.textContent = isSpeaking ? stopLabel : defaultLabel;
        }
      });

      /* 同步展馆水墨画卷的语音律动状态 */
      var strip = document.querySelector('#scene-hall .hall-illustration-strip');
      if (strip) {
        strip.classList.toggle('is-playing', state.activeSpeechId === 'hall-story');
      }

      /* 同步工作台内试听按钮状态 */
      var previewBtns = document.querySelectorAll('[data-preview-speech-id]');
      previewBtns.forEach(function (btn) {
        var id = btn.getAttribute('data-preview-speech-id');
        var playing = state.activeSpeechId === id;
        btn.classList.toggle('is-primary', playing);
        btn.innerHTML = playing
          ? SVG.icon('stop') + '<span>停止试听</span>'
          : SVG.icon('play') + '<span>试听</span>';
      });
    },

    showFallbackNear: function (btn, msg) {
      showToast(msg);
      if (!btn || !btn.parentElement) return;
      var container = btn.closest('.card, .guide-bubble, .ich-banner') || btn.parentElement;
      var tip = container.querySelector('.speech-fallback-msg');
      if (!tip) {
        tip = document.createElement('p');
        tip.className = 'speech-fallback-msg';
        tip.setAttribute('role', 'status');
        container.appendChild(tip);
      }
      tip.textContent = msg;
    },

    stop: function () {
      state.speechSession += 1;
      state.activeSpeechId = null;

      /* 停止真人原声播放 */
      if (state.audioElement) {
        try {
          state.audioElement.pause();
          state.audioElement.currentTime = 0;
          state.audioElement.onended = null;
          state.audioElement.onerror = null;
        } catch (e) {
          /* ignore */
        }
      }

      /* 停止浏览器语音合成 */
      if (this.isTtsSupported()) {
        try {
          global.speechSynthesis.cancel();
        } catch (e) {
          /* ignore */
        }
      }
      this.updateButtonStates();
    },

    playHumanAudio: function (speechId, mediaItem, triggerBtn) {
      this.stop();
      var session = ++state.speechSession;
      state.activeSpeechId = speechId;
      this.updateButtonStates();

      var self = this;
      try {
        if (!state.audioElement) {
          state.audioElement = new global.Audio();
        }
        var audio = state.audioElement;
        audio.src = mediaItem.url;
        audio.onended = function () {
          if (state.speechSession === session) {
            state.activeSpeechId = null;
            self.updateButtonStates();
          }
        };
        audio.onerror = function () {
          if (state.speechSession === session) {
            state.activeSpeechId = null;
            self.updateButtonStates();
            self.showFallbackNear(triggerBtn, '真人音频播放失败，请重新上传常见格式（MP3 / WAV / M4A）。');
          }
        };
        var playPromise = audio.play();
        if (playPromise && typeof playPromise.catch === 'function') {
          playPromise.catch(function () {
            if (state.speechSession === session) {
              state.activeSpeechId = null;
              self.updateButtonStates();
              self.showFallbackNear(triggerBtn, '浏览器拦截了音频播放，请再次点击播放。');
            }
          });
        }
      } catch (err) {
        state.activeSpeechId = null;
        this.updateButtonStates();
        this.showFallbackNear(triggerBtn, '音频播放遇到异常，请重新上传音频文件。');
      }
    },

    toggle: function (speechId, text, triggerBtn, audioKey) {
      /* 再次点击同一按钮：立即停止 */
      if (state.activeSpeechId === speechId) {
        this.stop();
        return;
      }

      /* 方案 A 核心：若已上传或录制真人原声，优先播放高保真真人音频 */
      if (audioKey && MediaStore.has(audioKey)) {
        this.playHumanAudio(speechId, MediaStore.get(audioKey), triggerBtn);
        return;
      }

      /* 尚未上传真人录音时，平滑回退至优化后的系统中文语音 */
      if (!this.isTtsSupported()) {
        this.showFallbackNear(triggerBtn, DATA.meta.speechUnsupportedTip);
        return;
      }

      this.stop();
      var session = ++state.speechSession;
      state.activeSpeechId = speechId;
      this.updateButtonStates();

      var self = this;
      var segments = this.splitIntoNaturalSegments(text);
      if (!segments.length) {
        state.activeSpeechId = null;
        this.updateButtonStates();
        return;
      }

      function speakSegmentAt(idx) {
        if (state.speechSession !== session) return;
        if (idx >= segments.length) {
          state.activeSpeechId = null;
          self.updateButtonStates();
          return;
        }
        try {
          var utter = new global.SpeechSynthesisUtterance(segments[idx]);
          utter.lang = 'zh-CN';
          utter.rate = 0.93;
          utter.pitch = 0.99;

          var voice = self.pickNaturalChineseVoice();
          if (voice) {
            utter.voice = voice;
          }

          utter.onend = function () {
            if (state.speechSession !== session) return;
            /* 句间加入 230ms 自然换气停顿 */
            setTimeout(function () {
              speakSegmentAt(idx + 1);
            }, 230);
          };

          utter.onerror = function (evt) {
            if (state.speechSession !== session) return;
            state.activeSpeechId = null;
            self.updateButtonStates();
            if (evt && evt.error !== 'interrupted' && evt.error !== 'canceled') {
              self.showFallbackNear(triggerBtn, DATA.meta.speechErrorTip);
            }
          };

          global.speechSynthesis.speak(utter);
        } catch (err) {
          state.activeSpeechId = null;
          self.updateButtonStates();
          self.showFallbackNear(triggerBtn, DATA.meta.speechUnsupportedTip);
        }
      }

      setTimeout(function () {
        speakSegmentAt(0);
      }, 45);
    }
  };

  /* 预先触发语音列表加载（仅读取列表，绝不自动播放） */
  if (SpeechController.isTtsSupported() && typeof global.speechSynthesis.getVoices === 'function') {
    try {
      global.speechSynthesis.getVoices();
    } catch (e) {
      /* ignore */
    }
  }

  /* ========================================================================
     馆员真人现场录音控制器（原生 MediaRecorder，支持麦克风直录与自动释放）
     ======================================================================== */
  var RecorderController = {
    activeKey: null,
    recorder: null,
    stream: null,
    chunks: [],
    startedAt: 0,
    timerId: null,

    isSupported: function () {
      return Boolean(
        global.navigator &&
        global.navigator.mediaDevices &&
        typeof global.navigator.mediaDevices.getUserMedia === 'function' &&
        typeof global.MediaRecorder !== 'undefined'
      );
    },

    releaseStream: function () {
      if (this.timerId) {
        clearInterval(this.timerId);
        this.timerId = null;
      }
      if (this.stream) {
        try {
          this.stream.getTracks().forEach(function (track) {
            track.stop();
          });
        } catch (e) {
          /* ignore */
        }
        this.stream = null;
      }
      this.recorder = null;
      this.chunks = [];
    },

    abort: function () {
      if (!this.activeKey) return;
      var rec = this.recorder;
      this.activeKey = null;
      if (rec && rec.state !== 'inactive') {
        try {
          rec.onstop = null;
          rec.stop();
        } catch (e) {
          /* ignore */
        }
      }
      this.releaseStream();
    },

    toggleRecord: function (audioKey, displayLabel) {
      var self = this;

      /* 若当前正在录制此条目，则停止并保存 */
      if (self.activeKey === audioKey && self.recorder && self.recorder.state === 'recording') {
        try {
          self.recorder.stop();
        } catch (e) {
          self.abort();
          renderCuratorDrawer();
        }
        return;
      }

      /* 若其他条目在录音，先中止 */
      if (self.activeKey) {
        self.abort();
      }

      SpeechController.stop();

      if (!self.isSupported()) {
        showToast('当前浏览器环境不支持现场录音，请直接点击“上传音频”导入本地真人录音。');
        return;
      }

      global.navigator.mediaDevices.getUserMedia({ audio: true })
        .then(function (stream) {
          self.stream = stream;
          self.chunks = [];
          self.activeKey = audioKey;
          self.startedAt = Date.now();

          var mimeCandidates = ['audio/webm;codecs=opus', 'audio/webm', 'audio/mp4', 'audio/ogg'];
          var chosenMime = '';
          for (var i = 0; i < mimeCandidates.length; i++) {
            if (typeof global.MediaRecorder.isTypeSupported === 'function' &&
                global.MediaRecorder.isTypeSupported(mimeCandidates[i])) {
              chosenMime = mimeCandidates[i];
              break;
            }
          }

          var recorder = chosenMime
            ? new global.MediaRecorder(stream, { mimeType: chosenMime })
            : new global.MediaRecorder(stream);
          self.recorder = recorder;

          recorder.ondataavailable = function (evt) {
            if (evt.data && evt.data.size > 0) {
              self.chunks.push(evt.data);
            }
          };

          recorder.onstop = function () {
            var elapsedSec = Math.max(1, (Date.now() - self.startedAt) / 1000);
            var blobType = (recorder.mimeType || chosenMime || 'audio/webm');
            var blob = new Blob(self.chunks, { type: blobType });
            var savedKey = audioKey;
            self.activeKey = null;
            self.releaseStream();

            if (!blob.size) {
              showToast('未采集到有效声音，请重试或改用上传音频。');
              renderCuratorDrawer();
              return;
            }

            probeAudioDuration(blob).then(function (realDur) {
              var finalDur = realDur > 0 ? realDur : elapsedSec;
              var stamp = formatTodayCN();
              return MediaStore.put(savedKey, {
                blob: blob,
                name: (displayLabel || '馆员现场录音') + '（' + stamp + '）',
                mimeType: blobType,
                duration: finalDur,
                updatedAt: Date.now()
              });
            }).then(function (res) {
              showToast(res.persisted
                ? '真人讲解录音已保存并同步到游客端'
                : '真人录音已在本次会话生效');
              renderHallScene();
              renderCuratorDrawer();
            });
          };

          recorder.start();
          renderCuratorDrawer();
          self.timerId = setInterval(function () {
            var timerEl = document.querySelector('[data-record-timer="' + audioKey + '"]');
            if (timerEl) {
              var sec = Math.floor((Date.now() - self.startedAt) / 1000);
              var mm = String(Math.floor(sec / 60)).padStart(2, '0');
              var ss = String(sec % 60).padStart(2, '0');
              timerEl.textContent = mm + ':' + ss;
            }
          }, 300);
        })
        .catch(function () {
          self.abort();
          showToast('未获取麦克风权限（或 file:// 限制），可直接点击“上传音频”导入真人录音。');
          renderCuratorDrawer();
        });
    }
  };

  /* ========================================================================
     通用语音按钮 HTML 构造（支持区分真人原声与默认语音）
     ======================================================================== */
  function buildSpeechButtonHtml(speechId, label, ariaLabel, options) {
    var opts = options || {};
    var isHuman = Boolean(opts.isHuman);
    var stopLabel = isHuman ? '停止播放' : '停止朗读';
    var cls = 'speech-btn' + (isHuman ? ' is-human-voice' : '');
    return (
      '<button type="button" class="' + cls + '" data-speech-id="' + escapeHtml(speechId) + '" ' +
        'data-speech-label="' + escapeHtml(label) + '" data-stop-label="' + escapeHtml(stopLabel) + '" ' +
        'aria-pressed="false" aria-label="' + escapeHtml(ariaLabel || label) + '">' +
        '<span class="speech-btn-icon" aria-hidden="true">' + SVG.icon('speaker') + '</span>' +
        '<span class="sound-wave" aria-hidden="true"><span></span><span></span><span></span></span>' +
        '<span class="speech-btn-label">' + escapeHtml(label) + '</span>' +
      '</button>'
    );
  }

  /* ========================================================================
     AI 问答模式与联网配置（仅保存在当前本机浏览器 localStorage，严禁硬编码 Key）
     ======================================================================== */
  function loadAiConfig() {
    var def = DATA.hall.defaultAiConfig;
    try {
      var raw = global.localStorage.getItem(DATA.meta.aiConfigStorageKey);
      if (!raw) {
        return {
          mode: def.mode,
          endpoint: def.endpoint,
          model: def.model,
          apiKey: def.apiKey,
          strictGrounding: def.strictGrounding
        };
      }
      var parsed = JSON.parse(raw);
      return {
        mode: parsed && parsed.mode === 'hybrid' ? 'hybrid' : 'local',
        endpoint: parsed && typeof parsed.endpoint === 'string' ? parsed.endpoint.trim() : '',
        model: parsed && typeof parsed.model === 'string' ? parsed.model.trim() : '',
        apiKey: parsed && typeof parsed.apiKey === 'string' ? parsed.apiKey.trim() : '',
        strictGrounding: parsed && typeof parsed.strictGrounding === 'boolean' ? parsed.strictGrounding : true
      };
    } catch (e) {
      return {
        mode: def.mode,
        endpoint: '',
        model: '',
        apiKey: '',
        strictGrounding: true
      };
    }
  }

  function saveAiConfig() {
    try {
      global.localStorage.setItem(DATA.meta.aiConfigStorageKey, JSON.stringify(state.aiConfig));
    } catch (e) {
      showToast('本地存储受限，AI 配置仅在当前会话生效');
    }
  }

  function isOnlineAiReady() {
    var cfg = state.aiConfig;
    return Boolean(cfg && cfg.mode === 'hybrid' && cfg.endpoint && cfg.model && cfg.apiKey);
  }

  /* ========================================================================
     本地离线中文 RAG 检索引擎（融合馆员上传文档、示例问答、展馆故事与公开知识库）
     ======================================================================== */
  var KnowledgeEngine = {
    normalizeText: function (text) {
      return String(text || '')
        .toLowerCase()
        .replace(/[？?！!。，,、：:；;“”"‘’'《》<>（）()【】\[\]—\-·\s]/g, '');
    },

    expandQuery: function (rawQuery) {
      var q = this.normalizeText(rawQuery);
      var expanded = q;
      var syn = DATA.hall.synonyms || {};
      Object.keys(syn).forEach(function (k) {
        if (q.indexOf(k) !== -1) {
          expanded += ' ' + syn[k];
        }
      });
      return this.normalizeText(expanded);
    },

    extractNgrams: function (normStr) {
      var grams = {};
      var len = normStr.length;
      for (var i = 0; i < len - 1; i++) {
        grams[normStr.slice(i, i + 2)] = 2;
      }
      for (var j = 0; j < len - 2; j++) {
        grams[normStr.slice(j, j + 3)] = 3;
      }
      /* 抽取连续数字年份（如 1927 / 1928）作为高权重词 */
      var nums = normStr.match(/\d{2,4}/g) || [];
      nums.forEach(function (n) {
        grams[n] = 5;
      });
      return grams;
    },

    splitDocParagraphs: function (fullText) {
      var raw = String(fullText || '').replace(/\r\n/g, '\n').trim();
      if (!raw) return [];
      var blocks = raw.split(/\n+/).map(function (b) { return b.trim(); }).filter(Boolean);
      var chunks = [];
      blocks.forEach(function (blk) {
        if (blk.length <= 260) {
          chunks.push(blk);
        } else {
          var sents = blk.match(/[^。！？；!?;\n]+[。！？；!?;]?/g) || [blk];
          var buf = '';
          sents.forEach(function (s) {
            if ((buf + s).length > 240 && buf) {
              chunks.push(buf.trim());
              buf = s;
            } else {
              buf += s;
            }
          });
          if (buf.trim()) chunks.push(buf.trim());
        }
      });
      return chunks;
    },

    buildCorpus: function () {
      var h = state.hallContent || getDefaultHallContent();
      var corpus = [];

      /* 1. 馆员维护的示例问答（最高优先级，支持关联真人原声） */
      (h.questions || []).forEach(function (q) {
        corpus.push({
          type: 'qa',
          id: q.id,
          title: q.question,
          text: q.answer,
          source: q.source || '来源：鸭兰村展馆工作人员核实整理',
          badgeText: '展馆审定问答库',
          badgeType: 'local',
          audioKey: getQaAudioKey(q.id),
          keywords: []
        });
      });

      /* 2. 馆员上传的补充文档全文切片（实时入库） */
      (h.archives || []).forEach(function (arc) {
        var sourceText = arc.fullText || arc.excerpt || '';
        var chunks = this.splitDocParagraphs(sourceText);
        chunks.forEach(function (chunk, idx) {
          corpus.push({
            type: 'doc',
            id: arc.id + '-p' + idx,
            title: arc.name,
            text: chunk,
            source: '来源：馆员上传资料《' + arc.name + '》',
            badgeText: '馆员上传文档',
            badgeType: 'doc',
            audioKey: null,
            keywords: [arc.name.replace(/\.[^.]+$/, '')]
          });
        });
      });

      /* 3. 当前展馆核心故事 */
      corpus.push({
        type: 'story',
        id: 'hall-story-main',
        title: h.title,
        text: h.story,
        source: h.storySource,
        badgeText: '展馆核心史料',
        badgeType: 'local',
        audioKey: getStoryAudioKey(),
        keywords: ['千亩墩', '太平庵', '1928', '孤岛密会', '杭县', '划船', '核心故事']
      });

      /* 4. 内置公开基础知识库 */
      (DATA.hall.knowledgeBase || []).forEach(function (kb) {
        corpus.push({
          type: 'kb',
          id: kb.id,
          title: kb.title,
          text: kb.content,
          source: kb.source,
          badgeText: '本地馆藏知识库',
          badgeType: 'local',
          audioKey: null,
          keywords: kb.keywords || []
        });
      });

      return corpus;
    },

    scoreEntry: function (rawQuery, expandedNorm, queryGrams, entry) {
      var rawNorm = this.normalizeText(rawQuery);
      var titleNorm = this.normalizeText(entry.title);
      var bodyNorm = this.normalizeText(entry.text);
      var combined = titleNorm + bodyNorm;
      var score = 0;

      /* 精确点击或极高相似度直接命中 */
      if (rawNorm && titleNorm && (rawNorm === titleNorm || titleNorm.indexOf(rawNorm) !== -1 && rawNorm.length >= 4)) {
        score += entry.type === 'qa' ? 120 : 85;
      }

      /* 关键词显式命中加权 */
      (entry.keywords || []).forEach(function (kw) {
        var kwNorm = KnowledgeEngine.normalizeText(kw);
        if (kwNorm && expandedNorm.indexOf(kwNorm) !== -1) {
          score += kwNorm.length >= 3 ? 28 : 16;
        }
      });

      /* N-gram 重叠率得分（覆盖自由口语提问及新上传文档） */
      var hitWeight = 0;
      var totalWeight = 0;
      Object.keys(queryGrams).forEach(function (g) {
        var w = queryGrams[g];
        totalWeight += w;
        if (titleNorm.indexOf(g) !== -1) {
          hitWeight += w * 2.2;
        } else if (bodyNorm.indexOf(g) !== -1) {
          hitWeight += w * 1.3;
        }
      });
      if (totalWeight > 0) {
        score += (hitWeight / totalWeight) * 58 + Math.min(hitWeight, 30);
      }

      /* 馆员刚上传的文档命中时给予合理优先，方便现场演示上传即问 */
      if (entry.type === 'doc' && score >= 14) {
        score += 12;
      }
      /* 馆员审定问答库优先于泛化条目 */
      if (entry.type === 'qa' && score >= 18) {
        score += 10;
      }

      /* 处理非常短的 2~3 字词查询（如“马东林”“暗号”“刺绣”） */
      if (rawNorm.length >= 2 && rawNorm.length <= 4 && combined.indexOf(rawNorm) !== -1) {
        score += 36;
      }

      return score;
    },

    retrieveTop: function (rawQuery, limit) {
      var expanded = this.expandQuery(rawQuery);
      var queryGrams = this.extractNgrams(expanded);
      var corpus = this.buildCorpus();
      var self = this;

      var scored = corpus.map(function (entry) {
        return {
          entry: entry,
          score: self.scoreEntry(rawQuery, expanded, queryGrams, entry)
        };
      });

      scored.sort(function (a, b) {
        return b.score - a.score;
      });

      return scored.slice(0, limit || 3);
    },

    answerLocally: function (rawQuery) {
      var top = this.retrieveTop(rawQuery, 3);
      var best = top[0];

      /* 专门追问未见实据的天气、人物原话或追捕细节时，若馆员上传文档中无提及，主动触发边界说明 */
      var speculativePattern = /天气|下雨|暴雨|大雨|晴天|刮风|原话|说了什么话|对白|追捕|枪战|敌人追/;
      var docMentioned = (state.hallContent && state.hallContent.archives || []).some(function (a) {
        var txt = (a.fullText || a.excerpt || '');
        var m = rawQuery.match(speculativePattern);
        return m && txt.indexOf(m[0]) !== -1;
      });
      if (speculativePattern.test(rawQuery) && !docMentioned) {
        return {
          text:
            '关于“' + rawQuery + '”，现有公开党史资料与展馆本地馆藏中均未见关于当时天气、具体人物对白或追捕过程的确切记载。' +
            '为严守党史真实性，数字向导不编造无实据情节。\n\n' +
            '已核实的相关史实：1928年4月中共杭县党员代表会议在鸭兰村千亩墩太平庵秘密召开，由鸭兰村支部党员划船接送并沿途警戒，保障会议顺利举行并安全撤离。',
          source: '来源：浙江省保密局、浙江省政府门户网站公开党史资料（未见实据不编造）',
          badgeText: '史料边界提醒',
          badgeType: 'bounded',
          audioKey: null,
          retrieved: top.filter(function (item) { return item.score >= 12; }).map(function (item) { return item.entry; })
        };
      }

      /* 低于置信阈值：严格执行史料不编造拒答机制 */
      if (!best || best.score < 16) {
        var h = state.hallContent || getDefaultHallContent();
        var suggest = (h.questions || []).slice(0, 2).map(function (q) {
          return '「' + q.question + '」';
        }).join('或');
        return {
          text:
            '在当前展馆本地资料与已核实公开史料中，暂未检索到关于“' + rawQuery + '”的确切记载。' +
            '为避免编造党史与地方细节，数字向导暂不作猜测。' +
            (suggest ? '你可以试着询问 ' + suggest + '，或在“馆员维护”中上传补充资料文档 / 开启联网 AI 辅助检索。' : '可在“馆员维护”中上传补充资料文档或开启联网 AI。'),
          source: '提示：本地知识库严谨核实保护（未见实据不编造）',
          badgeText: '超出馆藏范围',
          badgeType: 'bounded',
          audioKey: null,
          retrieved: []
        };
      }

      var primary = best.entry;
      var text = primary.text;
      var source = primary.source;
      var audioKey = primary.audioKey && MediaStore.has(primary.audioKey) ? primary.audioKey : null;

      /* 若为馆员上传文档，附带文档片段导语让回答更自然 */
      if (primary.type === 'doc') {
        text = '根据展馆上传资料《' + primary.title + '》记载：\n' + primary.text;
      }

      /* 若第二条高相关且来自不同来源（例如既有文档又有史料），适度补充一句 */
      if (top[1] && top[1].score >= 28 && top[1].entry.id !== primary.id &&
          top[1].entry.text !== primary.text && primary.type !== 'qa') {
        text += '\n\n补充资料：' + top[1].entry.text;
      }

      return {
        text: text,
        source: source,
        badgeText: primary.badgeText,
        badgeType: primary.badgeType,
        audioKey: audioKey,
        retrieved: top.filter(function (item) { return item.score >= 12; }).map(function (item) { return item.entry; })
      };
    }
  };

  /* ========================================================================
     可选联网 AI 引擎（OpenAI 兼容接口 + 本地 RAG 上下文注入 + 失败无缝降级）
     ======================================================================== */
  function queryOnlineAi(userQuestion, localResult) {
    var cfg = state.aiConfig;
    var contextEntries = (localResult && localResult.retrieved && localResult.retrieved.length)
      ? localResult.retrieved
      : KnowledgeEngine.retrieveTop(userQuestion, 3)
          .filter(function (item) { return item.score >= 10; })
          .map(function (item) { return item.entry; });

    var contextBlock = contextEntries.length > 0
      ? contextEntries.map(function (e, i) {
          return '[' + (i + 1) + '] ' + e.title + '：' + e.text + '（' + e.source + '）';
        }).join('\n')
      : '（本地馆藏中未检索到直接匹配的条目）';

    var systemPrompt = cfg.strictGrounding
      ? '你是杭州临平区鸭兰村红色展馆的数字向导。请用温和、清晰、简明（100~180字）的中文回答游客提问。' +
        '你必须优先并严格依据下方提供的【本地馆藏资料】作答，绝不编造未见实据的党史人物对白、天气、追捕情节或虚构史实。' +
        '如果本地资料未覆盖该问题，请坦诚说明馆藏暂未收录，不胡乱猜测。\n\n【本地馆藏资料】\n' + contextBlock
      : '你是杭州临平区鸭兰村红色展馆的数字向导。请优先结合下方【本地馆藏资料】，也可适度结合公开权威党史与浙江地方文旅常识，' +
        '用温和、简明（100~200字）的中文回复游客，严谨客观，不编造虚构细节，并在文末简述参考依据。\n\n【本地馆藏资料】\n' + contextBlock;

    var controller = typeof AbortController !== 'undefined' ? new AbortController() : null;
    var timeoutId = setTimeout(function () {
      if (controller) controller.abort();
    }, 18000);

    var fetchOpts = {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': 'Bearer ' + cfg.apiKey
      },
      body: JSON.stringify({
        model: cfg.model,
        temperature: cfg.strictGrounding ? 0.2 : 0.5,
        messages: [
          { role: 'system', content: systemPrompt },
          { role: 'user', content: userQuestion }
        ]
      })
    };
    if (controller) {
      fetchOpts.signal = controller.signal;
    }

    return fetch(cfg.endpoint, fetchOpts)
      .then(function (resp) {
        clearTimeout(timeoutId);
        if (!resp.ok) {
          throw new Error('HTTP ' + resp.status);
        }
        return resp.json();
      })
      .then(function (json) {
        var reply =
          json &&
          json.choices &&
          json.choices[0] &&
          json.choices[0].message &&
          json.choices[0].message.content;
        if (!reply || !String(reply).trim()) {
          throw new Error('模型返回内容为空');
        }
        var refSources = contextEntries.length > 0
          ? '参考：' + contextEntries.map(function (e) { return e.title; }).slice(0, 2).join('、') + '（联网模型：' + cfg.model + '）'
          : '来源：联网 AI 辅助生成（' + cfg.model + ' · 仅供参考核实）';
        return {
          text: String(reply).trim(),
          source: refSources,
          badgeText: contextEntries.length > 0 ? '联网 AI · 融合馆藏' : '联网 AI 回答',
          badgeType: 'online',
          audioKey: localResult && localResult.audioKey ? localResult.audioKey : null
        };
      })
      .catch(function (err) {
        clearTimeout(timeoutId);
        throw err;
      });
  }

  /* ========================================================================
     游客端原生语音提问控制器（SpeechRecognition 中文语音转文字）
     ======================================================================== */
  var VoiceInputController = {
    recognition: null,
    listening: false,

    getCtor: function () {
      return global.SpeechRecognition || global.webkitSpeechRecognition || null;
    },

    isSupported: function () {
      return Boolean(this.getCtor());
    },

    updateUi: function (interimText) {
      var micBtn = document.getElementById('qaVoiceInputBtn');
      var statusEl = document.getElementById('qaVoiceStatus');
      var statusText = document.getElementById('qaVoiceStatusText');
      if (micBtn) {
        micBtn.classList.toggle('is-listening', this.listening);
        micBtn.setAttribute('aria-pressed', this.listening ? 'true' : 'false');
      }
      if (statusEl) {
        statusEl.hidden = !this.listening;
      }
      if (statusText && this.listening) {
        statusText.textContent = interimText
          ? '正在聆听：“' + interimText + '”'
          : '正在聆听，请直接说出你的问题…';
      }
    },

    stop: function () {
      this.listening = false;
      if (this.recognition) {
        try {
          this.recognition.onresult = null;
          this.recognition.onerror = null;
          this.recognition.onend = null;
          this.recognition.stop();
        } catch (e) {
          /* ignore */
        }
        this.recognition = null;
      }
      this.updateUi('');
    },

    toggle: function () {
      if (this.listening) {
        this.stop();
        return;
      }

      SpeechController.stop();

      var Ctor = this.getCtor();
      if (!Ctor) {
        showToast('当前浏览器暂不支持语音提问，请直接打字提问。');
        var input = document.getElementById('qaTextInput');
        if (input) input.focus();
        return;
      }

      var self = this;
      try {
        var rec = new Ctor();
        rec.lang = 'zh-CN';
        rec.interimResults = true;
        rec.continuous = false;
        rec.maxAlternatives = 1;

        var finalTranscript = '';

        rec.onstart = function () {
          self.listening = true;
          self.updateUi('');
        };

        rec.onresult = function (evt) {
          var interim = '';
          for (var i = evt.resultIndex; i < evt.results.length; i++) {
            var seg = evt.results[i][0] ? evt.results[i][0].transcript : '';
            if (evt.results[i].isFinal) {
              finalTranscript += seg;
            } else {
              interim += seg;
            }
          }
          var display = (finalTranscript + interim).trim();
          var inputEl = document.getElementById('qaTextInput');
          if (inputEl && display) {
            inputEl.value = display;
          }
          self.updateUi(display);
        };

        rec.onerror = function (evt) {
          var code = evt && evt.error;
          self.stop();
          if (code === 'not-allowed' || code === 'service-not-allowed') {
            showToast('未获得麦克风权限（或 file:// 安全限制），请直接输入文字提问。');
          } else if (code === 'no-speech') {
            showToast('未检测到语音输入，请重试或直接打字提问。');
          } else {
            showToast('语音识别未能启动，请直接打字提问。');
          }
          var inputEl = document.getElementById('qaTextInput');
          if (inputEl) inputEl.focus();
        };

        rec.onend = function () {
          var captured = finalTranscript.trim();
          self.listening = false;
          self.recognition = null;
          self.updateUi('');
          if (captured) {
            var inputEl = document.getElementById('qaTextInput');
            if (inputEl) inputEl.value = '';
            handleVisitorAsk(captured, { viaVoice: true });
          }
        };

        self.recognition = rec;
        self.listening = true;
        self.updateUi('');
        rec.start();
      } catch (err) {
        self.stop();
        showToast('语音提问受当前环境限制，请直接打字提问。');
      }
    }
  };

  /* ========================================================================
     游客自由提问处理流程（本地 RAG 秒答 + 可选联网 AI 增强）
     ======================================================================== */
  function handleVisitorAsk(rawQuestion, options) {
    var opts = options || {};
    var query = String(rawQuestion || '').trim();
    if (!query || state.qaBusy) return;

    SpeechController.stop();

    var userMsg = {
      id: 'msg-u-' + Date.now(),
      role: 'user',
      text: query,
      viaVoice: Boolean(opts.viaVoice)
    };
    state.chatMessages.push(userMsg);

    /* 若开启联网 AI，先展示轻盈思考态，再请求联网大模型（失败无缝回退本地 RAG） */
    if (isOnlineAiReady() && !opts.forceExactQa) {
      var pendingId = 'msg-g-' + Date.now() + '-p';
      state.qaBusy = true;
      state.chatMessages.push({
        id: pendingId,
        role: 'guide',
        loading: true,
        text: '正在检索本地馆藏并联网组织答复…'
      });
      renderChatThread();

      var localFallback = KnowledgeEngine.answerLocally(query);
      queryOnlineAi(query, localFallback)
        .then(function (onlineRes) {
          replacePendingGuideMessage(pendingId, onlineRes);
        })
        .catch(function () {
          showToast('联网接口暂不可用，已自动切换为本地馆藏知识库答复');
          replacePendingGuideMessage(pendingId, {
            text: localFallback.text,
            source: localFallback.source,
            badgeText: localFallback.badgeText + '（离线回退）',
            badgeType: localFallback.badgeType,
            audioKey: localFallback.audioKey
          });
        })
        .finally(function () {
          state.qaBusy = false;
          renderChatThread();
        });
      return;
    }

    /* 默认：纯离线本地 RAG 检索（或直接命中示例问题） */
    var localRes = opts.exactQaItem
      ? {
          text: opts.exactQaItem.answer,
          source: opts.exactQaItem.source,
          badgeText: '展馆审定问答库',
          badgeType: 'local',
          audioKey: MediaStore.has(getQaAudioKey(opts.exactQaItem.id)) ? getQaAudioKey(opts.exactQaItem.id) : null
        }
      : KnowledgeEngine.answerLocally(query);

    /* 若本地知识库未命中，自动沉淀进馆员后台“游客提问盲区池”供后续补录 */
    if (localRes && localRes.badgeType === 'bounded') {
      recordBlindSpot(query);
    }

    state.chatMessages.push({
      id: 'msg-g-' + Date.now() + '-' + Math.floor(Math.random() * 1000),
      role: 'guide',
      loading: false,
      text: localRes.text,
      source: localRes.source,
      badgeText: localRes.badgeText,
      badgeType: localRes.badgeType,
      audioKey: localRes.audioKey
    });

    renderChatThread();
  }

  function replacePendingGuideMessage(pendingId, result) {
    for (var i = 0; i < state.chatMessages.length; i++) {
      if (state.chatMessages[i].id === pendingId) {
        state.chatMessages[i] = {
          id: pendingId,
          role: 'guide',
          loading: false,
          text: result.text,
          source: result.source,
          badgeText: result.badgeText,
          badgeType: result.badgeType,
          audioKey: result.audioKey
        };
        break;
      }
    }
  }

  function renderChatThread() {
    var thread = document.getElementById('hallChatThread');
    var clearBtn = document.getElementById('clearChatBtn');
    if (clearBtn) {
      clearBtn.hidden = state.chatMessages.length === 0;
    }
    if (!thread) return;

    if (state.chatMessages.length === 0) {
      thread.innerHTML =
        '<div class="chat-msg-guide">' +
          '<div class="guide-avatar">' + SVG.guideAvatar('hall-guide-init') + '</div>' +
          '<div class="chat-guide-card">' +
            '<div class="chat-guide-head">' +
              '<span class="chat-guide-sender">' + escapeHtml(DATA.meta.guideName) + '</span>' +
              '<span class="chat-source-pill">' + (isOnlineAiReady() ? '本地馆藏 + 联网 AI' : '本地馆藏离线就绪') + '</span>' +
            '</div>' +
            '<p class="guide-bubble-placeholder">' + escapeHtml(DATA.hall.qaPlaceholder) + '</p>' +
          '</div>' +
        '</div>';
      return;
    }

    thread.innerHTML = state.chatMessages.map(function (msg, idx) {
      if (msg.role === 'user') {
        return (
          '<div class="chat-msg-user">' +
            (msg.viaVoice ? '<span class="chat-msg-user-tag">语音</span>' : '') +
            escapeHtml(msg.text) +
          '</div>'
        );
      }

      if (msg.loading) {
        return (
          '<div class="chat-msg-guide">' +
            '<div class="guide-avatar">' + SVG.guideAvatar('hall-guide-' + idx) + '</div>' +
            '<div class="chat-guide-card">' +
              '<div class="chat-guide-thinking">' +
                '<span>' + escapeHtml(msg.text) + '</span>' +
                '<span class="thinking-dots" aria-hidden="true"><span></span><span></span><span></span></span>' +
              '</div>' +
            '</div>' +
          '</div>'
        );
      }

      var hasHuman = Boolean(msg.audioKey && MediaStore.has(msg.audioKey));
      var audioItem = hasHuman ? MediaStore.get(msg.audioKey) : null;
      var speechKey = 'chat-reply-' + msg.id;
      var btnLabel = hasHuman ? '听真人回答' : '听回答';
      var pillClass =
        msg.badgeType === 'doc' ? ' is-doc' :
        msg.badgeType === 'online' ? ' is-online' :
        msg.badgeType === 'bounded' ? ' is-bounded' : '';

      var voicePillHtml = hasHuman
        ? '<span class="voice-origin-pill is-human">真人原声' +
            (audioItem && audioItem.duration ? ' · ' + formatDuration(audioItem.duration) : '') +
          '</span>'
        : '';

      return (
        '<div class="chat-msg-guide">' +
          '<div class="guide-avatar">' + SVG.guideAvatar('hall-guide-' + idx) + '</div>' +
          '<div class="chat-guide-card">' +
            '<div class="chat-guide-head">' +
              '<span class="chat-guide-sender">' + escapeHtml(DATA.meta.guideName) + '</span>' +
              '<span class="chat-source-pill' + pillClass + '">' + escapeHtml(msg.badgeText || '本地馆藏知识库') + '</span>' +
            '</div>' +
            '<p class="chat-guide-body">' + escapeHtml(msg.text) + '</p>' +
            '<div class="action-row">' +
              buildSpeechButtonHtml(speechKey, btnLabel, '播放该条答复', { isHuman: hasHuman }) +
              voicePillHtml +
            '</div>' +
            (msg.source
              ? '<p class="source-note">' +
                  '<span class="source-note-icon" aria-hidden="true">' + SVG.icon('source') + '</span>' +
                  '<span>' + escapeHtml(msg.source) + '</span>' +
                '</p>'
              : '') +
          '</div>' +
        '</div>'
      );
    }).join('');

    /* 绑定每条回复的播放按钮 */
    state.chatMessages.forEach(function (msg) {
      if (msg.role !== 'guide' || msg.loading) return;
      var speechKey = 'chat-reply-' + msg.id;
      var btn = thread.querySelector('[data-speech-id="' + speechKey + '"]');
      if (btn) {
        btn.addEventListener('click', function () {
          SpeechController.toggle(speechKey, msg.text, btn, msg.audioKey);
        });
      }
    });

    SpeechController.updateButtonStates();
    thread.scrollTop = thread.scrollHeight;

    /* 窄屏单栏模式下有新对话时滚至问答卡片视野内；宽屏双栏原本同屏可见，不额外跳滚 */
    if (state.chatMessages.length > 0 && global.innerWidth < 900) {
      var qaCard = thread.closest('.card');
      var mainEl = document.getElementById('appMain');
      if (qaCard && mainEl) {
        mainEl.scrollTop = Math.max(0, qaCard.offsetTop - 12);
      }
    }
  }

  function getActiveHallChapter(h) {
    var chapters = DATA.hall.chapters || [];
    var ch = chapters.find(function (item) { return item.id === state.hallChapterId; }) || chapters[1] || chapters[0];
    if (!ch) {
      return {
        id: 'c-1928',
        eyebrow: h.eyebrow,
        eraLabel: DATA.hall.eraLabel,
        readTime: h.readTime,
        title: h.title,
        artType: 'island',
        keyFacts: DATA.hall.keyFacts || [],
        story: h.story,
        audienceTexts: { general: h.story, youth: h.story, party: h.story },
        source: h.storySource,
        isPrimary1928: true
      };
    }
    var isPrimary = ch.id === 'c-1928';
    return {
      id: ch.id,
      eyebrow: isPrimary ? h.eyebrow : ch.eyebrow,
      eraLabel: ch.eraLabel,
      readTime: isPrimary ? h.readTime : ch.readTime,
      title: isPrimary ? h.title : ch.title,
      artType: ch.artType,
      keyFacts: ch.keyFacts || [],
      story: isPrimary ? h.story : ch.story,
      audienceTexts: {
        general: isPrimary ? h.story : ch.audienceTexts.general,
        youth: ch.audienceTexts.youth,
        party: ch.audienceTexts.party
      },
      source: isPrimary ? h.storySource : ch.source,
      isPrimary1928: isPrimary
    };
  }

  /* ========================================================================
     渲染页面 1：展馆扫码听故事（hall）—— 三段史料 + 分人群讲解 + 15 秒暗号核验 + 自由问答
     ======================================================================== */
  function renderHallScene() {
    var container = document.getElementById('scene-hall');
    if (!container) return;

    var h = state.hallContent || getDefaultHallContent();
    var activeChapter = getActiveHallChapter(h);
    var activeMode = state.hallAudienceMode || 'general';
    var activeStoryText = (activeChapter.audienceTexts && activeChapter.audienceTexts[activeMode]) || activeChapter.story;

    var useHumanStoryAudio = activeChapter.isPrimary1928 && activeMode === 'general' && MediaStore.has(getStoryAudioKey());
    var storyAudioItem = useHumanStoryAudio ? MediaStore.get(getStoryAudioKey()) : null;
    var storyBtnLabel = useHumanStoryAudio ? '听真人讲解' : '听讲解';
    var activeAudienceObj = (DATA.hall.audienceModes || []).find(function (m) { return m.id === activeMode; });
    var storyVoicePill = useHumanStoryAudio
      ? '<span class="voice-origin-pill is-human">真人原声' +
          (storyAudioItem && storyAudioItem.duration ? ' · ' + formatDuration(storyAudioItem.duration) : '') +
        '</span>'
      : '<span class="voice-origin-pill is-fallback">' +
          escapeHtml(activeAudienceObj ? activeAudienceObj.label + '视角' : '可由馆员上传真人原声') +
        '</span>';

    var coverMedia = MediaStore.get('hall-cover-image');
    var visualStripHtml = '';
    if (activeChapter.isPrimary1928 && coverMedia && coverMedia.url) {
      visualStripHtml = '<img class="hall-uploaded-photo" src="' + coverMedia.url + '" alt="' + escapeHtml(activeChapter.title) + ' 展陈配图">';
    } else if (activeChapter.artType === 'branch') {
      visualStripHtml = SVG.hallBranchStrip();
    } else if (activeChapter.artType === 'resistance') {
      visualStripHtml = SVG.hallResistanceStrip();
    } else {
      visualStripHtml = SVG.hallIslandStrip();
    }

    var chapterTabsHtml = (DATA.hall.chapters || []).length > 0
      ? '<div class="hall-chapter-tabs" role="tablist" aria-label="鸭兰村三段红色史料切换">' +
          DATA.hall.chapters.map(function (ch) {
            var selected = ch.id === activeChapter.id;
            return (
              '<button type="button" class="hall-chapter-btn' + (selected ? ' is-active' : '') + '" ' +
                'role="tab" aria-selected="' + (selected ? 'true' : 'false') + '" data-hall-chapter="' + escapeHtml(ch.id) + '">' +
                escapeHtml(ch.tabLabel) +
              '</button>'
            );
          }).join('') +
        '</div>'
      : '';

    var audienceBarHtml = (DATA.hall.audienceModes || []).length > 0
      ? '<div class="hall-audience-bar" role="group" aria-label="切换讲解受众口吻">' +
          '<span class="hall-audience-label">讲解口吻</span>' +
          '<div class="hall-audience-pills">' +
            DATA.hall.audienceModes.map(function (m) {
              var active = m.id === activeMode;
              return (
                '<button type="button" class="audience-pill' + (active ? ' is-active' : '') + '" ' +
                  'aria-pressed="' + (active ? 'true' : 'false') + '" data-audience-mode="' + escapeHtml(m.id) + '">' +
                  escapeHtml(m.label) +
                '</button>'
              );
            }).join('') +
          '</div>' +
        '</div>'
      : '';

    /* 馆藏参考资料折叠展示（上传后同步供 AI 检索） */
    var archivesHtml = '';
    if (h.archives && h.archives.length > 0) {
      var archiveItemsHtml = h.archives.map(function (a) {
        return (
          '<div class="hall-archive-item">' +
            '<div class="hall-archive-head">' +
              '<span>' + escapeHtml(a.name) + '</span>' +
              '<span class="hall-archive-meta">' + escapeHtml(a.uploadedAt || '') + (a.sizeText ? ' · ' + escapeHtml(a.sizeText) : '') + '</span>' +
            '</div>' +
            (a.excerpt ? '<p class="hall-archive-excerpt">' + escapeHtml(a.excerpt) + '</p>' : '') +
          '</div>'
        );
      }).join('');
      archivesHtml =
        '<details class="hall-archives-details">' +
          '<summary>' +
            '<span>馆藏补充参考资料（' + h.archives.length + ' 份 · 已接入 AI 问答）</span>' +
            '<span aria-hidden="true">' + SVG.icon('chevron') + '</span>' +
          '</summary>' +
          '<div class="hall-archives-list">' + archiveItemsHtml + '</div>' +
        '</details>';
    }

    /* 快捷示例问题胶囊（由原先固定问题升级为示例参考，点一下即可自动发问） */
    var exampleChipsHtml = h.questions.length > 0
      ? h.questions
          .map(function (q, idx) {
            return (
              '<button type="button" class="qa-chip-btn" data-example-qa-id="' + escapeHtml(q.id) + '">' +
                '<span class="qa-chip-tag">' + padIndex(idx) + '</span>' +
                '<span>' + escapeHtml(q.question) + '</span>' +
              '</button>'
            );
          })
          .join('')
      : '';

    var onlineReady = isOnlineAiReady();
    var engineBadgeHtml = onlineReady
      ? '<span class="qa-engine-badge is-online">' + SVG.icon('globe') + '<span>馆藏 + 联网 AI</span></span>'
      : '<span class="qa-engine-badge is-local">' + SVG.icon('database') + '<span>本地馆藏检索</span></span>';

    var keyFactsHtml = (activeChapter.keyFacts || []).length > 0
      ? '<div class="hall-facts-strip" aria-label="核心史实要点">' +
          activeChapter.keyFacts.map(function (fact) {
            return '<span class="hall-fact-pill">' + escapeHtml(fact) + '</span>';
          }).join('') +
        '</div>'
      : '';

    var kbCount =
      (h.questions || []).length +
      (h.archives || []).filter(function (a) { return Boolean(a.fullText || a.excerpt); }).length +
      (DATA.hall.knowledgeBase || []).length + 1;

    var blindCount = (state.blindSpots || []).length;
    var curatorBtnLabel = blindCount > 0
      ? DATA.hall.curator.entryLabel + ' (' + blindCount + ')'
      : DATA.hall.curator.entryLabel;

    /* 15 秒“1928 接头暗号”微互动卡 */
    var sq = DATA.hall.signalQuiz;
    var signalCardHtml = '';
    if (sq) {
      var tokenHtml = sq.tokenOptions.map(function (opt) {
        var sel = state.signalChoiceToken === opt.id;
        var okClass = state.signalResult === 'success' && opt.correct ? ' is-correct' : (sel ? ' is-selected' : '');
        return (
          '<button type="button" class="signal-opt-btn' + okClass + '" data-signal-token="' + escapeHtml(opt.id) + '" aria-pressed="' + (sel ? 'true' : 'false') + '">' +
            escapeHtml(opt.label) +
          '</button>'
        );
      }).join('');
      var actionHtml = sq.actionOptions.map(function (opt) {
        var sel = state.signalChoiceAction === opt.id;
        var okClass = state.signalResult === 'success' && opt.correct ? ' is-correct' : (sel ? ' is-selected' : '');
        return (
          '<button type="button" class="signal-opt-btn' + okClass + '" data-signal-action="' + escapeHtml(opt.id) + '" aria-pressed="' + (sel ? 'true' : 'false') + '">' +
            escapeHtml(opt.label) +
          '</button>'
        );
      }).join('');
      var fbHtml = state.signalResult === 'success'
        ? '<div class="signal-feedback is-success" role="status">' + escapeHtml(sq.successMsg) + '</div>'
        : state.signalResult === 'retry'
          ? '<div class="signal-feedback is-retry" role="status">' + escapeHtml(sq.retryMsg) + '</div>'
          : '';
      signalCardHtml =
        '<section class="hall-signal-card" aria-labelledby="hallSignalTitle">' +
          '<div class="hall-signal-head">' +
            '<h3 class="hall-signal-title" id="hallSignalTitle">' + escapeHtml(sq.title) + '</h3>' +
            '<span class="stamp-status-pill' + (state.stamps.hall ? ' is-earned' : '') + '" id="hallStampPill">' +
              (state.stamps.hall ? '已点亮「薪火章」' : '完成点亮「薪火章」') +
            '</span>' +
          '</div>' +
          '<p class="hall-signal-sub">' + escapeHtml(sq.subtitle) + '</p>' +
          '<div class="signal-groups">' +
            '<div>' +
              '<div class="signal-group-label">' + escapeHtml(sq.tokenLabel) + '</div>' +
              '<div class="signal-options" role="group" aria-label="选择手持信物">' + tokenHtml + '</div>' +
            '</div>' +
            '<div>' +
              '<div class="signal-group-label">' + escapeHtml(sq.actionLabel) + '</div>' +
              '<div class="signal-options" role="group" aria-label="选择辨认动作">' + actionHtml + '</div>' +
            '</div>' +
          '</div>' +
          '<div class="signal-actions-row">' +
            '<button type="button" class="signal-verify-btn" id="verifySignalBtn">' +
              SVG.icon('check') +
              '<span>' + (state.signalResult === 'success' ? '已核验通过' : '核验两重暗号') + '</span>' +
            '</button>' +
            '<span class="source-note" style="margin-top:0;border-top:none;padding-top:0;">' +
              '<span class="source-note-icon" aria-hidden="true">' + SVG.icon('source') + '</span>' +
              '<span>' + escapeHtml(sq.source) + '</span>' +
            '</span>' +
          '</div>' +
          fbHtml +
        '</section>';
    }

    container.innerHTML =
      '<div class="hall-workspace">' +
      /* 核心故事卡片：0 秒直入主题 + 三段历史切换 + 分人群讲解口吻 + 馆员维护入口 */
      '<article class="card card-hero hall-story-card" aria-labelledby="hallStoryTitle">' +
        '<div class="eyebrow-row">' +
          '<span class="eyebrow-tag">' + escapeHtml(activeChapter.eyebrow) + '</span>' +
          '<div class="hall-eyebrow-meta-group">' +
            '<span class="eyebrow-meta">' + escapeHtml(activeChapter.readTime) + '</span>' +
            '<button type="button" class="curator-entry-btn" id="openCuratorBtn" aria-label="打开博物馆内容维护工作台">' +
              SVG.icon('edit') +
              '<span>' + escapeHtml(curatorBtnLabel) + '</span>' +
            '</button>' +
          '</div>' +
        '</div>' +
        chapterTabsHtml +
        '<h2 class="serif-title" id="hallStoryTitle">' + escapeHtml(activeChapter.title) + '</h2>' +
        (activeChapter.eraLabel ? '<p class="hall-era-line">' + escapeHtml(activeChapter.eraLabel) + '</p>' : '') +
        '<div class="hall-illustration-strip">' +
          visualStripHtml +
          '<span class="hall-scene-caption">' +
            (activeChapter.isPrimary1928 && coverMedia && coverMedia.url
              ? '馆员上传实景展陈图'
              : '史料场景轻复原 · 依据公开记载') +
          '</span>' +
          '<div class="strip-voice-bars" aria-hidden="true"><span></span><span></span><span></span><span></span><span></span></div>' +
        '</div>' +
        keyFactsHtml +
        audienceBarHtml +
        '<div class="story-excerpt-box">' +
          '<p class="story-body">' + escapeHtml(activeStoryText) + '</p>' +
        '</div>' +
        '<div class="action-row">' +
          buildSpeechButtonHtml('hall-story', storyBtnLabel, '播放展馆核心故事讲解', { isHuman: useHumanStoryAudio }) +
          storyVoicePill +
        '</div>' +
        '<p class="source-note">' +
          '<span class="source-note-icon" aria-hidden="true">' + SVG.icon('source') + '</span>' +
          '<span>' + escapeHtml(activeChapter.source) + '</span>' +
        '</p>' +
        archivesHtml +
      '</article>' +

      /* 自由语音 / 文字问答卡片（立绘级数字向导对谈台 + 快捷示例 + 对话流 + 双输入栏） */
      '<section class="card hall-qa-card" aria-labelledby="hallQaTitle">' +
        '<div class="guide-stage-banner">' +
          '<div class="guide-stage-avatar-wrap">' +
            '<div class="guide-avatar guide-stage-avatar">' + SVG.guideAvatar('hall-stage-guide') + '</div>' +
            '<span class="guide-online-dot" aria-hidden="true"></span>' +
          '</div>' +
          '<div class="guide-stage-info">' +
            '<div class="guide-stage-title-row">' +
              '<h3 class="guide-stage-title" id="hallQaTitle">' + escapeHtml(DATA.hall.qaTitle) + '</h3>' +
              engineBadgeHtml +
            '</div>' +
            '<p class="guide-stage-meta">已载入 <strong>' + kbCount + '</strong> 组鸭兰馆藏资料 · 支持语音与文字自由发问</p>' +
          '</div>' +
        '</div>' +

        (exampleChipsHtml
          ? '<div class="qa-examples-block">' +
              '<div class="qa-examples-label">' +
                '<span>示例问题（点选快速提问，也可在下方自由发问）</span>' +
                '<button type="button" class="qa-clear-btn" id="clearChatBtn" hidden>清空对话</button>' +
              '</div>' +
              '<div class="qa-chips" role="group" aria-label="推荐示例问题">' + exampleChipsHtml + '</div>' +
            '</div>'
          : '') +

        '<div class="chat-thread" id="hallChatThread" aria-live="polite"></div>' +

        '<form class="qa-composer" id="qaAskForm">' +
          '<button type="button" class="qa-voice-btn" id="qaVoiceInputBtn" aria-pressed="false" aria-label="点击开始中文语音提问" title="语音提问">' +
            SVG.icon('mic') +
          '</button>' +
          '<input type="text" class="qa-text-input" id="qaTextInput" autocomplete="off" placeholder="' + escapeHtml(DATA.hall.qaInputPlaceholder) + '" aria-label="输入你想提问的问题">' +
          '<button type="submit" class="qa-send-btn" id="qaSendBtn" aria-label="发送提问">' +
            SVG.icon('send') +
            '<span>提问</span>' +
          '</button>' +
        '</form>' +
        '<div class="qa-voice-status" id="qaVoiceStatus" hidden>' +
          '<span id="qaVoiceStatusText">正在聆听，请直接说出你的问题…</span>' +
          '<button type="button" class="c-btn is-sm is-danger" id="qaVoiceStopBtn">停止</button>' +
        '</div>' +
      '</section>' +
      '</div>' +

      /* 15 秒接头暗号情景核验卡 */
      signalCardHtml +

      /* 底部史料核实红线提示 */
      '<p class="redline-note">' +
        (onlineReady
          ? '资料核实说明：当前已开启“本地馆藏 + 联网 AI”，优先依据展馆资料作答；未见实据的党史细节均不编造。'
          : escapeHtml(h.redlineNote)) +
      '</p>';

    /* 渲染当前对话流 */
    renderChatThread();

    /* 绑定“馆员维护”入口 */
    var openBtn = document.getElementById('openCuratorBtn');
    if (openBtn) {
      openBtn.addEventListener('click', function () {
        openCuratorDrawer(state.blindSpots.length > 0 ? 'qa' : 'story');
      });
    }

    /* 绑定三段历史切换 */
    container.querySelectorAll('[data-hall-chapter]').forEach(function (tabBtn) {
      tabBtn.addEventListener('click', function () {
        var cid = tabBtn.getAttribute('data-hall-chapter');
        if (cid && cid !== state.hallChapterId) {
          SpeechController.stop();
          state.hallChapterId = cid;
          renderHallScene();
        }
      });
    });

    /* 绑定分人群讲解口吻切换 */
    container.querySelectorAll('[data-audience-mode]').forEach(function (modeBtn) {
      modeBtn.addEventListener('click', function () {
        var mid = modeBtn.getAttribute('data-audience-mode');
        if (mid && mid !== state.hallAudienceMode) {
          SpeechController.stop();
          state.hallAudienceMode = mid;
          renderHallScene();
        }
      });
    });

    /* 绑定展馆主讲解播放（点按听讲同步点亮薪火章） */
    var storyBtn = container.querySelector('[data-speech-id="hall-story"]');
    if (storyBtn) {
      storyBtn.addEventListener('click', function () {
        var speechText = activeChapter.title.replace(/[《》]/g, '') + '。' + activeStoryText;
        SpeechController.toggle('hall-story', speechText, storyBtn, useHumanStoryAudio ? getStoryAudioKey() : null);
        earnStamp('hall');
      });
    }

    /* 绑定 15 秒接头暗号选项与核验 */
    container.querySelectorAll('[data-signal-token]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        state.signalChoiceToken = btn.getAttribute('data-signal-token');
        if (state.signalResult === 'retry') state.signalResult = null;
        renderHallScene();
      });
    });
    container.querySelectorAll('[data-signal-action]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        state.signalChoiceAction = btn.getAttribute('data-signal-action');
        if (state.signalResult === 'retry') state.signalResult = null;
        renderHallScene();
      });
    });
    var verifyBtn = document.getElementById('verifySignalBtn');
    if (verifyBtn && sq) {
      verifyBtn.addEventListener('click', function () {
        if (!state.signalChoiceToken || !state.signalChoiceAction) {
          showToast('请先分别选择第一重信物和第二重动作');
          return;
        }
        var okToken = sq.tokenOptions.some(function (o) { return o.id === state.signalChoiceToken && o.correct; });
        var okAction = sq.actionOptions.some(function (o) { return o.id === state.signalChoiceAction && o.correct; });
        if (okToken && okAction) {
          state.signalResult = 'success';
          earnStamp('hall');
          renderHallScene();
        } else {
          state.signalResult = 'retry';
          renderHallScene();
        }
      });
    }

    /* 绑定快捷示例胶囊点击 */
    container.querySelectorAll('[data-example-qa-id]').forEach(function (chipBtn) {
      chipBtn.addEventListener('click', function () {
        var qId = chipBtn.getAttribute('data-example-qa-id');
        var target = (h.questions || []).find(function (item) { return item.id === qId; });
        if (target) {
          handleVisitorAsk(target.question, { exactQaItem: target, forceExactQa: true });
        }
      });
    });

    /* 绑定清空对话 */
    var clearBtn = document.getElementById('clearChatBtn');
    if (clearBtn) {
      clearBtn.addEventListener('click', function () {
        SpeechController.stop();
        state.chatMessages = [];
        renderChatThread();
      });
    }

    /* 绑定文字提交提问 */
    var askForm = document.getElementById('qaAskForm');
    if (askForm) {
      askForm.addEventListener('submit', function (evt) {
        evt.preventDefault();
        var inputEl = document.getElementById('qaTextInput');
        if (!inputEl) return;
        var val = inputEl.value.trim();
        if (!val) {
          showToast('请先输入问题，或点击左侧麦克风语音提问');
          inputEl.focus();
          return;
        }
        inputEl.value = '';
        handleVisitorAsk(val, { viaVoice: false });
        /* 更新馆员维护角标计数 */
        var ob = document.getElementById('openCuratorBtn');
        if (ob) {
          var bc = (state.blindSpots || []).length;
          var span = ob.querySelector('span');
          if (span) span.textContent = bc > 0 ? DATA.hall.curator.entryLabel + ' (' + bc + ')' : DATA.hall.curator.entryLabel;
        }
      });
    }

    /* 绑定语音提问按钮 */
    var voiceBtn = document.getElementById('qaVoiceInputBtn');
    if (voiceBtn) {
      voiceBtn.addEventListener('click', function () {
        VoiceInputController.toggle();
      });
    }
    var voiceStopBtn = document.getElementById('qaVoiceStopBtn');
    if (voiceStopBtn) {
      voiceStopBtn.addEventListener('click', function () {
        VoiceInputController.stop();
      });
    }

    SpeechController.updateButtonStates();
  }

  /* ========================================================================
     博物馆工作人员内容维护工作台（资料上传 + 自定义问答 + 真人原声录音/上传）
     ======================================================================== */
  function openCuratorDrawer(tab) {
    VoiceInputController.stop();
    SpeechController.stop();
    state.lastFocusedBeforeCurator = document.activeElement;
    state.curatorOpen = true;
    if (tab) state.curatorTab = tab;
    state.editingQaId = null;
    renderCuratorDrawer();
    /* WCAG Modal Dialog Focus：打开弹窗后将键盘焦点移入弹窗首位可交互控件 */
    var closeBtn = document.getElementById('closeCuratorBtn');
    if (closeBtn) {
      closeBtn.focus();
    }
  }

  function closeCuratorDrawer() {
    RecorderController.abort();
    SpeechController.stop();
    state.curatorOpen = false;
    state.editingQaId = null;
    var drawer = document.getElementById('curatorDrawer');
    if (drawer) {
      drawer.hidden = true;
      drawer.innerHTML = '';
    }
    renderHallScene();
    /* WCAG Modal Dialog Focus：关闭弹窗后将焦点还原到触发按钮 */
    var restoreTarget = document.getElementById('openCuratorBtn') || state.lastFocusedBeforeCurator;
    state.lastFocusedBeforeCurator = null;
    if (restoreTarget && typeof restoreTarget.focus === 'function') {
      try { restoreTarget.focus(); } catch (e) { /* ignore */ }
    }
  }

  function buildAudioSlotHtml(audioKey, titleHint) {
    var media = MediaStore.get(audioKey);
    var isRecording = RecorderController.activeKey === audioKey;
    var previewId = 'preview-' + audioKey;
    var isPlaying = state.activeSpeechId === previewId;
    var inputId = 'file-audio-' + audioKey.replace(/[^a-zA-Z0-9_-]/g, '');

    var statusHtml = media
      ? '<div class="audio-slot-status">' +
          '<span class="audio-slot-name">' + escapeHtml(media.name) + '</span>' +
          '<span class="voice-origin-pill is-human">已绑定真人原声' +
            (media.duration ? ' · ' + formatDuration(media.duration) : '') +
          '</span>' +
        '</div>'
      : '<div class="audio-slot-status">' +
          '<span class="audio-slot-name">尚未绑定真人讲解音频</span>' +
          '<span class="voice-origin-pill is-fallback">待上传 / 录制</span>' +
        '</div>' +
        '<p class="audio-slot-sub">支持上传 MP3 / WAV / M4A / OGG，或点击现场录制由讲解员直接配音。</p>';

    var recordBtnHtml = isRecording
      ? '<button type="button" class="c-btn is-sm is-recording" data-record-key="' + escapeHtml(audioKey) + '" data-record-label="' + escapeHtml(titleHint) + '">' +
          '<span class="record-dot" aria-hidden="true"></span>' +
          '<span>停止并保存</span>' +
          '<span data-record-timer="' + escapeHtml(audioKey) + '">00:00</span>' +
        '</button>'
      : '<button type="button" class="c-btn is-sm is-teal" data-record-key="' + escapeHtml(audioKey) + '" data-record-label="' + escapeHtml(titleHint) + '">' +
          SVG.icon('mic') +
          '<span>现场录制</span>' +
        '</button>';

    var previewAndRemoveHtml = media
      ? '<button type="button" class="c-btn is-sm' + (isPlaying ? ' is-primary' : '') + '" data-preview-speech-id="' + escapeHtml(previewId) + '" data-preview-audio-key="' + escapeHtml(audioKey) + '">' +
          (isPlaying ? SVG.icon('stop') + '<span>停止试听</span>' : SVG.icon('play') + '<span>试听</span>') +
        '</button>' +
        '<button type="button" class="c-btn is-sm is-danger" data-remove-audio-key="' + escapeHtml(audioKey) + '">' +
          SVG.icon('trash') +
          '<span>移除录音</span>' +
        '</button>'
      : '';

    return (
      '<div class="audio-slot-box">' +
        statusHtml +
        '<div class="curator-btn-row">' +
          '<label class="c-btn is-sm" for="' + inputId + '">' +
            SVG.icon('upload') +
            '<span>' + (media ? '替换音频' : '上传真人音频') + '</span>' +
          '</label>' +
          '<input type="file" id="' + inputId + '" class="sr-file-input" accept="audio/*" data-upload-audio-key="' + escapeHtml(audioKey) + '">' +
          recordBtnHtml +
          previewAndRemoveHtml +
        '</div>' +
      '</div>'
    );
  }

  function renderCuratorDrawer() {
    var drawer = document.getElementById('curatorDrawer');
    if (!drawer) return;

    if (!state.curatorOpen) {
      drawer.hidden = true;
      return;
    }

    var h = state.hallContent || getDefaultHallContent();
    var cMeta = DATA.hall.curator;

    var tabContentHtml = state.curatorTab === 'story'
      ? buildCuratorStoryTabHtml(h)
      : buildCuratorQaTabHtml(h);

    drawer.hidden = false;
    drawer.innerHTML =
      '<div class="curator-panel">' +
        '<div class="curator-header">' +
          '<div class="curator-header-row">' +
            '<button type="button" class="curator-back-btn" id="closeCuratorBtn">' +
              SVG.icon('back') +
              '<span>' + escapeHtml(cMeta.backLabel) + '</span>' +
            '</button>' +
            '<div class="curator-title-group">' +
              '<h2 class="curator-title" id="curatorDrawerTitle">' + escapeHtml(cMeta.drawerTitle) + '</h2>' +
              '<p class="curator-subtitle">' + escapeHtml(cMeta.drawerSubtitle) + '</p>' +
            '</div>' +
          '</div>' +
          '<div class="curator-tabs" role="tablist" aria-label="馆员维护分区">' +
            '<button type="button" class="curator-tab-btn' + (state.curatorTab === 'story' ? ' is-active' : '') + '" data-curator-tab="story" role="tab" aria-selected="' + (state.curatorTab === 'story' ? 'true' : 'false') + '">' +
              escapeHtml(cMeta.tabStory) +
            '</button>' +
            '<button type="button" class="curator-tab-btn' + (state.curatorTab === 'qa' ? ' is-active' : '') + '" data-curator-tab="qa" role="tab" aria-selected="' + (state.curatorTab === 'qa' ? 'true' : 'false') + '">' +
              escapeHtml(cMeta.tabQa) + '（' + h.questions.length + '）' +
            '</button>' +
          '</div>' +
        '</div>' +
        '<div class="curator-body" id="curatorBody">' +
          tabContentHtml +
        '</div>' +
      '</div>';

    bindCuratorEvents(drawer);
  }

  function buildCuratorStoryTabHtml(h) {
    var coverMedia = MediaStore.get('hall-cover-image');
    var coverPreviewHtml = coverMedia && coverMedia.url
      ? '<img src="' + coverMedia.url + '" alt="当前展陈配图预览">'
      : SVG.hallIslandStrip();

    var archiveRowsHtml = h.archives.length > 0
      ? '<div class="curator-qa-list" style="margin-top:10px;">' +
          h.archives.map(function (a, idx) {
            return (
              '<div class="curator-archive-row">' +
                '<div class="curator-archive-info">' +
                  '<div class="audio-slot-name">' + escapeHtml(a.name) + '</div>' +
                  '<div class="audio-slot-sub">' + escapeHtml(a.uploadedAt || '') + (a.sizeText ? ' · ' + escapeHtml(a.sizeText) : '') + '</div>' +
                  (a.excerpt ? '<div class="hall-archive-excerpt">' + escapeHtml(a.excerpt) + '</div>' : '') +
                '</div>' +
                '<button type="button" class="c-btn is-sm is-danger" data-remove-archive-idx="' + idx + '" aria-label="删除该参考资料">' +
                  SVG.icon('trash') +
                '</button>' +
              '</div>'
            );
          }).join('') +
        '</div>'
      : '<p class="curator-helper" style="margin-top:8px;">尚未上传补充资料档案；上传后将在游客端展馆卡片下方折叠展示。</p>';

    return (
      '<div class="curator-story-grid">' +
      '<div class="curator-col">' +
      /* 1. 展馆核心故事编辑与文稿导入 */
      '<section class="curator-card">' +
        '<div class="curator-card-head">' +
          '<h3 class="curator-card-title">展馆核心故事</h3>' +
          '<label class="c-btn is-sm" for="uploadStoryDocInput">' +
            SVG.icon('upload') +
            '<span>导入文稿 .txt/.md</span>' +
          '</label>' +
          '<input type="file" id="uploadStoryDocInput" class="sr-file-input" accept=".txt,.md,text/plain,text/markdown">' +
        '</div>' +
        '<div class="form-field">' +
          '<label class="form-label" for="curatorStoryTitle">故事标题</label>' +
          '<input type="text" id="curatorStoryTitle" class="form-input" value="' + escapeHtml(h.title) + '">' +
        '</div>' +
        '<div class="form-field">' +
          '<label class="form-label" for="curatorStoryReadTime">阅读时长提示</label>' +
          '<input type="text" id="curatorStoryReadTime" class="form-input" value="' + escapeHtml(h.readTime) + '">' +
        '</div>' +
        '<div class="form-field">' +
          '<label class="form-label" for="curatorStoryBody">核心故事正文（建议 30 秒可读完）</label>' +
          '<textarea id="curatorStoryBody" class="form-textarea" rows="5">' + escapeHtml(h.story) + '</textarea>' +
        '</div>' +
        '<div class="form-field">' +
          '<label class="form-label" for="curatorStorySource">史料出处标注</label>' +
          '<input type="text" id="curatorStorySource" class="form-input" value="' + escapeHtml(h.storySource) + '">' +
        '</div>' +
        '<div class="curator-btn-row">' +
          '<button type="button" class="c-btn is-primary" id="saveStoryFormBtn">保存故事内容</button>' +
        '</div>' +
      '</section>' +

      /* 5. 数据备份与一键还原 */
      '<section class="curator-card">' +
        '<div class="curator-card-head">' +
          '<h3 class="curator-card-title">资料包备份与恢复</h3>' +
        '</div>' +
        '<p class="curator-helper">可将当前展馆故事与问答库导出为 JSON 文件备份，或一键恢复初始公开党史资料。</p>' +
        '<div class="curator-btn-row">' +
          '<button type="button" class="c-btn is-sm" id="exportHallJsonBtn">' +
            SVG.icon('download') +
            '<span>导出资料包 .json</span>' +
          '</button>' +
          '<label class="c-btn is-sm" for="importHallJsonInput">' +
            SVG.icon('upload') +
            '<span>导入资料包</span>' +
          '</label>' +
          '<input type="file" id="importHallJsonInput" class="sr-file-input" accept=".json,application/json">' +
          '<button type="button" class="c-btn is-sm is-danger" id="resetAllHallBtn">' +
            SVG.icon('reset') +
            '<span>恢复默认史料</span>' +
          '</button>' +
        '</div>' +
      '</section>' +
      '</div>' +

      '<div class="curator-col">' +
      /* 2. 主故事真人讲解音频（方案 A 核心） */
      '<section class="curator-card">' +
        '<div class="curator-card-head">' +
          '<h3 class="curator-card-title">主故事真人讲解配音</h3>' +
        '</div>' +
        '<p class="curator-helper" style="margin-bottom:10px;">' + escapeHtml(DATA.hall.curator.humanVoiceHint) + '</p>' +
        buildAudioSlotHtml(getStoryAudioKey(), '主故事真人讲解') +
      '</section>' +

      /* 3. 展陈配图上传 */
      '<section class="curator-card">' +
        '<div class="curator-card-head">' +
          '<h3 class="curator-card-title">展陈配图</h3>' +
          '<span class="curator-helper">' + (coverMedia ? '已使用馆员上传图片' : '默认水墨插画') + '</span>' +
        '</div>' +
        '<div class="curator-photo-preview">' + coverPreviewHtml + '</div>' +
        '<div class="curator-btn-row">' +
          '<label class="c-btn is-sm is-teal" for="uploadCoverPhotoInput">' +
            SVG.icon('image') +
            '<span>上传展馆/展品实拍图</span>' +
          '</label>' +
          '<input type="file" id="uploadCoverPhotoInput" class="sr-file-input" accept="image/*">' +
          (coverMedia
            ? '<button type="button" class="c-btn is-sm is-danger" id="resetCoverPhotoBtn">' +
                SVG.icon('reset') +
                '<span>恢复默认水墨图</span>' +
              '</button>'
            : '') +
        '</div>' +
      '</section>' +

      /* 4. 馆藏参考资料档案上传 */
      '<section class="curator-card">' +
        '<div class="curator-card-head">' +
          '<h3 class="curator-card-title">馆藏参考资料上传</h3>' +
          '<label class="c-btn is-sm" for="uploadArchiveFileInput">' +
            SVG.icon('upload') +
            '<span>上传资料文件</span>' +
          '</label>' +
          '<input type="file" id="uploadArchiveFileInput" class="sr-file-input" accept=".txt,.md,.pdf,.doc,.docx,.csv">' +
        '</div>' +
        '<p class="curator-helper">支持上传史料文档留档（文本类 .txt/.md 全文将自动分段接入本地 AI 知识库）。</p>' +
        archiveRowsHtml +
      '</section>' +
      '</div>' +
      '</div>'
    );
  }

  function buildCuratorQaFormHtml(item, isNew) {
    var titleText = isNew ? '新增有界问题与答复' : '编辑问题与答复';
    var qVal = item ? item.question : (state.prefillQaQuestion || '');
    var aVal = item ? item.answer : '';
    var sVal = item ? item.source : '来源：鸭兰村展馆工作人员核实整理';
    var audioSectionHtml = !isNew && item
      ? '<div class="form-field">' +
          '<span class="form-label">该条问答专属真人配音（选填）</span>' +
          buildAudioSlotHtml(getQaAudioKey(item.id), '问答真人讲解') +
        '</div>'
      : '<p class="curator-helper" style="margin-top:10px;">保存该问题后，即可立即为其上传真人音频或现场录制讲解。</p>';

    return (
      '<div class="curator-card" id="curatorQaFormCard" style="border-color: var(--accent-teal);">' +
        '<div class="curator-card-head">' +
          '<h3 class="curator-card-title">' + titleText + '</h3>' +
        '</div>' +
        '<div class="form-field">' +
          '<label class="form-label" for="qaEditQuestion">问题标题（将显示在游客端点选按钮上）</label>' +
          '<input type="text" id="qaEditQuestion" class="form-input" placeholder="例如：当年会议结束后代表是如何撤离的？" value="' + escapeHtml(qVal) + '">' +
        '</div>' +
        '<div class="form-field">' +
          '<label class="form-label" for="qaEditAnswer">严格有界答复内容</label>' +
          '<textarea id="qaEditAnswer" class="form-textarea" rows="4" placeholder="请填写经核实的史料答复，不编造无依据细节">' + escapeHtml(aVal) + '</textarea>' +
        '</div>' +
        '<div class="form-field">' +
          '<label class="form-label" for="qaEditSource">史料来源标注</label>' +
          '<input type="text" id="qaEditSource" class="form-input" value="' + escapeHtml(sVal) + '">' +
        '</div>' +
        audioSectionHtml +
        '<div class="curator-btn-row">' +
          '<button type="button" class="c-btn is-primary" id="saveQaItemBtn">' + (isNew ? '保存并添加问题' : '保存修改') + '</button>' +
          '<button type="button" class="c-btn" id="cancelQaEditBtn">取消</button>' +
        '</div>' +
      '</div>'
    );
  }

  function buildCuratorQaTabHtml(h) {
    var editorHtml = '';
    if (state.editingQaId === '__new__') {
      editorHtml = buildCuratorQaFormHtml(null, true);
    } else if (state.editingQaId) {
      var target = h.questions.find(function (q) { return q.id === state.editingQaId; });
      if (target) {
        editorHtml = buildCuratorQaFormHtml(target, false);
      }
    }

    var listHtml = h.questions.length > 0
      ? h.questions.map(function (q, idx) {
          var hasHuman = MediaStore.has(getQaAudioKey(q.id));
          var audioItem = MediaStore.get(getQaAudioKey(q.id));
          var isEditing = state.editingQaId === q.id;
          return (
            '<div class="curator-qa-item' + (isEditing ? ' is-editing' : '') + '">' +
              '<div class="curator-qa-top">' +
                '<div class="curator-qa-q">' + padIndex(idx) + '. ' + escapeHtml(q.question) + '</div>' +
                (hasHuman
                  ? '<span class="voice-origin-pill is-human">真人原声' +
                      (audioItem && audioItem.duration ? ' · ' + formatDuration(audioItem.duration) : '') +
                    '</span>'
                  : '<span class="voice-origin-pill is-fallback">未配原声</span>') +
              '</div>' +
              '<p class="curator-qa-a">' + escapeHtml(q.answer) + '</p>' +
              '<div class="curator-qa-meta">' +
                '<span>' + escapeHtml(q.source) + '</span>' +
              '</div>' +
              '<div class="curator-qa-actions">' +
                '<button type="button" class="c-btn is-sm is-teal" data-qa-edit="' + escapeHtml(q.id) + '">' +
                  SVG.icon('edit') +
                  '<span>编辑 / 配音</span>' +
                '</button>' +
                '<button type="button" class="c-btn is-sm" data-qa-move-up="' + idx + '"' + (idx === 0 ? ' disabled' : '') + ' aria-label="上移">' +
                  SVG.icon('arrowUp') +
                '</button>' +
                '<button type="button" class="c-btn is-sm" data-qa-move-down="' + idx + '"' + (idx === h.questions.length - 1 ? ' disabled' : '') + ' aria-label="下移">' +
                  SVG.icon('arrowDown') +
                '</button>' +
                '<button type="button" class="c-btn is-sm is-danger" data-qa-delete="' + escapeHtml(q.id) + '">' +
                  SVG.icon('trash') +
                  '<span>删除</span>' +
                '</button>' +
              '</div>' +
            '</div>'
          );
        }).join('')
      : '<p class="qa-empty-note">当前暂无快捷示例问答，游客仍可自由提问；可点击上方按钮添加推荐示例。</p>';

    var cfg = state.aiConfig || loadAiConfig();
    var isHybrid = cfg.mode === 'hybrid';
    var indexedDocCount = (h.archives || []).filter(function (a) { return Boolean(a.fullText || a.excerpt); }).length;
    var kbTotalCount = (h.questions || []).length + indexedDocCount + (DATA.hall.knowledgeBase || []).length + 1;

    var aiConfigCardHtml =
      '<section class="curator-card">' +
        '<div class="curator-card-head">' +
          '<h3 class="curator-card-title">AI 问答引擎与联网设置</h3>' +
          '<span class="qa-engine-badge ' + (isOnlineAiReady() ? 'is-online' : 'is-local') + '">' +
            (isOnlineAiReady() ? '联网已就绪' : '本地离线模式') +
          '</span>' +
        '</div>' +
        '<p class="curator-helper">当前本地离线知识库已收录 <strong>' + kbTotalCount + '</strong> 组资料（含展馆故事、' +
          (h.questions || []).length + ' 条示例问答、' + indexedDocCount + ' 份馆员上传文档及公开知识库）。</p>' +
        '<div class="ai-mode-group" role="radiogroup" aria-label="选择 AI 回答引擎">' +
          '<button type="button" class="ai-mode-option' + (!isHybrid ? ' is-active' : '') + '" data-ai-mode="local">' +
            '<div class="ai-mode-title">本地馆藏离线检索（推荐）</div>' +
            '<div class="ai-mode-desc">零费用、断网与 U 盘拷贝 100% 可用，严格依据本地资料</div>' +
          '</button>' +
          '<button type="button" class="ai-mode-option' + (isHybrid ? ' is-active' : '') + '" data-ai-mode="hybrid">' +
            '<div class="ai-mode-title">馆藏 + 联网大模型</div>' +
            '<div class="ai-mode-desc">需填自有兼容 API Key，断网时自动无缝回退本地检索</div>' +
          '</button>' +
        '</div>' +
        (isHybrid
          ? '<div class="form-field">' +
              '<label class="form-label" for="aiEndpointInput">模型接口地址（OpenAI 兼容 Chat Completions）</label>' +
              '<input type="url" id="aiEndpointInput" class="form-input" placeholder="如 https://api.deepseek.com/chat/completions" value="' + escapeHtml(cfg.endpoint) + '">' +
            '</div>' +
            '<div class="form-field">' +
              '<label class="form-label" for="aiModelInput">模型名称</label>' +
              '<input type="text" id="aiModelInput" class="form-input" placeholder="如 deepseek-chat / qwen-plus / glm-4-flash" value="' + escapeHtml(cfg.model) + '">' +
            '</div>' +
            '<div class="form-field">' +
              '<label class="form-label" for="aiApiKeyInput">API Key（仅存本机浏览器，不写入代码文件）</label>' +
              '<input type="password" id="aiApiKeyInput" class="form-input" autocomplete="off" placeholder="sk-..." value="' + escapeHtml(cfg.apiKey) + '">' +
            '</div>' +
            '<label class="form-checkbox-row">' +
              '<input type="checkbox" id="aiStrictGroundingCheck"' + (cfg.strictGrounding ? ' checked' : '') + '>' +
              '<span>优先严格依据本地馆藏资料作答（防止编造未核实的党史细节）</span>' +
            '</label>' +
            '<div class="curator-btn-row">' +
              '<button type="button" class="c-btn is-sm is-primary" id="saveAiConfigBtn">保存联网配置</button>' +
              '<button type="button" class="c-btn is-sm is-teal" id="testAiConfigBtn">测试连通性</button>' +
              '<button type="button" class="c-btn is-sm is-danger" id="clearAiKeyBtn">清空密钥</button>' +
            '</div>'
          : '') +
      '</section>';

    var blindListHtml = (state.blindSpots || []).length > 0
      ? '<div class="blindspot-list">' +
          state.blindSpots.map(function (b) {
            return (
              '<div class="blindspot-item">' +
                '<div class="blindspot-q-wrap">' +
                  '<div class="blindspot-q-text">' + escapeHtml(b.question) + '</div>' +
                  '<div class="blindspot-q-meta">' +
                    '<span class="blindspot-count-pill">被问 ' + (b.count || 1) + ' 次</span>' +
                    '<span>最近：' + escapeHtml(b.lastAskedAt || '今日') + '</span>' +
                  '</div>' +
                '</div>' +
                '<div class="curator-qa-actions" style="margin-top:0;">' +
                  '<button type="button" class="c-btn is-sm is-primary" data-blindspot-promote="' + escapeHtml(b.id) + '">' +
                    SVG.icon('plus') +
                    '<span>一键补录为词条</span>' +
                  '</button>' +
                  '<button type="button" class="c-btn is-sm" data-blindspot-dismiss="' + escapeHtml(b.id) + '">忽略</button>' +
                '</div>' +
              '</div>'
            );
          }).join('') +
        '</div>'
      : '<p class="curator-helper" style="margin-top:8px;">当前暂无未命中提问。游客在展馆向 AI 提出超出本地馆藏的问题时，会自动沉淀于此，方便讲解员按需核实补录。</p>';

    var blindSpotCardHtml =
      '<section class="curator-card blindspot-card">' +
        '<div class="curator-card-head">' +
          '<h3 class="curator-card-title">游客提问盲区沉淀池（数据沉淀）</h3>' +
          '<span class="qa-engine-badge ' + (state.blindSpots.length > 0 ? 'is-online' : 'is-local') + '">' +
            (state.blindSpots.length > 0 ? '待补录 ' + state.blindSpots.length + ' 条' : '暂无盲区') +
          '</span>' +
        '</div>' +
        '<p class="curator-helper">自动收集游客问过但现有本地馆藏未覆盖的问题，点击“一键补录”即可核实入库，让知识库越用越全。</p>' +
        blindListHtml +
      '</section>';

    return (
      blindSpotCardHtml +
      aiConfigCardHtml +
      '<section class="curator-card">' +
        '<div class="curator-card-head">' +
          '<h3 class="curator-card-title">推荐示例问题与专属配音</h3>' +
          '<button type="button" class="c-btn is-sm is-primary" id="addNewQaBtn">' +
            SVG.icon('plus') +
            '<span>新增示例问答</span>' +
          '</button>' +
        '</div>' +
        '<p class="curator-helper">以下条目将在游客端作为“快捷示例胶囊”展示，同时作为高优先级馆藏知识供自由提问检索；每条均可绑定真人原声。</p>' +
      '</section>' +
      editorHtml +
      '<div class="curator-qa-list">' + listHtml + '</div>'
    );
  }

  function bindCuratorEvents(drawer) {
    /* 点击桌面端外侧半透明遮罩亦可关闭工作台 */
    drawer.onclick = function (evt) {
      if (evt.target === drawer) {
        closeCuratorDrawer();
      }
    };

    /* 返回游客视图 */
    var closeBtn = drawer.querySelector('#closeCuratorBtn');
    if (closeBtn) {
      closeBtn.addEventListener('click', closeCuratorDrawer);
    }

    /* 切换 Tab */
    drawer.querySelectorAll('[data-curator-tab]').forEach(function (tabBtn) {
      tabBtn.addEventListener('click', function () {
        var nextTab = tabBtn.getAttribute('data-curator-tab');
        if (nextTab && nextTab !== state.curatorTab) {
          RecorderController.abort();
          SpeechController.stop();
          state.curatorTab = nextTab;
          state.editingQaId = null;
          renderCuratorDrawer();
        }
      });
    });

    /* --- 通用：音频上传 / 现场录制 / 试听 / 移除 --- */
    drawer.querySelectorAll('[data-upload-audio-key]').forEach(function (input) {
      input.addEventListener('change', function () {
        var file = input.files && input.files[0];
        if (!file) return;
        var audioKey = input.getAttribute('data-upload-audio-key');
        SpeechController.stop();
        probeAudioDuration(file).then(function (dur) {
          return MediaStore.put(audioKey, {
            blob: file,
            name: file.name,
            mimeType: file.type || 'audio/mpeg',
            duration: dur,
            updatedAt: Date.now()
          });
        }).then(function (res) {
          showToast(res.persisted ? '真人讲解音频已保存并同步' : '真人音频已在本次会话生效');
          renderHallScene();
          renderCuratorDrawer();
        });
      });
    });

    drawer.querySelectorAll('[data-record-key]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var audioKey = btn.getAttribute('data-record-key');
        var label = btn.getAttribute('data-record-label') || '馆员现场录音';
        RecorderController.toggleRecord(audioKey, label);
      });
    });

    drawer.querySelectorAll('[data-preview-audio-key]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var previewId = btn.getAttribute('data-preview-speech-id');
        var audioKey = btn.getAttribute('data-preview-audio-key');
        if (state.activeSpeechId === previewId) {
          SpeechController.stop();
        } else if (MediaStore.has(audioKey)) {
          SpeechController.playHumanAudio(previewId, MediaStore.get(audioKey), btn);
        }
      });
    });

    drawer.querySelectorAll('[data-remove-audio-key]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var audioKey = btn.getAttribute('data-remove-audio-key');
        SpeechController.stop();
        MediaStore.remove(audioKey).then(function () {
          showToast('已移除该条真人录音');
          renderHallScene();
          renderCuratorDrawer();
        });
      });
    });

    /* --- Tab 1：展馆故事、配图、参考资料与导入导出 --- */
    var saveStoryBtn = drawer.querySelector('#saveStoryFormBtn');
    if (saveStoryBtn) {
      saveStoryBtn.addEventListener('click', function () {
        var title = (drawer.querySelector('#curatorStoryTitle').value || '').trim();
        var readTime = (drawer.querySelector('#curatorStoryReadTime').value || '').trim();
        var story = (drawer.querySelector('#curatorStoryBody').value || '').trim();
        var source = (drawer.querySelector('#curatorStorySource').value || '').trim();
        if (!title || !story) {
          showToast('请填写故事标题与核心正文');
          return;
        }
        state.hallContent.title = title;
        state.hallContent.readTime = readTime || '约 30 秒读完';
        state.hallContent.story = story;
        state.hallContent.storySource = source || '来源：鸭兰村展馆工作人员维护';
        saveHallContent();
        renderHallScene();
        showToast('展馆核心故事已保存，游客视图已同步更新');
      });
    }

    var uploadStoryDoc = drawer.querySelector('#uploadStoryDocInput');
    if (uploadStoryDoc) {
      uploadStoryDoc.addEventListener('change', function () {
        var file = uploadStoryDoc.files && uploadStoryDoc.files[0];
        if (!file) return;
        var reader = new FileReader();
        reader.onload = function () {
          var raw = String(reader.result || '').replace(/\r\n/g, '\n').trim();
          if (!raw) {
            showToast('上传的文稿内容为空');
            return;
          }
          var lines = raw.split('\n').map(function (l) { return l.trim(); }).filter(Boolean);
          var titleInput = drawer.querySelector('#curatorStoryTitle');
          var bodyInput = drawer.querySelector('#curatorStoryBody');
          if (lines.length >= 2 && (/^#\s*/.test(lines[0]) || lines[0].length <= 28)) {
            titleInput.value = lines[0].replace(/^#+\s*/, '');
            bodyInput.value = lines.slice(1).join('\n');
          } else {
            bodyInput.value = raw;
          }
          showToast('已导入「' + file.name + '」，确认后点击“保存故事内容”生效');
        };
        reader.onerror = function () {
          showToast('读取文本文件失败，请确认文件为 UTF-8 文本格式');
        };
        reader.readAsText(file, 'UTF-8');
      });
    }

    var uploadCoverPhoto = drawer.querySelector('#uploadCoverPhotoInput');
    if (uploadCoverPhoto) {
      uploadCoverPhoto.addEventListener('change', function () {
        var file = uploadCoverPhoto.files && uploadCoverPhoto.files[0];
        if (!file) return;
        compressImageToBlob(file, 960).then(function (blob) {
          return MediaStore.put('hall-cover-image', {
            blob: blob,
            name: file.name,
            mimeType: blob.type || file.type || 'image/jpeg',
            updatedAt: Date.now()
          });
        }).then(function () {
          showToast('展陈配图已更新');
          renderHallScene();
          renderCuratorDrawer();
        }).catch(function () {
          showToast('图片处理失败，请更换 JPG 或 PNG 图片重试');
        });
      });
    }

    var resetCoverBtn = drawer.querySelector('#resetCoverPhotoBtn');
    if (resetCoverBtn) {
      resetCoverBtn.addEventListener('click', function () {
        MediaStore.remove('hall-cover-image').then(function () {
          showToast('已恢复默认千亩墩水墨插画');
          renderHallScene();
          renderCuratorDrawer();
        });
      });
    }

    var uploadArchiveInput = drawer.querySelector('#uploadArchiveFileInput');
    if (uploadArchiveInput) {
      uploadArchiveInput.addEventListener('change', function () {
        var file = uploadArchiveInput.files && uploadArchiveInput.files[0];
        if (!file) return;
        var isTextLike = /\.(txt|md|csv)$/i.test(file.name) || /^text\//i.test(file.type);
        function appendArchiveRecord(excerptText, fullText) {
          state.hallContent.archives.unshift({
            id: 'arc-' + Date.now(),
            name: file.name,
            sizeText: formatFileSize(file.size),
            uploadedAt: formatTodayCN(),
            excerpt: excerptText,
            fullText: fullText || ''
          });
          saveHallContent();
          renderHallScene();
          renderCuratorDrawer();
          showToast(fullText
            ? '已上传「' + file.name + '」并接入 AI 本地知识库，游客现可直接提问'
            : '已登记参考资料「' + file.name + '」');
        }
        if (isTextLike) {
          var reader = new FileReader();
          reader.onload = function () {
            var rawFull = String(reader.result || '').replace(/\r\n/g, '\n').trim();
            /* 安全截断保护，避免超大文本撑爆 localStorage */
            var storedFull = rawFull.length > 30000 ? rawFull.slice(0, 30000) : rawFull;
            var compact = storedFull.replace(/\s+/g, ' ').trim();
            var shortExcerpt = compact.length > 180 ? compact.slice(0, 180) + '…' : compact;
            appendArchiveRecord(shortExcerpt, storedFull);
          };
          reader.onerror = function () { appendArchiveRecord('', ''); };
          reader.readAsText(file, 'UTF-8');
        } else {
          appendArchiveRecord('馆员上传的参考史料文档，留档供展馆核验查阅。', '');
        }
      });
    }

    drawer.querySelectorAll('[data-remove-archive-idx]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var idx = Number(btn.getAttribute('data-remove-archive-idx'));
        if (!isNaN(idx) && state.hallContent.archives[idx]) {
          state.hallContent.archives.splice(idx, 1);
          saveHallContent();
          renderHallScene();
          renderCuratorDrawer();
          showToast('已移除该条参考资料');
        }
      });
    });

    var exportJsonBtn = drawer.querySelector('#exportHallJsonBtn');
    if (exportJsonBtn) {
      exportJsonBtn.addEventListener('click', function () {
        try {
          var payload = JSON.stringify(state.hallContent, null, 2);
          var blob = new Blob([payload], { type: 'application/json;charset=utf-8' });
          var url = global.URL.createObjectURL(blob);
          var link = document.createElement('a');
          link.download = '鸭兰展馆资料包.json';
          link.href = url;
          document.body.appendChild(link);
          link.click();
          document.body.removeChild(link);
          setTimeout(function () {
            try { global.URL.revokeObjectURL(url); } catch (e) { /* ignore */ }
          }, 1500);
          showToast('已导出「鸭兰展馆资料包.json」');
        } catch (e) {
          showToast('导出资料包失败，请重试');
        }
      });
    }

    var importJsonInput = drawer.querySelector('#importHallJsonInput');
    if (importJsonInput) {
      importJsonInput.addEventListener('change', function () {
        var file = importJsonInput.files && importJsonInput.files[0];
        if (!file) return;
        var reader = new FileReader();
        reader.onload = function () {
          try {
            var parsed = JSON.parse(String(reader.result || ''));
            if (!parsed || typeof parsed !== 'object' || !parsed.title || !parsed.story) {
              showToast('资料包格式不符合要求，需包含 title 与 story 字段');
              return;
            }
            var defaults = getDefaultHallContent();
            state.hallContent = {
              eyebrow: parsed.eyebrow || defaults.eyebrow,
              readTime: parsed.readTime || defaults.readTime,
              title: String(parsed.title),
              story: String(parsed.story),
              storySource: parsed.storySource || defaults.storySource,
              redlineNote: parsed.redlineNote || defaults.redlineNote,
              questions: Array.isArray(parsed.questions) ? parsed.questions : defaults.questions,
              archives: Array.isArray(parsed.archives) ? parsed.archives : []
            };
            saveHallContent();
            renderHallScene();
            renderCuratorDrawer();
            showToast('已成功导入展馆资料包');
          } catch (err) {
            showToast('JSON 解析失败，请确认导入的是有效资料包文件');
          }
        };
        reader.readAsText(file, 'UTF-8');
      });
    }

    var resetAllBtn = drawer.querySelector('#resetAllHallBtn');
    if (resetAllBtn) {
      resetAllBtn.addEventListener('click', function () {
        if (!global.confirm('确定恢复为初始公开党史资料，并清除自定义的展馆配图与真人录音吗？')) {
          return;
        }
        RecorderController.abort();
        SpeechController.stop();
        state.hallContent = getDefaultHallContent();
        state.selectedQuestionId = null;
        try {
          global.localStorage.removeItem(DATA.meta.hallStorageKey);
        } catch (e) {
          /* ignore */
        }
        MediaStore.clearAll().then(function () {
          renderHallScene();
          renderCuratorDrawer();
          showToast('已恢复初始公开党史资料');
        });
      });
    }

    /* --- Tab 2：AI 引擎模式与联网配置 --- */
    drawer.querySelectorAll('[data-ai-mode]').forEach(function (modeBtn) {
      modeBtn.addEventListener('click', function () {
        var nextMode = modeBtn.getAttribute('data-ai-mode') === 'hybrid' ? 'hybrid' : 'local';
        state.aiConfig.mode = nextMode;
        saveAiConfig();
        renderHallScene();
        renderCuratorDrawer();
        showToast(nextMode === 'local' ? '已切换为本地馆藏离线检索模式' : '已切换为联网增强模式，请填写兼容接口与密钥');
      });
    });

    var saveAiBtn = drawer.querySelector('#saveAiConfigBtn');
    if (saveAiBtn) {
      saveAiBtn.addEventListener('click', function () {
        var ep = (drawer.querySelector('#aiEndpointInput').value || '').trim();
        var md = (drawer.querySelector('#aiModelInput').value || '').trim();
        var key = (drawer.querySelector('#aiApiKeyInput').value || '').trim();
        var strictEl = drawer.querySelector('#aiStrictGroundingCheck');
        state.aiConfig.mode = 'hybrid';
        state.aiConfig.endpoint = ep;
        state.aiConfig.model = md;
        state.aiConfig.apiKey = key;
        state.aiConfig.strictGrounding = strictEl ? Boolean(strictEl.checked) : true;
        saveAiConfig();
        renderHallScene();
        renderCuratorDrawer();
        showToast(isOnlineAiReady() ? '联网 AI 配置已保存，游客端已切换为馆藏 + 联网 AI' : '配置已保存（补全接口、模型与密钥后生效）');
      });
    }

    var testAiBtn = drawer.querySelector('#testAiConfigBtn');
    if (testAiBtn) {
      testAiBtn.addEventListener('click', function () {
        var ep = (drawer.querySelector('#aiEndpointInput').value || '').trim();
        var md = (drawer.querySelector('#aiModelInput').value || '').trim();
        var key = (drawer.querySelector('#aiApiKeyInput').value || '').trim();
        if (!ep || !md || !key) {
          showToast('请先填写完整的接口地址、模型名称与 API Key');
          return;
        }
        state.aiConfig.mode = 'hybrid';
        state.aiConfig.endpoint = ep;
        state.aiConfig.model = md;
        state.aiConfig.apiKey = key;
        saveAiConfig();
        testAiBtn.disabled = true;
        testAiBtn.textContent = '测试中…';
        queryOnlineAi('请用一句话简介鸭兰村1928年千亩墩会议。', KnowledgeEngine.answerLocally('千亩墩会议'))
          .then(function () {
            showToast('联网 AI 接口连通正常，已可用于游客问答');
            renderHallScene();
            renderCuratorDrawer();
          })
          .catch(function (err) {
            showToast('连接未通过（' + (err && err.message ? err.message : '网络或跨域受限') + '），离线检索仍可正常使用');
            testAiBtn.disabled = false;
            testAiBtn.textContent = '测试连通性';
          });
      });
    }

    var clearAiKeyBtn = drawer.querySelector('#clearAiKeyBtn');
    if (clearAiKeyBtn) {
      clearAiKeyBtn.addEventListener('click', function () {
        state.aiConfig.apiKey = '';
        state.aiConfig.mode = 'local';
        saveAiConfig();
        renderHallScene();
        renderCuratorDrawer();
        showToast('已清空本机保存的 API Key 并切回本地离线模式');
      });
    }

    /* --- Tab 2：示例问答增删改排 --- */
    var addNewQaBtn = drawer.querySelector('#addNewQaBtn');
    if (addNewQaBtn) {
      addNewQaBtn.addEventListener('click', function () {
        RecorderController.abort();
        SpeechController.stop();
        state.editingQaId = '__new__';
        renderCuratorDrawer();
      });
    }

    var cancelQaBtn = drawer.querySelector('#cancelQaEditBtn');
    if (cancelQaBtn) {
      cancelQaBtn.addEventListener('click', function () {
        RecorderController.abort();
        SpeechController.stop();
        state.editingQaId = null;
        renderCuratorDrawer();
      });
    }

    var saveQaBtn = drawer.querySelector('#saveQaItemBtn');
    if (saveQaBtn) {
      saveQaBtn.addEventListener('click', function () {
        var qText = (drawer.querySelector('#qaEditQuestion').value || '').trim();
        var aText = (drawer.querySelector('#qaEditAnswer').value || '').trim();
        var sText = (drawer.querySelector('#qaEditSource').value || '').trim();
        if (!qText || !aText) {
          showToast('请同时填写问题标题与有界答复内容');
          return;
        }
        if (state.editingQaId === '__new__') {
          var newId = 'q-custom-' + Date.now();
          state.hallContent.questions.push({
            id: newId,
            question: qText,
            answer: aText,
            source: sText || '来源：鸭兰村展馆工作人员核实整理'
          });
          state.editingQaId = newId;
          state.prefillQaQuestion = '';
          removeBlindSpotByText(qText);
          saveHallContent();
          renderHallScene();
          renderCuratorDrawer();
          showToast('已补录进知识库，现在可直接上传或录制该条问答的真人音频');
        } else {
          var target = state.hallContent.questions.find(function (item) {
            return item.id === state.editingQaId;
          });
          if (target) {
            target.question = qText;
            target.answer = aText;
            target.source = sText || '来源：鸭兰村展馆工作人员核实整理';
          }
          state.editingQaId = null;
          saveHallContent();
          renderHallScene();
          renderCuratorDrawer();
          showToast('问答内容已更新');
        }
      });
    }

    drawer.querySelectorAll('[data-qa-edit]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        RecorderController.abort();
        SpeechController.stop();
        state.editingQaId = btn.getAttribute('data-qa-edit');
        renderCuratorDrawer();
        var body = document.getElementById('curatorBody');
        if (body) body.scrollTop = 0;
      });
    });

    drawer.querySelectorAll('[data-qa-move-up]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var idx = Number(btn.getAttribute('data-qa-move-up'));
        if (idx > 0 && idx < state.hallContent.questions.length) {
          var arr = state.hallContent.questions;
          var tmp = arr[idx - 1];
          arr[idx - 1] = arr[idx];
          arr[idx] = tmp;
          saveHallContent();
          renderHallScene();
          renderCuratorDrawer();
        }
      });
    });

    drawer.querySelectorAll('[data-qa-move-down]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var idx = Number(btn.getAttribute('data-qa-move-down'));
        var arr = state.hallContent.questions;
        if (idx >= 0 && idx < arr.length - 1) {
          var tmp = arr[idx + 1];
          arr[idx + 1] = arr[idx];
          arr[idx] = tmp;
          saveHallContent();
          renderHallScene();
          renderCuratorDrawer();
        }
      });
    });

    drawer.querySelectorAll('[data-qa-delete]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var id = btn.getAttribute('data-qa-delete');
        var target = state.hallContent.questions.find(function (q) { return q.id === id; });
        if (!target) return;
        if (!global.confirm('确定删除问题「' + target.question + '」吗？')) {
          return;
        }
        state.hallContent.questions = state.hallContent.questions.filter(function (q) {
          return q.id !== id;
        });
        if (state.editingQaId === id) state.editingQaId = null;
        if (state.selectedQuestionId === id) state.selectedQuestionId = null;
        saveHallContent();
        MediaStore.remove(getQaAudioKey(id)).then(function () {
          renderHallScene();
          renderCuratorDrawer();
          showToast('已删除该条问答');
        });
      });
    });

    /* 绑定游客盲区“一键补录为词条”与“忽略” */
    drawer.querySelectorAll('[data-blindspot-promote]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var bid = btn.getAttribute('data-blindspot-promote');
        var item = state.blindSpots.find(function (b) { return b.id === bid; });
        if (!item) return;
        RecorderController.abort();
        SpeechController.stop();
        state.prefillQaQuestion = item.question;
        state.editingQaId = '__new__';
        renderCuratorDrawer();
        var formCard = document.getElementById('curatorQaFormCard');
        if (formCard) {
          formCard.scrollIntoView({ behavior: 'smooth', block: 'center' });
        }
        var ansEl = document.getElementById('qaEditAnswer');
        if (ansEl) ansEl.focus();
      });
    });

    drawer.querySelectorAll('[data-blindspot-dismiss]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var bid = btn.getAttribute('data-blindspot-dismiss');
        state.blindSpots = state.blindSpots.filter(function (b) { return b.id !== bid; });
        saveBlindSpots();
        renderHallScene();
        renderCuratorDrawer();
        showToast('已从盲区池移除');
      });
    });
  }

  /* ========================================================================
     渲染页面 2：工坊扫码看绣品（craft）
     ======================================================================== */
  function renderCraftScene() {
    var container = document.getElementById('scene-craft');
    var c = DATA.craft;

    var productsHtml = c.products
      .map(function (p) {
        var viewMode = state.craftViewMode[p.id] === 'zoom' ? 'zoom' : 'full';
        var artSvg = p.artType === 'handkerchief'
          ? (viewMode === 'zoom' ? SVG.craftHandkerchiefZoom() : SVG.craftHandkerchief())
          : (viewMode === 'zoom' ? SVG.craftToteBagZoom() : SVG.craftToteBag());
        var active = isFavorited(p.id);
        return (
          '<article class="craft-card" aria-labelledby="craft-title-' + escapeHtml(p.id) + '">' +
            '<div class="craft-art-frame">' +
              '<div class="craft-view-switch" role="group" aria-label="' + escapeHtml(p.name) + '观赏视角切换">' +
                '<button type="button" class="craft-view-pill' + (viewMode === 'full' ? ' is-active' : '') + '" data-craft-view-id="' + escapeHtml(p.id) + '" data-craft-view-mode="full">整体陈列</button>' +
                '<button type="button" class="craft-view-pill' + (viewMode === 'zoom' ? ' is-active' : '') + '" data-craft-view-id="' + escapeHtml(p.id) + '" data-craft-view-mode="zoom">针脚放大</button>' +
              '</div>' +
              '<div class="craft-svg-stage" data-craft-stage="' + escapeHtml(p.id) + '">' + artSvg + '</div>' +
            '</div>' +
            '<div class="craft-card-body">' +
              '<div class="craft-title-row">' +
                '<h3 class="serif-subtitle" id="craft-title-' + escapeHtml(p.id) + '">' + escapeHtml(p.name) + '</h3>' +
                '<span class="craft-tag">' + escapeHtml(p.tag) + '</span>' +
              '</div>' +
              '<p class="craft-desc">' + escapeHtml(p.description) + '</p>' +
              '<p class="craft-highlights"><strong>' + escapeHtml(p.highlightLabel) + '：</strong>' + escapeHtml(p.highlightText) + '</p>' +
              '<div class="craft-card-footer">' +
                '<button type="button" class="favorite-btn' + (active ? ' is-favorited' : '') + '" ' +
                  'data-fav-id="' + escapeHtml(p.id) + '" aria-pressed="' + (active ? 'true' : 'false') + '">' +
                  SVG.icon('heart', active) +
                  '<span>' + (active ? '已收藏' : '收藏') + '</span>' +
                '</button>' +
              '</div>' +
            '</div>' +
          '</article>'
        );
      })
      .join('');

    var stepsHtml = c.wealthStory.steps
      .map(function (step) {
        return (
          '<div class="flow-step">' +
            '<span class="flow-step-num" aria-hidden="true">' + escapeHtml(step.num) + '</span>' +
            '<div class="flow-step-info">' +
              '<div class="flow-step-name">' + escapeHtml(step.name) + '</div>' +
              '<div class="flow-step-sub">' + escapeHtml(step.sub) + '</div>' +
            '</div>' +
          '</div>'
        );
      })
      .join('');

    var st = c.aiStudio;
    var activeMotifObj = (st && st.motifs.find(function (m) { return m.id === state.studioMotif; })) || (st && st.motifs[0]);
    var activePaletteObj = (st && st.palettes.find(function (p) { return p.id === state.studioPalette; })) || (st && st.palettes[0]);

    var aiStudioHtml = st
      ? '<section class="card ai-studio-card" aria-labelledby="aiStudioTitle">' +
          '<div class="eyebrow-row">' +
            '<span class="eyebrow-tag">' + escapeHtml(st.eyebrow) + '</span>' +
            '<span class="stamp-status-pill' + (state.stamps.craft ? ' is-earned' : '') + '" id="craftStampPill">' +
              (state.stamps.craft ? '已点亮「绣艺章」' : '体验点亮「绣艺章」') +
            '</span>' +
          '</div>' +
          '<h3 class="serif-subtitle" id="aiStudioTitle">' + escapeHtml(st.title) + '</h3>' +
          '<p class="ai-studio-intro">' + escapeHtml(st.intro) + '</p>' +
          '<div class="ai-studio-layout">' +
            '<div class="ai-studio-controls">' +
              '<div class="studio-control-group">' +
                '<span class="studio-control-label">① 选鸭兰水乡纹样元素</span>' +
                '<div class="studio-chip-row" role="group" aria-label="选择纹样元素">' +
                  st.motifs.map(function (m) {
                    var on = m.id === state.studioMotif;
                    return '<button type="button" class="studio-chip' + (on ? ' is-active' : '') + '" data-studio-motif="' + escapeHtml(m.id) + '" aria-pressed="' + (on ? 'true' : 'false') + '">' + escapeHtml(m.name) + '</button>';
                  }).join('') +
                '</div>' +
              '</div>' +
              '<div class="studio-control-group">' +
                '<span class="studio-control-label">② 选非遗器物载体</span>' +
                '<div class="studio-chip-row" role="group" aria-label="选择器物载体">' +
                  st.carriers.map(function (cr) {
                    var on = cr.id === state.studioCarrier;
                    return '<button type="button" class="studio-chip' + (on ? ' is-active' : '') + '" data-studio-carrier="' + escapeHtml(cr.id) + '" aria-pressed="' + (on ? 'true' : 'false') + '">' + escapeHtml(cr.name) + '</button>';
                  }).join('') +
                '</div>' +
              '</div>' +
              '<div class="studio-control-group">' +
                '<span class="studio-control-label">③ 选江南传统丝线配色</span>' +
                '<div class="studio-chip-row" role="group" aria-label="选择丝线配色">' +
                  st.palettes.map(function (pl) {
                    var on = pl.id === state.studioPalette;
                    return (
                      '<button type="button" class="studio-chip' + (on ? ' is-active' : '') + '" data-studio-palette="' + escapeHtml(pl.id) + '" aria-pressed="' + (on ? 'true' : 'false') + '">' +
                        '<span class="studio-swatch" style="background:' + escapeHtml(pl.primary) + ';" aria-hidden="true"></span>' +
                        '<span>' + escapeHtml(pl.name) + '</span>' +
                      '</button>'
                    );
                  }).join('') +
                '</div>' +
              '</div>' +
              '<div class="studio-control-group">' +
                '<label class="studio-control-label" for="studioCustomTextInput">④ 可选绣字留念（0–6 字，实时排入草图）</label>' +
                '<input type="text" id="studioCustomTextInput" class="form-input" maxlength="6" placeholder="如：鸭兰、岁安，或留空" value="' + escapeHtml(state.studioText) + '">' +
              '</div>' +
              '<div class="ai-boundary-grid" style="margin-top:14px;">' +
                '<div class="ai-boundary-box">' +
                  '<div class="ai-boundary-title">' + escapeHtml(st.aiRoleTitle) + '</div>' +
                  '<p class="ai-boundary-desc">' + escapeHtml(st.aiRoleDesc) + '</p>' +
                '</div>' +
                '<div class="ai-boundary-box is-artisan">' +
                  '<div class="ai-boundary-title">' + escapeHtml(st.artisanRoleTitle) + '</div>' +
                  '<p class="ai-boundary-desc">' + escapeHtml(st.artisanRoleDesc) + '</p>' +
                '</div>' +
              '</div>' +
            '</div>' +
            '<div class="ai-studio-preview-col">' +
              '<div class="ai-studio-canvas-wrap">' +
                '<canvas id="embroideryDraftCanvas" class="ai-studio-canvas" width="640" height="480" role="img" aria-label="AI 辅助鸭兰村绣花纹样起稿预览"></canvas>' +
              '</div>' +
              '<p class="craft-highlights" id="studioStitchAdviceText"><strong>绣娘工艺建议：</strong>' + escapeHtml(activeMotifObj ? activeMotifObj.stitchAdvice : '') + '</p>' +
              '<button type="button" class="studio-download-btn" id="downloadCraftSpecBtn">' +
                SVG.icon('download') +
                '<span>' + escapeHtml(st.downloadBtnText) + '</span>' +
              '</button>' +
            '</div>' +
          '</div>' +
          ((st.craftWisdomSteps && st.craftWisdomSteps.length > 0)
            ? '<div class="craft-wisdom-block">' +
                '<div class="craft-wisdom-head">' +
                  '<span class="craft-wisdom-title">' + escapeHtml(st.craftWisdomTitle) + '</span>' +
                  '<span class="craft-wisdom-badge">经验资产化</span>' +
                '</div>' +
                '<div class="craft-wisdom-grid">' +
                  st.craftWisdomSteps.map(function (ws) {
                    return (
                      '<div class="craft-wisdom-item">' +
                        '<div class="craft-wisdom-top">' +
                          '<span class="craft-wisdom-num">' + escapeHtml(ws.step) + '</span>' +
                          '<span class="craft-wisdom-name">' + escapeHtml(ws.name) + '</span>' +
                        '</div>' +
                        '<p class="craft-wisdom-tip">' + escapeHtml(ws.tip) + '</p>' +
                      '</div>'
                    );
                  }).join('') +
                '</div>' +
              '</div>'
            : '') +
        '</section>'
      : '';

    container.innerHTML =
      /* 顶部正式非遗荣誉牌匾 + 数字向导简短导语 */
      '<section class="ich-banner" aria-labelledby="ichOfficialTitle">' +
        '<div class="ich-plaque">' +
          '<span class="ich-official-label">' + escapeHtml(c.officialCategory) + '</span>' +
          '<h2 class="ich-title" id="ichOfficialTitle">' + escapeHtml(c.ichName) + '</h2>' +
          '<p class="ich-plaque-sub">杭州临平 · 鸭兰村非遗手作工坊</p>' +
        '</div>' +
        '<div class="guide-block ich-guide-spacer">' +
          '<div class="guide-avatar-wrap">' +
            '<div class="guide-avatar">' + SVG.guideAvatar('craft-guide') + '</div>' +
            '<span class="guide-name-pill">' + escapeHtml(DATA.meta.guideName) + '</span>' +
          '</div>' +
          '<div class="guide-bubble">' +
            '<p class="guide-bubble-text">' + escapeHtml(c.guideIntro) + '</p>' +
            '<div class="action-row">' +
              buildSpeechButtonHtml('craft-intro', '听讲解', '朗读刺绣（鸭兰村绣花）导语') +
            '</div>' +
          '</div>' +
        '</div>' +
      '</section>' +

      /* 两类在售绣品卡片（严格仅保留收藏按钮，无价格、无二维码、无购买链接） */
      '<div class="craft-grid">' + productsHtml + '</div>' +

      /* AI 纹样辅助起稿 × 绣娘手工参考单 */
      aiStudioHtml +

      /* 真实共同富裕故事展板 */
      '<article class="card wealth-story-card" aria-labelledby="wealthStoryTitle">' +
        '<div class="eyebrow-row">' +
          '<span class="eyebrow-tag is-teal">' + escapeHtml(c.wealthStory.eyebrow) + '</span>' +
          '<span class="wealth-person-pill">潘兰梅 · 邻里绣娘团骨干</span>' +
        '</div>' +
        '<h3 class="serif-subtitle" id="wealthStoryTitle">' + escapeHtml(c.wealthStory.title) + '</h3>' +
        '<div class="flow-arrow-line" aria-label="工费流转四步流程">' +
          escapeHtml(c.wealthStory.flowSummary) +
        '</div>' +
        '<div class="flow-track" role="list" aria-label="绣品变工费四步骤">' +
          stepsHtml +
        '</div>' +
        '<div class="wealth-quote-box">' +
          '<p class="story-body">' + escapeHtml(c.wealthStory.body) + '</p>' +
        '</div>' +
        '<div class="action-row">' +
          buildSpeechButtonHtml('craft-wealth', '听故事', '朗读《一件绣品，怎样变成村民的一笔工费？》') +
        '</div>' +
        '<p class="source-note">' +
          '<span class="source-note-icon" aria-hidden="true">' + SVG.icon('source') + '</span>' +
          '<span>' + escapeHtml(c.wealthStory.source) + '</span>' +
        '</p>' +
      '</article>';

    /* 绑定“整体陈列 / 针脚放大”交互切换 */
    container.querySelectorAll('[data-craft-view-id]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var pid = btn.getAttribute('data-craft-view-id');
        var mode = btn.getAttribute('data-craft-view-mode');
        if (!pid || !mode) return;
        state.craftViewMode[pid] = mode;
        var stage = container.querySelector('[data-craft-stage="' + pid + '"]');
        if (stage) {
          if (pid === 'handkerchief') {
            stage.innerHTML = mode === 'zoom' ? SVG.craftHandkerchiefZoom() : SVG.craftHandkerchief();
          } else {
            stage.innerHTML = mode === 'zoom' ? SVG.craftToteBagZoom() : SVG.craftToteBag();
          }
        }
        container.querySelectorAll('[data-craft-view-id="' + pid + '"]').forEach(function (b) {
          b.classList.toggle('is-active', b.getAttribute('data-craft-view-mode') === mode);
        });
        if (mode === 'zoom') {
          earnStamp('craft');
        }
      });
    });

    /* 绑定 AI 纹样辅助起稿交互与参考单导出 */
    var draftCanvas = document.getElementById('embroideryDraftCanvas');
    if (draftCanvas) {
      drawEmbroideryDraft(draftCanvas);
    }
    function refreshStudioCanvasAndAdvice() {
      var cv = document.getElementById('embroideryDraftCanvas');
      if (cv) drawEmbroideryDraft(cv);
      var adv = document.getElementById('studioStitchAdviceText');
      if (adv && DATA.craft.aiStudio) {
        var mObj = DATA.craft.aiStudio.motifs.find(function (m) { return m.id === state.studioMotif; });
        if (mObj) {
          adv.innerHTML = '<strong>绣娘工艺建议：</strong>' + escapeHtml(mObj.stitchAdvice);
        }
      }
      earnStamp('craft');
    }

    container.querySelectorAll('[data-studio-motif]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        state.studioMotif = btn.getAttribute('data-studio-motif') || 'lanmei';
        container.querySelectorAll('[data-studio-motif]').forEach(function (b) {
          var on = b.getAttribute('data-studio-motif') === state.studioMotif;
          b.classList.toggle('is-active', on);
          b.setAttribute('aria-pressed', on ? 'true' : 'false');
        });
        refreshStudioCanvasAndAdvice();
      });
    });
    container.querySelectorAll('[data-studio-carrier]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        state.studioCarrier = btn.getAttribute('data-studio-carrier') || 'handkerchief';
        container.querySelectorAll('[data-studio-carrier]').forEach(function (b) {
          var on = b.getAttribute('data-studio-carrier') === state.studioCarrier;
          b.classList.toggle('is-active', on);
          b.setAttribute('aria-pressed', on ? 'true' : 'false');
        });
        refreshStudioCanvasAndAdvice();
      });
    });
    container.querySelectorAll('[data-studio-palette]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        state.studioPalette = btn.getAttribute('data-studio-palette') || 'teal';
        container.querySelectorAll('[data-studio-palette]').forEach(function (b) {
          var on = b.getAttribute('data-studio-palette') === state.studioPalette;
          b.classList.toggle('is-active', on);
          b.setAttribute('aria-pressed', on ? 'true' : 'false');
        });
        refreshStudioCanvasAndAdvice();
      });
    });
    var studioTextEl = document.getElementById('studioCustomTextInput');
    if (studioTextEl) {
      studioTextEl.addEventListener('input', function () {
        state.studioText = studioTextEl.value.trim().slice(0, 6);
        var cv = document.getElementById('embroideryDraftCanvas');
        if (cv) drawEmbroideryDraft(cv);
      });
    }
    var specBtn = document.getElementById('downloadCraftSpecBtn');
    if (specBtn) {
      specBtn.addEventListener('click', function () {
        earnStamp('craft');
        exportCraftSpecPNG();
      });
    }

    /* 绑定工坊导语语音 */
    var introBtn = container.querySelector('[data-speech-id="craft-intro"]');
    if (introBtn) {
      introBtn.addEventListener('click', function () {
        SpeechController.toggle('craft-intro', c.guideSpeech, introBtn);
      });
    }

    /* 绑定共富故事语音 */
    var wealthBtn = container.querySelector('[data-speech-id="craft-wealth"]');
    if (wealthBtn) {
      wealthBtn.addEventListener('click', function () {
        SpeechController.toggle('craft-wealth', c.wealthStory.speech, wealthBtn);
      });
    }

    /* 绑定收藏按钮 */
    var favBtns = container.querySelectorAll('[data-fav-id]');
    favBtns.forEach(function (btn) {
      btn.addEventListener('click', function () {
        toggleFavorite(btn.getAttribute('data-fav-id'));
      });
    });
  }

  /* ========================================================================
     纯本地 Canvas 2D：《AI 纹样辅助起稿 × 绣娘手工定制参考单》绘制与导出
     ======================================================================== */
  function drawEmbroideryDraft(canvas) {
    if (!canvas || !canvas.getContext) return;
    var ctx = canvas.getContext('2d');
    var W = canvas.width;
    var H = canvas.height;
    var st = DATA.craft.aiStudio;
    var motifObj = st.motifs.find(function (m) { return m.id === state.studioMotif; }) || st.motifs[0];
    var carrierObj = st.carriers.find(function (c) { return c.id === state.studioCarrier; }) || st.carriers[0];
    var pal = st.palettes.find(function (p) { return p.id === state.studioPalette; }) || st.palettes[0];

    /* 1. 宣纸底色与细微棉麻经纬纹 */
    ctx.fillStyle = '#FAF5EA';
    ctx.fillRect(0, 0, W, H);
    ctx.save();
    ctx.strokeStyle = 'rgba(212, 200, 180, 0.28)';
    ctx.lineWidth = 1;
    for (var gx = 0; gx < W; gx += 16) {
      ctx.beginPath(); ctx.moveTo(gx, 0); ctx.lineTo(gx, H); ctx.stroke();
    }
    for (var gy = 0; gy < H; gy += 16) {
      ctx.beginPath(); ctx.moveTo(0, gy); ctx.lineTo(W, gy); ctx.stroke();
    }
    ctx.restore();

    /* 2. 器物载体轮廓（手绢方帕 / 帆布袋） */
    var cx = W * 0.5;
    var cy = H * 0.52;
    ctx.save();
    if (carrierObj.id === 'handkerchief') {
      var sq = 310;
      var sx = cx - sq / 2;
      var sy = cy - sq / 2 + 4;
      ctx.shadowColor = 'rgba(38, 43, 46, 0.09)';
      ctx.shadowBlur = 18;
      ctx.shadowOffsetY = 6;
      roundedRectPath(ctx, sx, sy, sq, sq, 12);
      ctx.fillStyle = '#FFFCF7';
      ctx.fill();
      ctx.shadowColor = 'transparent';
      ctx.strokeStyle = '#DDD2BE';
      ctx.lineWidth = 1.6;
      ctx.stroke();

      /* 手工锁边虚线内框 */
      ctx.setLineDash([5, 4]);
      roundedRectPath(ctx, sx + 14, sy + 14, sq - 28, sq - 28, 7);
      ctx.strokeStyle = pal.secondary;
      ctx.lineWidth = 1.2;
      ctx.stroke();
      ctx.setLineDash([]);
    } else {
      /* 原色帆布袋 + 双肩织带提手 */
      var bw = 250;
      var bh = 270;
      var bx = cx - bw / 2;
      var by = cy - bh / 2 + 34;
      ctx.strokeStyle = '#CFC1A8';
      ctx.lineWidth = 14;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(bx + 54, by + 6);
      ctx.bezierCurveTo(bx + 54, by - 78, bx + bw - 54, by - 78, bx + bw - 54, by + 6);
      ctx.stroke();
      ctx.strokeStyle = '#EFE6D5';
      ctx.lineWidth = 9;
      ctx.stroke();

      ctx.shadowColor = 'rgba(38, 43, 46, 0.1)';
      ctx.shadowBlur = 18;
      ctx.shadowOffsetY = 8;
      roundedRectPath(ctx, bx, by, bw, bh, 14);
      ctx.fillStyle = '#F6EFE0';
      ctx.fill();
      ctx.shadowColor = 'transparent';
      ctx.strokeStyle = '#D5C7AE';
      ctx.lineWidth = 1.8;
      ctx.stroke();

      ctx.setLineDash([4, 4]);
      ctx.beginPath();
      ctx.moveTo(bx + 12, by + 22);
      ctx.lineTo(bx + bw - 12, by + 22);
      ctx.strokeStyle = '#C7B89E';
      ctx.lineWidth = 1.2;
      ctx.stroke();
      ctx.setLineDash([]);
      cy = by + bh * 0.54;
    }
    ctx.restore();

    /* 3. 针脚质感矢量水乡纹样 */
    ctx.save();
    ctx.translate(cx, cy);
    if (motifObj.id === 'lanmei') {
      /* 折枝兰梅：主枝 + 三朵五瓣叠色梅花 + 兰叶 */
      ctx.strokeStyle = pal.primary;
      ctx.lineWidth = 4.2;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(-88, 66);
      ctx.bezierCurveTo(-40, 20, 12, -14, 82, -56);
      ctx.stroke();
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.moveTo(-26, 12);
      ctx.quadraticCurveTo(-56, -24, -74, -52);
      ctx.moveTo(14, -12);
      ctx.quadraticCurveTo(46, 12, 72, 34);
      ctx.stroke();

      /* 兰叶手工针脚 */
      ctx.strokeStyle = pal.secondary;
      ctx.lineWidth = 2.4;
      ctx.setLineDash([7, 3]);
      ctx.beginPath();
      ctx.moveTo(-78, 62);
      ctx.quadraticCurveTo(-30, 56, 26, 76);
      ctx.moveTo(-64, 58);
      ctx.quadraticCurveTo(-18, 34, 44, 54);
      ctx.stroke();
      ctx.setLineDash([]);

      /* 三朵叠色梅花 */
      var blossoms = [[-46, -26, 22], [16, -26, 26], [60, -48, 18], [52, 20, 17]];
      blossoms.forEach(function (bl) {
        for (var k = 0; k < 5; k++) {
          var ang = (Math.PI * 2 * k) / 5 - Math.PI / 2;
          ctx.beginPath();
          ctx.arc(bl[0] + Math.cos(ang) * bl[2] * 0.56, bl[1] + Math.sin(ang) * bl[2] * 0.56, bl[2] * 0.42, 0, Math.PI * 2);
          ctx.fillStyle = k % 2 === 0 ? pal.primary : pal.secondary;
          ctx.globalAlpha = 0.86;
          ctx.fill();
        }
        ctx.globalAlpha = 1;
        ctx.beginPath();
        ctx.arc(bl[0], bl[1], bl[2] * 0.22, 0, Math.PI * 2);
        ctx.fillStyle = pal.accent;
        ctx.fill();
      });
    } else if (motifObj.id === 'canal') {
      /* 运河水波：多层齐针弧波 + 云水回旋 */
      for (var row = -2; row <= 2; row++) {
        ctx.beginPath();
        var ry = row * 28;
        ctx.moveTo(-98, ry);
        for (var wx = -98; wx < 98; wx += 48) {
          ctx.quadraticCurveTo(wx + 12, ry - 15, wx + 24, ry);
          ctx.quadraticCurveTo(wx + 36, ry + 15, wx + 48, ry);
        }
        ctx.strokeStyle = row % 2 === 0 ? pal.primary : pal.secondary;
        ctx.lineWidth = row === 0 ? 4 : 2.6;
        ctx.setLineDash(row % 2 === 0 ? [9, 3] : [5, 3]);
        ctx.stroke();
      }
      ctx.setLineDash([]);
      /* 中央水乡圆月云纹 */
      ctx.beginPath();
      ctx.arc(0, -46, 22, 0, Math.PI * 2);
      ctx.strokeStyle = pal.accent;
      ctx.lineWidth = 2.4;
      ctx.stroke();
    } else if (motifObj.id === 'boat') {
      /* 千亩墩轻舟：孤岛亭影 + 乌篷小舟 + 细密水纹 */
      ctx.fillStyle = pal.secondary;
      ctx.globalAlpha = 0.35;
      ctx.beginPath();
      ctx.moveTo(-88, 12);
      ctx.quadraticCurveTo(-18, -36, 76, 12);
      ctx.closePath();
      ctx.fill();
      ctx.globalAlpha = 1;

      /* 小亭飞檐 */
      ctx.strokeStyle = pal.primary;
      ctx.lineWidth = 2.8;
      ctx.beginPath();
      ctx.moveTo(-24, -18); ctx.quadraticCurveTo(0, -34, 24, -18);
      ctx.moveTo(-14, -18); ctx.lineTo(-14, 4);
      ctx.moveTo(14, -18); ctx.lineTo(14, 4);
      ctx.stroke();

      /* 乌篷小舟 */
      ctx.fillStyle = pal.primary;
      ctx.beginPath();
      ctx.moveTo(-58, 34);
      ctx.quadraticCurveTo(-4, 52, 56, 32);
      ctx.lineTo(44, 44);
      ctx.quadraticCurveTo(-4, 58, -46, 44);
      ctx.closePath();
      ctx.fill();
      ctx.beginPath();
      ctx.arc(-6, 34, 22, Math.PI, 0);
      ctx.fillStyle = pal.accent;
      ctx.fill();

      /* 齐针水波 */
      ctx.strokeStyle = pal.secondary;
      ctx.lineWidth = 2.2;
      ctx.setLineDash([8, 4]);
      ctx.beginPath();
      ctx.moveTo(-86, 62); ctx.quadraticCurveTo(0, 54, 86, 62);
      ctx.moveTo(-64, 76); ctx.quadraticCurveTo(0, 70, 64, 76);
      ctx.stroke();
      ctx.setLineDash([]);
    } else {
      /* 湿地莲藕：荷叶脉络 + 盛放莲花 */
      ctx.fillStyle = pal.secondary;
      ctx.globalAlpha = 0.72;
      ctx.beginPath();
      ctx.ellipse(-28, 22, 62, 34, -0.18, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 1;
      ctx.strokeStyle = '#FFFCF7';
      ctx.lineWidth = 1.4;
      for (var lv = -2; lv <= 2; lv++) {
        ctx.beginPath();
        ctx.moveTo(-28, 22);
        ctx.lineTo(-28 + lv * 22, 22 - 22 + Math.abs(lv) * 4);
        ctx.stroke();
      }
      /* 莲花瓣 */
      var petals = [-0.55, -0.26, 0, 0.26, 0.55];
      petals.forEach(function (ang, idx) {
        ctx.save();
        ctx.translate(30, -14);
        ctx.rotate(ang);
        ctx.beginPath();
        ctx.ellipse(0, -24, 13, 30, 0, 0, Math.PI * 2);
        ctx.fillStyle = idx === 2 ? pal.primary : pal.accent;
        ctx.globalAlpha = idx === 2 ? 0.92 : 0.76;
        ctx.fill();
        ctx.restore();
      });
      ctx.globalAlpha = 1;
      ctx.strokeStyle = pal.primary;
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.moveTo(30, 14); ctx.quadraticCurveTo(28, 52, 18, 76);
      ctx.stroke();
    }

    /* 可选用户自定义绣字 */
    var customTxt = (state.studioText || '').trim();
    if (customTxt) {
      ctx.fillStyle = pal.primary;
      ctx.font = '700 22px "Songti SC", "STSong", "Noto Serif SC", "SimSun", serif';
      ctx.textAlign = 'center';
      ctx.fillText(customTxt, 0, 108);
    }
    ctx.restore();

    /* 4. 工艺指引批注标线（突出人机分工） */
    ctx.save();
    ctx.fillStyle = 'rgba(47, 85, 104, 0.9)';
    roundedRectPath(ctx, 18, 16, 152, 30, 15);
    ctx.fill();
    ctx.fillStyle = '#FFFCF7';
    ctx.font = '600 13px "PingFang SC", "Microsoft YaHei", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('AI 辅助构图 · 草图预览', 94, 36);

    /* 左下角标注：起针藏线须手工（带精准工艺锚点圆环） */
    ctx.strokeStyle = '#7D5B20';
    ctx.lineWidth = 1.3;
    ctx.setLineDash([4, 3]);
    ctx.beginPath();
    ctx.moveTo(148, H - 40);
    ctx.lineTo(cx - 56, cy + 44);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.beginPath();
    ctx.arc(cx - 56, cy + 44, 5, 0, Math.PI * 2);
    ctx.fillStyle = '#FFFCF7';
    ctx.fill();
    ctx.strokeStyle = '#B5382A';
    ctx.lineWidth = 1.8;
    ctx.stroke();
    ctx.fillStyle = '#7D5B20';
    ctx.font = '600 12.5px "PingFang SC", "Microsoft YaHei", sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText('起针藏线与线脚松紧需绣娘手工把控', 18, H - 20);

    /* 右上角红印 */
    ctx.fillStyle = '#B5382A';
    roundedRectPath(ctx, W - 98, 16, 80, 28, 6);
    ctx.fill();
    ctx.fillStyle = '#FFFCF7';
    ctx.font = '700 12.5px "Songti SC", "STSong", serif';
    ctx.textAlign = 'center';
    ctx.fillText('鸭兰绣艺', W - 58, 35);
    ctx.restore();
  }

  function exportCraftSpecPNG() {
    var st = DATA.craft.aiStudio;
    if (!st) return;
    var motifObj = st.motifs.find(function (m) { return m.id === state.studioMotif; }) || st.motifs[0];
    var carrierObj = st.carriers.find(function (c) { return c.id === state.studioCarrier; }) || st.carriers[0];
    var pal = st.palettes.find(function (p) { return p.id === state.studioPalette; }) || st.palettes[0];

    var out = document.createElement('canvas');
    out.width = 960;
    out.height = 1180;
    var ctx = out.getContext('2d');
    if (!ctx) return;

    ctx.fillStyle = '#F7F4EC';
    ctx.fillRect(0, 0, out.width, out.height);
    roundedRectPath(ctx, 28, 28, out.width - 56, out.height - 56, 18);
    ctx.fillStyle = '#FFFCF7';
    ctx.fill();
    ctx.strokeStyle = '#DFD3BE';
    ctx.lineWidth = 2;
    ctx.stroke();

    /* 顶部抬头 */
    ctx.fillStyle = '#2F5568';
    ctx.font = '600 22px "PingFang SC", "Microsoft YaHei", sans-serif';
    ctx.fillText('杭州临平 · 鸭兰村非遗工坊 · 人机分工定制参考单', 64, 92);
    ctx.fillStyle = '#262B2E';
    ctx.font = '700 40px "Songti SC", "STSong", "SimSun", serif';
    ctx.fillText('《绣娘手工定制参考单》', 60, 148);

    /* 中央复用实时预览草图 */
    var draftCv = document.getElementById('embroideryDraftCanvas');
    if (draftCv) {
      drawEmbroideryDraft(draftCv);
      ctx.drawImage(draftCv, 64, 178, 832, 624);
    }

    /* 参数规格区 */
    var infoY = 844;
    ctx.fillStyle = '#262B2E';
    ctx.font = '700 25px "PingFang SC", "Microsoft YaHei", sans-serif';
    ctx.fillText('纹样元素：' + motifObj.name + '    |    器物载体：' + carrierObj.name, 64, infoY);
    ctx.fillText('丝线配色：' + pal.name + '    |    绣字留念：' + (state.studioText ? state.studioText : '不加字'), 64, infoY + 46);

    ctx.fillStyle = '#2F5568';
    ctx.font = '600 22px "PingFang SC", "Microsoft YaHei", sans-serif';
    ctx.fillText('传统针法建议：' + motifObj.stitchAdvice, 64, infoY + 102);

    /* 底部人机边界提示 */
    roundedRectPath(ctx, 64, infoY + 132, 832, 118, 12);
    ctx.fillStyle = 'rgba(181, 56, 42, 0.06)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(181, 56, 42, 0.28)';
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.fillStyle = '#B5382A';
    ctx.font = '700 22px "PingFang SC", "Microsoft YaHei", sans-serif';
    ctx.fillText('人机分工说明：AI 负责 10 秒辅助构图起稿，传统“线脚法”与起针藏线须由鸭兰绣娘手工完成。', 88, infoY + 180);
    ctx.fillStyle = '#5E686D';
    ctx.font = '500 20px "PingFang SC", "Microsoft YaHei", sans-serif';
    ctx.fillText('生成日期：' + formatTodayCN() + '   ·   本单仅作工坊工艺沟通参考，不含标价与线上交易', 88, infoY + 222);

    try {
      var dataUrl = out.toDataURL('image/png');
      var a = document.createElement('a');
      a.href = dataUrl;
      a.download = st.downloadFilename;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      showToast('已保存《绣娘手工定制参考单》，可出示给工坊绣娘沟通参考');
    } catch (e) {
      showToast('参考单生成失败，请重试');
    }
  }

  /* ========================================================================
     渲染页面 3：候车扫码做明信片（bus）—— 电子明信片 + 三站集章 + 哒克兰岛实用贴士
     ======================================================================== */
  function renderBusScene() {
    var container = document.getElementById('scene-bus');
    var b = DATA.bus;
    var earnedCount = countEarnedStamps();

    var stampPillsHtml = (DATA.stamps || []).map(function (st) {
      var on = Boolean(state.stamps[st.id]);
      return (
        '<button type="button" class="stamp-pill' + (on ? ' is-earned' : '') + '" data-stamp-pill="' + escapeHtml(st.id) + '" data-jump-scene="' + escapeHtml(st.scene) + '" title="' + escapeHtml(st.hint) + '">' +
          '<span class="stamp-seal-mini">' + escapeHtml(st.short.slice(0, 1)) + '</span>' +
          '<span>' + escapeHtml(st.name) + '</span>' +
        '</button>'
      );
    }).join('');

    var islandSpotsHtml = (b.islandSpots || []).map(function (sp) {
      return (
        '<div class="island-spot-item">' +
          '<div class="island-spot-top">' +
            '<span class="island-spot-name">' + escapeHtml(sp.name) + '</span>' +
            '<span class="island-spot-tag">' + escapeHtml(sp.tag) + '</span>' +
          '</div>' +
          '<p class="island-spot-desc">' + escapeHtml(sp.desc) + '</p>' +
        '</div>'
      );
    }).join('');

    container.innerHTML =
      '<div class="bus-workspace">' +
        /* 极简共用向导提示条（不设陪聊框、无实时公交、无多模板切换） */
        '<div class="bus-guide-strip">' +
          '<div class="guide-avatar is-compact">' + SVG.guideAvatar('bus-guide') + '</div>' +
          '<p class="bus-guide-copy">' + escapeHtml(b.guideTip) + '</p>' +
        '</div>' +

        /* 单款高清电子明信片实时预览（桌面左栏展幅 / 手机居中） */
        '<section class="postcard-stage" aria-label="哒克兰岛电子明信片预览">' +
          '<div class="postcard-canvas-wrap">' +
            '<canvas id="postcardCanvas" class="postcard-canvas" width="' + b.postcard.width + '" height="' + b.postcard.height + '" ' +
              'role="img" aria-label="哒克兰岛 · 大香樟树与秋千电子明信片"></canvas>' +
          '</div>' +
        '</section>' +

        /* 醒目保存动作区 + 三站集章条 + 现场实时留念落款 + 轻量暖心闭环小结 */
        '<div class="bus-actions-panel">' +
          '<div class="bus-meta-card">' +
            '<span class="eyebrow-tag">候车留念 · 高清电子明信片</span>' +
            '<h2 class="serif-title" style="margin-top:6px;">《' + escapeHtml(b.postcard.title) + '》</h2>' +
            '<p class="bus-meta-desc">' + escapeHtml(b.postcard.location) + ' · ' + escapeHtml(b.postcard.phrase) + '</p>' +
          '</div>' +
          '<div class="stamp-passport-bar" aria-label="鸭兰三站集章进度">' +
            '<div class="stamp-passport-head">' +
              '<span class="stamp-passport-title">' + SVG.icon('stamp') + '<span>鸭兰三站红章（实时盖入明信片）</span></span>' +
              '<span class="stamp-passport-count" id="busStampCountText">' +
                (earnedCount === 3 ? '已集齐 3/3 枚 · 全部印入明信片' : '已集 ' + earnedCount + '/3 枚 · 点未亮印章可前往打卡') +
              '</span>' +
            '</div>' +
            '<div class="stamp-pills-row">' + stampPillsHtml + '</div>' +
          '</div>' +
          '<div class="bus-signature-box">' +
            '<label class="bus-signature-label" for="postcardSignatureInput">专属留念落款（实时印制到明信片）</label>' +
            '<input type="text" id="postcardSignatureInput" class="form-input" maxlength="18" placeholder="可输入姓名或调研团队，如：鸭兰村实践调研团" value="' + escapeHtml(state.postcardSignature) + '">' +
            '<div class="bus-sig-presets" role="group" aria-label="快捷落款预设">' +
              (b.signaturePresets || []).map(function (preset) {
                return '<button type="button" class="bus-sig-chip" data-sig-preset="' + escapeHtml(preset) + '">' + escapeHtml(preset) + '</button>';
              }).join('') +
            '</div>' +
          '</div>' +
          '<button type="button" class="save-primary-btn" id="savePostcardBtn">' +
            SVG.icon('download') +
            '<span>' + escapeHtml(b.saveButtonText) + '</span>' +
          '</button>' +
          '<p class="save-feedback" id="saveFeedback" role="status" hidden>' +
            escapeHtml(b.saveSuccessText) +
          '</p>' +
          '<div class="closing-summary" role="status">' +
            '<span class="closing-summary-icon" aria-hidden="true">' + SVG.icon('spark') + '</span>' +
            '<p id="busClosingSummaryText"></p>' +
          '</div>' +
        '</div>' +
      '</div>' +

      /* 面向游客的哒克兰岛实用去处指南（不写宏观业绩，把红旅客流自然引向岛上村民业态） */
      (islandSpotsHtml
        ? '<section class="island-guide-card" style="max-width:1060px;margin:0 auto;width:100%;" aria-labelledby="islandGuideTitle">' +
            '<div class="island-guide-head">' +
              SVG.icon('compass') +
              '<h3 class="island-guide-title" id="islandGuideTitle">' + escapeHtml(b.islandGuideTitle) + '</h3>' +
            '</div>' +
            '<p class="island-guide-sub">' + escapeHtml(b.islandGuideSub) + '</p>' +
            '<div class="island-spots-grid">' + islandSpotsHtml + '</div>' +
          '</section>'
        : '');

    var canvas = document.getElementById('postcardCanvas');
    if (canvas) {
      drawPostcard(canvas);
    }

    container.querySelectorAll('[data-jump-scene]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var target = btn.getAttribute('data-jump-scene');
        if (target && target !== 'bus') {
          switchScene(target, { updateUrl: true });
        }
      });
    });

    var sigInput = document.getElementById('postcardSignatureInput');
    if (sigInput) {
      sigInput.addEventListener('input', function () {
        state.postcardSignature = sigInput.value.trim().slice(0, 18);
        if (canvas) drawPostcard(canvas);
      });
    }

    container.querySelectorAll('[data-sig-preset]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var val = btn.getAttribute('data-sig-preset') || '';
        state.postcardSignature = val === '不加落款' ? '' : val;
        if (sigInput) sigInput.value = state.postcardSignature;
        if (canvas) drawPostcard(canvas);
      });
    });

    var saveBtn = document.getElementById('savePostcardBtn');
    if (saveBtn) {
      saveBtn.addEventListener('click', function () {
        exportPostcardPNG(canvas);
      });
    }

    syncFavoriteUI();
  }

  /* ========================================================================
     HTML5 Canvas 900×1260 高清江南水乡明信片绘制引擎
     《哒克兰岛 · 大香樟树与秋千》
     全程纯 Canvas 2D 原生绘制，零外部图片，file:// 导出 PNG 绝无跨域报错
     ======================================================================== */
  function createSeededRandom(seed) {
    var s = seed >>> 0;
    return function () {
      s = (1664525 * s + 1013904223) >>> 0;
      return s / 4294967296;
    };
  }

  function roundedRectPath(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.lineTo(x + w - r, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + r);
    ctx.lineTo(x + w, y + h - r);
    ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    ctx.lineTo(x + r, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - r);
    ctx.lineTo(x, y + r);
    ctx.quadraticCurveTo(x, y, x + r, y);
    ctx.closePath();
  }

  function drawPostcard(canvas) {
    var ctx = canvas.getContext('2d');
    if (!ctx) return;

    var W = canvas.width;   /* 900 */
    var H = canvas.height;  /* 1260 */
    var cfg = DATA.bus.postcard;
    var rand = createSeededRandom(192804);

    ctx.clearRect(0, 0, W, H);

    /* 1. 宣纸暖白底色与柔和纸面肌理 */
    var paperGrad = ctx.createLinearGradient(0, 0, W, H);
    paperGrad.addColorStop(0, '#FCF9F2');
    paperGrad.addColorStop(0.55, '#F8F4EA');
    paperGrad.addColorStop(1, '#F4EFE2');
    ctx.fillStyle = paperGrad;
    ctx.fillRect(0, 0, W, H);

    /* 细腻宣纸纤维颗粒 */
    for (var p = 0; p < 1600; p++) {
      var px = rand() * W;
      var py = rand() * H;
      var pr = 0.5 + rand() * 1.3;
      ctx.fillStyle = rand() > 0.5 ? 'rgba(182, 166, 138, 0.09)' : 'rgba(255, 255, 255, 0.25)';
      ctx.fillRect(px, py, pr, pr);
    }
    ctx.strokeStyle = 'rgba(190, 174, 146, 0.1)';
    ctx.lineWidth = 0.8;
    for (var f = 0; f < 95; f++) {
      var fx = rand() * W;
      var fy = rand() * H;
      var flen = 8 + rand() * 24;
      var fang = (rand() - 0.5) * 0.9;
      ctx.beginPath();
      ctx.moveTo(fx, fy);
      ctx.lineTo(fx + Math.cos(fang) * flen, fy + Math.sin(fang) * flen);
      ctx.stroke();
    }

    /* 2. 外层细线褐装饰边框 */
    roundedRectPath(ctx, 28, 28, W - 56, H - 56, 14);
    ctx.strokeStyle = '#DDD2BE';
    ctx.lineWidth = 2;
    ctx.stroke();

    roundedRectPath(ctx, 36, 36, W - 72, H - 72, 10);
    ctx.strokeStyle = 'rgba(212, 200, 180, 0.55)';
    ctx.lineWidth = 1;
    ctx.stroke();

    /* 3. 插画视窗裁切区 */
    var artX = 56;
    var artY = 56;
    var artW = W - 112;  /* 788 */
    var artH = 846;

    ctx.save();
    roundedRectPath(ctx, artX, artY, artW, artH, 10);
    ctx.clip();

    /* 3.1 江南晨昏柔光天空渐变 */
    var skyGrad = ctx.createLinearGradient(0, artY, 0, artY + 560);
    skyGrad.addColorStop(0, '#E8EFEF');
    skyGrad.addColorStop(0.36, '#F2F0E6');
    skyGrad.addColorStop(0.75, '#F8EFDD');
    skyGrad.addColorStop(1, '#F4E5CA');
    ctx.fillStyle = skyGrad;
    ctx.fillRect(artX, artY, artW, artH);

    /* 右上角温润暖金日轮光晕 */
    var sunX = artX + 615;
    var sunY = artY + 178;
    var sunHaloOuter = ctx.createRadialGradient(sunX, sunY, 18, sunX, sunY, 320);
    sunHaloOuter.addColorStop(0, 'rgba(255, 245, 214, 0.92)');
    sunHaloOuter.addColorStop(0.28, 'rgba(244, 214, 152, 0.42)');
    sunHaloOuter.addColorStop(0.62, 'rgba(227, 195, 134, 0.14)');
    sunHaloOuter.addColorStop(1, 'rgba(227, 195, 134, 0)');
    ctx.fillStyle = sunHaloOuter;
    ctx.fillRect(artX, artY, artW, 560);

    ctx.beginPath();
    ctx.arc(sunX, sunY, 44, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(255, 249, 232, 0.88)';
    ctx.fill();

    /* 淡云轻岚 */
    drawSoftCloud(ctx, artX + 165, artY + 135, 150, 26, 'rgba(255, 252, 247, 0.6)');
    drawSoftCloud(ctx, artX + 465, artY + 115, 130, 22, 'rgba(255, 252, 247, 0.5)');
    drawSoftCloud(ctx, artX + 640, artY + 275, 120, 20, 'rgba(255, 248, 232, 0.48)');

    /* 3.2 三层水墨黛青远山（带山脚江南轻雾） */
    drawMountainLayer(
      ctx,
      artX,
      artY + 468,
      artW,
      [
        [0.0, 25], [0.14, -78], [0.29, -32], [0.46, -104],
        [0.64, -44], [0.82, -88], [1.0, -24]
      ],
      'rgba(104, 136, 147, 0.28)',
      'rgba(245, 238, 223, 0.05)'
    );

    drawMountainLayer(
      ctx,
      artX,
      artY + 506,
      artW,
      [
        [0.0, -10], [0.18, -52], [0.36, -14], [0.55, -72],
        [0.74, -26], [0.91, -56], [1.0, -12]
      ],
      'rgba(67, 102, 117, 0.42)',
      'rgba(235, 234, 224, 0.08)'
    );

    drawMountainLayer(
      ctx,
      artX,
      artY + 536,
      artW,
      [
        [0.0, 6], [0.22, -26], [0.42, -8], [0.62, -36],
        [0.84, -14], [1.0, 2]
      ],
      'rgba(47, 85, 104, 0.52)',
      'rgba(216, 228, 228, 0.14)'
    );

    /* 3.3 泛波江南河面 */
    var waterTop = artY + 532;
    var waterGrad = ctx.createLinearGradient(0, waterTop, 0, artY + artH);
    waterGrad.addColorStop(0, '#C7DADF');
    waterGrad.addColorStop(0.32, '#B6CFD7');
    waterGrad.addColorStop(0.68, '#D7E3E0');
    waterGrad.addColorStop(1, '#E6ECE7');
    ctx.fillStyle = waterGrad;
    ctx.fillRect(artX, waterTop, artW, artH - (waterTop - artY));

    /* 河面暖金色日影倒影 */
    var reflectGrad = ctx.createRadialGradient(sunX - 15, waterTop + 56, 10, sunX - 15, waterTop + 88, 230);
    reflectGrad.addColorStop(0, 'rgba(255, 238, 190, 0.72)');
    reflectGrad.addColorStop(0.45, 'rgba(236, 206, 144, 0.28)');
    reflectGrad.addColorStop(1, 'rgba(236, 206, 144, 0)');
    ctx.fillStyle = reflectGrad;
    ctx.fillRect(artX, waterTop, artW, 210);

    /* 轻盈水波反光细纹 */
    for (var w = 0; w < 46; w++) {
      var wy = waterTop + 14 + rand() * 190;
      var wx = artX + 20 + rand() * (artW - 120);
      var wLen = 28 + rand() * 105;
      var nearSun = Math.abs(wx + wLen * 0.5 - sunX) < 160;
      ctx.strokeStyle = nearSun
        ? 'rgba(255, 248, 225, ' + (0.38 + rand() * 0.35).toFixed(2) + ')'
        : 'rgba(47, 85, 104, ' + (0.11 + rand() * 0.14).toFixed(2) + ')';
      ctx.lineWidth = nearSun ? 2.1 : 1.4;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(wx, wy);
      ctx.quadraticCurveTo(wx + wLen * 0.5, wy - 2.2, wx + wLen, wy);
      ctx.stroke();
    }

    /* 远水一叶江南乌篷小舟 */
    drawDistantBoat(ctx, artX + 610, waterTop + 56);

    /* 3.4 哒克兰岛水岸与绿坡 */
    /* 远处对岸淡林带 */
    ctx.beginPath();
    ctx.moveTo(artX + 510, waterTop + 12);
    ctx.quadraticCurveTo(artX + 640, waterTop - 10, artX + artW, waterTop + 6);
    ctx.lineTo(artX + artW, waterTop + 22);
    ctx.lineTo(artX + 510, waterTop + 22);
    ctx.closePath();
    ctx.fillStyle = 'rgba(67, 100, 96, 0.36)';
    ctx.fill();

    /* 主岛岸坡（大香樟树与秋千所在草坡） */
    var bankGrad = ctx.createLinearGradient(0, artY + 650, 0, artY + artH);
    bankGrad.addColorStop(0, '#8BA482');
    bankGrad.addColorStop(0.35, '#68866B');
    bankGrad.addColorStop(0.75, '#4A6957');
    bankGrad.addColorStop(1, '#395448');
    ctx.beginPath();
    ctx.moveTo(artX - 10, artY + 695);
    ctx.bezierCurveTo(artX + 165, artY + 646, artX + 415, artY + 658, artX + 618, artY + 712);
    ctx.bezierCurveTo(artX + 705, artY + 735, artX + 760, artY + 752, artX + artW + 10, artY + 750);
    ctx.lineTo(artX + artW + 10, artY + artH + 10);
    ctx.lineTo(artX - 10, artY + artH + 10);
    ctx.closePath();
    ctx.fillStyle = bankGrad;
    ctx.fill();

    /* 岸边浅金暖光草坡亮带 */
    ctx.beginPath();
    ctx.moveTo(artX + 140, artY + 706);
    ctx.quadraticCurveTo(artX + 390, artY + 688, artX + 625, artY + 742);
    ctx.quadraticCurveTo(artX + 420, artY + 768, artX + 140, artY + 706);
    ctx.fillStyle = 'rgba(218, 198, 134, 0.24)';
    ctx.fill();

    /* 树荫柔和投影 */
    ctx.save();
    ctx.beginPath();
    ctx.ellipse(artX + 340, artY + 762, 238, 42, 0.04, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(35, 56, 48, 0.34)';
    ctx.fill();
    ctx.restore();

    /* 3.5 百年大香樟树（主干、舒展横枝与水彩浓荫树冠） */
    drawCamphorTreeAndSwing(ctx, artX, artY, rand);

    /* 3.6 斜洒微光光束（穿过树叶的柔和日光感） */
    ctx.save();
    var beamGrad = ctx.createLinearGradient(sunX, sunY, artX + 320, artY + 720);
    beamGrad.addColorStop(0, 'rgba(255, 244, 206, 0.22)');
    beamGrad.addColorStop(0.6, 'rgba(255, 240, 196, 0.08)');
    beamGrad.addColorStop(1, 'rgba(255, 240, 196, 0)');
    ctx.fillStyle = beamGrad;
    ctx.beginPath();
    ctx.moveTo(sunX - 40, sunY + 20);
    ctx.lineTo(sunX + 70, sunY + 70);
    ctx.lineTo(artX + 460, artY + 770);
    ctx.lineTo(artX + 250, artY + 740);
    ctx.closePath();
    ctx.fill();
    ctx.restore();

    /* 前景几簇水草与淡色野花 */
    drawForegroundGrass(ctx, artX, artY, rand);

    /* 画幅左上角雅致竖排题签 */
    ctx.save();
    ctx.fillStyle = 'rgba(47, 85, 104, 0.68)';
    ctx.font = '600 20px "Songti SC", "STSong", "Noto Serif SC", "SimSun", serif';
    ctx.textAlign = 'center';
    var verticalNote = ['江', '南', '·', '哒', '克', '兰', '岛'];
    for (var v = 0; v < verticalNote.length; v++) {
      ctx.fillText(verticalNote[v], artX + 44, artY + 56 + v * 28);
    }
    ctx.restore();

    ctx.restore(); /* 结束插画视窗裁切 */

    /* 插画视窗细描边 */
    roundedRectPath(ctx, artX, artY, artW, artH, 10);
    ctx.strokeStyle = 'rgba(212, 200, 180, 0.9)';
    ctx.lineWidth = 1.5;
    ctx.stroke();

    /* 4. 底部留白优雅排版 */
    var footerTop = artY + artH + 46;

    /* 标题：《哒克兰岛 · 大香樟树与秋千》 */
    ctx.fillStyle = '#262B2E';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'alphabetic';
    ctx.font = '700 37px "Songti SC", "STSong", "Noto Serif SC", "SimSun", Georgia, serif';
    ctx.fillText(cfg.title, 62, footerTop + 28);

    /* 地点与当天日期 */
    var dateText = formatTodayCN();
    ctx.fillStyle = '#5E686D';
    ctx.font = '500 22px "PingFang SC", "Microsoft YaHei", sans-serif';
    ctx.fillText(cfg.location + '   ·   ' + dateText, 64, footerTop + 72);

    /* 雅致细分隔短线 */
    ctx.beginPath();
    ctx.moveTo(64, footerTop + 98);
    ctx.lineTo(476, footerTop + 98);
    ctx.strokeStyle = '#DDD2BE';
    ctx.lineWidth = 1.4;
    ctx.stroke();

    /* 温润短语 */
    ctx.fillStyle = '#2F5568';
    ctx.font = '600 24px "Songti SC", "STSong", "Noto Serif SC", "SimSun", Georgia, serif';
    ctx.fillText(cfg.phrase, 64, footerTop + 142);

    /* 细微调研注脚 / 现场专属留念落款（实时印制） */
    var customSig = (state.postcardSignature || '').trim();
    if (customSig) {
      ctx.fillStyle = '#B5382A';
      ctx.font = '600 21px "Songti SC", "STSong", "Noto Serif SC", "SimSun", Georgia, serif';
      ctx.fillText('— ' + customSig, 64, footerTop + 184);
    } else {
      ctx.fillStyle = '#8C8476';
      ctx.font = '400 17px "PingFang SC", "Microsoft YaHei", sans-serif';
      ctx.fillText('鸭兰红旅 · 数字向导留念明信片', 64, footerTop + 180);
    }

    /* 外框四角典雅浅金江南角饰 */
    ctx.save();
    ctx.strokeStyle = 'rgba(197, 154, 81, 0.72)';
    ctx.lineWidth = 2;
    var corners = [
      [42, 42, 1, 1],
      [W - 42, 42, -1, 1],
      [42, H - 42, 1, -1],
      [W - 42, H - 42, -1, -1]
    ];
    corners.forEach(function (c) {
      ctx.beginPath();
      ctx.moveTo(c[0], c[1] + c[3] * 18);
      ctx.lineTo(c[0], c[1]);
      ctx.lineTo(c[0] + c[2] * 18, c[1]);
      ctx.stroke();
    });
    ctx.restore();

    /* 5. 三站打卡迷你红印（薪火 · 绣艺 · 水乡）与右下角朱红“鸭兰留念”方印 */
    ctx.save();
    ctx.fillStyle = '#8C8476';
    ctx.font = '500 14px "PingFang SC", "Microsoft YaHei", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('三站游历印记', W - 302, footerTop + 78);
    ctx.restore();
    var stampsMeta = DATA.stamps || [];
    for (var sm = 0; sm < stampsMeta.length; sm++) {
      var stItem = stampsMeta[sm];
      var earned = Boolean(state.stamps && state.stamps[stItem.id]);
      var sx = W - 364 + sm * 62;
      var sy = footerTop + 114;
      ctx.save();
      ctx.translate(sx, sy);
      ctx.rotate((sm - 1) * 0.045);
      roundedRectPath(ctx, -23, -23, 46, 46, 8);
      if (earned) {
        ctx.fillStyle = 'rgba(181, 56, 42, 0.92)';
        ctx.fill();
        ctx.strokeStyle = 'rgba(255, 252, 247, 0.65)';
        ctx.lineWidth = 1.4;
        roundedRectPath(ctx, -19, -19, 38, 38, 5);
        ctx.stroke();
        ctx.fillStyle = '#FFFCF7';
        ctx.font = '700 17px "Songti SC", "STSong", "SimSun", serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(stItem.short, 0, 1);
      } else {
        ctx.setLineDash([4, 3]);
        ctx.strokeStyle = 'rgba(180, 166, 144, 0.72)';
        ctx.lineWidth = 1.4;
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.fillStyle = 'rgba(140, 132, 118, 0.65)';
        ctx.font = '500 15px "Songti SC", "STSong", "SimSun", serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(stItem.short, 0, 1);
      }
      ctx.restore();
    }

    drawRedSeal(ctx, W - 166, footerTop + 56, 104, cfg.sealTop, cfg.sealBottom, rand);
  }

  function drawSoftCloud(ctx, cx, cy, rx, ry, color) {
    ctx.save();
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
    ctx.ellipse(cx - rx * 0.42, cy + 5, rx * 0.55, ry * 0.78, 0, 0, Math.PI * 2);
    ctx.ellipse(cx + rx * 0.46, cy + 4, rx * 0.48, ry * 0.72, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  function drawMountainLayer(ctx, startX, baseY, width, points, topColor, bottomColor) {
    ctx.save();
    var grad = ctx.createLinearGradient(0, baseY - 110, 0, baseY + 40);
    grad.addColorStop(0, topColor);
    grad.addColorStop(1, bottomColor);

    ctx.beginPath();
    ctx.moveTo(startX, baseY + 45);
    ctx.lineTo(startX + points[0][0] * width, baseY + points[0][1]);
    for (var i = 1; i < points.length; i++) {
      var prevX = startX + points[i - 1][0] * width;
      var prevY = baseY + points[i - 1][1];
      var currX = startX + points[i][0] * width;
      var currY = baseY + points[i][1];
      var midX = (prevX + currX) * 0.5;
      var midY = (prevY + currY) * 0.5;
      ctx.quadraticCurveTo(prevX, prevY, midX, midY);
    }
    var last = points[points.length - 1];
    ctx.lineTo(startX + last[0] * width, baseY + last[1]);
    ctx.lineTo(startX + width, baseY + 45);
    ctx.closePath();
    ctx.fillStyle = grad;
    ctx.fill();
    ctx.restore();
  }

  function drawDistantBoat(ctx, x, y) {
    ctx.save();
    ctx.translate(x, y);
    ctx.fillStyle = 'rgba(47, 85, 104, 0.78)';
    ctx.beginPath();
    ctx.moveTo(-36, 4);
    ctx.quadraticCurveTo(0, 14, 40, 2);
    ctx.lineTo(32, 9);
    ctx.quadraticCurveTo(0, 16, -28, 9);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = 'rgba(38, 43, 46, 0.74)';
    ctx.beginPath();
    ctx.moveTo(-14, 5);
    ctx.quadraticCurveTo(-2, -10, 14, 5);
    ctx.closePath();
    ctx.fill();

    /* 水面船影 */
    ctx.fillStyle = 'rgba(47, 85, 104, 0.18)';
    ctx.beginPath();
    ctx.ellipse(2, 16, 30, 3.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  function drawCamphorTreeAndSwing(ctx, artX, artY, rand) {
    var rootX = artX + 245;
    var rootY = artY + 756;

    /* 树冠底层深黛荫影（先绘制位于树干后方的浓荫） */
    var backCanopy = [
      [artX + 205, artY + 340, 128, 86, '#234444'],
      [artX + 345, artY + 295, 156, 98, '#284B49'],
      [artX + 495, artY + 355, 134, 84, '#2B504B'],
      [artX + 135, artY + 408, 98, 68, '#264746'],
      [artX + 585, artY + 412, 94, 62, '#31574E']
    ];
    backCanopy.forEach(function (c) {
      drawLeafCluster(ctx, c[0], c[1], c[2], c[3], c[4], 0.92, rand);
    });

    /* 主干与苍劲根部 */
    ctx.save();
    var trunkGrad = ctx.createLinearGradient(rootX - 50, rootY, rootX + 90, artY + 360);
    trunkGrad.addColorStop(0, '#3C2D22');
    trunkGrad.addColorStop(0.5, '#594435');
    trunkGrad.addColorStop(1, '#6E5542');

    ctx.fillStyle = trunkGrad;
    ctx.beginPath();
    ctx.moveTo(rootX - 58, rootY + 12);
    ctx.quadraticCurveTo(rootX - 24, rootY - 38, rootX - 22, rootY - 145);
    ctx.bezierCurveTo(rootX - 22, rootY - 235, rootX + 4, rootY - 300, rootX + 30, rootY - 365);
    ctx.lineTo(rootX + 68, rootY - 355);
    ctx.bezierCurveTo(rootX + 44, rootY - 280, rootX + 34, rootY - 210, rootX + 40, rootY - 125);
    ctx.quadraticCurveTo(rootX + 46, rootY - 38, rootX + 86, rootY + 10);
    ctx.quadraticCurveTo(rootX + 16, rootY + 24, rootX - 58, rootY + 12);
    ctx.closePath();
    ctx.fill();

    /* 树干暖光纹理线（严格收敛在树干廓形内） */
    ctx.strokeStyle = 'rgba(182, 146, 108, 0.28)';
    ctx.lineWidth = 2.2;
    ctx.lineCap = 'round';
    var barkTracks = [
      [-18, -14, -14, -138, 12, -268],
      [-6, -12, -3, -140, 22, -276],
      [7, -12, 9, -138, 30, -270],
      [20, -14, 21, -132, 36, -252]
    ];
    barkTracks.forEach(function (t) {
      ctx.beginPath();
      ctx.moveTo(rootX + t[0], rootY + t[1]);
      ctx.quadraticCurveTo(rootX + t[2], rootY + t[3], rootX + t[4], rootY + t[5]);
      ctx.stroke();
    });

    /* 左侧伸展主枝 */
    ctx.strokeStyle = '#4B392C';
    ctx.lineCap = 'round';
    ctx.lineWidth = 24;
    ctx.beginPath();
    ctx.moveTo(rootX + 10, rootY - 260);
    ctx.quadraticCurveTo(rootX - 66, rootY - 315, artX + 135, artY + 412);
    ctx.stroke();

    /* 中上主枝 */
    ctx.lineWidth = 22;
    ctx.beginPath();
    ctx.moveTo(rootX + 42, rootY - 320);
    ctx.quadraticCurveTo(rootX + 76, rootY - 390, artX + 346, artY + 308);
    ctx.stroke();

    /* 右侧舒展承重长横枝（用于悬挂木秋千） */
    ctx.lineWidth = 26;
    ctx.beginPath();
    ctx.moveTo(rootX + 34, rootY - 275);
    ctx.bezierCurveTo(rootX + 138, rootY - 310, rootX + 240, rootY - 312, artX + 602, artY + 448);
    ctx.stroke();

    /* 右侧横枝顶面浅暖受光线 */
    ctx.strokeStyle = 'rgba(197, 154, 81, 0.36)';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(rootX + 54, rootY - 286);
    ctx.bezierCurveTo(rootX + 150, rootY - 318, rootX + 245, rootY - 320, artX + 590, artY + 440);
    ctx.stroke();
    ctx.restore();

    /* 木秋千（垂挂在右侧大横枝下，微风轻荡感） */
    var leftAnchorX = artX + 468;
    var leftAnchorY = artY + 448;
    var rightAnchorX = artX + 558;
    var rightAnchorY = artY + 448;

    var swingOffsetX = 16;
    var seatY = artY + 662;
    var seatLeftX = leftAnchorX + swingOffsetX;
    var seatRightX = rightAnchorX + swingOffsetX;

    ctx.save();
    /* 秋千麻绳（轻微自然弯弧） */
    ctx.strokeStyle = '#8F7350';
    ctx.lineWidth = 3.2;
    ctx.beginPath();
    ctx.moveTo(leftAnchorX, leftAnchorY);
    ctx.quadraticCurveTo(leftAnchorX + 5, (leftAnchorY + seatY) * 0.5, seatLeftX, seatY);
    ctx.moveTo(rightAnchorX, rightAnchorY);
    ctx.quadraticCurveTo(rightAnchorX + 5, (rightAnchorY + seatY) * 0.5, seatRightX, seatY);
    ctx.stroke();

    /* 绳结细节 */
    ctx.fillStyle = '#6E5538';
    ctx.beginPath();
    ctx.ellipse(leftAnchorX, leftAnchorY + 2, 6, 4.5, 0, 0, Math.PI * 2);
    ctx.ellipse(rightAnchorX, rightAnchorY + 2, 6, 4.5, 0, 0, Math.PI * 2);
    ctx.fill();

    /* 木秋千坐板（原木暖色 + 厚度立体感） */
    ctx.translate((seatLeftX + seatRightX) * 0.5, seatY);
    ctx.rotate(-0.045);

    /* 坐板下方暗面 */
    roundedRectPath(ctx, -64, 4, 128, 12, 4);
    ctx.fillStyle = '#6C4A2D';
    ctx.fill();

    /* 坐板受光顶面 */
    roundedRectPath(ctx, -66, -4, 132, 12, 4);
    var woodGrad = ctx.createLinearGradient(-66, -4, 66, 8);
    woodGrad.addColorStop(0, '#B98856');
    woodGrad.addColorStop(0.55, '#CFA06A');
    woodGrad.addColorStop(1, '#A47545');
    ctx.fillStyle = woodGrad;
    ctx.fill();
    ctx.strokeStyle = '#7C5736';
    ctx.lineWidth = 1.4;
    ctx.stroke();

    /* 秋千地面柔和投影 */
    ctx.restore();
    ctx.save();
    ctx.beginPath();
    ctx.ellipse((seatLeftX + seatRightX) * 0.5 + 8, artY + 738, 62, 11, 0, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(32, 52, 44, 0.28)';
    ctx.fill();
    ctx.restore();

    /* 树冠中层苍翠丰盈叶团（覆盖树枝衔接处，层次饱满） */
    var midCanopy = [
      [artX + 160, artY + 372, 108, 72, '#356157'],
      [artX + 275, artY + 322, 138, 86, '#3D6C5E'],
      [artX + 412, artY + 300, 142, 88, '#467462'],
      [artX + 528, artY + 358, 118, 76, '#4F7E68'],
      [artX + 352, artY + 392, 114, 66, '#376459'],
      [artX + 610, artY + 410, 82, 54, '#59856B']
    ];
    midCanopy.forEach(function (c) {
      drawLeafCluster(ctx, c[0], c[1], c[2], c[3], c[4], 0.9, rand);
    });

    /* 树冠顶缘与右侧迎光暖金嫩绿叶团 */
    var lightCanopy = [
      [artX + 332, artY + 250, 104, 58, '#6C926E'],
      [artX + 455, artY + 266, 116, 66, '#7FA274'],
      [artX + 558, artY + 326, 94, 56, '#93B079'],
      [artX + 216, artY + 298, 86, 52, '#5F876A'],
      [artX + 618, artY + 388, 64, 42, '#B6BE7E']
    ];
    lightCanopy.forEach(function (c) {
      drawLeafCluster(ctx, c[0], c[1], c[2], c[3], c[4], 0.82, rand);
    });

    /* 细碎迎光金绿叶点与随风轻落的香樟叶 */
    for (var l = 0; l < 110; l++) {
      var lx = artX + 130 + rand() * 525;
      var ly = artY + 205 + rand() * 245;
      var dx = (lx - (artX + 390)) / 270;
      var dy = (ly - (artY + 335)) / 135;
      if (dx * dx + dy * dy <= 1.0) {
        ctx.save();
        ctx.translate(lx, ly);
        ctx.rotate(rand() * Math.PI);
        ctx.fillStyle = lx > artX + 440
          ? 'rgba(235, 206, 134, ' + (0.35 + rand() * 0.45).toFixed(2) + ')'
          : 'rgba(176, 198, 136, ' + (0.25 + rand() * 0.35).toFixed(2) + ')';
        ctx.beginPath();
        ctx.ellipse(0, 0, 4 + rand() * 5, 2 + rand() * 2.4, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
    }

    /* 飘落空中的 7 片细小金绿香樟叶 */
    var fallingLeaves = [
      [artX + 635, artY + 495, 0.5],
      [artX + 675, artY + 555, -0.4],
      [artX + 435, artY + 545, 0.9],
      [artX + 595, artY + 615, -0.6],
      [artX + 375, artY + 605, 0.3],
      [artX + 695, artY + 645, 0.7],
      [artX + 165, artY + 575, -0.5]
    ];
    fallingLeaves.forEach(function (lf) {
      ctx.save();
      ctx.translate(lf[0], lf[1]);
      ctx.rotate(lf[2]);
      ctx.fillStyle = 'rgba(197, 168, 92, 0.78)';
      ctx.beginPath();
      ctx.ellipse(0, 0, 7, 3.2, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    });
  }

  function drawLeafCluster(ctx, cx, cy, rx, ry, color, alpha, rand) {
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.fillStyle = color;
    var puffs = 14;
    for (var i = 0; i < puffs; i++) {
      var ang = (i / puffs) * Math.PI * 2 + rand() * 0.3;
      var dist = 0.25 + rand() * 0.55;
      var px = cx + Math.cos(ang) * rx * dist;
      var py = cy + Math.sin(ang) * ry * dist;
      var prx = rx * (0.36 + rand() * 0.26);
      var pry = ry * (0.38 + rand() * 0.26);
      ctx.beginPath();
      ctx.ellipse(px, py, prx, pry, rand() * 0.6, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  function drawForegroundGrass(ctx, artX, artY, rand) {
    ctx.save();
    ctx.lineCap = 'round';
    /* 左侧与右侧摇曳草叶 */
    for (var g = 0; g < 44; g++) {
      var gx = artX + 14 + rand() * 760;
      var gy = artY + 756 + rand() * 88;
      var gh = 16 + rand() * 34;
      var bend = (rand() - 0.35) * 18;
      ctx.strokeStyle = rand() > 0.45 ? 'rgba(46, 76, 62, 0.65)' : 'rgba(136, 158, 108, 0.55)';
      ctx.lineWidth = 1.6 + rand() * 1.4;
      ctx.beginPath();
      ctx.moveTo(gx, gy);
      ctx.quadraticCurveTo(gx + bend * 0.5, gy - gh * 0.55, gx + bend, gy - gh);
      ctx.stroke();
    }

    /* 零星素白与浅金小花点缀 */
    for (var fl = 0; fl < 16; fl++) {
      var fx = artX + 75 + rand() * 640;
      var fy = artY + 748 + rand() * 74;
      ctx.fillStyle = fl % 3 === 0 ? '#E8C57B' : '#FAF6EC';
      ctx.beginPath();
      ctx.arc(fx, fy, 2.4 + rand() * 1.8, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  function drawRedSeal(ctx, x, y, size, topText, bottomText, rand) {
    ctx.save();
    ctx.translate(x, y);
    /* 微微倾角营造真实钤印气韵 */
    ctx.rotate(-0.025);

    /* 朱砂方章主体 */
    roundedRectPath(ctx, 0, 0, size, size, 10);
    ctx.fillStyle = '#B5382A';
    ctx.fill();

    /* 内层宣纸细白框 */
    roundedRectPath(ctx, 7, 7, size - 14, size - 14, 6);
    ctx.strokeStyle = 'rgba(255, 252, 247, 0.85)';
    ctx.lineWidth = 2.2;
    ctx.stroke();

    /* 印章四字（清晰两行：鸭兰 / 留念，便于答辩投屏 0 秒直读） */
    ctx.fillStyle = '#FFFCF7';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = '700 30px "Songti SC", "STSong", "Noto Serif SC", "SimSun", serif';
    ctx.fillText(topText, size * 0.5, size * 0.34);
    ctx.fillText(bottomText, size * 0.5, size * 0.69);

    /* 轻微印泥石纹留白肌理，增添金石韵味 */
    for (var d = 0; d < 42; d++) {
      ctx.fillStyle = 'rgba(250, 247, 240, 0.22)';
      ctx.fillRect(rand() * size, rand() * size, 1.8, 1.8);
    }

    ctx.restore();
  }

  /* ========================================================================
     明信片 PNG 离线导出（纯 Canvas，file:// 100% 无跨域报错）
     ======================================================================== */
  function exportPostcardPNG(canvas) {
    if (!canvas) return;
    try {
      var dataUrl = canvas.toDataURL('image/png');
      var link = document.createElement('a');
      link.download = DATA.bus.postcard.filename;
      link.href = dataUrl;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);

      state.postcardSaved = true;
      var feedback = document.getElementById('saveFeedback');
      if (feedback) {
        feedback.textContent = DATA.bus.saveSuccessText;
        feedback.hidden = false;
      }
      showToast(DATA.bus.saveSuccessText);
    } catch (err) {
      showToast('明信片保存遇到限制，请右键预览图选择“图片另存为”。');
    }
  }

  /* ========================================================================
     场景切换与 URL ?scene= 扫码模拟同步
     ======================================================================== */
  function parseInitialScene() {
    try {
      var params = new URLSearchParams(global.location.search);
      var raw = (params.get('scene') || '').trim().toLowerCase();
      if (DATA.scenes[raw]) {
        return raw;
      }
    } catch (e) {
      /* 兼容极端旧环境 */
    }
    var hash = (global.location.hash || '').replace(/^#/, '').trim().toLowerCase();
    if (DATA.scenes[hash]) {
      return hash;
    }
    return 'hall';
  }

  function updateUrlSceneParam(sceneId) {
    try {
      var url = new URL(global.location.href);
      url.searchParams.set('scene', sceneId);
      global.history.replaceState({ scene: sceneId }, '', url.toString());
    } catch (e) {
      /* 部分受限协议下跳过地址栏改写，不影响本地离线切换 */
    }
  }

  function switchScene(sceneId, options) {
    var opts = options || {};
    var validId = DATA.scenes[sceneId] ? sceneId : 'hall';

    /* 切换页面时自动停止前一段语音播放、麦克风录制与语音识别 */
    VoiceInputController.stop();
    RecorderController.abort();
    SpeechController.stop();
    if (state.curatorOpen && validId !== 'hall') {
      state.curatorOpen = false;
      var drawer = document.getElementById('curatorDrawer');
      if (drawer) drawer.hidden = true;
    }

    state.currentScene = validId;

    /* 切换场景容器显隐 */
    var panels = document.querySelectorAll('.scene-panel');
    panels.forEach(function (panel) {
      var match = panel.getAttribute('data-scene') === validId;
      panel.hidden = !match;
    });

    /* 更新底部三步导航激活态 */
    var navButtons = document.querySelectorAll('.bottom-nav .nav-item');
    navButtons.forEach(function (btn) {
      var match = btn.getAttribute('data-target') === validId;
      btn.classList.toggle('is-active', match);
      btn.setAttribute('aria-selected', match ? 'true' : 'false');
    });

    /* 更新顶部当前点位角标 */
    var chip = document.getElementById('headerSceneChip');
    if (chip && DATA.scenes[validId]) {
      chip.textContent = DATA.scenes[validId].chip;
    }

    /* 切回顶部，确保每步展示视野从首屏起 */
    var mainEl = document.getElementById('appMain');
    if (mainEl) {
      mainEl.scrollTop = 0;
    }
    if (global.scrollY > 0) {
      global.scrollTo(0, 0);
    }

    /* 切入候车页时自动点亮“水乡章”并同步最新收藏数与明信片印章 */
    if (validId === 'bus') {
      earnStamp('bus', { silent: Boolean(opts.silentStamp) });
      syncFavoriteUI();
    }

    if (opts.updateUrl !== false) {
      updateUrlSceneParam(validId);
    }
  }

  /* ========================================================================
     应用初始化入口
     ======================================================================== */
  function parseInitialCuratorMode() {
    try {
      var params = new URLSearchParams(global.location.search);
      var mode = (params.get('mode') || '').trim().toLowerCase();
      var tab = (params.get('tab') || '').trim().toLowerCase();
      if (mode === 'curator') {
        return { open: true, tab: tab === 'qa' ? 'qa' : 'story' };
      }
    } catch (e) {
      /* ignore */
    }
    return { open: false, tab: 'story' };
  }

  function initApp() {
    state.favorites = loadFavorites();
    state.hallContent = loadHallContent();
    state.aiConfig = loadAiConfig();
    state.stamps = loadStamps();
    state.blindSpots = loadBlindSpots();

    /* 注入顶部徽标与底部三步导航内联 SVG 图标 */
    var brandSealSlot = document.getElementById('brandSealSlot');
    if (brandSealSlot) brandSealSlot.innerHTML = SVG.brandSeal();

    var iconHall = document.getElementById('navIconHall');
    var iconCraft = document.getElementById('navIconCraft');
    var iconBus = document.getElementById('navIconBus');
    if (iconHall) iconHall.innerHTML = SVG.icon('hall');
    if (iconCraft) iconCraft.innerHTML = SVG.icon('craft');
    if (iconBus) iconBus.innerHTML = SVG.icon('bus');

    /* 渲染三个场景 */
    renderHallScene();
    renderCraftScene();
    renderBusScene();

    /* 同步收藏角标、三站印章与小结 */
    syncFavoriteUI();
    syncStampUI();

    /* 异步加载离线 IndexedDB 中已保存的真人录音与展陈实拍图 */
    MediaStore.init().then(function () {
      renderHallScene();
      if (state.curatorOpen) {
        renderCuratorDrawer();
      }
    });

    /* 绑定底部导航点击与 WAI-ARIA Tabs 左右方向键切换 */
    var navButtons = Array.prototype.slice.call(document.querySelectorAll('.bottom-nav .nav-item'));
    navButtons.forEach(function (btn, idx) {
      btn.addEventListener('click', function () {
        var targetScene = btn.getAttribute('data-target');
        if (targetScene && targetScene !== state.currentScene) {
          switchScene(targetScene, { updateUrl: true });
        }
      });
      btn.addEventListener('keydown', function (evt) {
        var nextIdx = -1;
        if (evt.key === 'ArrowRight') nextIdx = (idx + 1) % navButtons.length;
        else if (evt.key === 'ArrowLeft') nextIdx = (idx - 1 + navButtons.length) % navButtons.length;
        else if (evt.key === 'Home') nextIdx = 0;
        else if (evt.key === 'End') nextIdx = navButtons.length - 1;
        if (nextIdx !== -1) {
          evt.preventDefault();
          var nextBtn = navButtons[nextIdx];
          var targetScene = nextBtn.getAttribute('data-target');
          nextBtn.focus();
          if (targetScene && targetScene !== state.currentScene) {
            switchScene(targetScene, { updateUrl: true });
          }
        }
      });
    });

    /* 全局键盘无障碍：馆员工作台 Esc 关闭与 Tab 焦点循环（Focus Trap） */
    document.addEventListener('keydown', function (evt) {
      if (!state.curatorOpen) return;
      if (evt.key === 'Escape') {
        evt.preventDefault();
        closeCuratorDrawer();
        return;
      }
      if (evt.key === 'Tab') {
        var drawer = document.getElementById('curatorDrawer');
        if (!drawer || drawer.hidden) return;
        var focusables = Array.prototype.slice.call(
          drawer.querySelectorAll('button:not([disabled]), [href], input:not([disabled]):not(.sr-file-input), textarea:not([disabled]), select:not([disabled]), [tabindex]:not([tabindex="-1"])')
        ).filter(function (el) {
          return el.offsetParent !== null;
        });
        if (!focusables.length) return;
        var first = focusables[0];
        var last = focusables[focusables.length - 1];
        if (evt.shiftKey && document.activeElement === first) {
          evt.preventDefault();
          last.focus();
        } else if (!evt.shiftKey && document.activeElement === last) {
          evt.preventDefault();
          first.focus();
        }
      }
    });

    /* 顶栏一键重置演示态（清空体验印章/对话/盲区/收藏，保留馆员自定义资料，方便现场汇报随时重演） */
    var resetDemoBtn = document.getElementById('resetDemoBtn');
    var resetDemoIcon = document.getElementById('resetDemoBtnIcon');
    if (resetDemoIcon) resetDemoIcon.innerHTML = SVG.icon('reset');
    if (resetDemoBtn) {
      resetDemoBtn.addEventListener('click', function () {
        VoiceInputController.stop();
        RecorderController.abort();
        SpeechController.stop();
        state.hallChapterId = 'c-1928';
        state.hallAudienceMode = 'general';
        state.signalChoiceToken = null;
        state.signalChoiceAction = null;
        state.signalResult = null;
        state.chatMessages = [];
        state.favorites = [];
        state.craftViewMode = {};
        state.studioMotif = 'lanmei';
        state.studioCarrier = 'handkerchief';
        state.studioPalette = 'teal';
        state.studioText = '鸭兰';
        state.postcardSignature = '';
        state.postcardSaved = false;
        state.stamps = { hall: false, craft: false, bus: false };
        state.blindSpots = [];
        state.prefillQaQuestion = '';
        saveFavorites([]);
        saveStamps();
        saveBlindSpots();
        renderHallScene();
        renderCraftScene();
        renderBusScene();
        syncFavoriteUI();
        syncStampUI();
        switchScene('hall', { updateUrl: true, silentStamp: true });
        showToast('已重置为初始演示状态，可直接开始现场汇报');
      });
    }

    /* 顶栏一键全屏演示切换 */
    var fsBtn = document.getElementById('fullscreenToggleBtn');
    var fsIcon = document.getElementById('fullscreenBtnIcon');
    var fsLabel = document.getElementById('fullscreenBtnLabel');
    function syncFullscreenBtn() {
      var isFs = Boolean(document.fullscreenElement || document.webkitFullscreenElement);
      if (fsBtn) fsBtn.setAttribute('aria-pressed', isFs ? 'true' : 'false');
      if (fsIcon) fsIcon.innerHTML = SVG.icon(isFs ? 'exitFullscreen' : 'fullscreen');
      if (fsLabel) fsLabel.textContent = isFs ? '退出全屏' : '全屏演示';
    }
    if (fsBtn) {
      syncFullscreenBtn();
      fsBtn.addEventListener('click', function () {
        var isFs = Boolean(document.fullscreenElement || document.webkitFullscreenElement);
        try {
          if (!isFs) {
            var root = document.documentElement;
            var req = root.requestFullscreen || root.webkitRequestFullscreen;
            if (req) {
              var p = req.call(root);
              if (p && typeof p.catch === 'function') {
                p.catch(function () { showToast('可按键盘 F11 进入浏览器全屏演示'); });
              }
            } else {
              showToast('可按键盘 F11 进入浏览器全屏演示');
            }
          } else {
            var exit = document.exitFullscreen || document.webkitExitFullscreen;
            if (exit) exit.call(document);
          }
        } catch (e) {
          showToast('可按键盘 F11 切换全屏演示');
        }
      });
      document.addEventListener('fullscreenchange', syncFullscreenBtn);
      document.addEventListener('webkitfullscreenchange', syncFullscreenBtn);
    }

    /* 页面隐藏或关闭时自动停止语音、识别与麦克风 */
    document.addEventListener('visibilitychange', function () {
      if (document.hidden) {
        VoiceInputController.stop();
        RecorderController.abort();
        SpeechController.stop();
      }
    });
    global.addEventListener('beforeunload', function () {
      VoiceInputController.stop();
      RecorderController.abort();
      SpeechController.stop();
    });

    /* 监听前进后退 */
    global.addEventListener('popstate', function () {
      switchScene(parseInitialScene(), { updateUrl: false });
    });

    /* 按 URL 参数 ?scene=hall|craft|bus 直达初始场景（默认静音） */
    var initialScene = parseInitialScene();
    switchScene(initialScene, { updateUrl: false, silentStamp: true });

    /* 支持 ?scene=hall&mode=curator(&tab=qa) 直达馆员维护工作台 */
    var curatorMode = parseInitialCuratorMode();
    if (initialScene === 'hall' && curatorMode.open) {
      openCuratorDrawer(curatorMode.tab);
    }

    /* 支持 ?scene=hall&ask=问题 用于快速演示或复现对话流 */
    try {
      var initAsk = (new URLSearchParams(global.location.search).get('ask') || '').trim();
      if (initialScene === 'hall' && !curatorMode.open && initAsk) {
        handleVisitorAsk(initAsk, { viaVoice: false });
      }
    } catch (e) {
      /* ignore */
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initApp);
  } else {
    initApp();
  }
})(window);
