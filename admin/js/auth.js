/* ==================== ASTMIKA - AUTHENTICATION ==================== */

// Demo Users (in real app, this would come from backend)
const demoUsers = {
    'astmika_admin01': {
        username: 'astmika_admin01',
        email: 'admin@astmika.local',
        password: 'astmika@005',
        fullName: 'ASTMIKA Administrator',
        role: 'admin'
    }
};

// Global flag to prevent infinite redirects
let authCheckDone = false;

document.addEventListener('DOMContentLoaded', function() {
    if (!authCheckDone) {
        authCheckDone = true;
        setupAuthForms();
        checkAuthStatus();
    }
});

/* ==================== FORM SETUP ==================== */

function setupAuthForms() {
    const loginForm = document.getElementById('loginFormElement');
    const forgotPasswordForm = document.getElementById('forgotPasswordFormElement');
    const togglePassword = document.getElementById('togglePassword');

    if (loginForm) {
        loginForm.addEventListener('submit', handleLogin);
    }

    if (forgotPasswordForm) {
        forgotPasswordForm.addEventListener('submit', handleForgotPassword);
    }

    if (togglePassword) {
        togglePassword.addEventListener('click', function() {
            const passwordInput = document.getElementById('loginPassword');
            const type = passwordInput.getAttribute('type') === 'password' ? 'text' : 'password';
            passwordInput.setAttribute('type', type);
            
            const icon = this.querySelector('i');
            if (type === 'password') {
                icon.classList.remove('fa-eye-slash');
                icon.classList.add('fa-eye');
            } else {
                icon.classList.remove('fa-eye');
                icon.classList.add('fa-eye-slash');
            }
        });
    }

    // Setup image preview for signup
    setupSignupImagePreview();
}

function setupSignupImagePreview() {
    const imageInput = document.getElementById('signupProfileImage');
    if (imageInput) {
        imageInput.addEventListener('change', function(e) {
            const file = e.target.files[0];
            if (file) {
                const reader = new FileReader();
                reader.onload = function(event) {
                    const previewImg = document.getElementById('signupPreviewImg');
                    previewImg.src = event.target.result;
                    previewImg.style.display = 'block';
                };
                reader.readAsDataURL(file);
            }
        });
    }
}

/* ==================== LOGIN HANDLER ==================== */

function handleLogin(e) {
    e.preventDefault();

    const username = document.getElementById('loginUsername').value.trim();
    const password = document.getElementById('loginPassword').value;
    const rememberMe = document.getElementById('rememberMe').checked;

    // Validation
    if (!username || !password) {
        showAuthAlert('Please enter both username and password', 'danger');
        return;
    }

    // Demo login (in real app, this would be an API call)
    const user = authenticateUser(username, password);

    if (user) {
        // Save session
        const sessionData = {
            userId: user.username,
            fullName: user.fullName,
            email: user.email,
            role: user.role,
            loginTime: new Date().toISOString()
        };

        if (rememberMe) {
            localStorage.setItem('astamika_user', JSON.stringify(sessionData));
            localStorage.setItem('user', JSON.stringify(sessionData));
        } else {
            sessionStorage.setItem('astamika_user', JSON.stringify(sessionData));
            sessionStorage.setItem('user', JSON.stringify(sessionData));
        }

        showAuthAlert('Login successful! Redirecting...', 'success');

        // Redirect to dashboard
        setTimeout(() => {
            window.location.href = 'dashboard.html';
        }, 1500);
    } else {
        showAuthAlert('Invalid username or password', 'danger');
    }
}

/* ==================== AUTHENTICATE USER ==================== */

function authenticateUser(username, password) {
    // Check by username or email
    let user = demoUsers[username];

    if (!user) {
        // Try email
        for (let key in demoUsers) {
            if (demoUsers[key].email === username) {
                user = demoUsers[key];
                break;
            }
        }
    }

    if (user && user.password === password) {
        return user;
    }

    return null;
}


/* ==================== FORGOT PASSWORD HANDLER ==================== */

function handleForgotPassword(e) {
    e.preventDefault();

    const email = document.getElementById('resetEmail').value.trim();

    if (!validateEmail(email)) {
        showAuthAlert('Please enter a valid email address', 'danger');
        return;
    }

    // Check if email exists
    const userExists = Object.values(demoUsers).find(u => u.email === email);

    if (userExists) {
        showAuthAlert('Password reset link sent to your email!', 'success');
        document.getElementById('forgotPasswordFormElement').reset();
        setTimeout(() => {
            showLoginForm();
        }, 2000);
    } else {
        showAuthAlert('Email not found in our system', 'danger');
    }
}

