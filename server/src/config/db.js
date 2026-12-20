import mongoose from  'mongoose';

 export default async function connectDb(){
    const uri = process.env.MONGODB_URI;
    if(!uri){
       throw new Error('MONGODB_URI is not set check server/.env');
    }

     mongoose.set('strictQuery', true);

    await mongoose.connect(uri,  {
           serverSelectionTimeoutMS: 10000,
     });

     const { host, name } = mongoose.connection;
     console.log(`MongoDB connected: ${host} / database "${name}"`)
 }