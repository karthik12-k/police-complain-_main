const path = require('path');
const mongoose = require('mongoose');
const { MongoMemoryServer } = require('mongodb-memory-server');
require('dotenv').config({ path: path.join(__dirname, '..', '.env') });

async function connect() {
    const dbUrl = process.env.DB_URL;
    const isInvalidUrl = !dbUrl || dbUrl.includes('cluster.mongodb.net') || dbUrl.includes('cluster0.wizuqli.mongodb.net');

    if (!isInvalidUrl) {
        try {
            console.log('Attempting to connect to configured DB_URL...');
            await mongoose.connect(dbUrl);
            console.log('connected to the DB');
            return;
        } catch (error) {
            console.error('Failed to connect to configured DB_URL:', error.message);
            console.log('Falling back to In-Memory MongoDB Server...');
        }
    } else {
        console.log('No valid DB_URL configured or default placeholder URL detected. Using In-Memory MongoDB Server...');
    }

    try {
        const mongoServer = await MongoMemoryServer.create();
        const mongoUri = mongoServer.getUri();
        console.log(`Starting In-Memory MongoDB Server at: ${mongoUri}`);
        await mongoose.connect(mongoUri);
        console.log('connected to the In-Memory DB successfully!');
    } catch (error) {
        console.error('Failed to start In-Memory MongoDB Server:', error);
    }
}

module.exports = connect;