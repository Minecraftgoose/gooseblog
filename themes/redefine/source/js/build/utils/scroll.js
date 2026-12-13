/* 与 source/js/utils/scroll.js 逐字一致（仅多本行注释）。
   npm run build 不会重新生成 build/，这里是随仓库提交的实际运行文件；
   不压缩是为了让滚动性能补丁与源码语义完全一致，便于核对。 */
const calculatePercentage = (scrollTop, scrollHeight, clientHeight) => {
  let percentageValue = Math.round(
    (scrollTop / (scrollHeight - clientHeight)) * 100,
  );
  if (
    isNaN(percentageValue) ||
    percentageValue < 0 ||
    !isFinite(percentageValue)
  ) {
    percentageValue = 0;
  } else if (percentageValue > 100) {
    percentageValue = 100;
  }
  return percentageValue;
};

/**
 * 读取页面尺寸会强制浏览器完成一次布局（layout thrash）。
 * 滚动帧里读它等于每帧同步重排，所以缓存起来，只在页面尺寸真的变化时刷新。
 * ctx 每次 initUtilsPage() 都会重建 → swup 换页自动重算。
 */
export const refreshScrollMetrics = (ctx) => {
  if (!ctx) return;
  ctx.cachedClientHeight = window.innerHeight || document.documentElement.clientHeight;
  ctx.cachedScrollHeight = document.documentElement.scrollHeight;
  ctx.cachedDocHeight = document.body.scrollHeight;
  ctx.metricsAt = Date.now();
};

const ensureScrollMetrics = (ctx) => {
  const now = Date.now();
  // 懒加载图片让页面变高时，最多每 600ms 重读一次，而不是每帧
  if (!ctx.cachedScrollHeight || now - (ctx.metricsAt || 0) > 600) {
    refreshScrollMetrics(ctx);
  }
};

const updateScrollProgressBar = (ctx, percent) => {
  if (ctx?.isHasScrollProgressBar && ctx.scrollProgressBar_dom) {
    const el = ctx.scrollProgressBar_dom;
    const visibility = percent === 0 ? "hidden" : "visible";
    if (el.style.visibility !== visibility) el.style.visibility = visibility;

    // 纯合成：scaleX 不触发布局；改 width 会配合 CSS 的 width transition
    // 每帧重新插值重绘（JS 每帧写新值，transition 永远追不上）。
    const scale = (percent / 100).toFixed(4);
    if (el.dataset.progress !== scale) {
      el.dataset.progress = scale;
      el.style.transform = `scaleX(${scale})`;
    }
  }
};

const updateScrollPercent = (ctx, percent) => {
  if (ctx?.isHasScrollPercent && ctx.backToTopButton_dom) {
    const percentDom = ctx.backToTopButton_dom.querySelector(".percent");
    if (!percentDom) {
      return;
    }
    const showButton = percent !== 0 && percent !== undefined;

    ctx.backToTopButton_dom.classList.toggle("show", showButton);
    const text = percent.toFixed(0);
    if (percentDom.textContent !== text) percentDom.textContent = text;
  }
};

const updatePageTopVisibility = (ctx, scrollTop, clientHeight) => {
  if (!ctx?.pageTop_dom) {
    return;
  }

  if (theme.navbar.auto_hide) {
    const prevScrollValue = ctx.prevScrollValue;
    const hidePageTop =
      prevScrollValue > clientHeight && scrollTop > prevScrollValue;

    const state = String(hidePageTop);
    if (ctx.pageTop_dom.dataset.topHidden !== state) {
      ctx.pageTop_dom.dataset.topHidden = state;
      ctx.pageTop_dom.classList.toggle("hide", hidePageTop);
    }
  } else if (ctx.pageTop_dom.classList.contains("hide")) {
    ctx.pageTop_dom.classList.remove("hide");
  }
};

export const updateScrollStyle = (ctx) => {
  if (!ctx) {
    return;
  }

  // 用 ?? 而非 ||：scrollY / pageYOffset 为 0 是合法值，不该回退到别的来源
  const scrollTop = window.pageYOffset ?? document.documentElement.scrollTop;
  ensureScrollMetrics(ctx);
  const percent = calculatePercentage(
    scrollTop,
    ctx.cachedScrollHeight,
    ctx.cachedClientHeight,
  );

  updateScrollProgressBar(ctx, percent);
  updateScrollPercent(ctx, percent);
  updatePageTopVisibility(ctx, scrollTop, ctx.cachedClientHeight);

  ctx.prevScrollValue = scrollTop;
};

/**
 * 首页背景的"滚动后变糊"改成"滚动后压暗"。
 *
 * 原实现每次滚动都在 rAF 里给整屏 fixed 背景写 filter: blur(15px)，
 * 实时高斯模糊要每帧重算整屏纹理 —— 首页卡顿的主因之一。
 * 现在只在跨越阈值的那一刻切换一次 class（CSS 半透明遮罩，零模糊计算），
 * 状态没变就直接 return。
 */
export const updateHomeBannerBlur = (ctx) => {
  if (!ctx?.homeBannerBackground_dom) {
    return;
  }

  if (theme.home_banner.style === "fixed" && location.pathname === config.root) {
    const scrollY = window.scrollY ?? window.pageYOffset;
    const dimmed = scrollY >= ctx.triggerViewHeight;
    const el = ctx.homeBannerBackground_dom;
    if (el.dataset.bannerDimmed === String(dimmed)) return;
    el.dataset.bannerDimmed = String(dimmed);
    el.classList.toggle("is-dimmed", dimmed);
  }
};
