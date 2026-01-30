<?php
/**
 * ASTMIKA Hospital Management System
 * Main Configuration File
 * 
 * This file contains all system configuration settings
 * Update these values for your specific environment
 */

// ==================== DATABASE CONFIGURATION ====================

// Database host (usually localhost for local development)
define('DB_HOST', 'localhost');

// Database username (default 'root' for XAMPP/WAMP)
define('DB_USER', 'root');

// Database password (empty by default in XAMPP/WAMP)
define('DB_PASS', '');

// Database name
define('DB_NAME', 'astamika_hms');

// Database charset
define('DB_CHARSET', 'utf8mb4');

// ==================== APPLICATION CONFIGURATION ====================

// Application name
define('APP_NAME', 'ASTMIKA Hospital Management System');

// Application version
define('APP_VERSION', '1.0.0');

// Base URL (update this for production)
define('BASE_URL', 'http://localhost/astamika/');

// API Base URL - For cross-origin requests from Netlify/GitHub Pages
define('API_BASE_URL', 'http://localhost/astamika/backend/api/');

// Base path
define('BASE_PATH', dirname(__FILE__) . '/');

// Enable debug mode (set to false in production)
define('DEBUG_MODE', true);

// ==================== SECURITY CONFIGURATION ====================

// API Secret Key (change this in production!)
define('API_SECRET_KEY', 'change-this-secret-key-in-production');

// JWT Secret (change this in production!)
define('JWT_SECRET', 'change-this-jwt-secret-in-production');

// Password salt (change this in production!)
define('PASSWORD_SALT', 'astamika-hms-salt-change-me');

// Session timeout in seconds (1 hour)
define('SESSION_TIMEOUT', 3600);

// Session cookie name
define('SESSION_COOKIE', 'ASTAMIKA_SESSID');

// CORS allowed origins (for API requests)
$CORS_ALLOWED_ORIGINS = array(
    'http://localhost',
    'http://localhost:3000',
    'http://astamika.local',
    'https://astamika.com'
);

// ==================== EMAIL CONFIGURATION ====================

// Enable email notifications
define('MAIL_ENABLED', true);

// SMTP configuration
define('MAIL_HOST', 'smtp.gmail.com');
define('MAIL_PORT', 587);
define('MAIL_SECURE', 'tls'); // 'tls' or 'ssl'

// Email credentials (update with actual email)
define('MAIL_USER', 'your-email@gmail.com');
define('MAIL_PASS', 'your-app-password');

// From email address
define('MAIL_FROM', 'info@astamika.com');
define('MAIL_FROM_NAME', 'ASTMIKA Hospital');

// ==================== SMS CONFIGURATION ====================

// Enable SMS notifications
define('SMS_ENABLED', false);

// SMS provider (twilio, nexmo, etc.)
define('SMS_PROVIDER', 'twilio');

// Twilio credentials
define('TWILIO_SID', '');
define('TWILIO_AUTH_TOKEN', '');
define('TWILIO_PHONE', '');

// ==================== FILE UPLOAD CONFIGURATION ====================

// Upload directories
define('UPLOAD_DIR', BASE_PATH . 'uploads/');
define('UPLOAD_PATIENTS', UPLOAD_DIR . 'patients/');
define('UPLOAD_DOCTORS', UPLOAD_DIR . 'doctors/');
define('UPLOAD_REPORTS', UPLOAD_DIR . 'reports/');
define('UPLOAD_PRESCRIPTIONS', UPLOAD_DIR . 'prescriptions/');

// Maximum file size in bytes (5MB)
define('MAX_FILE_SIZE', 5 * 1024 * 1024);

// Allowed file types
$ALLOWED_FILE_TYPES = array(
    'image/jpeg',
    'image/png',
    'image/gif',
    'application/pdf',
    'application/msword',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
);

// ==================== TIMEZONE CONFIGURATION ====================

// Set default timezone (Asia/Dhaka for Bangladesh)
date_default_timezone_set('Asia/Dhaka');

// Locale
setlocale(LC_TIME, 'bn_BD.UTF-8');

// ==================== ERROR HANDLING ====================

// Show errors in development, hide in production
if (DEBUG_MODE) {
    error_reporting(E_ALL);
    ini_set('display_errors', 1);
    ini_set('log_errors', 1);
} else {
    error_reporting(0);
    ini_set('display_errors', 0);
    ini_set('log_errors', 1);
}

