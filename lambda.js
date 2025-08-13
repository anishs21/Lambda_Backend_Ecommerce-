const express = require('express');
const serverless = require('serverless-http');
const cors = require('cors');
const routes = require('./routes');

const app = express();

// Middleware
app.use(express.json());
app.use(cors({
  origin: ['http://localhost:8080', 'https://82n.xyz/'],
  credentials: true
}));

// Database connection
const connectDB = async () => {
  const mongoose = require('mongoose');
  const AWS = require('aws-sdk');
  
  const secretsManager = new AWS.SecretsManager({ region: 'us-east-1' });
  const result = await secretsManager.getSecretValue({ 
    SecretId: 'mern-ecommerce-secrets'
  }).promise();
  const secrets = JSON.parse(result.SecretString);
  
  const connectionString = `mongodb://${secrets.username}:${secrets.password}@${secrets.host}:${secrets.port}/${secrets.database}?ssl=true&replicaSet=rs0&readPreference=secondaryPreferred&retryWrites=false`;
  
  await mongoose.connect(connectionString, {
    useNewUrlParser: true,
    useUnifiedTopology: true
  });
};

// Routes
app.get('/', (req, res) => {
  res.json({ message: 'MERN E-commerce API', status: 'running' });
});


connectDB();
require('./config/passport')(app);
app.use(routes);

// Error handling middleware
app.use((err, req, res, next) => {
  console.error('Unhandled error:', err);
  res.status(500).json({
    success: false,
    error: 'Internal server error',
    message: err.message
  });
});

module.exports.handler = serverless(app);