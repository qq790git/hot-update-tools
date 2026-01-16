/**
 * 热更新打包工具核心逻辑
 */

const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

class ManifestGenerator {
    constructor(config) {
        this.config = config;
    }

    calculateMD5(filePath) {
        const content = fs.readFileSync(filePath);
        return crypto.createHash('md5').update(content).digest('hex');
    }

    getFileSize(filePath) {
        const stats = fs.statSync(filePath);
        return stats.size;
    }

    getAssetType(filePath) {
        const ext = path.extname(filePath).toLowerCase();
        return this.config.assetTypeMap[ext] || 'other';
    }

    getPriority(relativePath) {
        for (const pattern of this.config.highPriorityPatterns) {
            if (new RegExp(pattern).test(relativePath)) return 100;
        }
        for (const pattern of this.config.mediumPriorityPatterns) {
            if (new RegExp(pattern).test(relativePath)) return 50;
        }
        return 10;
    }

    shouldIncludeFile(filePath) {
        const fileName = path.basename(filePath);
        const ext = path.extname(filePath).toLowerCase();
        if (this.config.excludeFiles.includes(fileName)) return false;
        if (!this.config.includeExtensions.includes(ext)) return false;
        return true;
    }

    shouldExcludeDir(dirName) {
        return this.config.excludeDirs.includes(dirName);
    }

    scanDirectory(dir, baseDir, assets) {
        const items = fs.readdirSync(dir);
        for (const item of items) {
            const fullPath = path.join(dir, item);
            const stats = fs.statSync(fullPath);
            if (stats.isDirectory()) {
                if (!this.shouldExcludeDir(item)) {
                    this.scanDirectory(fullPath, baseDir, assets);
                }
            } else if (stats.isFile()) {
                if (this.shouldIncludeFile(fullPath)) {
                    const relativePath = path.relative(baseDir, fullPath).replace(/\\/g, '/');
                    assets[relativePath] = {
                        path: relativePath,
                        md5: this.calculateMD5(fullPath),
                        size: this.getFileSize(fullPath),
                        type: this.getAssetType(fullPath),
                        priority: this.getPriority(relativePath)
                    };
                }
            }
        }
    }

    parseVersion(versionString) {
        const parts = versionString.split('.');
        return {
            major: parseInt(parts[0]) || 1,
            minor: parseInt(parts[1]) || 0,
            patch: parseInt(parts[2]) || 0,
            build: parseInt(parts[3]) || 0,
            versionString: versionString,
            timestamp: Date.now()
        };
    }

    generateManifest(options) {
        const { inputDir, version, remoteUrl, forceUpdate, updateNotes } = options;
        const assets = {};
        this.scanDirectory(inputDir, inputDir, assets);
        const versionInfo = this.parseVersion(version);
        if (forceUpdate) versionInfo.forceUpdate = true;
        if (updateNotes) versionInfo.updateNotes = updateNotes;
        return {
            manifestVersion: '1.0',
            version: versionInfo,
            remoteUrl: remoteUrl,
            assets: assets,
            bundles: [],
            createTime: Date.now()
        };
    }

    generateVersionManifest(manifest) {
        return {
            manifestVersion: manifest.manifestVersion,
            version: manifest.version,
            remoteUrl: manifest.remoteUrl,
            createTime: manifest.createTime
        };
    }

    compareManifests(oldManifest, newManifest) {
        const diff = { added: [], modified: [], deleted: [], totalSize: 0 };
        const oldAssets = oldManifest?.assets || {};
        const newAssets = newManifest.assets;
        for (const path in newAssets) {
            if (!oldAssets[path]) {
                diff.added.push(newAssets[path]);
                diff.totalSize += newAssets[path].size;
            } else if (oldAssets[path].md5 !== newAssets[path].md5) {
                diff.modified.push(newAssets[path]);
                diff.totalSize += newAssets[path].size;
            }
        }
        for (const path in oldAssets) {
            if (!newAssets[path]) diff.deleted.push(oldAssets[path]);
        }
        return diff;
    }

    copyFile(src, dest) {
        const destDir = path.dirname(dest);
        if (!fs.existsSync(destDir)) fs.mkdirSync(destDir, { recursive: true });
        fs.copyFileSync(src, dest);
    }

