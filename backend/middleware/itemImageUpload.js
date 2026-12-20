const { randomUUID } = require('node:crypto');
const { mkdir, writeFile } = require('node:fs/promises');
const path = require('node:path');
const multer = require('multer');
const AppError = require('../utils/AppError');

const ITEM_UPLOAD_DIRECTORY = path.join(__dirname, '..', 'uploads', 'items');
const MAX_IMAGE_SIZE = 2 * 1024 * 1024;
const MIME_EXTENSIONS = {
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
};

const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: MAX_IMAGE_SIZE,
    files: 1,
    fields: 6,
    fieldNameSize: 100,
    fieldSize: 5000,
  },
  fileFilter(req, file, callback) {
    if (!Object.hasOwn(MIME_EXTENSIONS, file.mimetype)) {
      return callback(new AppError('Only JPEG, PNG, and WebP images are allowed.', 400));
    }
    return callback(null, true);
  },
});

const matchesImageSignature = (file) => {
  const { buffer, mimetype } = file;
  if (mimetype === 'image/jpeg') {
    return (
      buffer.length >= 4 &&
      buffer[0] === 0xff &&
      buffer[1] === 0xd8 &&
      buffer[2] === 0xff &&
      buffer.at(-2) === 0xff &&
      buffer.at(-1) === 0xd9
    );
  }
  if (mimetype === 'image/png') {
    return (
      buffer.length >= 24 &&
      buffer.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10])) &&
      buffer.toString('ascii', 12, 16) === 'IHDR'
    );
  }
  if (mimetype === 'image/webp') {
    return (
      buffer.length >= 12 &&
      buffer.toString('ascii', 0, 4) === 'RIFF' &&
      buffer.toString('ascii', 8, 12) === 'WEBP'
    );
  }
  return false;
};

const uploadItemImage = (req, res, next) => {
  upload.single('image')(req, res, (error) => {
    if (error instanceof multer.MulterError) {
      const statusCode = error.code === 'LIMIT_FILE_SIZE' ? 413 : 400;
      const message =
        error.code === 'LIMIT_FILE_SIZE'
          ? 'Image must be 2 MB or smaller.'
          : error.code === 'LIMIT_FIELD_VALUE'
            ? 'A form field exceeds the maximum allowed size.'
            : error.code === 'LIMIT_FIELD_COUNT'
              ? 'The item form contains too many fields.'
              : 'Only one image may be uploaded using the image field.';
      return next(new AppError(message, statusCode));
    }
    if (error) return next(error);
    if (req.file && !matchesImageSignature(req.file)) {
      return next(new AppError('The uploaded file is not a valid JPEG, PNG, or WebP image.', 400));
    }
    return next();
  });
};

const storeItemImage = async (file) => {
  const extension = MIME_EXTENSIONS[file.mimetype];
  const filename = `${randomUUID()}.${extension}`;
  await mkdir(ITEM_UPLOAD_DIRECTORY, { recursive: true });
  await writeFile(path.join(ITEM_UPLOAD_DIRECTORY, filename), file.buffer, { flag: 'wx' });
  return `/uploads/items/${filename}`;
};

module.exports = {
  ITEM_UPLOAD_DIRECTORY,
  uploadItemImage,
  storeItemImage,
};
