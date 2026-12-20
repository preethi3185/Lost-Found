const errorMiddleware = (err, req, res, next) => {
  const statusCode = err.statusCode || 500;
  const response = {
    status: err.status || 'error',
    message: err.message || 'Internal server error',
  };

  if (process.env.NODE_ENV !== 'production') {
    response.stack = err.stack;
  }

  res.status(statusCode).json(response);
};

module.exports = errorMiddleware;