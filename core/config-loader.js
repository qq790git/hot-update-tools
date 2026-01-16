/**
 * 配置加载器
 * @description 统一加载和管理热更新构建工具的配置
 * @version 2.0
 */

const fs = require('fs');
const path = require('path');

// 默认配置
const DEFAULT_CONFIG = {
  description: '热更新构建工具配置文件',
  version: '2.0',

  build: {
    buildOutputDir: './build/android',
    releaseDir: './release',
    publishDir: './publish'
  },

  multiVersion: {
    enabled: false,
    maxVersions: 10,
    versionPrefix: 'v',
    versionsFile: 'versions.json'
  },

  environments: {
    development: {
      remoteUrl: 'http://localhost:8080/assets',
      publishMethod: 'local',
      publishTarget: './publish/dev'
    },
    test: {
      remoteUrl: 'https://test-cdn.example.com/game/assets',
      publishMethod: 'local',
      publishTarget: './publish/test'
    },
    production: {
      remoteUrl: 'https://cdn.example.com/game/assets',
      publishMethod: 'local',
      publishTarget: './publish/prod'
    }
  },

  manifest: {
    includeExtensions: [
      '.js', '.json', '.png', '.jpg', '.jpeg', '.webp',
      '.mp3', '.ogg', '.wav', '.bin', '.atlas', '.skel',
      '.plist', '.fnt', '.ttf', '.effect', '.prefab'
    ],
    excludeDirs: [
      'node_modules', '.git', '.svn', 'build-tools'
    ],
    excludeFiles: [
      '.DS_Store', 'Thumbs.db', '.gitignore'
    ],
    assetTypeMap: {
      '.js': 'script',
      '.json': 'config',
      '.png': 'image',
      '.jpg': 'image',
      '.jpeg': 'image',
      '.webp': 'image',
      '.mp3': 'audio',
      '.ogg': 'audio',
      '.wav': 'audio',
      '.bin': 'config',
      '.atlas': 'spine',
      '.skel': 'spine',
      '.prefab': 'prefab',
      '.effect': 'other',
      '.plist': 'other',
      '.fnt': 'other',
      '.ttf': 'other'
    },
    highPriorityPatterns: [
      '^src/', 'config', '\\.json$'
    ],
    mediumPriorityPatterns: [
      '\\.js$', '\\.prefab$'
    ]
  },

  publish: {
    publishMethods: ['ftp', 'sftp', 'scp', 'local', 'oss'],
    historyFile: 'publish-history.json',
    backupDir: 'backups',
    defaultMethod: 'local',
    defaultTarget: './publish'
  },

  ftp: {
    server: '',
    username: '',
    password: '',
    remotePath: '/'
  },

  scp: {
    server: '',
    username: '',
    keyFile: '',
    remotePath: '/'
  },

  oss: {
    bucket: '',
    region: '',
    accessKeyId: '',
    accessKeySecret: '',
    remotePath: '/'
  },

  defaults: {
    version: '1.0.0.1',
    environment: 'development',
    forceUpdate: false,
    skipBuild: false,
    skipPublish: false,
    createBackup: true
  }
};

/**
 * 配置加载器类
 */
class ConfigLoader {
  constructor() {
    this._config = this._deepClone(DEFAULT_CONFIG);
    this._configPath = null;
  }

  /**
   * 加载配置文件
   * @param {string} configPath 配置文件路径
   * @returns {Object} 配置对象
   */
  load(configPath) {
    if (!configPath || !fs.existsSync(configPath)) {
      return this._config;
    }

    try {
      const fileContent = fs.readFileSync(configPath, 'utf8');
      const userConfig = JSON.parse(fileContent);
      this._config = this._mergeConfig(DEFAULT_CONFIG, userConfig);
      this._configPath = configPath;
      return this._config;
    } catch (error) {
      console.error(`加载配置文件失败: ${error.message}`);
      return this._config;
    }
  }

  /**
   * 深度合并配置
   */
  _mergeConfig(base, override) {
    const result = this._deepClone(base);
    for (const key in override) {
      if (override.hasOwnProperty(key)) {
        if (typeof override[key] === 'object' && override[key] !== null && !Array.isArray(override[key])) {
          if (typeof result[key] === 'object' && result[key] !== null && !Array.isArray(result[key])) {
            result[key] = this._mergeConfig(result[key], override[key]);
          } else {
            result[key] = this._deepClone(override[key]);
          }
        } else {
          result[key] = override[key];
        }
      }
    }
    return result;
  }

  /**
   * 深度克隆对象
   */
  _deepClone(obj) {
    if (obj === null || typeof obj !== 'object') return obj;
    if (Array.isArray(obj)) return obj.map(item => this._deepClone(item));
    const cloned = {};
    for (const key in obj) {
      if (obj.hasOwnProperty(key)) cloned[key] = this._deepClone(obj[key]);
    }
    return cloned;
  }

  get config() { return this._config; }
  get build() { return this.config.build; }
  get multiVersion() { return this.config.multiVersion; }
  getEnvironment(env) { return this.config.environments[env] || this.config.environments.development; }
  get manifest() { return this.config.manifest; }
  get publish() { return this.config.publish; }
  get ftp() { return this.config.ftp; }
  get scp() { return this.config.scp; }
  get oss() { return this.config.oss; }
  get defaults() { return this.config.defaults; }

  save(filePath) {
    const targetPath = filePath || this._configPath;
    if (!targetPath) return;
    fs.writeFileSync(targetPath, JSON.stringify(this._config, null, 2));
  }
}

module.exports = {
  ConfigLoader,
  DEFAULT_CONFIG
};
