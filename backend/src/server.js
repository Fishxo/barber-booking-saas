require('dotenv').config();

const app = require('./app');

const port = process.env.PORT || 5000;

app.listen(port, (error) => {
  // Express passes a failure such as a busy port here; without this it looks like a clean start.
  if (error) throw error;
  console.log(`Barbershop API listening on port ${port}`);
});
