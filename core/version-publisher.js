/**
 * 版本发布工具核心逻辑
 */

const fs = require('fs');
const path = require('path');
const { execSync } = require('child_process');

class VersionPublisher {
    constructor(config) {
        this.config = config;
    }

    copyDirectory(src, dest) {
        if (!fs.existsSync(dest)) fs.mkdirSync(dest, { recursive: true });
        const items = fs.readdirSync(src);
        for (const item of items) {
            const srcPath = path.join(src, item);
            const destPath = path.join(dest, item);
            if (fs.statSync(srcPath).isDirectory()) {
                this.copyDirectory(srcPath, destPath);
            } else {
                fs.copyFileSync(srcPath, destPath);
            }
        }
    }

    publishLocal(options) {
        const { releaseDir, targetDir } = options;
        if (!fs.existsSync(targetDir)) fs.mkdirSync(targetDir, { recursive: true });
        this.copyDirectory(releaseDir, targetDir);
        console.log('[热更新工具] 本地发布完成');
    }

    publishFTP(options) {
        const { releaseDir, server, username, password, remotePath } = options;
        
        console.log(`[热更新工具] FTP发布: ${releaseDir} -> ${server}${remotePath}`);
        
        // 生成FTP上传脚本
        const ftpScript = `
open ${server}
user ${username} ${password}
binary
cd ${remotePath}
lcd ${releaseDir}
mput *
bye
`;
        
        const scriptPath = path.join(releaseDir, 'ftp-upload.txt');
        fs.writeFileSync(scriptPath, ftpScript);
        
        try {
            execSync(`ftp -s:${scriptPath}`, { stdio: 'inherit' });
            console.log('[热更新工具] FTP发布完成');
        } finally {
            fs.unlinkSync(scriptPath);
        }
    }

    publishSCP(options) {
        const { releaseDir, server, username, remotePath, keyFile } = options;
        
        console.log(`[热更新工具] SCP发布: ${releaseDir} -> ${server}:${remotePath}`);
        
        let cmd = `scp -r ${releaseDir}/* ${username}@${server}:${remotePath}`;
        if (keyFile) {
            cmd = `scp -i ${keyFile} -r ${releaseDir}/* ${username}@${server}:${remotePath}`;
        }
        
        execSync(cmd, { stdio: 'inherit' });
        console.log('[热更新工具] SCP发布完成');
    }

    publishOSS(options) {
        const { releaseDir, bucket, region, accessKeyId, accessKeySecret, remotePath } = options;
        
        console.log(`[热更新工具] OSS发布: ${releaseDir} -> oss://${bucket}${remotePath}`);
        
        // 使用ossutil命令行工具
        const cmd = `ossutil cp -r ${releaseDir} oss://${bucket}${remotePath} ` +
                    `--access-key-id ${accessKeyId} --access-key-secret ${accessKeySecret} ` +
                    `--endpoint oss-${region}.aliyuncs.com`;
        
        execSync(cmd, { stdio: 'inherit' });
        console.log('[热更新工具] OSS发布完成');
    }

    generatePublishReport(options) {
        const { releaseDir, version, method, target } = options;
        const manifest = JSON.parse(fs.readFileSync(path.join(releaseDir, 'project.manifest'), 'utf8'));
        return {
            version: version,
            publishMethod: method,
            publishTarget: target,
            publishTime: new Date().toISOString(),
            assetCount: Object.keys(manifest.assets).length,
            totalSize: Object.values(manifest.assets).reduce((sum, a) => sum + a.size, 0)
        };
    }
}

module.exports = VersionPublisher;
