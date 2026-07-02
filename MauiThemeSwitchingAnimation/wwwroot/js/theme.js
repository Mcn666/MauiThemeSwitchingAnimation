/* ================================================================
   主题切换系统 - JavaScript
   仅负责：主题切换动画、安全区域、暴露 API 给 Blazor 调用
   交互事件由 Blazor @onclick 处理
   ================================================================ */

(function () {
  'use strict';

  const html = document.documentElement;
  const storageKey = 'maui-theme';
  const methodKey = 'maui-method';

  // ========== State ==========
  let currentMethod = localStorage.getItem(methodKey) || 'css-transition';
  let isDark = localStorage.getItem(storageKey) === 'dark';
  let isAnimating = false;

  // ========== Safe Area ==========
  function setupSafeAreas() {
    var test = document.createElement('div');
    test.style.cssText = 'position:fixed;top:0;left:0;width:1px;height:env(safe-area-inset-top,0px);pointer-events:none;opacity:0';
    document.body.appendChild(test);
    var envTop = test.offsetHeight;
    document.body.removeChild(test);

    var testB = document.createElement('div');
    testB.style.cssText = 'position:fixed;bottom:0;left:0;width:1px;height:env(safe-area-inset-bottom,0px);pointer-events:none;opacity:0';
    document.body.appendChild(testB);
    var envBottom = testB.offsetHeight;
    document.body.removeChild(testB);

    if (envTop >= 8 && envBottom >= 8) return;
    if (/Android/i.test(navigator.userAgent)) {
      if (envTop < 8) html.style.setProperty('--safe-top', '24px');
      if (envBottom < 8) html.style.setProperty('--safe-bottom', '48px');
    }
  }
  setupSafeAreas();

  // ========== Method Info ==========
  const methodInfo = {
    'css-transition': { name: 'CSS Transition', desc: '— 全局 transition，浏览器原生颜色渐变' },
    'view-transition': { name: 'View Transition API', desc: '— 旧淡出 + 新圆形展开，1s 同步揭示' },
    'fade': { name: 'Fade 淡入淡出', desc: '— 冻结旧页副本整页淡出，露出新主题' },
    'slide': { name: 'Slide 滑动', desc: '— 旧页向反方向滑出，方向跟随主题切换' },
    'vt-push-pull': { name: 'VT Push-Pull', desc: '— 切深色圆形扩散 / 切浅色圆形收缩' },
    'flip': { name: '3D Flip 翻转', desc: '— 卡片 180° 翻转，正面旧 → 背面新' },
    'wipe': { name: 'Wipe 擦除', desc: '— 擦除方向跟随主题切换方向' }
  };

  // ========== Core: Toggle ==========
  function toggleTheme() {
    isDark = !isDark;
    html.classList.toggle('dark', isDark);
    localStorage.setItem(storageKey, isDark ? 'dark' : 'light');

    const label = document.getElementById('themeLabel');
    const icon = document.getElementById('themeIcon');
    if (label) label.textContent = isDark ? '深色' : '浅色';
    if (icon) {
      icon.style.transform = isDark ? 'rotate(180deg) scale(0.4)' : 'rotate(-180deg) scale(0.4)';
      icon.style.opacity = '0';
      setTimeout(function () {
        icon.textContent = isDark ? '\u263E' : '\u2600';
        icon.style.transform = 'rotate(0deg) scale(1)';
        icon.style.opacity = '1';
      }, 150);
    }
  }

  // ========== Core: Method ==========
  function selectMethod(method) {
    if (window.innerWidth <= 800 && (method === 'view-transition' || method === 'vt-push-pull')) method = 'css-transition';
    currentMethod = method;
    localStorage.setItem(methodKey, method);
    document.querySelectorAll('.method-pill').forEach(function (p) {
      p.classList.toggle('active', p.getAttribute('data-method') === method);
    });
    var info = methodInfo[method];
    ['methodName', 'methodDesc', 'methodSelectLabel'].forEach(function (id) {
      var el = document.getElementById(id);
      if (el) el.textContent = id === 'methodDesc' ? info.desc : info.name;
    });
    html.classList.toggle('allow-transition', method === 'css-transition');
    removeAnimationOverlays();
  }

  // ========== Animation Helpers ==========
  const freezeProps = ['background-color','color','border-color','border-top-color','border-bottom-color','border-left-color','border-right-color','box-shadow','opacity','fill','stroke','background-image','background'];
  const freezeVars = ['--bg','--bg-secondary','--bg-tertiary','--text','--text-secondary','--text-tertiary','--border','--primary','--primary-hover','--primary-light','--accent','--card-shadow','--sidebar-bg','--toggle-bg','--success','--danger','--code-bg','--overlay-bg'];

  function freezeElement(el) {
    if (el.nodeType !== 1) return;
    var cs = getComputedStyle(el);
    freezeProps.forEach(function (p) { var v = cs.getPropertyValue(p); if (v && v !== 'none' && v !== 'transparent' && !/^rgba\(0,\s*0,\s*0,\s*0/.test(v) && !/^#0{3,6}$/i.test(v)) el.style.setProperty(p, v); });
    freezeVars.forEach(function (v) { var val = cs.getPropertyValue(v); if (val) el.style.setProperty(v, val); });
    Array.from(el.children).forEach(freezeElement);
  }

  function removeAnimationOverlays() {
    document.querySelectorAll('.theme-overlay,.flip-container,#vt-style').forEach(function (el) { el.remove(); });
    document.querySelectorAll('div[style*="z-index: 9999"],div[style*="z-index:9999"]').forEach(function (el) {
      if (!el.id && (!el.className || el.className === '')) el.remove();
    });
  }

  function createFrozenPageClone() {
    var bodyRect = document.body.getBoundingClientRect();
    var wrapper = document.createElement('div');
    wrapper.style.cssText = 'position:fixed;top:0;left:0;right:0;bottom:0;z-index:9999;overflow:hidden;pointer-events:none;visibility:hidden';
    var clone = document.body.cloneNode(true);
    clone.querySelectorAll('script,.theme-overlay,.flip-container,#vt-style').forEach(function (el) { el.remove(); });
    clone.style.cssText = 'overflow:hidden;width:' + bodyRect.width + 'px;height:' + bodyRect.height + 'px;position:relative;left:' + (-bodyRect.left) + 'px;top:' + (-bodyRect.top) + 'px;margin:0';
    var cc = clone.querySelector('.content');
    if (cc) { cc.style.overflow = 'hidden'; cc.style.maxHeight = 'none'; }
    wrapper.appendChild(clone);
    document.body.appendChild(wrapper);
    freezeElement(clone);
    // 状态栏的 dark 样式使用了 !important，会覆盖冻结的内联样式
    // 导致切深色时状态栏在动画完成前就变黑，这里显式用 !important 加固
    var sb = clone.querySelector('.status-bar-safe-area');
    if (sb) {
      var bg = getComputedStyle(sb).getPropertyValue('background-color');
      if (bg && bg !== 'transparent' && bg !== 'rgba(0, 0, 0, 0)') {
        sb.style.setProperty('background-color', bg, 'important');
      }
    }
    document.body.removeChild(wrapper);
    wrapper.style.backgroundColor = clone.style.backgroundColor || 'inherit';
    wrapper.style.visibility = '';
    return wrapper;
  }

  var animations = {
    'css-transition': function () { toggleTheme(); },
    'view-transition': function (e) {
      if (document.startViewTransition) {
        var pos = { x: e && e.clientX != null ? e.clientX : window.innerWidth / 2, y: e && e.clientY != null ? e.clientY : window.innerHeight / 2 };
        var s = document.createElement('style'); s.id = 'vt-style';
        s.textContent = '::view-transition-old(root){animation:vt-fade-out 1s cubic-bezier(0.4,0,0.2,1) both}::view-transition-new(root){animation:vt-clip-in 1s cubic-bezier(0.4,0,0.2,1) both}@keyframes vt-fade-out{from{opacity:1}to{opacity:0}}@keyframes vt-clip-in{from{clip-path:circle(0 at ' + pos.x + 'px ' + pos.y + 'px)}to{clip-path:circle(150% at ' + pos.x + 'px ' + pos.y + 'px)}}';
        document.head.appendChild(s);
        document.startViewTransition(function () { toggleTheme(); }).finished.finally(function () { s.textContent = ''; });
      } else { toggleTheme(); }
    },
    'fade': function () {
      removeAnimationOverlays();
      var f = createFrozenPageClone();
      var s = document.createElement('style'); s.textContent = '@keyframes f-fade{from{opacity:1}to{opacity:0}}';
      document.head.appendChild(s); document.body.appendChild(f); f.offsetHeight;
      toggleTheme();
      f.style.animation = 'f-fade 1s ease forwards';
      f.addEventListener('animationend', function () { s.remove(); f.remove(); }, { once: true });
    },
    'slide': function () {
      removeAnimationOverlays();
      var goingDark = !isDark, dir = goingDark ? '-100%' : '100%';
      var f = createFrozenPageClone();
      var s = document.createElement('style'); s.textContent = '@keyframes s-slide{from{transform:translateX(0)}to{transform:translateX(' + dir + ')}}';
      document.head.appendChild(s); document.body.appendChild(f); f.offsetHeight;
      toggleTheme();
      f.style.animation = 's-slide 1s cubic-bezier(0.4,0,0.2,1) forwards';
      f.addEventListener('animationend', function () { s.remove(); f.remove(); }, { once: true });
    },
    'vt-push-pull': function (e) {
      var goingDark = !isDark;
      if (goingDark && document.startViewTransition) {
        var pos = { x: e && e.clientX != null ? e.clientX : window.innerWidth / 2, y: e && e.clientY != null ? e.clientY : window.innerHeight / 2 };
        var s = document.createElement('style'); s.id = 'vt-style';
        s.textContent = '::view-transition-old(root){animation:vt-fade 1s cubic-bezier(0.4,0,0.2,1) both}::view-transition-new(root){animation:vt-expand 1s cubic-bezier(0.4,0,0.2,1) both}@keyframes vt-fade{from{opacity:1}to{opacity:0}}@keyframes vt-expand{from{clip-path:circle(0 at ' + pos.x + 'px ' + pos.y + 'px)}to{clip-path:circle(150% at ' + pos.x + 'px ' + pos.y + 'px)}}';
        document.head.appendChild(s);
        document.startViewTransition(function () { toggleTheme(); }).finished.finally(function () { s.textContent = ''; });
      } else if (!goingDark) {
        removeAnimationOverlays();
        var pos = { x: e && e.clientX != null ? e.clientX : window.innerWidth / 2, y: e && e.clientY != null ? e.clientY : window.innerHeight / 2 };
        var f = createFrozenPageClone();
        var s = document.createElement('style'); s.textContent = '@keyframes c-shrink{from{clip-path:circle(150% at ' + pos.x + 'px ' + pos.y + 'px)}to{clip-path:circle(0 at ' + pos.x + 'px ' + pos.y + 'px)}}';
        document.head.appendChild(s); document.body.appendChild(f); toggleTheme();
        f.style.animation = 'c-shrink 1s cubic-bezier(0.4,0,0.2,1) forwards';
        f.addEventListener('animationend', function () { s.remove(); f.remove(); }, { once: true });
      } else { toggleTheme(); }
    },
    'flip': function () {
      removeAnimationOverlays();
      var oldPage = createFrozenPageClone();
      toggleTheme();
      var newPage = createFrozenPageClone();
      toggleTheme();
      var bg = getComputedStyle(html).getPropertyValue('--bg').trim() || '#fff';
      var card = document.createElement('div'); card.style.cssText = 'position:fixed;top:0;left:0;right:0;bottom:0;z-index:9999;perspective:1200px;overflow:hidden;pointer-events:none;background:' + bg;
      var inner = document.createElement('div'); inner.style.cssText = 'width:100%;height:100%;position:relative;transform-style:preserve-3d';
      var front = document.createElement('div'); front.style.cssText = 'position:absolute;top:0;left:0;right:0;bottom:0;backface-visibility:hidden;overflow:hidden';
      var back = document.createElement('div'); back.style.cssText = 'position:absolute;top:0;left:0;right:0;bottom:0;backface-visibility:hidden;overflow:hidden;transform:rotateY(180deg)';
      front.appendChild(oldPage); back.appendChild(newPage);
      inner.appendChild(front); inner.appendChild(back); card.appendChild(inner);
      document.body.appendChild(card); card.offsetHeight;
      toggleTheme();
      var s = document.createElement('style'); s.textContent = '@keyframes fl-card{from{transform:rotateY(0deg)}to{transform:rotateY(180deg)}}';
      document.head.appendChild(s);
      inner.style.animation = 'fl-card 1s cubic-bezier(0.4,0,0.2,1) forwards';
      inner.addEventListener('animationend', function () { s.remove(); card.remove(); }, { once: true });
      setTimeout(function () { s.remove(); card.remove(); }, 2000);
    },
    'wipe': function () {
      removeAnimationOverlays();
      var goingDark = !isDark;
      var f = createFrozenPageClone();
      var kf = goingDark ? '@keyframes w-wipe{from{clip-path:inset(0 0 0 0)}to{clip-path:inset(0 100% 0 0)}}' : '@keyframes w-wipe{from{clip-path:inset(0 0 0 0)}to{clip-path:inset(0 0 0 100%)}}';
      var s = document.createElement('style'); s.textContent = kf;
      document.head.appendChild(s); document.body.appendChild(f); f.offsetHeight;
      toggleTheme();
      f.style.animation = 'w-wipe 1s cubic-bezier(0.4,0,0.2,1) forwards';
      f.addEventListener('animationend', function () { s.remove(); f.remove(); }, { once: true });
    }
  };

  // ========== Public API ==========
  window.ThemeManager = {
    toggleTheme: function (eventArgs) {
      if (isAnimating) return;
      isAnimating = true;
      removeAnimationOverlays();
      try { var fn = animations[currentMethod]; if (fn) fn(eventArgs); }
      catch (err) { isAnimating = false; throw err; }
      setTimeout(function () { isAnimating = false; }, 1000);
    },
    selectMethod: function (method) { selectMethod(method); },
    setNativeSafeAreas: function (top, bottom) {
      if (top > 0) html.style.setProperty('--safe-top', top + 'px');
      if (bottom > 0) html.style.setProperty('--safe-bottom', bottom + 'px');
    },
    ensureReady: function () {
      if (document.getElementById('themeToggle') && document.querySelectorAll('.method-pill').length > 0) {
        if (isDark) html.classList.add('dark');
        selectMethod(currentMethod);
      }
    },
    openSheet: function () { var el = document.getElementById('sheetOverlay'); if (el) el.classList.add('open'); },
    closeSheet: function () { var el = document.getElementById('sheetOverlay'); if (el) el.classList.remove('open'); },
    openDrawer: function () { var el = document.getElementById('drawerOverlay'); if (el) el.classList.add('open'); },
    closeDrawer: function () { var el = document.getElementById('drawerOverlay'); if (el) el.classList.remove('open'); },

    /**
     * 读取上次点击元素 data-method 属性
     */
    getClickedMethod: function () {
      var el = document.activeElement;
      return el ? el.getAttribute('data-method') || '' : '';
    },

    lockBodyScroll: function () {
      if (document.body.style.position === 'fixed') return;
      window._scrollY = window.scrollY;
      document.body.style.position = 'fixed';
      document.body.style.top = '-' + window._scrollY + 'px';
      document.body.style.left = '0';
      document.body.style.right = '0';
    },
    unlockBodyScroll: function () {
      if (document.body.style.position !== 'fixed') return;
      var scrollY = window._scrollY || 0;
      document.body.style.position = '';
      document.body.style.top = '';
      document.body.style.left = '';
      document.body.style.right = '';
      window.scrollTo(0, scrollY);
      window._scrollY = null;
    }
  };

  // 键盘快捷键
  document.addEventListener('keydown', function (e) {
    if ((e.key === 't' || e.key === 'T') && !e.ctrlKey && !e.metaKey) {
      window.ThemeManager.toggleTheme({ clientX: window.innerWidth / 2, clientY: window.innerHeight / 2 });
    }
    if (e.key === 'Escape') {
      window.ThemeManager.closeSheet();
      window.ThemeManager.closeDrawer();
    }
  });

})();
