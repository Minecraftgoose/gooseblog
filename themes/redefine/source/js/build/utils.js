/* 与 source/js/utils.js 逐字一致（仅多本行注释）。
   npm run build 不会重新生成 build/，这里是随仓库提交的实际运行文件；
   不压缩是为了让滚动性能补丁与源码语义完全一致，便于核对。 */
import {
  updateScrollStyle,
  updateHomeBannerBlur,
  refreshScrollMetrics,
} from "./utils/scroll.js";
import {
  initFontSizeAdjust,
  initGoComment,
  initToolsListToggle,
  updateAutoHideTools,
} from "./utils/sideTools.js";
import {
  initHomeBannerHeight,
  initPageHeightHandle,
  relativeTimeInHome,
} from "./utils/layout.js";

let activeUtils = null;
let didInitScroll = false;

const debounce = (func, delay) => {
  let timer;
  return (...args) => {
    clearTimeout(timer);
    timer = setTimeout(() => func(...args), delay);
  };
};

/**
 * 原来每来一个 scroll 事件就同步跑一遍：
 *   updateScrollStyle() 读 documentElement.scrollHeight（强制布局）
 *   updateAutoHideTools() 读 body.scrollHeight（又一次强制布局）
 * 然后写一堆 DOM —— 滚动时读写交替，典型 layout thrash。
 * 现在用 rAF 把一帧内的多次 scroll 合成一次，且监听器 passive，
 * 浏览器不必等 JS 就能继续合成滚动。
 */
let scrollFrame = 0;
const handleScroll = () => {
  if (!activeUtils || scrollFrame) return;
  scrollFrame = requestAnimationFrame(() => {
    scrollFrame = 0;
    if (!activeUtils) return;
    activeUtils.updateScrollStyle();
    activeUtils.updateAutoHideTools();
  });
};

const handleHomeBannerBlur = () => {
  if (!activeUtils) {
    return;
  }

  activeUtils.updateHomeBannerBlur();
};

const registerScrollHandlers = (signal) => {
  if (didInitScroll || !signal) {
    return;
  }

  didInitScroll = true;
  window.addEventListener("scroll", handleScroll, { signal, passive: true });
  // 只是切一个 class、且函数内部有状态判重，没必要 20ms 一次
  window.addEventListener("scroll", debounce(handleHomeBannerBlur, 60), {
    signal,
    passive: true,
  });
};

export const initUtilsGlobals = ({ signal } = {}) => {
  registerScrollHandlers(signal);
};

export const initUtilsPage = ({ signal } = {}) => {
  const context = {
    html_root_dom: document.querySelector("html"),
    pageTop_dom: document.querySelector(".main-content-header"),
    homeBanner_dom: document.querySelector(".home-banner-container"),
    homeBannerBackground_dom: document.querySelector(".home-banner-background"),
    scrollProgressBar_dom: document.querySelector(".scroll-progress-bar"),
    backToTopButton_dom: document.querySelector(".tool-scroll-to-top"),
    toolsList: document.querySelector(".hidden-tools-list"),
    toggleButton: document.querySelector(".toggle-tools-list"),
    fontAdjPlus_dom: document.querySelector(".tool-font-adjust-plus"),
    fontAdMinus_dom: document.querySelector(".tool-font-adjust-minus"),

    innerHeight: window.innerHeight,
    prevScrollValue: 0,
    triggerViewHeight: 0.5 * window.innerHeight,

    isHasScrollProgressBar: theme.global.scroll_progress.bar === true,
    isHasScrollPercent: theme.global.scroll_progress.percentage === true,
  };

  // 页面尺寸在换页时读一次，滚动帧里复用缓存（见 utils/scroll.js）
  refreshScrollMetrics(context);
  const metrics = () => ({
    docHeight: context.cachedDocHeight,
    clientHeight: context.cachedClientHeight,
  });

  activeUtils = {
    updateScrollStyle: () => updateScrollStyle(context),
    updateAutoHideTools: () => updateAutoHideTools(metrics()),
    updateHomeBannerBlur: () => updateHomeBannerBlur(context),
  };

  updateAutoHideTools(metrics());

  initToolsListToggle(context, signal);
  initFontSizeAdjust(context, signal);
  initGoComment(signal);

  initPageHeightHandle(context);
  initHomeBannerHeight(context);
  relativeTimeInHome();
};
