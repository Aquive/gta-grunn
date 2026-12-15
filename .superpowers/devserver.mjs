// Dev-server voor de gebruiker (poort 5173); procesnaam bevat bewust geen "vite" zodat agent-opruiming hem niet raakt.
import { createServer } from 'vite';
const server = await createServer({ server: { port: 5173, strictPort: true, host: true } });
await server.listen();
server.printUrls();
