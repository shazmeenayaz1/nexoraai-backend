import mongoose from "mongoose";
import dns from "dns";




dns.setServers(["8.8.8.8", "8.8.4.4"]);

const connectDB = async () => {
    try {
        const conn = await mongoose.connect(process.env.DATABASE);
        console.log('db connected');
    } catch (error) {
        console.error('db not connected:', error.message || error);
        if (error.reason && error.reason.servers) {
            for (const [host, s] of error.reason.servers) {
                if (s.error) console.error(`Server [${host}] error:`, s.error.message);
            }
        }
        console.error('Continuing without the database. Career analysis still works.');
    }
};

export default connectDB;
