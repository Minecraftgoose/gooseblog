---
title: '用Python连接InfinityFree主机'
date: '2026-12-16 19:30:35'
updated: '2026-12-16 19:30:35'
tags:
  - 'Python'
  - 'CLI'
  - 'InfinityFree'
  - 'curl'
categories:
  - '实践'
cover: ''
og_image: ''
excerpt: '脱离浏览器连接Infinityfree'
description: '脱离浏览器连接Infinityfree'
sticky: false
slug: use-python-connect-infinityfree
---
# 用 Python 连接 InfinityFree 主机

Infinityfree主机的限制令人烦恼，把你限制在浏览器里就很想揍它。本文教你如何《揍》

---

## 一、InfinityFree 的两层防御

| 层级 | 机制 | 表现 | 解决工具 |
|---|---|---|---|
| **网络层** | TLS/JA3 指纹识别 | 请求被直接断开（curl 52） | `curl_cffi` |
| **应用层** | JS 挑战 + 加密 `__test` cookie | 返回 ~842 bytes 的 `/aes.js` 挑战页 | `infinityfree` 库 |

两层是独立互不重复的：
1. **解决 TLS 指纹** → 拿到挑战页
2. **绕过 JS 挑战** → 可能被网络层拦掉。必须叠加。

---

## 二、环境

```bash
pip install curl_cffi curl-adapter infinityfree
```

---

## 三、配置

### 3.1 清空环境变量

这是防止`verify=False`被覆盖

```python
import os
os.environ["REQUESTS_CA_BUNDLE"] = ""
os.environ["CURL_CA_BUNDLE"] = ""
```


### 3.2 浏览器指纹配置

```python
EDGE_HEADERS = {
    "User-Agent": (
        "Mozilla/5.0 (Windows NT 6.1; Win64; x64) "
        "AppleWebKit/537.36 (KHTML, like Gecko) "
        "Chrome/109.0.0.0 Safari/537.36 Edg/109.0.1518.140"
    ),
    "sec-ch-ua": '"Microsoft Edge";v="109", "Chromium";v="109", "Not_A Brand";v="24"',
    "sec-ch-ua-mobile": "?0",
    "sec-ch-ua-platform": '"Windows"',
    "Accept-Language": "zh-CN,zh;q=0.9,en;q=0.8",
}
```

这UA是主包的，建议换一下，主包的电脑要被世界淘汰了

### 3.3 自定义 Session 类

```python
import requests
import requests.sessions
from curl_adapter import CurlCffiAdapter


class EdgeCurlSession(requests.Session):
    def __init__(self, *args, **kwargs):
        super().__init__(*args, **kwargs)
        adapter = CurlCffiAdapter(impersonate_browser_type="chrome110")
        self.mount("http://", adapter)
        self.mount("https://", adapter)
        self.verify = False
        self.headers.update(EDGE_HEADERS)

    def merge_environment_settings(self, url, proxies, stream, verify, cert):
        # 强制会话级 verify 优先于环境变量
        if verify is None:
            verify = self.verify
        return super().merge_environment_settings(url, proxies, stream, verify, cert)
```


### 3.4 全局注入到 `infinityfree`

```python
# 必须在 import infinityfree 之前执行
requests.Session = EdgeCurlSession
requests.sessions.Session = EdgeCurlSession

from infinityfree import Bypasse
```

`infinityfree.Bypasse` **没有暴露可替换的 `session` 属性**（老纸测出来的），只能全局 patch。


---

## 四、完整可运行脚本

```python
# pip install curl_cffi curl-adapter infinityfree
import os
os.environ["REQUESTS_CA_BUNDLE"] = ""
os.environ["CURL_CA_BUNDLE"] = ""

import requests
import requests.sessions
from curl_adapter import CurlCffiAdapter

TARGET = "https://example.com/"

EDGE_HEADERS = {
    "User-Agent": (
        "Mozilla/5.0 (Windows NT 6.1; Win64; x64) "
        "AppleWebKit/537.36 (KHTML, like Gecko) "
        "Chrome/109.0.0.0 Safari/537.36 Edg/109.0.1518.140"
    ),
    "sec-ch-ua": '"Microsoft Edge";v="109", "Chromium";v="109", "Not_A Brand";v="24"',
    "sec-ch-ua-mobile": "?0",
    "sec-ch-ua-platform": '"Windows"',
    "Accept-Language": "zh-CN,zh;q=0.9,en;q=0.8",
}


class EdgeCurlSession(requests.Session):
    def __init__(self, *args, **kwargs):
        super().__init__(*args, **kwargs)
        adapter = CurlCffiAdapter(impersonate_browser_type="chrome110")
        self.mount("http://", adapter)
        self.mount("https://", adapter)
        self.verify = False
        self.headers.update(EDGE_HEADERS)

    def merge_environment_settings(self, url, proxies, stream, verify, cert):
        if verify is None:
            verify = self.verify
        return super().merge_environment_settings(url, proxies, stream, verify, cert)


requests.Session = EdgeCurlSession
requests.sessions.Session = EdgeCurlSession

from infinityfree import Bypasse


def is_challenge(resp):
    """判断是否仍是 InfinityFree 挑战页"""
    text_lower = resp.text.lower()
    return (
        len(resp.content) < 2000
        and any(m in text_lower for m in ["/aes.js", "tonumbers", "tohex", "__test"])
    )


if __name__ == "__main__":
    resp = Bypasse.get(TARGET)
    print(f"状态码: {resp.status_code}｜长度: {len(resp.content)} bytes")

    if is_challenge(resp):
        print("挑战页来喽")
    elif resp.status_code == 200:
        print("真实内容来喽")
        print(resp.text[:300])
    else:
        print(f"状态码异常: {resp.status_code}")
```


---

## 五、常见问题排查

| 现象 | 原因 | 修复 |
|---|---|---|
| `SSL: unable to get local issuer certificate` | `verify=False` 没生效 | 清空环境变量 + 重写 `merge_environment_settings` |
| `curl: (52) Empty reply from server` | 服务端在 HTTP 层之前断开 | 换 `impersonate` 目标（`chrome124`/`firefox`）；或排查 IP/速率 |
| 拿到 ~842 bytes 挑战页 | Bypasse 没生效 | 确认 patch 在 `from infinityfree import Bypasse` **之前** |
| `ImportError: get_curl_info` | 非稳定公开 API | 不要用，通过响应内容判断即可 |

---

## 六、总结

```
curl_cffi 
    ↓
EdgeCurlSession
    ↓
全局 patch → infinityfree.Bypasse 走这个 Session
    ↓
Bypasse 解决 JS 挑战 / __test cookie
    ↓
真实内容
```

完结，撒花o(^▽^)o