import { createApp, getCloudApiConfig } from './app.js';

const PORT = Number(process.env.PORT) || 3000;
const { app } = createApp();

app.listen(PORT, '0.0.0.0', () => {
  const { apiKey } = getCloudApiConfig();
  console.log(
    `[Satark] Server listening on http://0.0.0.0:${PORT} | Engine: Local Satark Guard | Cloud AI key: ${apiKey ? 'configured' : 'not set (zero-key mode)'}`,
  );
});
