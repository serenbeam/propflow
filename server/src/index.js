import { app } from './app.js';
import { config } from './config.js';

app.listen(config.port, () => {
  // eslint-disable-next-line no-console
  console.log(`PropFlow API listening on http://localhost:${config.port}`);
});
