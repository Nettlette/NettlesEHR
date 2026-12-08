// Production server: serves the exported web app (dist/client) and the
// API routes (dist/server). Build first with: npx expo export -p web
// Based on https://docs.expo.dev/router/web/api-routes/ (Express adapter).
import compression from 'compression';
import express from 'express';
import morgan from 'morgan';
import path from 'node:path';
import { createRequestHandler } from 'expo-server/adapter/express';

const CLIENT_BUILD_DIR = path.join(process.cwd(), 'dist/client');
const SERVER_BUILD_DIR = path.join(process.cwd(), 'dist/server');

process.env.NODE_ENV = 'production';

const app = express();
app.use(compression());
app.disable('x-powered-by');
// Render terminates HTTPS at its proxy; trust it so request URLs use https.
app.set('trust proxy', 1);

app.use(express.static(CLIENT_BUILD_DIR, { maxAge: '1h', extensions: ['html'] }));
app.use(morgan('tiny'));
app.all('/{*all}', createRequestHandler({ build: SERVER_BUILD_DIR }));

const port = process.env.PORT || 3000;
app.listen(port, () => {
  console.log(`Server listening on port ${port}`);
});
