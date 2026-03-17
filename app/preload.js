// preload.js
const { contextBridge, ipcRenderer } = require('electron');

// 暴露一些 Node.js API 给渲染进程
contextBridge.exposeInMainWorld('myAPI', {
    // 发送消息到主进程
    send: (channel, data) => {
        ipcRenderer.send(channel, data);
    },
    // 接收主进程的消息
    receive: (channel, func) => {
        ipcRenderer.on(channel, (event, ...args) => func(...args));
    },
    // 一次性接收主进程的消息
    once: (channel, func) => {
        ipcRenderer.once(channel, (event, ...args) => func(...args));
    }
});

// 暴露一些常量
contextBridge.exposeInMainWorld('myConstants', {
    APP_VERSION: process.versions.electron,
    NODE_ENV: process.env.NODE_ENV || 'development'
});

// 示例：暴露一些常用的 Node.js 模块
contextBridge.exposeInMainWorld('node', {
    fs: require('fs'),
    path: require('path')
});

// 监听 DOMContentLoaded 事件
window.addEventListener('DOMContentLoaded', () => {
    // 你可以在这里添加任何需要在渲染进程中使用的 Node.js API
    // 例如：
    // window.nodeAPI = require('./node-api');
});