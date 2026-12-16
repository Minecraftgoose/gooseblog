---
title: '在Windows7上跑Agent'
date: '2026-12-13 14:17:42'
updated: '2026-12-13 15:35:36'
tags:
  - 'Windows'
  - 'Windows7'
  - 'Agent'
  - 'OpenCode'
  - 'CodeBuddy'
categories:
  - '软件'
cover: 'https://img.goose.gs.cn/i/cb1aeae62ebfd30e61d5969aa8ae0524.png'
og_image: 'https://img.goose.gs.cn/i/cb1aeae62ebfd30e61d5969aa8ae0524.png'
excerpt: '在win7上跑Agent'
description: '在win7上跑OpenCode和CodeBuddy'
sticky: true
slug: run-agent-on-win7
---

# 在Windows7上跑Agent软件

本文会引导你在Windows7上使用`CodeBuddy`和`OpenCode`

## 第一步，安装nodejs

前往 https://nodejs.org/dist/v12.20.2/ 下载你喜欢的格式：`.7z`、`.zip`、`.msi`都可以。最好是MSI文件。

在安装过程中，打开https://github.com/sdneon/node/releases 找到最新发行版里的`node.exe`下载下来。
> 懒人直达：[下载链接](https://v4.gh-proxy.org/https://github.com/sdneon/node/releases/download/v26.12.0%2B/node.exe)

在node安装完毕后找到node真身所在地把原来的`node.exe`删掉换成刚才新下载的。

按下`win+R`输入cmd并回车
在命令行中输入
```bash
node -v
```
预期的输出：
```bash
v26.12.0
```

node安装完毕

## 第二步，升级npm

在刚才打开的cmd窗口中输入并回车
```bash
npm config set registry https://registry.npmmirror.com/
```
紧接着输入
```bash
npm install -g npm@latest
```
等待安装完成

## 第三步，安装Vxkex兼容层

不装OpenCode只装CodeBuddy的直接[第五步](https://blog.goose.gs.cn/posts/run-agent-on-win7/#%E7%AC%AC%E4%BA%94%E6%AD%A5%EF%BC%8C%E5%AE%89%E8%A3%85CodeBuddyCLI)。
前往https://github.com/YuZhouRen86/VxKex-NEXT 安装兼容层。

> 这里懒人直达：[下载链接](https://v4.gh-proxy.org/https://github.com/YuZhouRen86/VxKex-NEXT/releases/download/1.2.3.2466/KexSetup_Release_1_2_3_2466.exe)

## 第四步，安装Vxkex的补丁

[下载补丁](https://www.minek.com/claude_win7/KxBase-v2.zip)

找到Vxkex的真正位置（一般在C:\Program Files\VxKex）

![打开文件位置](https://bee-reg-ab.imagency.cn/mr/202612/13/6b1e4294ba43f.png)

分别打开上图中选择的`Kex32`和`Kex64`

两个文件夹里都有`KxBase.dll`这个文件，将它俩重命名为`KxBaseOrig.dll`。

将刚刚下载的`KxBase-v2.dll`分别复制到两个文件夹里，并重命名为`KxBase.dll`

## 第五步，安装CodeBuddyCLI

再打开一个`cmd`窗口，输入以下命令
```bash
npm install -g @tencent-ai/codebuddy-code
```
等待即可
> warn可以直接当做看不见

安装完成后在终端输入`cbc`

![输入cbc回车](https://bee-reg-ab.imagency.cn/mr/202612/13/6b1e44654b314.png)

在浏览器中打开：http://127.0.0.1:60713/
就可以看见CodeBuddy的界面了，跟着它登录即可

## 第六步，安装OpenCode-desktop

依旧直达链接：https://opencode.ai/update/api/latest/desktop/opencode/opencode-desktop-win-x64.exe

安装好后找到OpenCode所在位置
> 直达：C:\Users\Administrator\AppData\Local\Programs\ai.opencode.desktop

然后把所有你能看见的`.exe`文件开启VxKex

![开启Vxkex](https://bee-reg-ab.imagency.cn/mr/202612/13/6b1e45afe3c3e.png)

接下来就可以愉快地"使用"OpenCode了~

![完结撒花(*-∀-)ノYes~](https://bee-reg-ab.imagency.cn/mr/202612/13/6b1e46bb81257.png)



