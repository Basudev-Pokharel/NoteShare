// Shared env-driven settings so deploys only need .env changes

export const isProduction =
  process.env.APP_ENV === 'production' || process.env.NODE_ENV === 'production';

// In production only the configured frontend origin(s) may call the API with cookies.
// Locally we reflect any origin so LAN/wifi testing keeps working.
const frontendUrls = process.env.APP_FRONTEND_URL?.split(',').map((s) => s.trim()).filter(Boolean);

export const corsOptions = {
  origin: isProduction ? (frontendUrls ?? false) : true,
  credentials: true,
};
