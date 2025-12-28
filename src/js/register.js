// register.js - Xử lý đăng ký với Firebase 10.13.2 và Cloudinary (phiên bản đầy đủ)
(function () {
    'use strict';

    // Biến global để lưu Cloudinary URL ảnh
    let profileImageUrl = 'https://res.cloudinary.com/demo/image/upload/v1586197723/default-profile.png';
    let isUploading = false;

    // Các DOM elements
    let registerForm, fullNameInput, emailInput, usernameInput, passwordInput;
    let confirmPasswordInput, agreeTerms, profileImageInput, profilePreview;
    let removeImageBtn, submitBtn, passwordStrengthEl;

    // Hàm khởi tạo
    function initRegister() {
        console.log('Initializing registration...');

        // Lấy DOM elements
        registerForm = document.getElementById('registerForm');
        fullNameInput = document.getElementById('fullName');
        emailInput = document.getElementById('email');
        usernameInput = document.getElementById('username');
        passwordInput = document.getElementById('password');
        confirmPasswordInput = document.getElementById('confirmPassword');
        agreeTerms = document.getElementById('agreeTerms');
        profileImageInput = document.getElementById('profileImage');
        profilePreview = document.getElementById('profilePreview');
        removeImageBtn = document.getElementById('removeImageBtn');
        submitBtn = registerForm ? registerForm.querySelector('button[type="submit"]') : null;
        passwordStrengthEl = document.getElementById('password-strength');

        // Kiểm tra Firebase
        if (typeof firebase === 'undefined' || !firebase.auth) {
            console.error('Firebase Auth chưa được tải');
            showAlert('error', 'Hệ thống đăng ký chưa sẵn sàng. Vui lòng tải lại trang.');
            return;
        }

        // Kiểm tra Cloudinary config
        // if (!window.CLOUDINARY_CONFIG || !window.CLOUDINARY_CONFIG.cloudName) {
        //     console.warn('Cloudinary chưa được cấu hình đầy đủ');
        //     showAlert('warning', 'Chức năng upload ảnh tạm thời không khả dụng.');
        // }

        // Tạo message elements
        createMessageElements(registerForm);

        // Kiểm tra mật khẩu khi nhập
        if (passwordInput) {
            passwordInput.addEventListener('input', function () {
                validatePasswordRealTime(this.value);
            });

            confirmPasswordInput.addEventListener('input', function () {
                validatePasswordMatch();
            });
        }

        // Xử lý upload ảnh nếu có input
        if (profileImageInput && profilePreview) {
            profileImageInput.addEventListener('change', function (e) {
                const file = e.target.files[0];
                if (file) {
                    // Validate file
                    if (!validateImageFile(file)) {
                        return;
                    }

                    // Preview ảnh
                    const reader = new FileReader();
                    reader.onload = function (e) {
                        profilePreview.src = e.target.result;
                        profilePreview.style.display = 'block';
                    };
                    reader.readAsDataURL(file);

                    // Upload lên Cloudinary
                    uploadToCloudinary(file);
                }
            });
        }

        // Xử lý nút xóa ảnh
        if (removeImageBtn) {
            removeImageBtn.addEventListener('click', function () {
                profileImageInput.value = '';
                profilePreview.src = 'https://res.cloudinary.com/demo/image/upload/v1586197723/default-profile.png';
                profileImageUrl = 'https://res.cloudinary.com/demo/image/upload/v1586197723/default-profile.png';
                showAlert('info', 'Đã xóa ảnh đại diện');
            });
        }

        // Xử lý submit form
        if (registerForm) {
            registerForm.addEventListener('submit', handleSubmit);
        }
    }

    async function handleSubmit(e) {
        e.preventDefault();

        // Kiểm tra nếu đang upload ảnh
        if (isUploading) {
            showError('Vui lòng đợi ảnh tải lên hoàn tất');
            return;
        }

        clearMessages();

        const fullName = fullNameInput ? fullNameInput.value.trim() : '';
        const email = emailInput ? emailInput.value.trim() : '';
        const username = usernameInput ? usernameInput.value.trim() : '';
        const password = passwordInput ? passwordInput.value : '';
        const confirmPassword = confirmPasswordInput ? confirmPasswordInput.value : '';

        // Validate
        if (!fullName || !email || !username || !password || !confirmPassword) {
            showError('Vui lòng điền đầy đủ tất cả các trường');
            return;
        }

        // Validate email
        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        if (!emailRegex.test(email)) {
            showError('Định dạng email không hợp lệ');
            return;
        }

        // Validate username
        if (username.length < 5) {
            showError('Tên đăng nhập phải có ít nhất 5 ký tự');
            return;
        }

        // Validate username chỉ chứa chữ cái, số và dấu gạch dưới
        const usernameRegex = /^[a-zA-Z0-9_]+$/;
        if (!usernameRegex.test(username)) {
            showError('Tên đăng nhập chỉ được chứa chữ cái, số và dấu gạch dưới');
            return;
        }

        // Validate password
        if (password !== confirmPassword) {
            showError('Mật khẩu xác nhận không khớp');
            return;
        }

        const passwordValidation = validatePassword(password);
        if (!passwordValidation.isValid) {
            showError(passwordValidation.message);
            return;
        }

        // Check terms
        if (!agreeTerms || !agreeTerms.checked) {
            showError('Bạn phải đồng ý với điều khoản sử dụng');
            return;
        }

        // Kiểm tra username tồn tại trong Firestore
        const isUsernameTaken = await checkUsernameExists(username);
        if (isUsernameTaken) {
            showError('Tên đăng nhập này đã được sử dụng. Vui lòng chọn tên khác.');
            return;
        }

        // Hiển thị loading
        setLoading(submitBtn, true, 'Đang tạo tài khoản...');

        try {
            console.log('Step 1: Creating user in Firebase Auth...');

            // Tạo user với Firebase Auth
            const auth = firebase.auth();
            const userCredential = await auth.createUserWithEmailAndPassword(email, password);
            const user = userCredential.user;

            console.log('✅ Step 1: User created in Auth:', user.uid);

            // Lưu thông tin vào Firestore
            console.log('Step 2: Saving user to Firestore...');
            try {
                await saveUserToFirestore(user, username, fullName);
                console.log('✅ Step 2: User saved to Firestore');
            } catch (firestoreError) {
                console.error('❌ Firestore save failed, attempting rollback...');

                // Rollback: xóa user khỏi Auth
                try {
                    await user.delete();
                    console.log('⚠️ Rollback successful: User deleted from Auth');
                } catch (deleteError) {
                    console.error('❌ Rollback failed:', deleteError);
                }

                throw firestoreError; // Re-throw để xử lý lỗi chung
            }

            // Gửi email xác thực
            console.log('Step 3: Sending verification email...');
            try {
                await user.sendEmailVerification();
                console.log('✅ Step 3: Verification email sent');
                showSuccess('Đăng ký thành công! Vui lòng kiểm tra email để xác thực tài khoản.');
            } catch (emailError) {
                console.warn('⚠️ Step 3: Could not send verification email:', emailError);
                showSuccess('Đăng ký thành công! (Lưu ý: Không thể gửi email xác thực)');
            }

            // Lưu thông tin vào localStorage
            localStorage.setItem('userLoggedIn', 'true');
            localStorage.setItem('userEmail', user.email);
            localStorage.setItem('userId', user.uid);
            localStorage.setItem('userRole', 'user');
            localStorage.setItem('userFullName', fullName);
            localStorage.setItem('userUsername', username);

            console.log('✅ All steps completed successfully');

            // Chuyển hướng sau 3 giây
            setTimeout(() => {
                window.location.href = 'index.html';
            }, 3000);

        } catch (error) {
            console.error('❌ Registration failed at step:', error);
            console.error('Full error:', error);

            // Hiển thị thông báo chi tiết hơn
            let errorMessage = 'Đăng ký thất bại. ';

            if (error.message.includes('Firestore')) {
                errorMessage += 'Lỗi cơ sở dữ liệu. ';
            }

            errorMessage += 'Vui lòng thử lại hoặc liên hệ quản trị viên.';

            showError(errorMessage);

            // Hiển thị thông tin debug trong console
            console.error('Debug info - Email:', email);
            console.error('Debug info - Username:', username);
            console.error('Debug info - Error code:', error.code);
            console.error('Debug info - Error message:', error.message);

        } finally {
            setLoading(submitBtn, false);
        }
    }

    // Hàm validate file ảnh
    function validateImageFile(file) {
        // Kiểm tra kích thước (5MB)
        const maxSize = 5 * 1024 * 1024;
        if (file.size > maxSize) {
            showError('Kích thước file không được vượt quá 5MB');
            return false;
        }

        // Kiểm tra định dạng
        const validTypes = ['image/jpeg', 'image/png', 'image/gif', 'image/webp'];
        if (!validTypes.includes(file.type)) {
            showError('Chỉ hỗ trợ các định dạng: JPG, PNG, GIF, WEBP');
            return false;
        }

        return true;
    }

    // Kiểm tra mật khẩu hợp lệ theo yêu cầu mới
    function validatePassword(password) {
        // Ít nhất 8 ký tự, tối đa 20 ký tự
        if (password.length < 8 || password.length > 20) {
            return {
                isValid: false,
                message: 'Mật khẩu phải có từ 8 đến 20 ký tự'
            };
        }

        // Kiểm tra có ít nhất một ký tự đặc biệt
        const specialCharRegex = /[!@#$%^&*()_+\-=\[\]{};':"\\|,.<>\/?]/;
        if (!specialCharRegex.test(password)) {
            return {
                isValid: false,
                message: 'Mật khẩu phải có ít nhất một ký tự đặc biệt (!@#$%^&*...)'
            };
        }

        // Kiểm tra có ít nhất một số
        if (!/[0-9]/.test(password)) {
            return {
                isValid: false,
                message: 'Mật khẩu phải có ít nhất một số'
            };
        }

        // Kiểm tra có ít nhất một chữ hoa
        if (!/[A-Z]/.test(password)) {
            return {
                isValid: false,
                message: 'Mật khẩu phải có ít nhất một chữ in hoa'
            };
        }

        // Kiểm tra có ít nhất một chữ thường
        if (!/[a-z]/.test(password)) {
            return {
                isValid: false,
                message: 'Mật khẩu phải có ít nhất một chữ thường'
            };
        }

        return {
            isValid: true,
            message: 'Mật khẩu hợp lệ'
        };
    }

    // Validate mật khẩu real-time khi người dùng nhập
    function validatePasswordRealTime(password) {
        if (!passwordStrengthEl) return;

        const validation = validatePassword(password);
        
        if (password.length === 0) {
            passwordStrengthEl.textContent = 'Nhập mật khẩu (8-20 ký tự)';
            passwordStrengthEl.className = 'strength-indicator';
        } else if (!validation.isValid) {
            passwordStrengthEl.textContent = validation.message;
            passwordStrengthEl.className = 'strength-indicator strength-invalid';
        } else {
            passwordStrengthEl.textContent = 'Mật khẩu hợp lệ ✓';
            passwordStrengthEl.className = 'strength-indicator strength-valid';
        }
    }

    // Kiểm tra mật khẩu khớp
    function validatePasswordMatch() {
        if (!passwordInput || !confirmPasswordInput) return;

        const password = passwordInput.value;
        const confirmPassword = confirmPasswordInput.value;

        if (confirmPassword && password !== confirmPassword) {
            confirmPasswordInput.classList.add('error');
        } else {
            confirmPasswordInput.classList.remove('error');
        }
    }

    // Hàm upload ảnh lên Cloudinary
    async function uploadToCloudinary(file) {
        // Lấy cấu hình từ window.CLOUDINARY_CONFIG
        const config = window.CLOUDINARY_CONFIG;

        if (!config || !config.cloudName) {
            console.warn('Cloudinary chưa được cấu hình');
            showAlert('warning', 'Cloudinary chưa được cấu hình. Ảnh sẽ không được lưu trữ.');
            return;
        }

        isUploading = true;

        // Hiển thị loading cho ảnh
        const previewContainer = document.getElementById('imagePreviewContainer');
        if (previewContainer) {
            previewContainer.classList.add('uploading');
        }

        const formData = new FormData();
        formData.append('file', file);
        formData.append('upload_preset', config.uploadPreset || 'ml_default');
        formData.append('folder', 'nuclear_weapons/profile_images');
        formData.append('tags', 'profile,user_avatar');

        // Thêm các tham số tối ưu hóa
        formData.append('transformation', 'w_500,h_500,c_fill,g_face');
        formData.append('format', 'auto');
        formData.append('quality', 'auto');

        try {
            const response = await fetch(
                `https://api.cloudinary.com/v1_1/${config.cloudName}/image/upload`,
                {
                    method: 'POST',
                    body: formData
                }
            );

            const data = await response.json();
            if (data.secure_url) {
                profileImageUrl = data.secure_url;
                console.log('✅ Upload ảnh thành công:', profileImageUrl);

                // Cập nhật preview với ảnh đã optimize
                if (profilePreview) {
                    profilePreview.src = profileImageUrl;
                }

                showAlert('success', '✅ Ảnh đại diện đã được tải lên thành công!');
            } else {
                throw new Error(data.error?.message || 'Upload thất bại');
            }
        } catch (error) {
            console.error('❌ Lỗi upload ảnh:', error);
            showAlert('error', 'Không thể tải ảnh lên Cloudinary. Vui lòng thử lại hoặc sử dụng ảnh mặc định.');
        } finally {
            isUploading = false;
            if (previewContainer) {
                previewContainer.classList.remove('uploading');
            }
        }
    }

    // Kiểm tra username đã tồn tại chưa
    async function checkUsernameExists(username) {
        try {
            if (typeof firebase === 'undefined' || !firebase.firestore) {
                console.warn('Firestore không khả dụng, bỏ qua kiểm tra username');
                return false;
            }

            const db = firebase.firestore();
            const usersRef = db.collection('users');
            const querySnapshot = await usersRef
                .where('username', '==', username)
                .limit(1)
                .get();

            return !querySnapshot.empty;
        } catch (error) {
            console.error('Lỗi kiểm tra username:', error);
            return false;
        }
    }

    async function saveUserToFirestore(user, username, fullName) {
        try {
            console.log('Attempting to save user to Firestore...');

            // Kiểm tra Firebase và Firestore
            if (typeof firebase === 'undefined') {
                console.error('Firebase is undefined');
                throw new Error('Firebase không khả dụng');
            }

            if (typeof firebase.firestore !== 'function') {
                console.error('firebase.firestore is not a function');
                throw new Error('Firestore không khả dụng');
            }

            // Khởi tạo Firestore
            let db;
            try {
                db = firebase.firestore();
                console.log('Firestore initialized:', db);
            } catch (firestoreError) {
                console.error('Failed to initialize Firestore:', firestoreError);
                throw new Error('Không thể khởi tạo Firestore');
            }

            // Tạo dữ liệu user
            const userData = {
                uid: user.uid,
                email: user.email,
                username: username,
                fullName: fullName,
                displayName: username,
                name: username,
                emailVerified: false,
                role: 'user',
                createdAt: firebase.firestore.FieldValue.serverTimestamp(),
                updatedAt: firebase.firestore.FieldValue.serverTimestamp(),
                lastLogin: null,
                status: 'active',
                profileImage: 'https://cdn.pixabay.com/photo/2015/10/05/22/37/blank-profile-picture-973460_1280.png'
            };

            console.log('User data to save:', userData);
            console.log('Saving to collection: users, document:', user.uid);

            // Lưu vào Firestore
            try {
                await db.collection('users').doc(user.uid).set(userData);
                console.log('✅ User info saved to Firestore successfully');
                return true;

            } catch (writeError) {
                console.error('❌ Firestore write error:', writeError);
                console.error('Error code:', writeError.code);
                console.error('Error message:', writeError.message);

                // Kiểm tra lỗi cụ thể
                if (writeError.code === 'permission-denied') {
                    throw new Error('Không có quyền ghi vào Firestore. Kiểm tra Firebase Rules.');
                } else if (writeError.code === 'unavailable') {
                    throw new Error('Firestore không khả dụng. Kiểm tra kết nối mạng.');
                } else {
                    throw new Error(`Lỗi Firestore: ${writeError.message || 'Không xác định'}`);
                }
            }

        } catch (error) {
            console.error('❌ Lỗi toàn bộ quá trình saveUserToFirestore:', error);
            throw error; // Re-throw để hàm gọi xử lý
        }
    }

    // Xử lý lỗi đăng ký
    function handleRegisterError(error) {
        let errorMessage = 'Đăng ký thất bại. Vui lòng thử lại.';

        const errorCode = error.code || '';

        switch (errorCode) {
            case 'auth/email-already-in-use':
                errorMessage = 'Email này đã được sử dụng.';
                break;
            case 'auth/invalid-email':
                errorMessage = 'Email không hợp lệ.';
                break;
            case 'auth/operation-not-allowed':
                errorMessage = 'Đăng ký bằng email không được hỗ trợ.';
                break;
            case 'auth/weak-password':
                errorMessage = 'Mật khẩu không đáp ứng yêu cầu bảo mật.';
                break;
            case 'auth/network-request-failed':
                errorMessage = 'Lỗi kết nối mạng. Vui lòng kiểm tra internet.';
                break;
            case 'auth/internal-error':
                errorMessage = 'Lỗi hệ thống. Vui lòng thử lại sau.';
                break;
            case 'auth/too-many-requests':
                errorMessage = 'Quá nhiều yêu cầu. Vui lòng thử lại sau.';
                break;
            default:
                errorMessage = `Đăng ký thất bại: ${error.message || 'Không xác định'}`;
        }

        showError(errorMessage);
    }

    // Tạo message elements
    function createMessageElements(form) {
        if (!form) return;

        // Xóa các message cũ nếu có
        const oldError = document.getElementById('register-error');
        const oldSuccess = document.getElementById('register-success');
        const oldWarning = document.getElementById('register-warning');

        if (oldError) oldError.remove();
        if (oldSuccess) oldSuccess.remove();
        if (oldWarning) oldWarning.remove();

        // Tạo element mới
        const errorElement = document.createElement('div');
        errorElement.id = 'register-error';
        errorElement.className = 'error-message';
        errorElement.style.display = 'none';

        const successElement = document.createElement('div');
        successElement.id = 'register-success';
        successElement.className = 'success-message';
        successElement.style.display = 'none';

        const warningElement = document.createElement('div');
        warningElement.id = 'register-warning';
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

    // Xóa messages
    function clearMessages() {
        const errorElement = document.getElementById('register-error');
        const successElement = document.getElementById('register-success');
        const warningElement = document.getElementById('register-warning');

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

    // Hiển thị lỗi
    function showError(message) {
        const errorElement = document.getElementById('register-error');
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

    // Hiển thị thành công
    function showSuccess(message) {
        const successElement = document.getElementById('register-success');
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

    // Hiển thị cảnh báo
    function showWarning(message) {
        const warningElement = document.getElementById('register-warning');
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

    // Hiển thị alert
    function showAlert(type, message) {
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
        } else if (type === 'info') {
            alertDiv.style.backgroundColor = 'rgba(33, 150, 243, 0.1)';
            alertDiv.style.color = '#2196F3';
            alertDiv.style.border = '1px solid #2196F3';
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

    // Set loading state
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
                button.innerHTML = '<i class="fas fa-user-plus"></i> Đăng Ký';
            }
            button.disabled = false;
        }
    }

    // Thêm CSS styles
    function addStyles() {
        if (document.getElementById('register-styles')) return;

        const style = document.createElement('style');
        style.id = 'register-styles';
        style.textContent = `
            .error-message, .success-message, .warning-message {
                padding: 12px 15px;
                margin: 10px 0;
                border-radius: 4px;
                text-align: center;
                font-weight: 500;
                animation: slideIn 0.3s ease;
            }
            .error-message {
                background-color: rgba(233, 69, 96, 0.2) !important;
                color: #e94560 !important;
                border: 2px solid #e94560 !important;
                padding: 15px !important;
                font-weight: bold !important;
                margin: 15px 0 !important;
            }   
            .success-message {
                background-color: rgba(76, 175, 80, 0.1);
                color: #4CAF50;
                border: 1px solid #4CAF50;
            }
            .warning-message {
                background-color: rgba(255, 152, 0, 0.1);
                color: #ff9800;
                border: 1px solid #ff9800;
            }
            @keyframes slideIn {
                from { transform: translateY(-10px); opacity: 0; }
                to { transform: translateY(0); opacity: 1; }
            }
            .strength-indicator {
                font-size: 12px;
                margin-top: 5px;
                padding: 3px 8px;
                border-radius: 3px;
                display: inline-block;
            }
            .strength-invalid { 
                background-color: #e94560; 
                color: white; 
            }
            .strength-valid { 
                background-color: #4CAF50; 
                color: white; 
            }
            .uploading {
                opacity: 0.7;
                position: relative;
            }
            .uploading::after {
                content: '\\f3f4';
                font-family: 'Font Awesome 5 Free';
                font-weight: 900;
                position: absolute;
                top: 50%;
                left: 50%;
                transform: translate(-50%, -50%);
                font-size: 24px;
                color: #2196F3;
                animation: spin 1s linear infinite;
            }
            @keyframes spin {
                0% { transform: translate(-50%, -50%) rotate(0deg); }
                100% { transform: translate(-50%, -50%) rotate(360deg); }
            }
            .image-preview-container {
                position: relative;
                width: 120px;
                height: 120px;
                margin: 0 auto 20px;
                border-radius: 50%;
                overflow: hidden;
                border: 3px solid #16213e;
                cursor: pointer;
                transition: all 0.3s ease;
            }
            .image-preview-container:hover {
                border-color: #e94560;
            }
            #profilePreview {
                width: 100%;
                height: 100%;
                object-fit: cover;
                display: none;
            }
            #profilePreview.show {
                display: block;
            }
            input.error {
                border-color: #e94560 !important;
                box-shadow: 0 0 0 2px rgba(233, 69, 96, 0.25) !important;
            }
        `;
        document.head.appendChild(style);
    }

    // Khi DOM sẵn sàng
    document.addEventListener('DOMContentLoaded', function () {
        console.log('DOM ready, initializing registration...');

        // Thêm styles
        addStyles();

        // Khởi tạo sau 100ms để đảm bảo các element đã render
        setTimeout(initRegister, 100);
    });

    // Export các hàm cần thiết ra global scope
    window.register = {
        init: initRegister,
        validateImageFile: validateImageFile,
        checkUsernameExists: checkUsernameExists,
        showAlert: showAlert,
        showError: showError,
        showSuccess: showSuccess,
        showWarning: showWarning
    };

    console.log('Register module loaded');
})();