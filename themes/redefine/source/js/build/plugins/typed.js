/* 与 source/js/plugins/typed.js 保持逐字一致（仅多本行注释）。
   npm run build 不会重新生成 build/ 目录，这里是随仓库提交的实际运行文件；
   不压缩是为了让手工同步的随机调度逻辑与源码语义完全一致。 */
/*
 author: @jiangwen5945 & EvanNotFound

 【Goose 定制】打字机随机调度器
 ------------------------------------------------------------------
 原来两种极端都不合适：
   · loop: true  → 10 条按固定顺序无限循环，每 85ms 改一次 DOM，
                   页面开着就永远有活干（首页风扇贡献者之一）；
   · loop: false → 打完 10 条彻底停住，字幕从此变成一块死文本。

 现在改成「随机批次 + 随机间歇」：
   每轮从配置里随机抽 3~5 条、随机顺序打完 → 随机休息 8~18 秒 →
   再抽一批重新开始。永远有随机感，但每轮之间有长休息，平均 DOM
   操作频率比原版低得多。

 另外三处省电处理：
   · document.hidden 时立刻 destroy 并停掉计时器，切回标签页再续一轮
   · prefers-reduced-motion 直接静态显示随机一条，完全不启动 Typed
   · swup 换页会重新调用 initTyped()，用 token 作废旧轮次的回调与计时器
*/

const instances = new Map();
const initTokens = new Map();
const roundTimers = new Map();
const activeRounds = new Map();

const BATCH_MIN = 3;
const BATCH_MAX = 5;
const REST_MIN_MS = 8000;
const REST_MAX_MS = 18000;

const normalizeSubtitleText = (subtitleText) => {
  if (Array.isArray(subtitleText)) {
    return subtitleText.filter((entry) => typeof entry === "string" && entry);
  }

  if (typeof subtitleText === "string" && subtitleText) {
    return [subtitleText];
  }

  return [];
};

const randInt = (min, max) => min + Math.floor(Math.random() * (max - min + 1));

/** Fisher–Yates 洗牌后取前 count 条：每轮顺序和内容都不同 */
const randomPick = (list, count) => {
  const pool = list.slice();
  for (let i = pool.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [pool[i], pool[j]] = [pool[j], pool[i]];
  }
  return pool.slice(0, Math.max(1, Math.min(count, pool.length)));
};

const prefersReducedMotion = () =>
  typeof window.matchMedia === "function" &&
  window.matchMedia("(prefers-reduced-motion: reduce)").matches;

const destroyInstance = (id) => {
  const instance = instances.get(id);
  if (instance && typeof instance.destroy === "function") {
    try {
      instance.destroy();
    } catch (error) {
      console.error("Failed to destroy Typed instance:", error);
    }
  }

  instances.delete(id);

  const element = document.getElementById(id);
  if (element) {
    element.innerHTML = "";
  }
};

const clearRoundTimer = (id) => {
  const timer = roundTimers.get(id);
  if (timer) {
    clearTimeout(timer);
    roundTimers.delete(id);
  }
};

const createTyped = (id, strings, options) => {
  if (typeof window.Typed === "undefined") {
    return;
  }

  if (!document.getElementById(id)) {
    return;
  }

  destroyInstance(id);

  const instance = new window.Typed(`#${id}`, {
    strings,
    typeSpeed: options.typeSpeed,
    smartBackspace: options.smartBackspace,
    backSpeed: options.backSpeed,
    backDelay: options.backDelay,
    // 循环由本模块的随机调度器接管，不用 Typed 内置的无限 loop
    loop: false,
    startDelay: options.startDelay,
    onComplete: options.onComplete,
  });

  instances.set(id, instance);
};

const subtitleConfig = theme?.home_banner?.subtitle || {};
const hitokotoConfig = subtitleConfig.hitokoto || {};

export const config = {
  usrTypeSpeed: subtitleConfig.typing_speed,
  usrBackSpeed: subtitleConfig.backing_speed,
  usrBackDelay: subtitleConfig.backing_delay,
  usrStartDelay: subtitleConfig.starting_delay,
  usrLoop: subtitleConfig.loop,
  usrSmartBackspace: subtitleConfig.smart_backspace,
  usrHitokotoAPI: hitokotoConfig.api,
};

const isValidToken = (id, token) => initTokens.get(id) === token;

const scheduleNextRound = (id, token) => {
  clearRoundTimer(id);
  if (!isValidToken(id, token) || document.hidden) return;

  roundTimers.set(
    id,
    setTimeout(() => {
      roundTimers.delete(id);
      const round = activeRounds.get(id);
      if (!round || !isValidToken(id, token)) return;
      startRound(id, round.entries, round.options, token);
    }, randInt(REST_MIN_MS, REST_MAX_MS)),
  );
};

const startRound = (id, entries, options, token) => {
  if (!isValidToken(id, token) || document.hidden) return;
  clearRoundTimer(id);

  const element = document.getElementById(id);
  if (!element || entries.length === 0) return;

  // 减少动态效果偏好：不打字，静态挂一条随机文案
  if (prefersReducedMotion()) {
    destroyInstance(id);
    element.textContent = randomPick(entries, 1)[0];
    return;
  }

  const batchSize = Math.min(entries.length, randInt(BATCH_MIN, BATCH_MAX));
  createTyped(id, randomPick(entries, batchSize), {
    ...options,
    onComplete: () => scheduleNextRound(id, token),
  });
};

// 切走标签页就彻底停，切回来才续上；监听器只注册一次
if (typeof document !== "undefined") {
  document.addEventListener("visibilitychange", () => {
    for (const [id, round] of activeRounds) {
      if (document.hidden) {
        clearRoundTimer(id);
        destroyInstance(id);
      } else if (isValidToken(id, round.token)) {
        startRound(id, round.entries, round.options, round.token);
      }
    }
  });
}

export default function initTyped(id) {
  const currentToken = (initTokens.get(id) || 0) + 1;
  initTokens.set(id, currentToken);
  clearRoundTimer(id);
  activeRounds.delete(id);

  const {
    usrTypeSpeed,
    usrBackSpeed,
    usrBackDelay,
    usrStartDelay,
    usrSmartBackspace,
    usrHitokotoAPI,
  } = config;

  const options = {
    typeSpeed: usrTypeSpeed ?? 100,
    smartBackspace: usrSmartBackspace ?? false,
    backSpeed: usrBackSpeed ?? 80,
    backDelay: usrBackDelay ?? 1500,
    startDelay: usrStartDelay ?? 500,
  };

  // 一言本来就随机，保持原逻辑
  if (Boolean(hitokotoConfig.enable)) {
    if (!usrHitokotoAPI) {
      return;
    }

    fetch(usrHitokotoAPI)
      .then((response) => response.json())
      .then((data) => {
        if (!isValidToken(id, currentToken)) {
          return;
        }

        const quote = typeof data?.hitokoto === "string" ? data.hitokoto : "";
        if (!quote) {
          return;
        }

        const author =
          typeof data?.from_who === "string" && hitokotoConfig.show_author
            ? data.from_who
            : "";
        const text = author ? `${quote}——${author}` : quote;

        createTyped(id, [text], options);
      })
      .catch((error) => {
        console.error("Failed to fetch hitokoto:", error);
      });

    return;
  }

  const subtitleEntries = normalizeSubtitleText(subtitleConfig.text);
  if (subtitleEntries.length === 0) {
    return;
  }

  activeRounds.set(id, {
    token: currentToken,
    entries: subtitleEntries,
    options,
  });
  startRound(id, subtitleEntries, options, currentToken);
}
