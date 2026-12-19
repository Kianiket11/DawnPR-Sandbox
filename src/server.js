import { createApp } from './app.js';

const port = Number(process.env.PORT ?? 3000);
export const server = createApp().listen(port, '127.0.0.1', error => {
  if (error) throw error;
  console.log(`Task API listening on http://127.0.0.1:${server.address().port}`);
});