// Error log file
define('ERROR_LOG', BASE_PATH . 'logs/error.log');

// ==================== CACHE CONFIGURATION ====================

// Enable caching
define('CACHE_ENABLED', true);

// Cache type (file, redis, memcached)
define('CACHE_TYPE', 'file');

// Cache directory
define('CACHE_DIR', BASE_PATH . 'temp/cache/');

// Cache expiration time in seconds (1 hour)
define('CACHE_EXPIRATION', 3600);

// ==================== BACKUP CONFIGURATION ====================

// Enable automatic backups
define('BACKUP_ENABLED', true);

// Backup directory
define('BACKUP_DIR', BASE_PATH . 'database/backups/');

// Backup frequency (daily, weekly, monthly)
define('BACKUP_FREQUENCY', 'daily');

// Number of backups to keep
define('BACKUP_RETAIN_COUNT', 10);

// ==================== PAGINATION ====================

// Default records per page
define('RECORDS_PER_PAGE', 25);

// Maximum records per page
define('MAX_RECORDS_PER_PAGE', 100);

// ==================== CURRENCY & LOCALE ====================

// Currency symbol
define('CURRENCY_SYMBOL', '৳');

// Currency code
define('CURRENCY_CODE', 'BDT');

// Decimal separator
define('DECIMAL_SEPARATOR', '.');

// Thousands separator
define('THOUSANDS_SEPARATOR', ',');

// Number format (2 decimal places)
define('NUMBER_FORMAT', 2);

// ==================== HOSPITAL SETTINGS ====================

// Hospital name
define('HOSPITAL_NAME', 'ASTMIKA Hospital');

// Hospital registration number
define('HOSPITAL_REG_NO', 'REG-2025-001');

// Hospital address
define('HOSPITAL_ADDRESS', '123 Hospital Lane, Dhaka 1212, Bangladesh');

// Hospital phone
define('HOSPITAL_PHONE', '+880 1700 000 000');

// Hospital email
define('HOSPITAL_EMAIL', 'info@astamika.com');

// Hospital website
define('HOSPITAL_WEBSITE', 'https://www.astamika.com');

// Tax identification number
define('HOSPITAL_TIN', '');

// ==================== API CONFIGURATION ====================

// API version
define('API_VERSION', 'v1');

// API rate limiting (requests per minute)
define('RATE_LIMIT', 100);

// Enable API documentation
define('API_DOCS_ENABLED', true);

// API documentation URL
define('API_DOCS_URL', BASE_URL . 'api/docs');

// ==================== FEATURE FLAGS ====================

// Enable online appointment booking
define('FEATURE_ONLINE_BOOKING', true);

// Enable patient feedback
define('FEATURE_FEEDBACK', true);

// Enable SMS notifications
define('FEATURE_SMS', false);

// Enable email notifications
define('FEATURE_EMAIL', true);

// Enable video consultation
define('FEATURE_VIDEO_CONSULTATION', false);

// Enable mobile app API
define('FEATURE_MOBILE_API', false);

// ==================== LOGGING CONFIGURATION ====================

// Log all database queries
define('LOG_QUERIES', DEBUG_MODE);

// Log file location
define('LOG_FILE', BASE_PATH . 'logs/app.log');

// Maximum log file size (MB)
define('LOG_MAX_SIZE', 10);

// ==================== DATABASE CONNECTION FUNCTION ====================

function getDBConnection() {
    try {
        $dsn = 'mysql:host=' . DB_HOST . ';dbname=' . DB_NAME . ';charset=' . DB_CHARSET;
        $pdo = new PDO(
            $dsn,
            DB_USER,
            DB_PASS,
            array(
                PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
                PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
                PDO::ATTR_EMULATE_PREPARES => false
            )
        );
        return $pdo;
    } catch (PDOException $e) {
        if (DEBUG_MODE) {
            die('Database Connection Error: ' . $e->getMessage());
        } else {
            error_log('Database Connection Error: ' . $e->getMessage());
            die('A database error occurred. Please try again later.');
        }
    }
}

// ==================== HELPER FUNCTIONS ====================

/**
 * Get application configuration
 * @param string $key Configuration key
 * @param mixed $default Default value if key not found
 * @return mixed Configuration value
 */
