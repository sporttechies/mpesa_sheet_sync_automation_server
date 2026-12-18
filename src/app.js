const express = require('express');
const { notFound, errorHandler } = require('./middleware/errors');
const app = express();
app.use(express.json({ limit: '5kb' }));
app.use(require('./routes'));
app.use(notFound);
app.use(errorHandler);
module.exports = app;
