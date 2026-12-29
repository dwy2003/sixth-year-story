# 接下来开启我们的第七年

一本可以在手机微信中直接打开的双人纪念故事书。页面包含逐字浮现的封面、3D 翻书、教室三镜头动画、浴室面膜三镜头动画，以及只控制男生向右行走的游戏风格教堂求婚结局。

## 在线访问

GitHub Pages：https://dwy2003.github.io/sixth-year-story/

## 画面制作

人物与剧情画面在本机使用开源 Qwen-Image-Edit-2509、Qwen-Image-Lightning 四步 LoRA 与 ComfyUI-GGUF 生成，再挑选并压缩为网页版本。原始面部参考照片和本地模型均未上传到本仓库。

## 本地预览

```powershell
Set-Location F:\ai\第六年网站-v2
& 'F:\Danaconda3\python.exe' -m http.server 8765 --bind 127.0.0.1
```

浏览器打开 http://127.0.0.1:8765/ 。
