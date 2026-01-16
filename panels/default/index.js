'use strict';

const fs = require('fs');
const path = require('path');
const { ConfigLoader } = require('../../core/config-loader');
const ManifestGenerator = require('../../core/manifest-generator');
const VersionPublisher = require('../../core/version-publisher');

exports.template = fs.readFileSync(path.join(__dirname, 'index.html'), 'utf8');

exports.style = `
    :host {
        display: flex;
        flex-direction: column;
        padding: 10px;
        height: 100%;
        box-sizing: border-box;
        overflow-y: auto;
    }
    .section {
        margin-bottom: 15px;
        padding: 10px;
        border: 1px solid #555;
        border-radius: 4px;
    }
    .section-title {
        font-weight: bold;
        margin-bottom: 10px;
        color: #ddd;
    }
    .row {
        margin-bottom: 8px;
        display: flex;
        align-items: center;
    }
    .label {
        width: 120px;
        color: #bbb;
    }
    .input {
        flex: 1;
    }
    .btn-group {
        display: flex;
        gap: 10px;
        margin-top: 10px;
    }
    .btn {
        flex: 1;
    }
    .publish-config {
        margin-top: 10px;
        padding-top: 10px;
        border-top: 1px dashed #444;
    }
`;

exports.$ = {
    version: '#version',
    env: '#env',
    buildOutputDir: '#buildOutputDir',
    releaseDir: '#releaseDir',
    remoteUrl: '#remoteUrl',
    forceUpdate: '#forceUpdate',
    multiVersion: '#multiVersion',
    maxVersions: '#maxVersions',
    publishMethod: '#publishMethod',
    // Local
    localConfig: '#localConfig',
    localTarget: '#localTarget',
    // FTP
    ftpConfig: '#ftpConfig',
    ftpServer: '#ftpServer',
    ftpUsername: '#ftpUsername',
    ftpPassword: '#ftpPassword',
    ftpRemotePath: '#ftpRemotePath',
    // SCP
    scpConfig: '#scpConfig',
    scpServer: '#scpServer',
    scpUsername: '#scpUsername',
    scpKeyFile: '#scpKeyFile',
    scpRemotePath: '#scpRemotePath',
    // OSS
    ossConfig: '#ossConfig',
    ossBucket: '#ossBucket',
    ossRegion: '#ossRegion',
    ossAccessKeyId: '#ossAccessKeyId',
    ossAccessKeySecret: '#ossAccessKeySecret',
    ossRemotePath: '#ossRemotePath',
    // Buttons
    buildBtn: '#buildBtn',
    saveConfigBtn: '#saveConfigBtn'
};

exports.ready = function() {
    this.configLoader = new ConfigLoader();
    this.loadConfig();

    this.$.buildBtn.addEventListener('confirm', () => {
        this.runBuild();
    });

    this.$.saveConfigBtn.addEventListener('confirm', () => {
        this.saveConfig();
    });

    this.$.env.addEventListener('confirm', () => {
        this.updateEnvConfig();
    });

    this.$.publishMethod.addEventListener('confirm', () => {
        this.updatePublishMethodUI();
    });
};