    packageUpdate(options) {
        const { inputDir, outputDir, manifest, oldManifest } = options;
        if (!fs.existsSync(outputDir)) fs.mkdirSync(outputDir, { recursive: true });
        const diff = this.compareManifests(oldManifest, manifest);
        const filesToCopy = [...diff.added, ...diff.modified];
        for (const asset of filesToCopy) {
            const srcPath = path.join(inputDir, asset.path);
            const destPath = path.join(outputDir, 'assets', asset.path);
            this.copyFile(srcPath, destPath);
        }
        fs.writeFileSync(path.join(outputDir, 'project.manifest'), JSON.stringify(manifest, null, 2));
        fs.writeFileSync(path.join(outputDir, 'version.manifest'), JSON.stringify(this.generateVersionManifest(manifest), null, 2));
        return diff;
    }

    // ==================== 多版本管理功能 ====================

    loadVersionHistory(outputDir, historyFile) {
        const historyPath = path.join(outputDir, historyFile);
        if (fs.existsSync(historyPath)) {
            return JSON.parse(fs.readFileSync(historyPath, 'utf8'));
        }
        return { versions: [], latestVersion: null, createTime: Date.now() };
    }

    saveVersionHistory(outputDir, historyFile, history) {
        const historyPath = path.join(outputDir, historyFile);
        if (!fs.existsSync(outputDir)) fs.mkdirSync(outputDir, { recursive: true });
        fs.writeFileSync(historyPath, JSON.stringify(history, null, 2));
    }

    getVersionDirName(version, prefix) {
        return `${prefix}${version}`;
    }

    packageUpdateMultiVersion(options) {
        const { inputDir, outputDir, manifest, multiVersionConfig } = options;
        const { versionsFile, versionPrefix, maxVersions } = multiVersionConfig;

        const history = this.loadVersionHistory(outputDir, versionsFile);
        
        // 获取上一版本清单用于比较
        let oldManifest = null;
        if (history.latestVersion) {
            const latestDir = path.join(outputDir, this.getVersionDirName(history.latestVersion, versionPrefix));
            const oldManifestPath = path.join(latestDir, 'project.manifest');
            if (fs.existsSync(oldManifestPath)) {
                oldManifest = JSON.parse(fs.readFileSync(oldManifestPath, 'utf8'));
            }
        }

        const diff = this.compareManifests(oldManifest, manifest);
        const versionDirName = this.getVersionDirName(manifest.version.versionString, versionPrefix);
        const versionDir = path.join(outputDir, versionDirName);

        if (fs.existsSync(versionDir)) fs.rmSync(versionDir, { recursive: true, force: true });
        fs.mkdirSync(versionDir, { recursive: true });

        const filesToCopy = [...diff.added, ...diff.modified];
        for (const asset of filesToCopy) {
            const srcPath = path.join(inputDir, asset.path);
            const destPath = path.join(versionDir, 'assets', asset.path);
            this.copyFile(srcPath, destPath);
        }

        fs.writeFileSync(path.join(versionDir, 'project.manifest'), JSON.stringify(manifest, null, 2));
        fs.writeFileSync(path.join(versionDir, 'version.manifest'), JSON.stringify(this.generateVersionManifest(manifest), null, 2));

        // 更新根目录的 latest 清单
        const latestManifest = { ...manifest };
        latestManifest.remoteUrl = manifest.remoteUrl.replace(/\/?$/, `/${versionDirName}`);
        fs.writeFileSync(path.join(outputDir, 'project.manifest'), JSON.stringify(latestManifest, null, 2));
        fs.writeFileSync(path.join(outputDir, 'version.manifest'), JSON.stringify(this.generateVersionManifest(latestManifest), null, 2));

        // 更新历史记录
        history.versions.push({
            version: manifest.version.versionString,
            timestamp: manifest.version.timestamp,
            date: new Date(manifest.version.timestamp).toISOString(),
            stats: {
                added: diff.added.length,
                modified: diff.modified.length,
                deleted: diff.deleted.length,
                totalSize: diff.totalSize
            }
        });
        history.latestVersion = manifest.version.versionString;
        history.updateTime = Date.now();

        // 清理旧版本
        if (maxVersions > 0 && history.versions.length > maxVersions) {
            const sorted = [...history.versions].sort((a, b) => b.timestamp - a.timestamp);
            const toRemove = sorted.slice(maxVersions);
            for (const ver of toRemove) {
                const dir = path.join(outputDir, this.getVersionDirName(ver.version, versionPrefix));
                if (fs.existsSync(dir)) fs.rmSync(dir, { recursive: true, force: true });
                const idx = history.versions.findIndex(v => v.version === ver.version);
                if (idx !== -1) history.versions.splice(idx, 1);
            }
        }

        this.saveVersionHistory(outputDir, versionsFile, history);
        return diff;
    }
}

module.exports = ManifestGenerator;
