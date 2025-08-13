const serverless = require('serverless-http');
const express = require('express');

const app = express();

// Simple test route
app.get('/test', (req, res) => {
  res.json({ message: 'Lambda is working!', timestamp: new Date().toISOString() });
});

// Test secrets
app.get('/test-secrets', async (req, res) => {
  try {
    const AWS = require('aws-sdk');
    const secretsManager = new AWS.SecretsManager({ region: process.env.AWS_REGION });
    
    const result = await secretsManager.getSecretValue({ 
      SecretId: process.env.SECRET_NAME 
    }).promise();
    
    const secrets = JSON.parse(result.SecretString);
    
    res.json({ 
      message: 'Secrets loaded successfully',
      hasUsername: !!secrets.username,
      hasPassword: !!secrets.password,
      hasHost: !!secrets.host
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Test database connection
app.get('/test-db', async (req, res) => {
  try {
    const mongoose = require('mongoose');
    const AWS = require('aws-sdk');
    
    const secretsManager = new AWS.SecretsManager({ region: process.env.AWS_REGION });
    const result = await secretsManager.getSecretValue({ 
      SecretId: process.env.SECRET_NAME 
    }).promise();
    const secrets = JSON.parse(result.SecretString);
    
    const connectionString = `mongodb://${secrets.username}:${secrets.password}@${secrets.host}:${secrets.port}/${secrets.database}?ssl=true&replicaSet=rs0&readPreference=secondaryPreferred&retryWrites=false`;
    
    await mongoose.connect(connectionString, {
      useNewUrlParser: true,
      useUnifiedTopology: true,
      serverSelectionTimeoutMS: 5000
    });
    
    res.json({ message: 'Database connected successfully!' });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

const handler = async (event, context) => {
  context.callbackWaitsForEmptyEventLoop = false;
  return serverless(app)(event, context);
};

module.exports = { handler };