/* ==================== FORM NAVIGATION ==================== */

function showLoginForm() {
    document.getElementById('loginForm').classList.remove('d-none');
    document.getElementById('signupForm').classList.add('d-none');
    document.getElementById('forgotPasswordForm').classList.add('d-none');
}

function showForgotPassword() {
    document.getElementById('loginForm').classList.add('d-none');
    document.getElementById('forgotPasswordForm').classList.remove('d-none');
}

/* ==================== VALIDATION FUNCTIONS ==================== */

function validateEmail(email) {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return emailRegex.test(email);
}

function validatePassword(password) {
    // Min 8 chars, 1 uppercase, 1 number, 1 special char
    const passwordRegex = /^(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]{8,}$/;
    return passwordRegex.test(password);
}

/* ==================== ALERT HELPER ==================== */

function showAuthAlert(message, type = 'info') {
    const alertDiv = document.createElement('div');
    alertDiv.className = `alert alert-${type} alert-dismissible fade show position-fixed`;
    alertDiv.setAttribute('role', 'alert');
    alertDiv.style.cssText = `
        top: 20px;
        right: 20px;
        z-index: 9999;
        min-width: 300px;
        box-shadow: 0 5px 20px rgba(0,0,0,0.2);
    `;
    
    alertDiv.innerHTML = `
        ${message}
        <button type="button" class="btn-close" data-bs-dismiss="alert" aria-label="Close"></button>
    `;
    
    document.body.appendChild(alertDiv);

    setTimeout(() => {
        alertDiv.remove();
    }, 5000);
}

/* ==================== AUTH CHECK ==================== */

function checkAuthStatus() {
    try {
        // Get current page filename
        const currentFile = window.location.pathname.split('/').pop() || 'index.html';
        
        // Get user from storage
        const user = getAuthUser();
        
        // On login page
        if (currentFile === 'login.html' || currentFile === '') {
            if (user) {
                // User is logged in, redirect to dashboard (only once)
                setTimeout(() => {
                    window.location.href = 'dashboard.html';
                }, 100);
            }
            return; // Don't redirect away from login page if not logged in
        }
        
        // On any other admin page
        if (!user) {
            // No user found, redirect to login (only once)
            setTimeout(() => {
                window.location.href = 'login.html';
            }, 100);
        }
    } catch (error) {
        // Auth check error
    }
}

/* ==================== GET AUTH USER ==================== */

function getAuthUser() {
    try {
        // Try both storage types and both keys
        let userStr = localStorage.getItem('user') || 
                      localStorage.getItem('astamika_user') ||
                      sessionStorage.getItem('user') ||
                      sessionStorage.getItem('astamika_user');
        
        if (userStr) {
            const user = JSON.parse(userStr);
            return user;
        }
    } catch (error) {
        // Error getting auth user
    }
    return null;
}

/* ==================== LOGOUT ==================== */

function logout() {
    localStorage.removeItem('astamika_user');
    localStorage.removeItem('user');
    sessionStorage.removeItem('astamika_user');
    sessionStorage.removeItem('user');
    window.location.href = '../admin/login.html';
}

/* ==================== REQUIRE AUTH MIDDLEWARE ==================== */

function requireAuth() {
    const user = getAuthUser();
    if (!user) {
        window.location.href = '../admin/login.html';
        return null;
    }
    return user;
}

/* ==================== REQUIRE ROLE ==================== */

function requireRole(requiredRole) {
    const user = requireAuth();
    if (user && user.role === requiredRole) {
        return user;
    }
    // Show unauthorized message
    alert('You do not have permission to access this page');
    window.location.href = 'dashboard.html';
    return null;
}

/* ==================== UPDATE USER INFO ON ALL PAGES ==================== */

function updateUserInfo(user) {
    if (!user) return;
    
    // Update user avatar
    const userAvatarEl = document.getElementById('userAvatar');
    if (userAvatarEl) {
        userAvatarEl.textContent = (user.fullName || user.username || 'A').charAt(0).toUpperCase();
    }
    
    // Update user name
    const userNameEl = document.getElementById('userName');
    if (userNameEl) {
        userNameEl.textContent = user.fullName || user.username || 'Admin User';
    }
    
    // Update user role
    const userRoleEl = document.getElementById('userRole');
    if (userRoleEl) {
        const roleText = user.role ? capitalizeRole(user.role) : 'Administrator';
        userRoleEl.textContent = roleText;
    }
}

function capitalizeRole(role) {
    if (!role) return 'Administrator';
    return role.split('-').map(word => word.charAt(0).toUpperCase() + word.slice(1)).join(' ');
}
