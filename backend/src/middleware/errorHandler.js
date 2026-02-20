export function notFoundHandler(req, res) {
  res.status(404).json({ message: '接口不存在' });
}

export function errorHandler(err, req, res, next) {
  const status = err.status || 500;
  const message = err.message || '服务器内部错误';

  if (status >= 500) {
    console.error('[UnhandledError]', err);
  }

  res.status(status).json({ message });
}
