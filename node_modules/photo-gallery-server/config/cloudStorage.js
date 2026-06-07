// server/config/cloudStorage.js
const provider = (process.env.STORAGE_PROVIDER || 'local').toLowerCase();
let storageClient = null;

if (provider === 'aws') {
  try {
    const { S3Client } = require('@aws-sdk/client-s3');
    storageClient = new S3Client({
      region: process.env.AWS_REGION || 'us-east-1',
      credentials: process.env.AWS_ACCESS_KEY_ID && process.env.AWS_SECRET_ACCESS_KEY
        ? {
            accessKeyId: process.env.AWS_ACCESS_KEY_ID,
            secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY,
          }
        : undefined,
    });
  } catch (error) {
    console.error('Failed to initialize AWS storage client:', error.message);
  }
} else if (provider === 'azure') {
  try {
    const { BlobServiceClient } = require('@azure/storage-blob');
    if (process.env.AZURE_CONNECTION_STRING) {
      storageClient = BlobServiceClient.fromConnectionString(process.env.AZURE_CONNECTION_STRING);
    }
  } catch (error) {
    console.error('Failed to initialize Azure storage client:', error.message);
  }
} else if (provider === 'gcp') {
  try {
    const { Storage } = require('@google-cloud/storage');
    storageClient = new Storage();
  } catch (error) {
    console.error('Failed to initialize GCP storage client:', error.message);
  }
}

module.exports = {
  provider,
  storageClient,
};
