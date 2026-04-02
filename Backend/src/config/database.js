import mongoose from 'mongoose';

export const connectDB = async () => {
  try {
    if (!process.env.MONGO_URI) {
      console.error('MONGO_URI is not defined');
      process.exit(1);
    }

    await mongoose.connect(process.env.MONGO_URI);

    console.log('connected to DB');
  } catch (err) {
    console.error('unable to connect DB:', err);
    process.exit(1);
  }
};
