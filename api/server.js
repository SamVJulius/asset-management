'use strict';

const express = require('express');
const dotenv = require('dotenv');
const cors = require('cors');
const swaggerUi = require('swagger-ui-express');
const swaggerJsdoc = require('swagger-jsdoc');
const assetRoutes = require('./routes/assetRoutes');
const authRoutes = require('./routes/authRoutes');

dotenv.config();

const app = express();
app.use(cors());
app.use(express.json());

const swaggerOptions = {
    definition: {
        openapi: '3.0.0',
        info: {
            title: 'Asset Supply Chain API',
            version: '1.0.0',
            description: 'REST API for the Hyperledger Fabric Asset Supply Chain Chaincode'
        },
        servers: [{ url: `http://localhost:${process.env.PORT || 4000}` }],
    },
    apis: ['./routes/*.js']
};

const swaggerSpec = swaggerJsdoc(swaggerOptions);

// Mount routes
app.use('/api/asset/api-docs', swaggerUi.serve, swaggerUi.setup(swaggerSpec));
app.use('/api/auth', authRoutes);
app.use('/api/asset', assetRoutes);

// Health check
app.get('/', (req, res) => {
    res.json({ message: 'Asset Supply Chain API is running 🚀' });
});

const PORT = process.env.PORT || 4000;
app.listen(PORT, '0.0.0.0', () => {
    console.log(`✅ API server started on http://localhost:${PORT}`);
    console.log(`📖 Swagger docs at http://localhost:${PORT}/api/asset/api-docs`);
});