exports.methods = {
    loadConfig() {
        const projectPath = Editor.Project.path;
        const configPath = path.join(projectPath, 'build-tools.config.json');
        const config = this.configLoader.load(configPath);

        this.$.version.value = config.defaults.version;
        this.$.env.value = config.defaults.environment;
        this.$.buildOutputDir.value = config.build.buildOutputDir;
        this.$.releaseDir.value = config.build.releaseDir;
        this.$.forceUpdate.value = config.defaults.forceUpdate;
        
        this.$.multiVersion.value = config.multiVersion.enabled;
        this.$.maxVersions.value = config.multiVersion.maxVersions;

        // 发布方式
        this.$.publishMethod.value = config.publish.defaultMethod || 'local';
        this.$.localTarget.value = config.publish.defaultTarget || './publish';

        // FTP配置
        this.$.ftpServer.value = config.ftp.server || '';
        this.$.ftpUsername.value = config.ftp.username || '';
        this.$.ftpPassword.value = config.ftp.password || '';
        this.$.ftpRemotePath.value = config.ftp.remotePath || '/';

        // SCP配置
        this.$.scpServer.value = config.scp.server || '';
        this.$.scpUsername.value = config.scp.username || '';
        this.$.scpKeyFile.value = config.scp.keyFile || '';
        this.$.scpRemotePath.value = config.scp.remotePath || '/';

        // OSS配置
        this.$.ossBucket.value = config.oss.bucket || '';
        this.$.ossRegion.value = config.oss.region || '';
        this.$.ossAccessKeyId.value = config.oss.accessKeyId || '';
        this.$.ossAccessKeySecret.value = config.oss.accessKeySecret || '';
        this.$.ossRemotePath.value = config.oss.remotePath || '/';

        this.updateEnvConfig();
        this.updatePublishMethodUI();
        console.log('[热更新工具] 配置加载完成');
    },

    updateEnvConfig() {
        const env = this.$.env.value;
        const envConfig = this.configLoader.getEnvironment(env);
        this.$.remoteUrl.value = envConfig.remoteUrl;
    },

    updatePublishMethodUI() {
        const method = this.$.publishMethod.value;
        
        // 隐藏所有配置面板
        this.$.localConfig.style.display = 'none';
        this.$.ftpConfig.style.display = 'none';
        this.$.scpConfig.style.display = 'none';
        this.$.ossConfig.style.display = 'none';

        // 显示对应的配置面板
        switch (method) {
            case 'local':
                this.$.localConfig.style.display = 'block';
                break;
            case 'ftp':
                this.$.ftpConfig.style.display = 'block';
                break;
            case 'scp':
                this.$.scpConfig.style.display = 'block';
                break;
            case 'oss':
                this.$.ossConfig.style.display = 'block';
                break;
        }
    },

    saveConfig() {
        const projectPath = Editor.Project.path;
        const configPath = path.join(projectPath, 'build-tools.config.json');
        
        const config = this.configLoader.config;
        config.defaults.version = this.$.version.value;
        config.defaults.environment = this.$.env.value;
        config.build.buildOutputDir = this.$.buildOutputDir.value;
        config.build.releaseDir = this.$.releaseDir.value;
        config.defaults.forceUpdate = this.$.forceUpdate.value;
        
        config.multiVersion.enabled = this.$.multiVersion.value;
        config.multiVersion.maxVersions = parseInt(this.$.maxVersions.value) || 10;
        
        const env = this.$.env.value;
        config.environments[env].remoteUrl = this.$.remoteUrl.value;

        // 发布配置
        config.publish.defaultMethod = this.$.publishMethod.value;
        config.publish.defaultTarget = this.$.localTarget.value;

        // FTP配置
        config.ftp.server = this.$.ftpServer.value;
        config.ftp.username = this.$.ftpUsername.value;
        config.ftp.password = this.$.ftpPassword.value;
        config.ftp.remotePath = this.$.ftpRemotePath.value;

        // SCP配置
        config.scp.server = this.$.scpServer.value;
        config.scp.username = this.$.scpUsername.value;
        config.scp.keyFile = this.$.scpKeyFile.value;
        config.scp.remotePath = this.$.scpRemotePath.value;

        // OSS配置
        config.oss.bucket = this.$.ossBucket.value;
        config.oss.region = this.$.ossRegion.value;
        config.oss.accessKeyId = this.$.ossAccessKeyId.value;
        config.oss.accessKeySecret = this.$.ossAccessKeySecret.value;
        config.oss.remotePath = this.$.ossRemotePath.value;

        this.configLoader.save(configPath);
        console.log('[热更新工具] 配置已保存到项目根目录 build-tools.config.json');
    },

    async runBuild() {
        const version = this.$.version.value;
        const env = this.$.env.value;
        const buildOutputDir = this.$.buildOutputDir.value;
        const releaseDir = this.$.releaseDir.value;
        const remoteUrl = this.$.remoteUrl.value;
        const forceUpdate = this.$.forceUpdate.value;
        const isMultiVersion = this.$.multiVersion.value;
        const publishMethod = this.$.publishMethod.value;

        console.log('[热更新工具] === 开始构建热更新 ===');
        console.log(`[热更新工具] 版本: ${version}`);
        console.log(`[热更新工具] 环境: ${env}`);
        console.log(`[热更新工具] 模式: ${isMultiVersion ? '多版本' : '单版本'}`);
        console.log(`[热更新工具] 发布方式: ${publishMethod}`);

        try {
            const projectPath = Editor.Project.path;
            const absoluteBuildDir = path.resolve(projectPath, buildOutputDir);
            const absoluteReleaseDir = path.resolve(projectPath, releaseDir);

            if (!fs.existsSync(absoluteBuildDir)) {
                console.error(`[热更新工具] 错误: 构建目录不存在 ${absoluteBuildDir}`);
                return;
            }

            const generator = new ManifestGenerator(this.configLoader.config.manifest);
            let diff;

            if (isMultiVersion) {
                diff = generator.packageUpdateMultiVersion({
                    inputDir: absoluteBuildDir,
                    outputDir: absoluteReleaseDir,
                    manifest: generator.generateManifest({
                        inputDir: absoluteBuildDir,
                        version: version,
                        remoteUrl: remoteUrl,
                        forceUpdate: forceUpdate
                    }),
                    multiVersionConfig: this.configLoader.config.multiVersion
                });
            } else {
                const manifest = generator.generateManifest({
                    inputDir: absoluteBuildDir,
                    version: version,
                    remoteUrl: remoteUrl,
                    forceUpdate: forceUpdate
                });
                diff = generator.packageUpdate({
                    inputDir: absoluteBuildDir,
                    outputDir: absoluteReleaseDir,
                    manifest: manifest
                });
            }

            console.log(`[热更新工具] 打包完成，新增: ${diff.added.length}, 修改: ${diff.modified.length}`);

            const publisher = new VersionPublisher(this.configLoader.config.publish);

            // 根据发布方式执行发布
            switch (publishMethod) {
                case 'local':
                    const absolutePublishTarget = path.resolve(projectPath, this.$.localTarget.value);
                    console.log(`[热更新工具] 发布到本地目录: ${absolutePublishTarget}`);
                    if (isMultiVersion) {
                        publisher.copyDirectory(absoluteReleaseDir, absolutePublishTarget);
                    } else {
                        publisher.publishLocal({
                            releaseDir: absoluteReleaseDir,
                            targetDir: absolutePublishTarget
                        });
                    }
                    break;

                case 'ftp':
                    console.log(`[热更新工具] 发布到FTP: ${this.$.ftpServer.value}`);
                    publisher.publishFTP({
                        releaseDir: absoluteReleaseDir,
                        server: this.$.ftpServer.value,
                        username: this.$.ftpUsername.value,
                        password: this.$.ftpPassword.value,
                        remotePath: this.$.ftpRemotePath.value
                    });
                    break;

                case 'scp':
                    console.log(`[热更新工具] 发布到SCP: ${this.$.scpServer.value}`);
                    publisher.publishSCP({
                        releaseDir: absoluteReleaseDir,
                        server: this.$.scpServer.value,
                        username: this.$.scpUsername.value,
                        keyFile: this.$.scpKeyFile.value,
                        remotePath: this.$.scpRemotePath.value
                    });
                    break;

                case 'oss':
                    console.log(`[热更新工具] 发布到OSS: ${this.$.ossBucket.value}`);
                    publisher.publishOSS({
                        releaseDir: absoluteReleaseDir,
                        bucket: this.$.ossBucket.value,
                        region: this.$.ossRegion.value,
                        accessKeyId: this.$.ossAccessKeyId.value,
                        accessKeySecret: this.$.ossAccessKeySecret.value,
                        remotePath: this.$.ossRemotePath.value
                    });
                    break;
            }

            console.log('[热更新工具] === 构建并发布成功 ===');
        } catch (err) {
            console.error(`[热更新工具] 构建失败: ${err.message}`);
            console.error(err);
        }
    }
};
