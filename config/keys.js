const AWS = require('aws-sdk');

let cachedSecrets = null;

const getSecrets = async () => {
  if (cachedSecrets) return cachedSecrets;
  
  const secretsManager = new AWS.SecretsManager({ region: process.env.AWS_REGION });
  
  try {
    const result = await secretsManager.getSecretValue({ SecretId: process.env.SECRET_NAME }).promise();
    cachedSecrets = JSON.parse(result.SecretString);
    return cachedSecrets;
  } catch (error) {
    console.error('Error retrieving secrets:', error);
    return {};
  }
};

module.exports = {
  app: {
    name: 'Mern Ecommerce',
    apiURL: 'api',
    clientURL: process.env.CLIENT_URL
  },
  port: process.env.PORT || 3000,
  getSecrets,
  jwt: {
    secret: '!@#$%^&*()_)(*&^%$%^&*',
    tokenLife: '7d'
  },
  aws: {
    region: process.env.AWS_REGION,
    bucketName: process.env.AWS_BUCKET_NAME
  }
};
