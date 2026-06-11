const http = require('http');
const fs = require('fs');
const path = require('path');
const url = require('url');

const PORT = process.env.PORT || 3001;
const PUBLIC_DIR = path.join(__dirname, 'public');

// MIME types mapping
const MIME_TYPES = {
    '.html': 'text/html; charset=utf-8',
    '.js': 'text/javascript; charset=utf-8',
    '.css': 'text/css; charset=utf-8',
    '.json': 'application/json',
    '.png': 'image/png',
    '.jpg': 'image/jpeg',
    '.jpeg': 'image/jpeg',
    '.gif': 'image/gif',
    '.svg': 'image/svg+xml',
    '.ico': 'image/x-icon',
    '.woff': 'font/woff',
    '.woff2': 'font/woff2',
    '.ttf': 'font/ttf',
    '.eot': 'application/vnd.ms-fontobject',
    '.otf': 'font/otf'
};

// Security headers
const SECURITY_HEADERS = {
    'X-Content-Type-Options': 'nosniff',
    'X-Frame-Options': 'DENY',
    'X-XSS-Protection': '1; mode=block',
    'Referrer-Policy': 'strict-origin-when-cross-origin',
    'Content-Security-Policy': "default-src 'self'; script-src 'self' 'unsafe-inline' 'unsafe-eval' https://cdnjs.cloudflare.com; style-src 'self' 'unsafe-inline' https://cdnjs.cloudflare.com; img-src 'self' data: blob:; font-src 'self' https://cdnjs.cloudflare.com; connect-src 'self'; media-src 'self' blob:;"
};

// Read file safely
function readFile(filePath) {
    return new Promise((resolve, reject) => {
        fs.readFile(filePath, (err, content) => {
            if (err) reject(err);
            else resolve(content);
        });
    });
}

// Check if file exists
function fileExists(filePath) {
    return new Promise((resolve) => {
        fs.access(filePath, fs.constants.F_OK, (err) => {
            resolve(!err);
        });
    });
}

// Main request handler
async function handleRequest(req, res) {
    const parsedUrl = url.parse(req.url, true);
    let pathname = parsedUrl.pathname;

    // Default to index.html for root
    if (pathname === '/') {
        pathname = '/index.html';
    }

    // Sanitize path to prevent directory traversal
    const safePath = path.normalize(pathname).replace(/^(\.\.[\/\\])+/, '');
    let filePath = path.join(PUBLIC_DIR, safePath);

    // Get file extension
    const ext = path.extname(filePath).toLowerCase();
    const contentType = MIME_TYPES[ext] || 'application/octet-stream';

    try {
        // Check if file exists
        if (!await fileExists(filePath)) {
            if (!ext) {
                const htmlPath = filePath + '.html';
                if (await fileExists(htmlPath)) {
                    filePath = htmlPath;
                } else {
                    throw { code: 'ENOENT' };
                }
            } else {
                throw { code: 'ENOENT' };
            }
        }

        // Read and serve file
        const content = await readFile(filePath);
        
        // Set security headers
        Object.entries(SECURITY_HEADERS).forEach(([header, value]) => {
            res.setHeader(header, value);
        });

        res.writeHead(200, { 'Content-Type': contentType });
        res.end(content);

    } catch (err) {
        if (err.code === 'ENOENT') {
            res.writeHead(404, { 'Content-Type': 'text/html; charset=utf-8' });
            res.end(`
                <!DOCTYPE html>
                <html>
                <head><title>404 - Not Found</title>
                <style>
                    body { font-family: system-ui, sans-serif; background: #0f172a; color: #fff; text-align: center; padding: 50px; }
                    h1 { color: #ef4444; }
                    a { color: #2563eb; }
                </style>
                </head>
                <body>
                    <h1>404 - File Not Found</h1>
                    <p>The requested resource was not found.</p>
                    <a href="/">Go Home</a>
                </body>
                </html>
            `);
        } else {
            console.error('Server error:', err);
            res.writeHead(500, { 'Content-Type': 'text/html; charset=utf-8' });
            res.end(`
                <!DOCTYPE html>
                <html>
                <head><title>500 - Server Error</title>
                <style>
                    body { font-family: system-ui, sans-serif; background: #0f172a; color: #fff; text-align: center; padding: 50px; }
                    h1 { color: #ef4444; }
                </style>
                </head>
                <body>
                    <h1>500 - Server Error</h1>
                    <p>An internal server error occurred.</p>
                </body>
                </html>
            `);
        }
    }
}

// Create and start server
const server = http.createServer(handleRequest);

server.listen(PORT, () => {
    console.log(`
  ╔══════════════════════════════════════════════════════════╗
  ║                                                          ║
  ║   🏗️  Site Survey Pro is running!                        ║
  ║                                                          ║
  ║   Open your browser to: http://localhost:${PORT}          ║
  ║                                                          ║
  ║   Features:                                              ║
  ║   • Take notes with rich text formatting                 ║
  ║   • Voice-to-text transcription                          ║
  ║   • Photo & video capture                                ║
  ║   • Custom metadata fields                               ║
  ║   • File attachments                                     ║
  ║                                                          ║
  ║   Press Ctrl+C to stop the server                        ║
  ║                                                          ║
  ╚══════════════════════════════════════════════════════════╝
    `);
});

// Graceful shutdown
process.on('SIGINT', () => {
    console.log('\n\n👋 Shutting down server...');
    server.close(() => {
        console.log('✅ Server closed');
        process.exit(0);
    });
});

process.on('SIGTERM', () => {
    server.close(() => {
        process.exit(0);
    });
});
