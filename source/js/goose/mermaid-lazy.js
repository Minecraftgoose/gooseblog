/**
 * mermaid 按需加载器 —— 首页性能补丁
 *
 * 主题原来在 scripts.ejs 里无条件 renderJS('libs/mermaid.min.js')，
 * 那是 2.5MB 的 JS，首页 / 归档 / 标签页一张图表都没有，照样下载、解析、
 * 编译，首屏最吃 CPU 的就是它。现在改成：只有页面里真的出现 .mermaid
 * 才动态插 <script> 去取，取一次后 window.mermaid 常驻，后续换页复用。
 *
 * 与主题的配合：
 *   · 主题 main.js 的 initPage() 每次都会跑 initMermaid()，它检查
 *     window.mermaid 存在才渲染。所以本加载器就绪后，主题自己会接管。
 *   · 本加载器只在「库刚就绪、主题那次 initPage 已经跑完」的竞态下补一次渲染，
 *     用 .mermaid[data-processed] 判重，绝不重复渲染。
 *   · 深浅色切换由主题 lightDarkSwitch 的 mermaidInit() 处理（它同样检查
 *     window.mermaid），不需要这里插手。
 *
 * 路径写死 /js/build/libs/mermaid.min.js：对应 theme.cdn.enable = false 时
 * renderJS 的输出。这个文件从不改动，吃 /js/* 的一年 immutable 正合适。
 */
(function () {
  var SRC = '/js/build/libs/mermaid.min.js';
  var loading = false;

  function themeName() {
    var dark = document.documentElement.classList.contains('dark') ||
               document.documentElement.classList.contains('dark-mode');
    return dark ? 'dark' : 'default';
  }

  /** 库就绪但主题那次 initPage 已经跑过时，补一次渲染 */
  function renderIfNeeded() {
    if (!window.mermaid || !document.querySelector('.mermaid')) return;
    if (document.querySelector('.mermaid[data-processed]')) return; // 主题已渲染过
    try {
      var t = themeName();
      window.mermaid.initialize({ theme: t, startOnLoad: false });
      window.mermaid.init({ theme: t }, document.querySelectorAll('.mermaid'));
    } catch (e) {
      // 渲染失败不影响页面其余部分
    }
  }

  function ensure() {
    if (!document.querySelector('.mermaid')) return;
    if (window.mermaid) { renderIfNeeded(); return; }
    if (loading) return;
    loading = true;
    var s = document.createElement('script');
    s.src = SRC;
    s.async = true;
    s.onload = function () { loading = false; renderIfNeeded(); };
    s.onerror = function () { loading = false; }; // 挂了就保持代码块原样，静默降级
    document.head.appendChild(s);
  }

  function boot() { ensure(); }
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot);
  } else {
    boot();
  }

  // swup 单页跳转：新页面可能带图表
  function onSwupReady(e) {
    var swup = (e && e.detail && e.detail.swup) || window.swup;
    if (!swup || !swup.hooks) return;
    swup.hooks.on('page:view', function () { setTimeout(ensure, 60); });
  }
  if (window.swup && window.swup.hooks) {
    onSwupReady();
  } else {
    window.addEventListener('redefine:swup:ready', onSwupReady, { once: true });
  }
})();
