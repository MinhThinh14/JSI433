// server/index.js
const express = require('express');
const multer = require('multer');
const cors = require('cors');
const fs = require('fs');
const path = require('path');

const app = express();

// Middleware - Cấu hình CORS chi tiết
app.use(cors({
    origin: ['http://localhost:5500', 'http://127.0.0.1:5500', 'http://localhost:3000', 'http://127.0.0.1:3000'],
    methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization'],
    credentials: true
}));

// Middleware để log request
app.use((req, res, next) => {
    console.log(`${new Date().toISOString()} ${req.method} ${req.url}`);
    next();
});

app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Tạo thư mục uploads nếu chưa có
const uploadDir = 'uploads';
if (!fs.existsSync(uploadDir)) {
    fs.mkdirSync(uploadDir, { recursive: true });
    console.log(`📁 Đã tạo thư mục ${uploadDir}`);
}

// Cấu hình multer
const storage = multer.diskStorage({
    destination: function (req, file, cb) {
        cb(null, uploadDir);
    },
    filename: function (req, file, cb) {
        const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
        const ext = path.extname(file.originalname);
        const filename = file.fieldname + '-' + uniqueSuffix + ext;
        console.log(`📄 Tạo tên file: ${filename}`);
        cb(null, filename);
    }
});

const upload = multer({
    storage: storage,
    limits: { fileSize: 10 * 1024 * 1024 }, // 10MB
    fileFilter: (req, file, cb) => {
        console.log(`🔍 Kiểm tra file: ${file.originalname}, MIME: ${file.mimetype}`);
        
        const allowedTypes = /jpeg|jpg|png|gif|webp/;
        const extname = allowedTypes.test(path.extname(file.originalname).toLowerCase());
        const mimetype = allowedTypes.test(file.mimetype);
        
        if (mimetype && extname) {
            console.log(`✅ File hợp lệ: ${file.originalname}`);
            cb(null, true);
        } else {
            console.log(`❌ File không hợp lệ: ${file.originalname}`);
            cb(new Error('Chỉ chấp nhận file ảnh (jpeg, jpg, png, gif, webp)'), false);
        }
    }
});

// Endpoint test - Hiển thị thông tin server
app.get('/test', (req, res) => {
    const serverInfo = {
        status: 'online',
        server_time: new Date().toISOString(),
        endpoints: {
            test: 'GET /test',
            upload: 'POST /upload',
            static_files: 'GET /uploads/:filename'
        },
        cors_allowed_origins: ['http://localhost:5500', 'http://127.0.0.1:5500', 'http://localhost:3000', 'http://127.0.0.1:3000'],
        upload_directory: path.resolve(uploadDir),
        max_file_size: '10MB',
        allowed_file_types: ['jpeg', 'jpg', 'png', 'gif', 'webp']
    };
    
    res.json({
        success: true,
        message: '✅ Server upload ảnh đang hoạt động!',
        data: serverInfo
    });
});

// Health check endpoint
app.get('/health', (req, res) => {
    res.json({ 
        status: 'healthy',
        timestamp: new Date().toISOString(),
        uptime: process.uptime()
    });
});

// Endpoint upload ảnh
app.post('/upload', upload.single('image'), (req, res) => {
    console.log('='.repeat(50));
    console.log('📤 NHẬN YÊU CẦU UPLOAD ẢNH');
    console.log('='.repeat(50));
    
    try {
        if (!req.file) {
            console.log('❌ Không có file trong request');
            console.log('Request body:', req.body);
            console.log('Request files:', req.files);
            
            return res.status(400).json({ 
                success: false, 
                error: 'Không có file ảnh được gửi lên',
                message: 'Vui lòng chọn file ảnh để upload'
            });
        }

        // Log thông tin file
        const fileInfo = {
            fieldname: req.file.fieldname,
            originalname: req.file.originalname,
            filename: req.file.filename,
            mimetype: req.file.mimetype,
            size: req.file.size,
            destination: req.file.destination,
            path: req.file.path
        };
        
        console.log('📄 THÔNG TIN FILE:', fileInfo);
        
        // Tạo URL để truy cập file
        const imageUrl = `http://localhost:3000/uploads/${req.file.filename}`;
        
        console.log('🔗 URL ảnh:', imageUrl);
        console.log('✅ UPLOAD THÀNH CÔNG!');
        console.log('='.repeat(50));
        
        // Trả về response
        res.json({
            success: true,
            message: 'Upload ảnh thành công!',
            data: {
                secure_url: imageUrl,
                public_id: req.file.filename,
                file_info: {
                    original_name: req.file.originalname,
                    file_size: req.file.size,
                    mime_type: req.file.mimetype
                }
            }
        });
        
    } catch (error) {
        console.error('❌ LỖI KHI XỬ LÝ UPLOAD:', error);
        console.error('Stack trace:', error.stack);
        
        res.status(500).json({ 
            success: false, 
            error: 'Lỗi server khi xử lý upload',
            message: error.message,
            details: process.env.NODE_ENV === 'development' ? error.stack : undefined
        });
    }
});

