import 'dotenv/config';

export const env = {
  nodeEnv: process.env.NODE_ENV || 'development',
  port: Number(process.env.PORT || 4000),
  clientOrigin: process.env.CLIENT_ORIGIN || 'http://localhost:5173',
  databaseUrl: process.env.DATABASE_URL || '',
  customerJwtSecret: process.env.CUSTOMER_JWT_SECRET || 'dev-only-customer-secret-change-in-production',
  adminJwtSecret: process.env.ADMIN_JWT_SECRET || 'dev-only-admin-secret-change-in-production',
  googleClientId: process.env.GOOGLE_CLIENT_ID || '',
  instaPayNumber: process.env.INSTAPAY_NUMBER || '01020865939',
  whatsappNumber: process.env.WHATSAPP_NUMBER || '201147179049',
  storageProvider: process.env.STORAGE_PROVIDER || 'local',
  cloudinary: {
    cloudName: process.env.CLOUDINARY_CLOUD_NAME || '',
    apiKey: process.env.CLOUDINARY_API_KEY || '',
    apiSecret: process.env.CLOUDINARY_API_SECRET || '',
  },
};
