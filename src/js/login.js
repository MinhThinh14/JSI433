// login.js - Xử lý đăng nhập với Firebase compat
(function () {
    'use strict';

    let auth = null;
    let firebaseReady = false;
    let userAlreadyLoggedIn = false;

    // Đợi DOM sẵn sàng
    document.addEventListener('DOMContentLoaded', function () {
        console.log('DOM đã sẵn sàng, đang kiểm tra Firebase...');

        // Kiểm tra Firebase scripts đã load chưa
        checkFirebaseScripts();
    });

    function checkFirebaseScripts() {
        // Kiểm tra từng script
        const requiredScripts = [
            'firebase-app-compat.js',
            'firebase-auth-compat.js',
            'firebase-firestore-compat.js'
        ];

        let allLoaded = true;
        requiredScripts.forEach(script => {
            const scripts = document.querySelectorAll('script[src*="' + script + '"]');
            if (scripts.length === 0) {
                console.error('Script không tồn tại:', script);
                allLoaded = false;
            } else {
                console.log('Script đã load:', script);
            }
        });

        if (!allLoaded) {
            showAlert('error', 'Thiếu Firebase scripts. Vui lòng tải lại trang.');
            return;
        }

        // Nếu scripts đã load, kiểm tra Firebase object
        checkFirebaseObject();
    }

    function checkFirebaseObject() {
        if (typeof firebase === 'undefined') {
            console.error('Firebase object chưa được định nghĩa');
            setTimeout(checkFirebaseObject, 500);
            return;
        }

        console.log('Firebase object đã sẵn sàng:', firebase);

        // Kiểm tra các services
        if (typeof firebase.auth !== 'function') {
            console.error('Firebase Auth không khả dụng');
            showAlert('error', 'Firebase Auth không khả dụng. Vui lòng tải lại trang.');
            return;
        }

        if (typeof firebase.firestore !== 'function') {
            console.error('Firebase Firestore không khả dụng');
            showAlert('error', 'Firebase Firestore không khả dụng. Vui lòng tải lại trang.');
            return;
        }

        // Kiểm tra window.firebaseAuth (từ firebase-config.js)
        checkFirebaseAuth();
    }

    function checkFirebaseAuth() {
        if (window.firebaseAuth && firebase.apps.length > 0) {
            firebaseReady = true;
            auth = window.firebaseAuth;
            console.log('✅ Firebase Auth đã sẵn sàng:', auth);

            // KIỂM TRA USER ĐÃ ĐĂNG NHẬP CHƯA
            checkCurrentUser();
            return;
        }

        console.log('Đợi firebase-config.js khởi tạo...');
        setTimeout(checkFirebaseAuth, 500);
    }

    // Hàm mới: Kiểm tra user hiện tại
    function checkCurrentUser() {
        if (!auth) return;

        // Lắng nghe trạng thái đăng nhập
        auth.onAuthStateChanged(function (user) {
            if (user) {
                console.log('⚠️ User đã đăng nhập từ trước:', user.email);
                userAlreadyLoggedIn = true;

                // CHỈ THÔNG BÁO, KHÔNG TỰ ĐỘNG REDIRECT
                showWarning(`Bạn đã đăng nhập với tài khoản: ${user.email}. 
                Bạn có muốn tiếp tục với tài khoản này không?`);

                // Hiển thị nút "Tiếp tục" và "Đăng xuất"
                showLoginOptions(user);

                // KHÔNG tự động redirect
                // Chỉ redirect nếu user click "Tiếp tục"
            } else {
                console.log('Chưa có user đăng nhập');
                userAlreadyLoggedIn = false;
                initLogin();
            }
        });
    }

    // Hàm mới: Hiển thị options khi user đã đăng nhập
    function showLoginOptions(user) {
        const loginForm = document.getElementById('loginForm');
        if (!loginForm) return;

        // Ẩn form đăng nhập thông thường
        loginForm.style.display = 'none';

        // Tạo container cho options
        const optionsContainer = document.createElement('div');
        optionsContainer.id = 'login-options';
        optionsContainer.className = 'login-options';
        optionsContainer.innerHTML = `
            <div class="logged-in-info">
                <div class="user-info-card">
                    <i class="fas fa-user-circle"></i>
                    <div class="user-details">
                        <h3>Đã đăng nhập</h3>
                        <p><strong>Email:</strong> ${user.email}</p>
                        <p>Bạn muốn tiếp tục với tài khoản này?</p>
                    </div>
                </div>
                <div class="action-buttons">
                    <button id="continue-btn" class="btn btn-primary">
                        <i class="fas fa-sign-in-alt"></i> Tiếp tục
                    </button>
                    <button id="logout-btn" class="btn btn-secondary">
                        <i class="fas fa-sign-out-alt"></i> Đăng xuất
                    </button>
                    <button id="use-another-btn" class="btn btn-outline">
                        <i class="fas fa-user-plus"></i> Dùng tài khoản khác
                    </button>
                </div>
            </div>
        `;

        // Chèn vào vị trí của form
        loginForm.parentNode.insertBefore(optionsContainer, loginForm);

        // Thêm event listeners
        document.getElementById('continue-btn').addEventListener('click', function () {
            continueWithCurrentUser(user);
        });

        document.getElementById('logout-btn').addEventListener('click', function () {
            logoutCurrentUser();
        });

        document.getElementById('use-another-btn').addEventListener('click', function () {
            showLoginForm();
        });

        // Thêm CSS
        addLoginOptionsStyles();
    }

    function continueWithCurrentUser(user) {
        console.log('Tiếp tục với user:', user.email);

        // Lưu thông tin
        saveLoginInfo(user, null);

        // Lấy thông tin từ Firestore
        getUserInfoFromFirestore(user.uid);

        // Chuyển hướng
        showSuccess('Đang chuyển hướng...');
        setTimeout(() => {
            window.location.href = 'index.html';
        }, 1500);
    }

    async function logoutCurrentUser() {
        if (!auth) return;

        try {
            await auth.signOut();
            console.log('Đã đăng xuất');

            // Xóa localStorage
            localStorage.removeItem('userLoggedIn');
            localStorage.removeItem('userEmail');
            localStorage.removeItem('userId');

            // Hiển thị form đăng nhập
            showLoginForm();

            showSuccess('Đã đăng xuất thành công');
        } catch (error) {
            console.error('Lỗi đăng xuất:', error);
            showError('Không thể đăng xuất: ' + error.message);
        }
    }

    function showLoginForm() {
        const optionsContainer = document.getElementById('login-options');
        const loginForm = document.getElementById('loginForm');

        if (optionsContainer) {
            optionsContainer.remove();
        }

        if (loginForm) {
            loginForm.style.display = 'block';
        }
    }

    function addLoginOptionsStyles() {
        const styleId = 'login-options-styles';
        if (document.getElementById(styleId)) return;

        const style = document.createElement('style');
        style.id = styleId;
        style.textContent = `
            .login-options {
                background: rgba(22, 33, 62, 0.9);
                border-radius: 12px;
                padding: 30px;
                margin-bottom: 20px;
                border: 1px solid var(--border-color);
            }
            .logged-in-info {
                text-align: center;
            }
            .user-info-card {
                display: flex;
                align-items: center;
                background: rgba(255, 255, 255, 0.05);
                border-radius: 8px;
                padding: 20px;
                margin-bottom: 20px;
                gap: 15px;
            }
            .user-info-card i {
                font-size: 48px;
                color: var(--danger-color);
            }
            .user-details {
                text-align: left;
                flex: 1;
            }
            .user-details h3 {
                color: var(--text-color);
                margin-bottom: 10px;
            }
            .user-details p {
                color: #aaa;
                margin-bottom: 5px;
            }
            .action-buttons {
                display: flex;
                flex-direction: column;
                gap: 10px;
            }
            .action-buttons .btn {
                margin: 0;
            }
            .btn-secondary {
                background: linear-gradient(135deg, #6c757d, #5a6268);
                color: white;
            }
            .btn-outline {
                background: transparent;
                border: 1px solid var(--border-color);
                color: var(--text-color);
            }
            .btn-outline:hover {
                background: rgba(255, 255, 255, 0.1);
            }
            @media (min-width: 768px) {
                .action-buttons {
                    flex-direction: row;
                    justify-content: center;
                }
                .action-buttons .btn {
                    flex: 1;
                    max-width: 200px;
                }
            }
        `;
        document.head.appendChild(style);
    }

    function initLogin() {
        console.log('Đang khởi tạo form đăng nhập...');

        const loginForm = document.getElementById('loginForm');
        const usernameInput = document.getElementById('username');
        const passwordInput = document.getElementById('password');
        const rememberMe = document.getElementById('rememberMe');
        const forgotPasswordLink = document.querySelector('.forgot-password');

        // Kiểm tra Firebase Auth
        if (!auth) {
            showAlert('error', 'Firebase Auth không khả dụng');
            return;
        }

        console.log('Firebase Auth đã sẵn sàng:', auth);

        // Tạo element hiển thị lỗi
        createMessageElements(loginForm);

        // Xử lý submit form
        if (loginForm) {
            loginForm.addEventListener('submit', async function (e) {
                e.preventDefault();

                clearMessages();

                const username = usernameInput ? usernameInput.value.trim() : '';
                const password = passwordInput ? passwordInput.value : '';

                // Validate
                if (!username || !password) {
                    showError('Vui lòng điền đầy đủ thông tin');
                    return;
                }

                // Xác định email
                let email = username;
                const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
                if (!emailRegex.test(username)) {
                    showError('Vui lòng sử dụng email để đăng nhập');
                    return;
                }

                // Lấy button submit
                const submitBtn = loginForm.querySelector('button[type="submit"]');

                // Hiển thị loading
                setLoading(submitBtn, true, 'Đang xác thực...');

                try {
                    console.log('Đang đăng nhập với email:', email);

                    // Đăng nhập với Firebase Auth
                    const userCredential = await auth.signInWithEmailAndPassword(email, password);
                    const user = userCredential.user;

                    console.log('Đăng nhập thành công:', user.email);

                    // Kiểm tra email đã xác thực chưa
                    if (!user.emailVerified) {
                        showWarning('Email của bạn chưa được xác thực. Vui lòng kiểm tra hộp thư.');
                    }

                    // Đăng nhập thành công
                    showSuccess('Đăng nhập thành công! Đang chuyển hướng...');

                    // Lưu thông tin
                    saveLoginInfo(user, rememberMe);

                    // Lấy thông tin từ Firestore nếu có
                    await getUserInfoFromFirestore(user.uid);

                    // Chuyển hướng
                    setTimeout(() => {
                        window.location.href = 'index.html';
                    }, 2000);

                } catch (error) {
                    console.error('Lỗi đăng nhập:', error);
                    handleLoginError(error);
                } finally {
                    setLoading(submitBtn, false);
                }
            });
        }

        // Xử lý quên mật khẩu
        if (forgotPasswordLink) {
            forgotPasswordLink.addEventListener('click', function (e) {
                e.preventDefault();
                handleForgotPassword();
            });
        }
    }

    // Helper function để lấy thông tin từ Firestore
    async function getUserInfoFromFirestore(userId) {
        try {
            const db = window.firebaseDB;
            if (!db) {
                console.log('Firestore không khả dụng');
                return;
            }

            const userDoc = await db.collection('users').doc(userId).get();
            if (userDoc.exists) {
                const userData = userDoc.data();
                // Lưu role vào localStorage
                if (userData.role) {
                    localStorage.setItem('userRole', userData.role);
                }
                if (userData.name || userData.displayName) {
                    localStorage.setItem('userName', userData.name || userData.displayName);
                }
                if (userData.fullName) {
                    localStorage.setItem('userFullName', userData.fullName);
                }
                if (userData.username) {
                    localStorage.setItem('userUsername', userData.username);
                }
                console.log('User info loaded from Firestore:', userData);
            }
        } catch (error) {
            console.warn('Không thể lấy user info từ Firestore:', error);
        }
    }

    // Lưu thông tin đăng nhập
    function saveLoginInfo(user, rememberMe) {
        localStorage.setItem('userLoggedIn', 'true');
        localStorage.setItem('userEmail', user.email);
        localStorage.setItem('userId', user.uid);

        if (rememberMe && rememberMe.checked) {
            localStorage.setItem('rememberLogin', 'true');
        } else {
            localStorage.removeItem('rememberLogin');
        }

        // Lưu thời gian đăng nhập
        localStorage.setItem('loginTime', new Date().toISOString());

        console.log('Login info saved for user:', user.email);
    }

    // Helper Functions (giữ nguyên phần này)
    function createMessageElements(form) {
        if (!form) return;

        // Xóa các message cũ nếu có
        const oldError = document.getElementById('login-error');
        const oldSuccess = document.getElementById('login-success');
        const oldWarning = document.getElementById('login-warning');

        if (oldError) oldError.remove();
        if (oldSuccess) oldSuccess.remove();
        if (oldWarning) oldWarning.remove();

        // Tạo element mới
        const errorElement = document.createElement('div');
        errorElement.id = 'login-error';
        errorElement.className = 'error-message';
        errorElement.style.display = 'none';

        const successElement = document.createElement('div');
        successElement.id = 'login-success';
        successElement.className = 'success-message';
        successElement.style.display = 'none';

        const warningElement = document.createElement('div');
        warningElement.id = 'login-warning';
        warningElement.className = 'warning-message';
        warningElement.style.display = 'none';

        // Tìm vị trí để chèn
        const authTitle = form.querySelector('.auth-title');
        if (authTitle) {
            authTitle.parentNode.insertBefore(errorElement, authTitle.nextSibling);
            authTitle.parentNode.insertBefore(successElement, errorElement);
            authTitle.parentNode.insertBefore(warningElement, successElement);
        } else {
            form.insertBefore(warningElement, form.firstChild);
            form.insertBefore(successElement, form.firstChild);
            form.insertBefore(errorElement, form.firstChild);
        }
    }

    function clearMessages() {
        const errorElement = document.getElementById('login-error');
        const successElement = document.getElementById('login-success');
        const warningElement = document.getElementById('login-warning');

        if (errorElement) {
            errorElement.style.display = 'none';
            errorElement.textContent = '';
        }
        if (successElement) {
            successElement.style.display = 'none';
            successElement.textContent = '';
        }
        if (warningElement) {
            warningElement.style.display = 'none';
            warningElement.textContent = '';
        }
    }

    window.showError = function (message) {
        const errorElement = document.getElementById('login-error');
        if (errorElement) {
            errorElement.textContent = message;
            errorElement.style.display = 'block';
            errorElement.style.animation = 'slideIn 0.3s ease';

            setTimeout(() => {
                if (errorElement.style.display === 'block') {
                    errorElement.style.display = 'none';
                }
            }, 5000);
        } else {
            alert('Lỗi: ' + message);
        }
    }

    window.showSuccess = function (message) {
        const successElement = document.getElementById('login-success');
        if (successElement) {
            successElement.textContent = message;
            successElement.style.display = 'block';
            successElement.style.animation = 'slideIn 0.3s ease';

            setTimeout(() => {
                if (successElement.style.display === 'block') {
                    successElement.style.display = 'none';
                }
            }, 3000);
        }
    }

    window.showWarning = function (message) {
        const warningElement = document.getElementById('login-warning');
        if (warningElement) {
            warningElement.textContent = message;
            warningElement.style.display = 'block';
            warningElement.style.animation = 'slideIn 0.3s ease';

            setTimeout(() => {
                if (warningElement.style.display === 'block') {
                    warningElement.style.display = 'none';
                }
            }, 5000);
        }
    }

    window.showAlert = function (type, message) {
        const alertDiv = document.createElement('div');
        alertDiv.className = `alert alert-${type}`;
        alertDiv.textContent = message;
        alertDiv.style.cssText = `
            padding: 12px 15px;
            margin: 10px 0;
            border-radius: 4px;
            text-align: center;
            font-weight: 500;
            animation: slideIn 0.3s ease;
        `;

        if (type === 'error') {
            alertDiv.style.backgroundColor = 'rgba(233, 69, 96, 0.1)';
            alertDiv.style.color = '#e94560';
            alertDiv.style.border = '1px solid #e94560';
        } else if (type === 'success') {
            alertDiv.style.backgroundColor = 'rgba(76, 175, 80, 0.1)';
            alertDiv.style.color = '#4CAF50';
            alertDiv.style.border = '1px solid #4CAF50';
        } else if (type === 'warning') {
            alertDiv.style.backgroundColor = 'rgba(255, 152, 0, 0.1)';
            alertDiv.style.color = '#ff9800';
            alertDiv.style.border = '1px solid #ff9800';
        }

        const container = document.querySelector('.auth-container');
        if (container) {
            container.insertBefore(alertDiv, container.firstChild);
            setTimeout(() => {
                if (alertDiv.parentNode) {
                    alertDiv.parentNode.removeChild(alertDiv);
                }
            }, 5000);
        }
    }

    function setLoading(button, isLoading, loadingText = 'Đang xử lý...') {
        if (!button) return;

        if (isLoading) {
            button.dataset.originalText = button.innerHTML;
            button.innerHTML = `<i class="fas fa-spinner fa-spin"></i> ${loadingText}`;
            button.disabled = true;
        } else {
            if (button.dataset.originalText) {
                button.innerHTML = button.dataset.originalText;
            } else {
                button.innerHTML = '<i class="fas fa-sign-in-alt"></i> Đăng Nhập';
            }
            button.disabled = false;
        }
    }

    function handleLoginError(error) {
        console.error('Login error details:', error); // In ra chi tiết lỗi để debug
        let errorMessage = 'Đăng nhập thất bại. Vui lòng thử lại.';

        const errorCode = error.code || '';

        switch (errorCode) {
            case 'auth/invalid-email':
                errorMessage = 'Email không hợp lệ.';
                break;
            case 'auth/user-disabled':
                errorMessage = 'Tài khoản đã bị vô hiệu hóa.';
                break;
            case 'auth/user-not-found':
                errorMessage = 'Không tìm thấy tài khoản với email này.';
                break;
            case 'auth/wrong-password':
                errorMessage = 'Mật khẩu không đúng.';
                break;
            case 'auth/too-many-requests':
                errorMessage = 'Quá nhiều lần thử đăng nhập. Vui lòng thử lại sau.';
                break;
            case 'auth/network-request-failed':
                errorMessage = 'Lỗi kết nối mạng. Vui lòng kiểm tra internet.';
                break;
            case 'auth/internal-error':
                errorMessage = 'Lỗi hệ thống. Vui lòng thử lại sau.';
                break;
            case 'auth/user-token-expired':
                errorMessage = 'Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại.';
                break;
            case 'auth/requires-recent-login':
                errorMessage = 'Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại.';
                break;
            default:
                // Hiển thị message từ Firebase nếu có
                errorMessage = `Lỗi đăng nhập: ${error.message || 'Không xác định'}`;
        }

        showError(errorMessage);
    }

    function handleForgotPassword() {
        if (!auth) {
            showError('Firebase Auth không khả dụng');
            return;
        }

        const email = prompt('Vui lòng nhập email của bạn để đặt lại mật khẩu:');
        if (!email) return;

        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        if (!emailRegex.test(email)) {
            alert('Định dạng email không hợp lệ');
            return;
        }

        auth.sendPasswordResetEmail(email)
            .then(() => {
                alert('Email đặt lại mật khẩu đã được gửi. Vui lòng kiểm tra hộp thư của bạn.');
            })
            .catch((error) => {
                console.error('Lỗi gửi email reset:', error);
                let errorMessage = 'Không thể gửi email đặt lại mật khẩu.';

                if (error.code === 'auth/user-not-found') {
                    errorMessage = 'Không tìm thấy tài khoản với email này.';
                }

                alert('Lỗi: ' + errorMessage);
            });
    }
})();