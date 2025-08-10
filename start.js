const { exec } = require('child_process');
const app = require('./app'); // Assuming app.js exports the Express app

const PORT = process.env.PORT || 3000;

// Start the server
app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
  // Open the browser
  const url = `http://localhost:${PORT}`;
  const command = process.platform === 'win32' ? `start ${url}` : `open ${url}`;
  exec(command, (err) => {
    if (err) {
      console.error('Failed to open browser:', err);
    }
  });
});