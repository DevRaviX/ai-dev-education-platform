declare global {
  namespace Express {
    interface Request {
      user?: any;
    }
  }
}

declare module 'google-trends-api';