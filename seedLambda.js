const seedDB = require('./utils/seed');

exports.handler = async event => {
  try {
    await seedDB();
    return {
      statusCode: 200,
      body: 'DB seeded successfully'
    };
  } catch (error) {
    return {
      statusCode: 500,
      body: 'Error seeding DB: ' + error.message
    };
  }
};
