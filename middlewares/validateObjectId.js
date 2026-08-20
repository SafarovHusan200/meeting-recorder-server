const mongoose = require('mongoose');
const AppError = require('../utils/AppError');

function validateObjectId(paramName) {
  return function (req, res, next) {
    const value = req.params[paramName];
    if (!mongoose.Types.ObjectId.isValid(value)) {
      return next(new AppError(`Invalid ${paramName}`, 400));
    }
    next();
  };
}

module.exports = validateObjectId;
