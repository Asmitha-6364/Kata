import { createApp } from './app';
import { getEnv } from './config/env';

const env = getEnv();
const app = createApp({ corsOrigin: env.corsOrigin });

app.listen(env.port, () => {
  console.log(`Event Ticket Booking API listening on port ${env.port} (${env.nodeEnv})`);
});
