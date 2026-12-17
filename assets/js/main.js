/* ==========================================================================
   万宣官网 · 交互脚本
   原生 JS，无依赖，零外部请求。
   ========================================================================== */
(function () {
  'use strict';

  /* ---------- 1. 移动端菜单 ---------- */
  function initMenu() {
    var burger = document.querySelector('.burger');
    var menu = document.querySelector('.menu');
    if (!burger || !menu) return;

    burger.addEventListener('click', function () {
      var open = menu.classList.toggle('is-open');
      burger.classList.toggle('is-open', open);
      burger.setAttribute('aria-expanded', open ? 'true' : 'false');
    });

    // 点击菜单项后自动收起
    menu.addEventListener('click', function (e) {
      if (e.target.tagName === 'A' && window.innerWidth <= 980) {
        menu.classList.remove('is-open');
        burger.classList.remove('is-open');
        burger.setAttribute('aria-expanded', 'false');
      }
    });

    // 视口放大回桌面端时清理状态
    window.addEventListener('resize', function () {
      if (window.innerWidth > 980) {
        menu.classList.remove('is-open');
        burger.classList.remove('is-open');
      }
    });
  }

  /* ---------- 2. 导航吸顶阴影 ---------- */
  function initStuck() {
    var nav = document.querySelector('.nav');
    if (!nav) return;
    var sentinel = document.createElement('div');
    sentinel.style.cssText = 'position:absolute;top:0;height:1px;width:1px;';
    nav.parentNode.insertBefore(sentinel, nav);

    if ('IntersectionObserver' in window) {
      new IntersectionObserver(function (entries) {
        nav.classList.toggle('is-stuck', !entries[0].isIntersecting);
      }, { threshold: 0 }).observe(sentinel);
    }
  }

  /* ---------- 3. 滚动渐显 ---------- */
  function initReveal() {
    var items = document.querySelectorAll('.rv');
    if (!items.length) return;

    if (!('IntersectionObserver' in window)) {
      items.forEach(function (el) { el.classList.add('is-in'); });
      return;
    }

    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) {
          en.target.classList.add('is-in');
          io.unobserve(en.target);
        }
      });
    }, { threshold: 0.08, rootMargin: '0px 0px -8% 0px' });

    items.forEach(function (el) { io.observe(el); });
  }

  /* ---------- 4. 数字滚动 ---------- */
  function initCount() {
    var nodes = document.querySelectorAll('[data-count]');
    if (!nodes.length) return;

    // 兜底一：脚本异常时不应露出空值或 0
    nodes.forEach(function (el) {
      var t = el.getAttribute('data-count');
      if (t !== null && el.textContent.trim() === '') el.textContent = t;
    });

    function run(el) {
      var target = parseFloat(el.getAttribute('data-count'));
      var dur = 1300;
      var dec = (target % 1 !== 0) ? 1 : 0;
      var t0 = null;
      var done = false;

      function finish() {
        if (done) return;
        done = true;
        el.textContent = target.toFixed(dec);
      }

      function step(ts) {
        if (done) return;
        if (!t0) t0 = ts;
        var p = Math.min((ts - t0) / dur, 1);
        // easeOutCubic
        var e = 1 - Math.pow(1 - p, 3);
        el.textContent = (target * e).toFixed(dec);
        if (p < 1) requestAnimationFrame(step);
        else finish();
      }
      requestAnimationFrame(step);
      // 兜底二：标签页切到后台时 rAF 会暂停，超过 2.6 秒直接写终值
      setTimeout(finish, 2600);
    }

    if (!('IntersectionObserver' in window)) {
      nodes.forEach(function (el) { el.textContent = el.getAttribute('data-count'); });
      return;
    }

    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) { run(en.target); io.unobserve(en.target); }
      });
    }, { threshold: 0.5 });

    nodes.forEach(function (el) { io.observe(el); });
  }

  /* ---------- 5. 手风琴 ---------- */
  function initAcc() {
    var qs = document.querySelectorAll('.acc-q');
    if (!qs.length) return;

    qs.forEach(function (btn) {
      btn.setAttribute('aria-expanded', 'false');
      btn.addEventListener('click', function () {
        var item = btn.closest('.acc-item');
        var panel = item.querySelector('.acc-a');
        var open = item.classList.contains('is-open');

        // 同组内互斥
        var group = item.parentNode;
        group.querySelectorAll('.acc-item.is-open').forEach(function (o) {
          o.classList.remove('is-open');
          o.querySelector('.acc-a').style.maxHeight = '';
          o.querySelector('.acc-q').setAttribute('aria-expanded', 'false');
        });

        if (!open) {
          item.classList.add('is-open');
          panel.style.maxHeight = panel.scrollHeight + 'px';
          btn.setAttribute('aria-expanded', 'true');
        }
      });
    });

    // 窗口变化时重算已展开面板高度
    window.addEventListener('resize', function () {
      document.querySelectorAll('.acc-item.is-open .acc-a').forEach(function (p) {
        p.style.maxHeight = p.scrollHeight + 'px';
      });
    });
  }

  /* ---------- 6. 返回顶部 ---------- */
  function initToTop() {
    var btn = document.querySelector('.totop');
    if (!btn) return;
    var ticking = false;

    function check() {
      btn.classList.toggle('is-show', window.pageYOffset > 640);
      ticking = false;
    }
    window.addEventListener('scroll', function () {
      if (!ticking) { requestAnimationFrame(check); ticking = true; }
    }, { passive: true });

    btn.addEventListener('click', function () {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    });
  }

  /* ---------- 7. 咨询表单（前端校验 + 提交至 Formsubmit 转发邮箱） ---------- */
  function initForm() {
    var form = document.querySelector('#inquiry-form');
    if (!form) return;

    var tip = form.querySelector('.form-result');
    var btn = form.querySelector('button[type="submit"]');
    var endpoint = form.getAttribute('action') || '';

    form.addEventListener('submit', function (e) {
      e.preventDefault();

      var d = new FormData(form);
      var name = (d.get('name') || '').toString().trim();
      var org = (d.get('org') || '').toString().trim();
      var phone = (d.get('phone') || '').toString().trim();
      var type = (d.get('type') || '').toString().trim();
      var budget = (d.get('budget') || '').toString().trim();
      var msg = (d.get('msg') || '').toString().trim();

      if (!name || !org || !phone) {
        if (tip) {
          tip.textContent = '请填写姓名、单位名称与联系电话，便于我们回电。';
          tip.style.color = '#C0392B';
        }
        return;
      }
      if (!/^[\d\-+\s()]{7,20}$/.test(phone)) {
        if (tip) {
          tip.textContent = '联系电话格式有误，请检查后重新提交。';
          tip.style.color = '#C0392B';
        }

        return;
      }

      var consent = form.querySelector('#f-consent');
      if (consent && !consent.checked) {
        if (tip) {
          tip.textContent = '请先阅读并同意《隐私政策》，勾选后再提交。';
          tip.style.color = '#C0392B';
        }
        return;
      }

      // 组装提交数据（含 _subject / _captcha / _template 等隐藏控制字段）
      var payload = {};
      d.forEach(function (v, k) { payload[k] = v; });

      if (btn) { btn.disabled = true; btn.style.opacity = '.65'; }
      if (tip) { tip.textContent = '提交中，请稍候…'; tip.style.color = '#2b3a55'; }

      // 第三方表单服务偶发无响应，加 12 秒超时，避免访客长时间干等
      var ctrl = ('AbortController' in window) ? new AbortController() : null;
      var timer = ctrl ? setTimeout(function () { ctrl.abort(); }, 12000) : null;

      function fallback(msg) {
        if (timer) clearTimeout(timer);
        if (btn) { btn.disabled = false; btn.style.opacity = ''; }
        if (tip) {
          tip.textContent = msg +
            '你填写的内容没有丢——点下面的按钮可直接用邮件发送，内容已为你填好；也可以致电 136 0836 8885。';
          tip.style.color = '#C0392B';
        }
        showMailFallback(form, payload);
      }

      fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' },
        body: JSON.stringify(payload),
        signal: ctrl ? ctrl.signal : undefined
      })
        .then(function (r) { return r.json().catch(function () { return { success: false }; }); })
        .then(function (res) {
          if (timer) clearTimeout(timer);
          // 注意：FormSubmit 返回的 success 是字符串 "true"/"false"，
          // Boolean("false") 为真，必须严格比较，否则会被拒的提交误报成功
          var ok = res && String(res.success) === 'true';
          if (ok) {
            form.reset();
            hideMailFallback();
            if (tip) {
              tip.textContent = '提交成功，24 小时内响应，48 小时内给出书面判断。';
              tip.style.color = '#1F9D6B';
            }
          } else {
            var msg = (res && res.message) ? String(res.message) : '';
            var friendly = '';
            if (/activ/i.test(msg)) friendly = '该表单尚未在邮箱中完成激活确认。';
            else if (/referer|web server/i.test(msg)) friendly = '页面来源校验未通过。';
            else if (/not formatted/i.test(msg)) friendly = '表单配置有误，请联系我们。';
            else friendly = '提交未成功。';
            fallback(friendly);
          }
        })
        .catch(function (e) {
          var timedOut = e && (e.name === 'AbortError' || e.code === 20);
          fallback(timedOut ? '提交超时。' : '网络异常，提交未成功。');
        });
    });
  }

  /* ---------- 7b. 表单兜底：改用本机邮件客户端发送 ---------- */
  function showMailFallback(form, payload) {
    if (document.getElementById('form-mail-fallback')) return;
    var order = ['name', 'company', 'phone', 'email', 'msg'];
    var labels = {
      name: '姓名', company: '单位', phone: '电话', email: '邮箱', msg: '项目情况'
    };
    var lines = [];
    order.forEach(function (k) {
      if (payload[k]) lines.push(labels[k] + '：' + payload[k]);
    });
    lines.push('');
    lines.push('（本邮件由官网表单自动生成）');

    var box = document.createElement('div');
    box.id = 'form-mail-fallback';
    box.className = 'form-fallback';
    box.innerHTML =
      '<a class="btn btn--gold" href="mailto:waxan@waxan.cn?subject=' +
      encodeURIComponent('官网项目咨询｜' + (payload.company || '') + ' ' + (payload.name || '')) +
      '&body=' + encodeURIComponent(lines.join('\n')) +
      '">用邮件发送给我</a>' +
      '<span class="form-fallback-tip">点击后会打开邮件客户端，内容已自动填好，发送即可。</span>';
    form.insertAdjacentElement('afterend', box);
  }

  function hideMailFallback() {
    var box = document.getElementById('form-mail-fallback');
    if (box && box.parentNode) box.parentNode.removeChild(box);
  }

  /* ---------- 8. 当前页导航高亮 ---------- */
  function initActive() {
    var path = location.pathname.split('/').pop() || 'index.html';
    document.querySelectorAll('.menu > li > a').forEach(function (a) {
      var href = (a.getAttribute('href') || '').split('#')[0];
      if (href && href === path) a.classList.add('is-active');
    });
  }

  /* ---------- 9. 首屏风车：JS 逐帧驱动匀速旋转 ---------- */
  /* 用 rAF 直接算角度改 transform，不走 CSS animation，
     系统"减弱动态效果"无法干预，所有访客都能看到风车旋转 */
  function initWindmill() {
    var img = document.querySelector('.windmill-img');
    if (!img) return;
    var PERIOD = 14000; // 14 秒一圈，顺时针
    var start = null;
    function frame(ts) {
      if (start === null) start = ts;
      var deg = ((ts - start) % PERIOD) / PERIOD * 360;
      img.style.transform = 'rotate(' + deg + 'deg)';
      requestAnimationFrame(frame);
    }
    requestAnimationFrame(frame);
  }

  /* ---------- 10. 万宣司歌：首次交互淡入一次 + 风车点击切换 ---------- */
  /* 浏览器禁止零交互自动出声，故首次用户交互后淡入播放一次；
     风车可点击播放/暂停，随时可控。音频用 m4a，全平台兼容。 */
  function initSong() {
    var audio = new Audio('assets/audio/waxan-theme.m4a?v=202612171200');
    audio.preload = 'none';
    audio.volume = 0;
    audio.loop = false;

    var autoPlayed = false;
    var userToggled = false;
    var badge = document.getElementById('songBadge');
    var btn = document.getElementById('songToggle');

    function setBadge(playing) {
      if (!badge) return;
      badge.classList.toggle('is-playing', !!playing);
    }
    function fade(to, cb) {
      var step = 0.05, v = audio.volume;
      var id = setInterval(function () {
        v += (to > v ? step : -step);
        if ((to > v) ? v >= to : v <= 0.001) {
          v = to; clearInterval(id); audio.volume = v; if (cb) cb();
        } else { audio.volume = Math.max(0, Math.min(1, v)); }
      }, 180);
    }
    function playOnce() {
      audio.play().then(function () { fade(0.34); setBadge(true); })
        .catch(function () {});
    }

    // 风车 / 徽标点击：播放或暂停（用户主动，最高优先）
    function toggleSong(e) {
      if (e) e.preventDefault();
      userToggled = true;
      if (audio.paused) {
        audio.play().then(function () { fade(0.5); setBadge(true); }).catch(function () {});
      } else {
        fade(0, function () { audio.pause(); }); setBadge(false);
      }
    }
    if (btn) btn.addEventListener('click', toggleSong);
    if (badge) {
      badge.addEventListener('click', toggleSong);
      badge.addEventListener('keydown', function (e) {
        if (e.key === 'Enter' || e.key === ' ') toggleSong(e);
      });
    }

    // 首次交互：若用户尚未主动操作过，淡入播放一次
    var onFirst = function () {
      if (autoPlayed || userToggled) { remove(); return; }
      autoPlayed = true;
      remove();
      // 略延迟，避免与点击动作本身冲突
      setTimeout(playOnce, 350);
    };
    var events = ['click', 'touchstart', 'keydown', 'wheel', 'scroll'];
    function remove() { events.forEach(function (ev) { document.removeEventListener(ev, onFirst, { passive: true }); }); }
    events.forEach(function (ev) { document.addEventListener(ev, onFirst, { passive: true }); });

    // 结束时复位徽标
    audio.addEventListener('ended', function () { setBadge(false); audio.volume = 0; });
  }

  /* ---------- 11. 关于页：歌词版按钮 ---------- */
  function initSongLyrics() {
    var btn = document.getElementById('songPlayLyrics');
    var video = document.getElementById('songVideo');
    if (!btn || !video) return;
    btn.addEventListener('click', function () {
      if (video.paused) { video.play().then(function () { btn.textContent = '❚❚ 暂停'; }).catch(function () {}); }
      else { video.pause(); btn.textContent = '▶ 播放歌词版'; }
    });
    video.addEventListener('ended', function () { btn.textContent = '▶ 播放歌词版'; });
    video.addEventListener('pause', function () { btn.textContent = '▶ 播放歌词版'; });
    video.addEventListener('play', function () { btn.textContent = '❚❚ 暂停'; });
  }

  /* ---------- 启动 ---------- */
  function boot() {
    initMenu();
    initStuck();
    initReveal();
    initCount();
    initAcc();
    initToTop();
    initForm();
    initActive();
    initWindmill();
    initSong();
    initSongLyrics();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot);
  } else {
    boot();
  }
})();
