const AWS = require('aws-sdk');
const multer = require('multer');
const multerS3 = require('multer-s3');

// Configure AWS S3
const s3 = new AWS.S3({
  accessKeyId: process.env.AWS_ACCESS_KEY_ID,
  secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY,
  region: process.env.AWS_S3_REGION
});

// S3 upload configuration for PDFs
const createS3Upload = (userRole, userId) => {
  return multer({
    storage: multerS3({
      s3: s3,
      bucket: process.env.AWS_S3_BUCKET_NAME,
      key: function (req, file, cb) {
        const folder = userRole === 'SUPER_ADMIN' ? 'superadmin' : `institute${userId}`;
        const timestamp = Date.now();
        const filename = `acemind/${folder}/${timestamp}-${file.originalname}`;
        cb(null, filename);
      },
      contentType: multerS3.AUTO_CONTENT_TYPE,
      metadata: function (req, file, cb) {
        cb(null, {
          fieldName: file.fieldname,
          uploadedBy: userId,
          userRole: userRole
        });
      }
    }),
    fileFilter: (req, file, cb) => {
      if (file.mimetype === 'application/pdf') {
        cb(null, true);
      } else {
        cb(new Error('Only PDF files are allowed'), false);
      }
    },
    limits: { 
      fileSize: 50 * 1024 * 1024, // 50MB limit
      files: 10 // Max 10 files at once
    }
  });
};

// Delete file from S3
const deleteFromS3 = async (s3Key) => {
  try {
    await s3.deleteObject({
      Bucket: process.env.AWS_S3_BUCKET_NAME,
      Key: s3Key
    }).promise();
    return true;
  } catch (error) {
    console.error('Error deleting from S3:', error);
    return false;
  }
};

// Get signed URL for file access
const getSignedUrl = (s3Key, expiresIn = 3600) => {
  return s3.getSignedUrl('getObject', {
    Bucket: process.env.AWS_S3_BUCKET_NAME,
    Key: s3Key,
    Expires: expiresIn
  });
};

module.exports = {
  createS3Upload,
  deleteFromS3,
  getSignedUrl,
  s3
};