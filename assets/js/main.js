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

      fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' },
        body: JSON.stringify(payload)
      })
        .then(function (r) { return r.json().catch(function () { return { success: false }; }); })
        .then(function (res) {
          if (res && res.success) {
            form.reset();
            if (tip) {
              tip.textContent = '提交成功，24 小时内响应，48 小时内给出书面判断。';
              tip.style.color = '#1F9D6B';
            }
          } else {
            if (tip) {
              tip.textContent = '提交未成功，请直接致电 136 0836 8885 或发邮件至 waxan@waxan.cn。';
              tip.style.color = '#C0392B';
            }
          }
        })
        .catch(function () {
          if (tip) {
            tip.textContent = '网络异常，提交未成功，请直接致电 136 0836 8885 或发邮件至 waxan@waxan.cn。';
            tip.style.color = '#C0392B';
          }
        })
        .finally(function () {
          if (btn) { btn.disabled = false; btn.style.opacity = ''; }
        });
    });
  }

  /* ---------- 8. 当前页导航高亮 ---------- */
  function initActive() {
    var path = location.pathname.split('/').pop() || 'index.html';
    document.querySelectorAll('.menu > li > a').forEach(function (a) {
      var href = (a.getAttribute('href') || '').split('#')[0];
      if (href && href === path) a.classList.add('is-active');
    });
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
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot);
  } else {
    boot();
  }
})();
