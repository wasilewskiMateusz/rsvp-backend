const express = require('express');
const cors = require('cors');
require('dotenv').config();

const invitationRoutes = require('./routes/invitation.routes');
const rsvpRoutes = require('./routes/rsvp.routes');
const adminRoutes = require('./routes/admin.routes');

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(cors());
app.use(express.json());

// Logging middleware
app.use((req, res, next) => {
  console.log(`${req.method} ${req.path}`);
  next();
});

// Routes
app.use('/api/invitation', invitationRoutes);
app.use('/api/rsvp', rsvpRoutes);
app.use('/api/admin', adminRoutes); 

// Health check
app.get('/health', (req, res) => {
  res.json({ status: 'ok' });
});

// Error handling
app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(500).json({ error: 'Coś poszło nie tak!' });
});

app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});
