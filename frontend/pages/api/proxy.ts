import type { NextApiRequest, NextApiResponse } from 'next'
import httpProxy from 'http-proxy'
import Cors from 'cors'

const proxy = httpProxy.createProxyServer({
  target: process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000',
  changeOrigin: true,
  xfwd: true,
  ws: true,
  secure: false,
  proxyTimeout: 30000,
});

// Initialize CORS
const cors = Cors({
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
  credentials: true,
  origin: true,
});

export const config = {
  api: {
    bodyParser: false,
    externalResolver: true,
  },
};

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  // Run CORS middleware first
  await new Promise((resolve, reject) => {
    cors(req, res, (result: any) => {
      if (result instanceof Error) {
        return reject(result)
      }
      return resolve(result)
    })
  });

  // Handle OPTIONS requests directly
  if (req.method === 'OPTIONS') {
    res.status(200).end();
    return;
  }

  await new Promise<void>((resolve, reject) => {
    proxy.web(req, res, {
      target: process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000',
      changeOrigin: true,
      headers: {
        'Connection': 'keep-alive',
      }
    }, (err) => {
      if (err) {
        console.error('Proxy error:', err);
        res.status(500).json({ error: 'Proxy error', details: err.message });
        reject(err);
      }
      resolve();
    });
  });
}
