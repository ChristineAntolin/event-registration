require('dotenv').config();
process.env.TZ = process.env.TZ || 'Asia/Manila';

const path = require('path');
const express = require('express');
const session = require('express-session');
const MongoStore = require('connect-mongo');

const connectDB = require('./config/database');
const { getKey } = require('./utils/crypto');
const { requireLogin } = require('./middleware/auth');
const dashboardController = require('./controllers/dashboardController');

['MONGODB_URI', 'SESSION_SECRET', 'ENCRYPTION_KEY'].forEach((name) => {
  if (!process.env[name]) {
    console.error(`Missing environment variable: ${name}`);
    process.exit(1);
  }
});

getKey();

const isProd = process.env.NODE_ENV === 'production';
const app = express();

if (isProd) {
  app.set('trust proxy', 1);
}

app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));

app.use(express.urlencoded({ extended: false }));
app.use(express.static(path.join(__dirname, 'public')));

app.use(
  session({
    name: 'evreg.sid',
    secret: process.env.SESSION_SECRET,
    resave: false,
    saveUninitialized: false,
    store: MongoStore.create({
      mongoUrl: process.env.MONGODB_URI,
      collectionName: 'sessions',
      ttl: 60 * 60,
    }),
    cookie: {
      httpOnly: true,
      secure: isProd,
      sameSite: 'lax',
      maxAge: 1000 * 60 * 60,
    },
  })
);

const pad = (n) => String(n).padStart(2, '0');

app.locals.fmtDate = (d) =>
  d
    ? new Date(d).toLocaleString('en-US', {
        dateStyle: 'medium',
        timeStyle: 'short',
      })
    : '';

app.locals.toInputValue = (d) => {
  const x = new Date(d);

  if (!d || Number.isNaN(x.getTime())) return d || '';

  return `${x.getFullYear()}-${pad(x.getMonth() + 1)}-${pad(
    x.getDate()
  )}T${pad(x.getHours())}:${pad(x.getMinutes())}`;
};

app.locals.statusClass = (s) =>
  ({
    Confirmed: 'success',
    Pending: 'warning text-dark',
    Cancelled: 'secondary',
  }[s] || 'secondary');

app.locals.maskPhone = (p) =>
  p && p.length > 4 ? '•'.repeat(p.length - 4) + p.slice(-4) : p;

app.use((req, res, next) => {
  res.locals.currentUser = req.session.user || null;
  res.locals.flash = req.session.flash || null;

  delete req.session.flash;

  res.locals.currentPath = req.path;
  res.locals.errors = [];

  next();
});

// Routes
app.use('/', require('./routes/authRoutes'));

app.get('/', requireLogin, dashboardController.index);

app.use('/events', require('./routes/eventRoutes'));
app.use('/registrations', require('./routes/registrationRoutes'));
app.use('/users', require('./routes/userRoutes'));

// 404 handler
app.use((req, res) =>
  res.status(404).render('404', { title: 'Not Found' })
);


app.use((err, req, res, next) => {
  if (res.headersSent) return next(err);

  if (err.name === 'CastError') {
    return res.status(404).render('404', { title: 'Not Found' });
  }

  console.error(err);

  res.status(500).render('error', {
    title: 'Server Error',
    message: isProd
      ? 'Something went wrong. Please try again.'
      : err.message,
  });
});


const PORT = process.env.PORT || 3000;


connectDB()
  .then(() => {
    app.listen(PORT, '0.0.0.0', () => {
      console.log(`Server running on port ${PORT}`);
    });
  })
  .catch((err) => {
    console.error('Database connection failed:', err.message);
    process.exit(1);
  });