// API info endpoint
app.get('/api', (req, res) => {
    res.json({
        name: 'Image Upload Server',
        version: '1.0.0',
        description: 'Server upload ảnh cho dự án Nuclear Weapons Management',
        endpoints: [
            { method: 'GET', path: '/test', description: 'Kiểm tra server' },
            { method: 'GET', path: '/health', description: 'Health check' },
            { method: 'POST', path: '/upload', description: 'Upload ảnh' },
            { method: 'GET', path: '/uploads/:filename', description: 'Lấy ảnh đã upload' }
        ]
    });
});

// Phục vụ file tĩnh từ thư mục uploads
app.use('/uploads', express.static(uploadDir, {
    setHeaders: (res, path) => {
        res.set('Cross-Origin-Resource-Policy', 'cross-origin');
        res.set('Access-Control-Allow-Origin', '*');
    }
}));

// Xử lý lỗi multer
app.use((err, req, res, next) => {
    if (err instanceof multer.MulterError) {
        console.error('❌ Multer Error:', err.code, err.message);
        
        let message = 'Lỗi upload file';
        if (err.code === 'LIMIT_FILE_SIZE') {
            message = 'File quá lớn. Kích thước tối đa là 10MB';
        } else if (err.code === 'LIMIT_FILE_COUNT') {
            message = 'Quá nhiều file được upload';
        } else if (err.code === 'LIMIT_UNEXPECTED_FILE') {
            message = 'File không hợp lệ';
        }
        
        return res.status(400).json({
            success: false,
            error: 'Multer Error',
            message: message,
            code: err.code
        });
    }
    
    next(err);
});

// Xử lý lỗi chung
app.use((err, req, res, next) => {
    console.error('🔥 LỖI SERVER:', err.message);
    console.error(err.stack);
    
    res.status(500).json({
        success: false,
        error: 'Internal Server Error',
        message: process.env.NODE_ENV === 'development' ? err.message : 'Đã xảy ra lỗi server',
        ...(process.env.NODE_ENV === 'development' && { stack: err.stack })
    });
});

// Khởi động server
const PORT = process.env.PORT || 3000;
const HOST = '0.0.0.0';

app.listen(PORT, HOST, () => {
    console.log('='.repeat(60));
    console.log('🚀 SERVER UPLOAD ẢNH ĐÃ KHỞI ĐỘNG');
    console.log('='.repeat(60));
    console.log(`📡 Địa chỉ server:`);
    console.log(`   🔗 http://localhost:${PORT}`);
    console.log(`   🔗 http://127.0.0.1:${PORT}`);
    console.log(`   🌐 http://${getIPAddress()}:${PORT}`);
    console.log('');
    console.log('📝 CÁC ENDPOINT:');
    console.log(`   ✅ Kiểm tra server: GET http://localhost:${PORT}/test`);
    console.log(`   🩺 Health check: GET http://localhost:${PORT}/health`);
    console.log(`   📤 Upload ảnh: POST http://localhost:${PORT}/upload`);
    console.log(`   📁 Lấy ảnh: GET http://localhost:${PORT}/uploads/filename`);
    console.log(`   📚 API info: GET http://localhost:${PORT}/api`);
    console.log('');
    console.log('⚙️  CẤU HÌNH:');
    console.log(`   📁 Thư mục upload: ${path.resolve(uploadDir)}`);
    console.log(`   📏 Kích thước file tối đa: 10MB`);
    console.log(`   🖼️  Định dạng ảnh: jpg, jpeg, png, gif, webp`);
    console.log('='.repeat(60));
    console.log('📢 Đang chờ request...');
    console.log('');
});

// Hàm lấy địa chỉ IP
function getIPAddress() {
    const interfaces = require('os').networkInterfaces();
    for (const devName in interfaces) {
        const iface = interfaces[devName];
        for (let i = 0; i < iface.length; i++) {
            const alias = iface[i];
            if (alias.family === 'IPv4' && alias.address !== '127.0.0.1' && !alias.internal) {
                return alias.address;
            }
        }
    }
    return 'localhost';
}

// Xử lý tắt server
process.on('SIGINT', () => {
    console.log('\n\n👋 Đang tắt server...');
    process.exit(0);
});