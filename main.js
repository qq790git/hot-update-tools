'use strict';

/**
 * @en Registration method for the extension package
 * @zh 扩展包的注册方法
 */
exports.load = function() {
    // console.log('hot-update-tools load');
};

/**
 * @en Unregistration method for the extension package
 * @zh 扩展包的卸载方法
 */
exports.unload = function() {
    // console.log('hot-update-tools unload');
};

/**
 * @en Methods defined in the extension package
 * @zh 扩展包内定义的方法
 */
exports.methods = {
    openPanel() {
        Editor.Panel.open('hot-update-tools');
    },
};