function config($key, $default = null) {
    $config = array(
        'app.name' => APP_NAME,
        'app.version' => APP_VERSION,
        'app.base_url' => BASE_URL,
        'db.host' => DB_HOST,
        'db.name' => DB_NAME,
        'currency' => CURRENCY_SYMBOL,
        'timezone' => 'Asia/Dhaka'
    );
    
    return isset($config[$key]) ? $config[$key] : $default;
}

/**
 * Check if feature is enabled
 * @param string $feature Feature name
 * @return boolean
 */
function isFeatureEnabled($feature) {
    $constant = 'FEATURE_' . strtoupper($feature);
    return defined($constant) && constant($constant);
}

/**
 * Get formatted date
 * @param string|int $date Date string or timestamp
 * @param string $format Date format
 * @return string Formatted date
 */
function formatDate($date, $format = 'Y-m-d H:i:s') {
    if (is_numeric($date)) {
        return date($format, $date);
    }
    return date($format, strtotime($date));
}

/**
 * Get formatted currency
 * @param float $amount Amount
 * @return string Formatted currency string
 */
function formatCurrency($amount) {
    return CURRENCY_SYMBOL . ' ' . number_format($amount, NUMBER_FORMAT, DECIMAL_SEPARATOR, THOUSANDS_SEPARATOR);
}

/**
 * Log to file
 * @param string $message Log message
 * @param string $level Log level (info, warning, error)
 */
function logMessage($message, $level = 'info') {
    $timestamp = date('Y-m-d H:i:s');
    $logMessage = "[{$timestamp}] [{$level}] {$message}" . PHP_EOL;
    
    if (!is_dir(dirname(LOG_FILE))) {
        mkdir(dirname(LOG_FILE), 0755, true);
    }
    
    file_put_contents(LOG_FILE, $logMessage, FILE_APPEND);
}

// ==================== SECURITY FUNCTIONS ====================

/**
 * Hash password using bcrypt
 * @param string $password Plain password
 * @return string Hashed password
 */
function hashPassword($password) {
    return password_hash($password, PASSWORD_BCRYPT, ['cost' => 12]);
}

/**
 * Verify password
 * @param string $password Plain password
 * @param string $hash Password hash
 * @return boolean
 */
function verifyPassword($password, $hash) {
    return password_verify($password, $hash);
}

/**
 * Sanitize input
 * @param string $input Input string
 * @return string Sanitized string
 */
function sanitizeInput($input) {
    return htmlspecialchars(stripslashes(trim($input)), ENT_QUOTES, 'UTF-8');
}

/**
 * Generate CSRF token
 * @return string CSRF token
 */
function generateCSRFToken() {
    if (!isset($_SESSION['csrf_token'])) {
        $_SESSION['csrf_token'] = bin2hex(random_bytes(32));
    }
    return $_SESSION['csrf_token'];
}

/**
 * Verify CSRF token
 * @param string $token Token to verify
 * @return boolean
 */
function verifyCSRFToken($token) {
    return isset($_SESSION['csrf_token']) && hash_equals($_SESSION['csrf_token'], $token);
}

// ==================== DATABASE INITIALIZATION ====================

// Initialize database connection
try {
    $db = getDBConnection();
} catch (Exception $e) {
    error_log('Failed to initialize database: ' . $e->getMessage());
    if (DEBUG_MODE) {
        echo 'Database initialization error: ' . $e->getMessage();
    }
}

// ==================== STARTUP CHECKS ====================

// Create necessary directories
$directories = array(
    UPLOAD_DIR,
    UPLOAD_PATIENTS,
    UPLOAD_DOCTORS,
    UPLOAD_REPORTS,
    UPLOAD_PRESCRIPTIONS,
    CACHE_DIR,
    BACKUP_DIR,
    dirname(LOG_FILE)
);

foreach ($directories as $dir) {
    if (!is_dir($dir)) {
        mkdir($dir, 0755, true);
    }
}

// Set error handler
set_error_handler(function ($errno, $errstr, $errfile, $errline) {
    logMessage("PHP Error: {$errstr} in {$errfile} on line {$errline}", 'error');
});

// Set exception handler
set_exception_handler(function ($exception) {
    logMessage("Exception: " . $exception->getMessage(), 'error');
    if (DEBUG_MODE) {
        throw $exception;
    } else {
        http_response_code(500);
        echo json_encode(['error' => 'An error occurred']);
    }
});

?>
