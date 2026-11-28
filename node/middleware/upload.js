const multer = require('multer')
const path = require('node:path')
const { randomUUID } = require('node:crypto')
const { PutObjectCommand, S3Client } = require('@aws-sdk/client-s3')
const sharp = require('sharp')

const region = process.env.AWS_REGION || 'eu-north-1'
const bucket = process.env.AWS_BUCKET_NAME || 'chaya-site-uploads-2026'
const s3 = new S3Client({
  region,
  credentials: process.env.AWS_ACCESS_KEY_ID && process.env.AWS_SECRET_ACCESS_KEY
    ? {
        accessKeyId: process.env.AWS_ACCESS_KEY_ID,
        secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY
      }
    : undefined
})

const fileFilter = (req, file, cb) => {
  const extension = path.extname(file.originalname).toLowerCase()
  const isImage = file.mimetype.startsWith('image/') ||
    /\.(jpe?g|png|gif|webp|avif|bmp|tiff?)$/.test(extension)
  const isVideo = file.mimetype.startsWith('video/') ||
    /\.(mp4|webm|mov|qt)$/.test(extension)

  if (isImage || isVideo) return cb(null, true)
  cb(new Error('פורמט קובץ לא תקין. אנא העלה תמונה או וידאו'))
}

const parser = multer({
  storage: multer.memoryStorage(),
  fileFilter,
  limits: { fileSize: 50 * 1024 * 1024 }
})

const uploadFilesToS3 = async (files) => {
  for (const file of files) {
    const isImage = file.mimetype.startsWith('image/') ||
      /\.(jpe?g|png|gif|webp|avif|bmp|tiff?)$/i.test(file.originalname)
    const body = isImage
      ? await sharp(file.buffer).webp({ quality: 90 }).toBuffer()
      : file.buffer
    const extension = isImage ? '.webp' : path.extname(file.originalname).toLowerCase()
    const contentType = isImage ? 'image/webp' : file.mimetype
    const key = `uploads/${randomUUID()}${extension}`

    await s3.send(new PutObjectCommand({
      Bucket: bucket,
      Key: key,
      Body: body,
      ContentType: contentType
    }))

    file.location = `https://${bucket}.s3.${region}.amazonaws.com/${key}`
  }
}

const withS3Upload = (multerMiddleware) => (req, res, next) => {
  multerMiddleware(req, res, async (error) => {
    if (error) return next(error)

    const files = req.file ? [req.file] : (req.files || [])
    try {
      await uploadFilesToS3(files)
      next()
    } catch (uploadError) {
      next(uploadError)
    }
  })
}

module.exports = {
  single: (fieldName) => withS3Upload(parser.single(fieldName)),
  array: (fieldName, maxCount) => withS3Upload(parser.array(fieldName, maxCount))
}
