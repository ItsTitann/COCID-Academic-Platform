import dotenv from 'dotenv';
import { createApp } from './app.js';
import { historyRetentionService } from './services/historyRetentionService.js';

dotenv.config();

const app = createApp();
const PORT = process.env.PORT || 5000;

app.listen(PORT, () => {
  console.log(`🚀 [COCID Backend] Servidor ejecutándose en http://localhost:${PORT}`);
  console.log(`📊 [COCID Backend] Modo: ${process.env.NODE_ENV || 'development'}`);
  
  // Inicializar cron job de política de retención (TTL de 5 días con aviso al día 4)
  historyRetentionService.initRetentionCron();
});
