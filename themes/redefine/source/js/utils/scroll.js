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

const updateScrollProgressBar = (ctx, percent) => {
  if (ctx?.isHasScrollProgressBar && ctx.scrollProgressBar_dom) {
    const progressPercent = percent.toFixed(3);
    const visibility = percent === 0 ? "hidden" : "visible";

    ctx.scrollProgressBar_dom.style.visibility = visibility;
    ctx.scrollProgressBar_dom.style.width = `${progressPercent}%`;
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
    percentDom.innerHTML = percent.toFixed(0);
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

    ctx.pageTop_dom.classList.toggle("hide", hidePageTop);
  } else {
    ctx.pageTop_dom.classList.remove("hide");
  }
};

export const updateScrollStyle = (ctx) => {
  if (!ctx) {
    return;
  }

  const scrollTop = window.pageYOffset || document.documentElement.scrollTop;
  const scrollHeight = document.documentElement.scrollHeight;
  const clientHeight = window.innerHeight || document.documentElement.clientHeight;
  const percent = calculatePercentage(scrollTop, scrollHeight, clientHeight);

  updateScrollProgressBar(ctx, percent);
  updateScrollPercent(ctx, percent);
  updatePageTopVisibility(ctx, scrollTop, clientHeight);

  ctx.prevScrollValue = scrollTop;
};

/**
 * 首页背景的"滚动后变糊"改成"滚动后压暗"。
 *
 * 原实现每次滚动（20ms debounce）都在 rAF 里给整屏 fixed 背景写
 * filter: blur(15px)。那是一张铺满视口、还带 scale-125 + will-change-transform
 * 的合成层，实时高斯模糊要每帧重算，滚动时 GPU/CPU 直接拉满 —— 首页卡顿的主因之一。
 *
 * 现在只做两件事：
 *   1. 只在跨越阈值的那一刻切换一次 class（CSS 用半透明遮罩做视觉近似，零模糊计算）
 *   2. 状态没变就直接 return，连 classList 都不碰
 */
export const updateHomeBannerBlur = (ctx) => {
  if (!ctx?.homeBannerBackground_dom) {
    return;
  }

  if (theme.home_banner.style === "fixed" && location.pathname === config.root) {
    const scrollY = window.scrollY || window.pageYOffset;
    const dimmed = scrollY >= ctx.triggerViewHeight;
    const el = ctx.homeBannerBackground_dom;
    if (el.dataset.bannerDimmed === String(dimmed)) return;
    el.dataset.bannerDimmed = String(dimmed);
    el.classList.toggle("is-dimmed", dimmed);
  }
};
