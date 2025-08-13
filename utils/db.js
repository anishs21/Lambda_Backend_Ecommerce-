const mongoose = require('mongoose');
const AWS = require('aws-sdk');

let cachedConnection = null;

const getSecrets = async () => {
  console.log('🔐 Retrieving secrets from AWS Secrets Manager...');
  
  const secretsManager = new AWS.SecretsManager({ 
    region: process.env.AWS_REGION || 'us-east-1',
    httpOptions: {
      timeout: 10000, // 10 second timeout
      connectTimeout: 5000 // 5 second connection timeout
    }
  });
  
  try {
    // Add timeout protection
    const secretPromise = secretsManager.getSecretValue({ 
      SecretId: process.env.SECRET_NAME 
    }).promise();
    
    const timeoutPromise = new Promise((_, reject) => 
      setTimeout(() => reject(new Error('Secrets Manager timeout after 10 seconds')), 10000)
    );
    
    const result = await Promise.race([secretPromise, timeoutPromise]);
    console.log('✅ Secrets retrieved successfully');
    return JSON.parse(result.SecretString);
    
  } catch (error) {
    console.error('❌ Error retrieving secrets:', error.message);
    throw error;
  }
};

const setupDB = async () => {
  if (cachedConnection && cachedConnection.readyState === 1) {
    console.log('♻️ Using cached DocumentDB connection');
    return cachedConnection;
  }

  try {
    console.log('🔌 Setting up DocumentDB connection...');
    
    // Get secrets with timeout
    const secrets = await getSecrets();
    
    // Build DocumentDB connection string
    const connectionString = `mongodb://${secrets.username}:${secrets.password}@${secrets.host}:${secrets.port}/${secrets.database}?ssl=true&replicaSet=rs0&readPreference=secondaryPreferred&retryWrites=false`;
    
    console.log('🌐 Connecting to DocumentDB...');
    console.log('📍 Host:', secrets.host);
    console.log('🔢 Port:', secrets.port);
    console.log('🗄️ Database:', secrets.database);
    
    // Remove deprecated options and add proper timeouts
    const connection = await mongoose.connect(connectionString, {
      useNewUrlParser: true,
      useUnifiedTopology: true,
      
      // CRITICAL: Add timeouts to prevent hanging
      serverSelectionTimeoutMS: 15000, // 15 seconds to select server
      connectTimeoutMS: 15000, // 15 seconds to establish connection
      socketTimeoutMS: 15000, // 15 seconds for socket operations
      
      // DocumentDB specific options
      sslValidate: false, // Disable SSL certificate validation
      ssl: true, // Enable SSL
      
      // Lambda optimizations
      maxPoolSize: 1, // Single connection for Lambda
      minPoolSize: 0, // No minimum connections
      maxIdleTimeMS: 30000, // Close connections after 30s idle
      bufferCommands: false, // Disable command buffering
      bufferMaxEntries: 0, // No command buffering
      
      // Connection management
      heartbeatFrequencyMS: 10000, // Check connection every 10s
      serverSelectionRetryDelayMS: 2000, // Retry delay
    });
    
    console.log('✅ DocumentDB Connected successfully!');
    console.log('🔗 Connection state:', connection.connection.readyState);
    
    cachedConnection = connection;
    return connection;
    
  } catch (error) {
    console.error('❌ DocumentDB connection error:', error.message);
    console.error('🔍 Error details:', {
      name: error.name,
      code: error.code,
      codeName: error.codeName
    });
    
    // Reset cache on failure
    cachedConnection = null;
    throw error;
  }
};

// Handle connection events
mongoose.connection.on('connected', () => {
  console.log('📡 Mongoose connected to DocumentDB');
});

mongoose.connection.on('error', (err) => {
  console.error('❌ Mongoose connection error:', err);
});

mongoose.connection.on('disconnected', () => {
  console.log(' Mongoose disconnected from DocumentDB');
});

module.exports = setupDB;
