import { app } from './src/app.js';
import 'dotenv/config';
import { connectDB } from './src/config/database.js';

connectDB();

const PORT = process.env.PORT;

app.listen(PORT, () => {
  console.log(`Server is running on port ${PORT}`);
});
