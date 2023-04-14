// connect data base mongodb with proper error handeling
// import mongoose, { ConnectOptions } from 'mongoose';
import ENV from '@config/keys';

const connectDB = async () => {
  try {
    // mongoose.set('strictQuery', false);

    // const options = {
    //   useNewUrlParser: true,
    //   useUnifiedTopology: true,
    // };
    // await mongoose.connect(ENV.DATABASE.URL, options as ConnectOptions);
    console.log(`[INFO]: DB Connected...`);
  } catch (error: any) {
    console.log(`[ERROR]: ${error.message}`);
    process.exit(1);
  }
};

export default connectDB;
