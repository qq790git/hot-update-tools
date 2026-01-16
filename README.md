# 热更新构建工具 (Hot Update Tools)

Cocos Creator 热更新构建工具插件，用于生成资源清单、打包更新内容并发布到服务器。

## 功能特性

- 🔧 **界面化配置** - 在编辑器中直接配置所有参数，无需命令行操作
- 📦 **资源清单生成** - 自动扫描构建目录，生成 MD5 校验的资源清单
- 🔄 **增量更新** - 对比新旧版本，只打包变更的文件
- 📚 **多版本管理** - 支持保留多个历史版本，自动清理旧版本
- 🚀 **多种发布方式** - 支持本地目录、FTP、SCP、阿里云OSS等发布方式
- 💾 **配置持久化** - 配置自动保存到项目根目录

## 安装

将 `hot-update-tools` 文件夹复制到项目的 `extensions` 目录下，然后在 Cocos Creator 中刷新扩展。

## 使用方法

1. 在 Cocos Creator 菜单栏选择 **扩展 -> 热更新工具**
2. 配置相关参数：
   - **版本号**: 当前构建的版本号（如 1.0.0.1）
   - **环境**: 选择 Development / Test / Production
   - **构建输出目录**: Cocos Creator 构建后的输出目录
   - **发布目录**: 热更新资源的输出目录
   - **远程资源URL**: 客户端下载资源的基础URL
3. 点击 **开始构建热更新** 按钮

## 配置说明

### 基本配置

| 配置项 | 说明 |
|--------|------|
| 版本号 | 格式为 x.x.x.x，如 1.0.0.1 |
| 环境 | development / test / production |
| 强制更新 | 勾选后客户端必须更新才能进入游戏 |

### 多版本配置

| 配置项 | 说明 |
|--------|------|
| 启用多版本 | 开启后会保留多个历史版本 |
| 最大保留版本数 | 超过此数量的旧版本会被自动删除 |

### 路径配置

| 配置项 | 说明 |
|--------|------|
| 构建输出目录 | Cocos Creator 构建后的目录，如 ./build/android |
| 发布目录 | 热更新资源的输出目录，如 ./release |
| 远程资源URL | 客户端下载资源的基础URL |

### 发布配置

#### 本地目录
- **目标目录**: 本地发布路径

#### FTP
- **FTP服务器**: 服务器地址
- **用户名**: FTP 用户名
- **密码**: FTP 密码
- **远程路径**: 服务器上的目标路径

#### SCP
- **服务器地址**: SSH 服务器地址
- **用户名**: SSH 用户名
- **密钥文件**: SSH 私钥文件路径
- **远程路径**: 服务器上的目标路径

#### 阿里云OSS
- **Bucket名称**: OSS Bucket 名称
- **区域**: OSS 区域，如 cn-hangzhou
- **AccessKeyId**: 阿里云 AccessKeyId
- **AccessKeySecret**: 阿里云 AccessKeySecret
- **远程路径**: OSS 上的目标路径

## 输出文件

构建完成后会在发布目录生成以下文件：

- `project.manifest` - 完整资源清单
- `version.manifest` - 版本信息清单
- `assets/` - 资源文件目录

## 配置文件

配置会保存到项目根目录的 `build-tools.config.json` 文件中。

## 目录结构

```
hot-update-tools/
├── main.js              # 插件入口
├── package.json         # 插件配置
├── README.md            # 说明文档
├── LICENSE              # MIT 许可证
├── core/                # 核心逻辑
│   ├── config-loader.js     # 配置加载器
│   ├── manifest-generator.js # 清单生成器
│   └── version-publisher.js  # 版本发布器
└── panels/              # 面板
    └── default/
        ├── index.html   # 面板 HTML
        └── index.js     # 面板逻辑
```

## 许可证

MIT License - 详见 [LICENSE](LICENSE) 文件

## 更新日志

### v1.0.0
- 初始版本
- 支持资源清单生成
- 支持增量更新打包
- 支持多版本管理
- 支持多种发布方式（本地/FTP/SCP/OSS）
