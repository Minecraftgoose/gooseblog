/* 与 source/js/utils/sideTools.js 逐字一致（仅多本行注释）。
   npm run build 不会重新生成 build/，这里是随仓库提交的实际运行文件；
   不压缩是为了让滚动性能补丁与源码语义完全一致，便于核对。 */
import { getStyleStatus, updateStyleStatus } from "../state/styleStatus.js";

/**
 * 首页滚动性能补丁：
 * 原来每个 scroll 帧都读 document.body.scrollHeight（强制布局），
 * 并且无条件对工具栏做 classList.add/remove。
 * 现在尺寸由 utils.js 传缓存值进来，且只在状态翻转时才动 DOM。
 */
export const updateAutoHideTools = (metrics) => {
  const y = window.scrollY;
  const height = metrics?.docHeight ?? document.body.scrollHeight;
  const windowHeight = metrics?.clientHeight ?? window.innerHeight;
  const toolList = document.getElementsByClassName("right-side-tools-container");
  const aplayer = document.getElementById("aplayer");

  let shouldHide;
  if (y <= 100 && location.pathname === config.root) {
    shouldHide = true;
  } else if (y + windowHeight >= height - 20) {
    shouldHide = true;
  } else {
    shouldHide = false;
  }

  const state = String(shouldHide);
  for (let i = 0; i < toolList.length; i++) {
    const tools = toolList[i];
    if (tools.dataset.toolsHidden !== state) {
      tools.dataset.toolsHidden = state;
      tools.classList.toggle("hide", shouldHide);
    }
  }
  if (aplayer !== null && aplayer.dataset.toolsHidden !== state) {
    aplayer.dataset.toolsHidden = state;
    aplayer.classList.toggle("hide", shouldHide);
  }
};

export const initToolsListToggle = (ctx, signal) => {
  if (!ctx?.toolsList || !ctx?.toggleButton) {
    return;
  }

  if (theme.global.side_tools && theme.global.side_tools.auto_expand) {
    ctx.toolsList.classList.add("show");
  }

  const handler = () => {
    ctx.toolsList.classList.toggle("show");
  };

  if (signal) {
    ctx.toggleButton.addEventListener("click", handler, { signal });
  } else {
    ctx.toggleButton.addEventListener("click", handler);
  }
};

export const initFontSizeAdjust = (ctx, signal) => {
  const htmlRoot = ctx?.html_root_dom;
  const fontAdjustPlus = ctx?.fontAdjPlus_dom;
  const fontAdjustMinus = ctx?.fontAdMinus_dom;

  if (!htmlRoot || !fontAdjustPlus || !fontAdjustMinus) {
    return;
  }

  const fontSize = document.defaultView.getComputedStyle(document.body).fontSize;
  const baseFontSize = parseFloat(fontSize);

  let fontSizeLevel = 0;
  const storedStatus = getStyleStatus();
  if (storedStatus) {
    fontSizeLevel = storedStatus.fontSizeLevel;
    setFontSize(fontSizeLevel);
  }

  function setFontSize(level) {
    const fontSize = baseFontSize * (1 + level * 0.05);
    htmlRoot.style.fontSize = `${fontSize}px`;
    updateStyleStatus({ fontSizeLevel: level });
  }

  function increaseFontSize() {
    fontSizeLevel = Math.min(fontSizeLevel + 1, 5);
    setFontSize(fontSizeLevel);
  }

  function decreaseFontSize() {
    fontSizeLevel = Math.max(fontSizeLevel - 1, 0);
    setFontSize(fontSizeLevel);
  }

  if (signal) {
    fontAdjustPlus.addEventListener("click", increaseFontSize, { signal });
    fontAdjustMinus.addEventListener("click", decreaseFontSize, { signal });
  } else {
    fontAdjustPlus.addEventListener("click", increaseFontSize);
    fontAdjustMinus.addEventListener("click", decreaseFontSize);
  }
};

export const initGoComment = (signal) => {
  const goCommentDom = document.querySelector(".go-comment");
  if (!goCommentDom) {
    return;
  }

  const handler = () => {
    const target = document.querySelector("#comment-anchor");
    if (target) {
      const offset = target.getBoundingClientRect().top + window.scrollY;
      window.scrollTo({
        top: offset,
        behavior: "smooth",
      });
    }
  };

  if (signal) {
    goCommentDom.addEventListener("click", handler, { signal });
  } else {
    goCommentDom.addEventListener("click", handler);
  }
};
