# Met Museum

一个本地 Node.js 后端和静态前端组成的大都会艺术博物馆演示项目。

## 运行

```bash
npm start
```

然后打开：

```text
http://127.0.0.1:8080/
```

如果 8080 端口被占用，可以换端口：

```bash
PORT=9090 npm start
```

## 功能

- 展示馆藏分类
- 通过后端代理请求 Met Museum Collection API
- 提交本地内存预约

## 说明

GitHub Pages 只能托管静态页面，不能运行这个项目里的 `server.js` 后端。要完整使用搜索和预约接口，需要用 Node.js 运行服务，或者之后部署到支持 Node.js 的平台。
