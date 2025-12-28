// account.js - Xử lý trang tài khoản với chức năng upload avatar (phiên bản đơn giản)

// DOM Elements
const logoutBtn = document.getElementById('logout-btn');
const sidebarLinks = document.querySelectorAll('.sidebar-menu a');
const profileSection = document.getElementById('profile-section');
const securitySection = document.getElementById('security-section');
const activitySection = document.getElementById('activity-section');
const preferencesSection = document.getElementById('preferences-section');

// Modal Elements
const passwordModal = document.getElementById('password-modal');
const changePasswordBtn = document.getElementById('change-password-btn');
const closePasswordModal = document.getElementById('close-password-modal');
const cancelPassword = document.getElementById('cancel-password');
const passwordForm = document.getElementById('password-form');

// Avatar Elements
const avatarUpload = document.getElementById('avatar-upload');
const uploadAvatarBtn = document.getElementById('upload-avatar-btn');
const avatarPreview = document.getElementById('avatar-preview');

// Biến toàn cục
let currentAvatarUrl = '';
let currentUser = null;

// Hàm khởi tạo
function init() {
    console.log('Initializing account page...');
    
    // Kiểm tra đăng nhập
    checkLoginStatus();
    
    // Tải dữ liệu người dùng
    loadUserData();
    
    setupEventListeners();
    loadAvatar();
    
    // Hiển thị section mặc định
    showSection('profile');
}

// Kiểm tra đăng nhập
function checkLoginStatus() {
    const userLoggedIn = localStorage.getItem('userLoggedIn');
    const userEmail = localStorage.getItem('userEmail');

    if (!userLoggedIn || !userEmail) {
        alert('Bạn cần đăng nhập để truy cập trang này!');
        window.location.href = 'login.html';
        return;
    }
    
    // Lấy thông tin user hiện tại
    const userFullName = localStorage.getItem('userFullName');
    const userName = localStorage.getItem('userName');
    const userUsername = localStorage.getItem('userUsername');
    const userRole = localStorage.getItem('userRole') || 'user';
    
    currentUser = {
        email: userEmail,
        name: userFullName || userName || userEmail.split('@')[0],
        role: userRole,
        fullName: userFullName,
        username: userUsername
    };
}

// Tải dữ liệu người dùng
function loadUserData() {
    // Lấy thông tin từ localStorage hoặc dùng mặc định
    const userData = {
        name: localStorage.getItem('userFullName') || 
               localStorage.getItem('userName') || 
               localStorage.getItem('userEmail')?.split('@')[0] || 
               'Người dùng',
        email: localStorage.getItem('userEmail') || 'user@example.com',
        role: localStorage.getItem('userRole') || 'user',
        phone: localStorage.getItem('userPhone') || '+84 123 456 789',
        department: localStorage.getItem('userDepartment') || 'Phòng ban',
        position: localStorage.getItem('userPosition') || 'Vị trí',
        bio: localStorage.getItem('userBio') || 'Chưa có thông tin giới thiệu.'
    };

    // Cập nhật giao diện
    document.getElementById('profile-name').textContent = userData.name;
    document.getElementById('user-display').textContent = userData.name;
    document.getElementById('full-name').value = userData.name;
    document.getElementById('email').value = userData.email;
    document.getElementById('phone').value = userData.phone;
    document.getElementById('department').value = userData.department;
    document.getElementById('position').value = userData.position;
    document.getElementById('bio').value = userData.bio;

    // Cập nhật role
    const roleElement = document.getElementById('profile-role');
    roleElement.textContent = userData.role === 'admin' ? 'Quản trị viên' : 'Người dùng';
    roleElement.className = userData.role === 'admin' ? 'user-role role-admin' : 'user-role role-user';
}

// Thiết lập event listeners
function setupEventListeners() {
    console.log('Setting up event listeners...');
    
    // Đăng xuất
    if (logoutBtn) {
        logoutBtn.addEventListener('click', handleLogout);
    }

    // Chuyển tab sidebar
    sidebarLinks.forEach(link => {
        link.addEventListener('click', function (e) {
            e.preventDefault();

            // Xóa active class từ tất cả links
            sidebarLinks.forEach(l => l.classList.remove('active'));
            // Thêm active class cho link được click
            this.classList.add('active');

            // Hiển thị section tương ứng
            const tab = this.getAttribute('data-tab');
            showSection(tab);
        });
    });

    // Form submit
    const profileForm = document.getElementById('profile-form');
    if (profileForm) {
        profileForm.addEventListener('submit', saveProfile);
    }
    
    const preferencesForm = document.getElementById('preferences-form');
    if (preferencesForm) {
        preferencesForm.addEventListener('submit', savePreferences);
    }

    // Modal password
    if (changePasswordBtn) {
        changePasswordBtn.addEventListener('click', () => passwordModal.style.display = 'flex');
    }
    
    if (closePasswordModal) {
        closePasswordModal.addEventListener('click', () => passwordModal.style.display = 'none');
    }
    
    if (cancelPassword) {
        cancelPassword.addEventListener('click', () => passwordModal.style.display = 'none');
    }
    
    if (passwordForm) {
        passwordForm.addEventListener('submit', changePassword);
    }

    // Đóng modal khi click bên ngoài
    window.addEventListener('click', (e) => {
        if (e.target === passwordModal) {
            passwordModal.style.display = 'none';
        }
    });

    // Cancel buttons
    const cancelProfileBtn = document.getElementById('cancel-profile');
    if (cancelProfileBtn) {
        cancelProfileBtn.addEventListener('click', resetProfileForm);
    }
    
    const resetPreferencesBtn = document.getElementById('reset-preferences');
    if (resetPreferencesBtn) {
        resetPreferencesBtn.addEventListener('click', resetPreferencesForm);
    }

    // Avatar upload
    if (uploadAvatarBtn) {
        uploadAvatarBtn.addEventListener('click', () => {
            if (avatarUpload) {
                avatarUpload.click();
            }
        });
    }

    if (avatarUpload) {
        avatarUpload.addEventListener('change', handleAvatarUpload);
    }
    
    if (avatarPreview) {
        avatarPreview.addEventListener('click', () => {
            if (avatarUpload) {
                avatarUpload.click();
            }
        });
    }
}

// Hiển thị section
function showSection(tab) {
    console.log('Showing section:', tab);
    
    // Ẩn tất cả sections
    if (profileSection) profileSection.style.display = 'none';
    if (securitySection) securitySection.style.display = 'none';
    if (activitySection) activitySection.style.display = 'none';
    if (preferencesSection) preferencesSection.style.display = 'none';

    // Hiển thị section được chọn
    switch (tab) {
        case 'profile':
            if (profileSection) profileSection.style.display = 'block';
            break;
        case 'security':
            if (securitySection) securitySection.style.display = 'block';
            break;
        case 'activity':
            if (activitySection) activitySection.style.display = 'block';
            break;
        case 'preferences':
            if (preferencesSection) preferencesSection.style.display = 'block';
            break;
    }
}

// Xử lý đăng xuất
function handleLogout() {
    if (confirm('Bạn có chắc chắn muốn đăng xuất?')) {
        // Xóa thông tin localStorage
        localStorage.removeItem('userLoggedIn');
        localStorage.removeItem('userEmail');
        localStorage.removeItem('userId');
        localStorage.removeItem('userName');
        localStorage.removeItem('userRole');
        localStorage.removeItem('userFullName');
        localStorage.removeItem('userUsername');
        localStorage.removeItem('rememberLogin');
        localStorage.removeItem('userAvatar');
        localStorage.removeItem('userPhone');
        localStorage.removeItem('userDepartment');
        localStorage.removeItem('userPosition');
        localStorage.removeItem('userBio');
        
        // Firebase logout (nếu có)
        if (typeof firebase !== 'undefined' && firebase.auth) {
            firebase.auth().signOut().catch(error => {
                console.log('Firebase logout error:', error);
            });
        }
        
        // Chuyển hướng về trang đăng nhập
        window.location.href = 'login.html';
    }
}

// Tải avatar từ localStorage
function loadAvatar() {
    const savedAvatar = localStorage.getItem('userAvatar');
    if (savedAvatar) {
        currentAvatarUrl = savedAvatar;
        
        if (avatarPreview) {
            avatarPreview.style.backgroundImage = `url(${savedAvatar})`;
            avatarPreview.innerHTML = '';
            avatarPreview.style.backgroundSize = 'cover';
            avatarPreview.style.backgroundPosition = 'center';
        }
    }
}

// Xử lý upload avatar (phiên bản đơn giản - base64)
function handleAvatarUpload(e) {
    const file = e.target.files[0];
    if (!file) return;

    // Kiểm tra loại file
    if (!file.type.match('image.*')) {
        alert('Vui lòng chọn file ảnh hợp lệ (JPG, PNG, GIF, v.v.)');
        e.target.value = '';
        return;
    }

    // Kiểm tra kích thước file (max 2MB)
    if (file.size > 2 * 1024 * 1024) {
        alert('Kích thước ảnh không được vượt quá 2MB!');
        e.target.value = '';
        return;
    }

    // Hiển thị loading
    if (uploadAvatarBtn) {
        uploadAvatarBtn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Đang xử lý...';
        uploadAvatarBtn.disabled = true;
    }

    // Sử dụng FileReader để chuyển ảnh thành base64
    const reader = new FileReader();
    
    reader.onload = function(event) {
        const base64Image = event.target.result;
        
        // Cập nhật preview
        if (avatarPreview) {
            avatarPreview.style.backgroundImage = `url(${base64Image})`;
            avatarPreview.innerHTML = '';
            avatarPreview.style.backgroundSize = 'cover';
            avatarPreview.style.backgroundPosition = 'center';
        }

        // Lưu vào localStorage
        localStorage.setItem('userAvatar', base64Image);
        currentAvatarUrl = base64Image;

        // Thử lưu vào Firestore nếu có Firebase
        try {
            if (typeof firebase !== 'undefined' && firebase.auth().currentUser) {
                const userId = firebase.auth().currentUser.uid;
                const db = firebase.firestore();
                
                // Lưu URL base64 vào Firestore
                db.collection('users').doc(userId).update({
                    avatarUrl: base64Image,
                    updatedAt: firebase.firestore.FieldValue.serverTimestamp()
                }).then(() => {
                    console.log('Avatar saved to Firestore');
                }).catch(error => {
                    console.warn('Could not save avatar to Firestore:', error);
                });
            }
        } catch (error) {
            console.warn('Firebase error:', error);
        }

        alert('Cập nhật ảnh đại diện thành công!');
        
        // Reset button
        if (uploadAvatarBtn) {
            uploadAvatarBtn.innerHTML = '<i class="fas fa-camera"></i> Đổi ảnh';
            uploadAvatarBtn.disabled = false;
        }
        
        e.target.value = '';
    };
    
    reader.onerror = function() {
        alert('Có lỗi xảy ra khi đọc file ảnh!');
        
        if (uploadAvatarBtn) {
            uploadAvatarBtn.innerHTML = '<i class="fas fa-camera"></i> Đổi ảnh';
            uploadAvatarBtn.disabled = false;
        }
        
        e.target.value = '';
    };
    
    reader.readAsDataURL(file);
}

// Lưu thông tin profile
async function saveProfile(e) {
    e.preventDefault();

    const formData = {
        name: document.getElementById('full-name').value,
        email: document.getElementById('email').value,
        phone: document.getElementById('phone').value,
        department: document.getElementById('department').value,
        position: document.getElementById('position').value,
        bio: document.getElementById('bio').value
    };

    // Validation cơ bản
    if (!formData.name || !formData.email) {
        alert('Vui lòng điền đầy đủ tên và email!');
        return;
    }

    // Lưu vào localStorage
    localStorage.setItem('userFullName', formData.name);
    localStorage.setItem('userEmail', formData.email);
    localStorage.setItem('userPhone', formData.phone || '');
    localStorage.setItem('userDepartment', formData.department || '');
    localStorage.setItem('userPosition', formData.position || '');
    localStorage.setItem('userBio', formData.bio || '');

    // Cập nhật giao diện
    document.getElementById('profile-name').textContent = formData.name;
    document.getElementById('user-display').textContent = formData.name;

    // Lưu vào Firestore (nếu có Firebase)
    try {
        if (typeof firebase !== 'undefined' && firebase.auth().currentUser) {
            const userId = firebase.auth().currentUser.uid;
            const db = firebase.firestore();
            
            await db.collection('users').doc(userId).update({
                fullName: formData.name,
                email: formData.email,
                phone: formData.phone || '',
                department: formData.department || '',
                position: formData.position || '',
                bio: formData.bio || '',
                updatedAt: firebase.firestore.FieldValue.serverTimestamp()
            });
            
            console.log('Profile saved to Firestore');
        }
    } catch (error) {
        console.error('Error saving profile to Firestore:', error);
        // Không hiển thị lỗi cho người dùng vì đã lưu vào localStorage
    }

    alert('Cập nhật thông tin thành công!');
}

// Reset form profile
function resetProfileForm() {
    document.getElementById('profile-form').reset();
    loadUserData(); // Tải lại dữ liệu gốc
}

// Reset avatar về mặc định
function resetAvatar() {
    if (confirm('Bạn có chắc muốn xóa ảnh đại diện và trở về mặc định?')) {
        localStorage.removeItem('userAvatar');
        currentAvatarUrl = '';
        
        if (avatarPreview) {
            avatarPreview.style.backgroundImage = '';
            avatarPreview.innerHTML = '<i class="fas fa-user-shield"></i>';
        }
        
        // Xóa khỏi Firestore nếu có
        try {
            if (typeof firebase !== 'undefined' && firebase.auth().currentUser) {
                const userId = firebase.auth().currentUser.uid;
                const db = firebase.firestore();
                
                db.collection('users').doc(userId).update({
                    avatarUrl: '',
                    updatedAt: firebase.firestore.FieldValue.serverTimestamp()
                }).then(() => {
                    console.log('Avatar removed from Firestore');
                }).catch(error => {
                    console.warn('Could not remove avatar from Firestore:', error);
                });
            }
        } catch (error) {
            console.warn('Firebase error:', error);
        }
        
        alert('Đã reset ảnh đại diện về mặc định!');
    }
}

// Lưu cài đặt
function savePreferences(e) {
    e.preventDefault();

    const preferences = {
        language: document.getElementById('language').value,
        timezone: document.getElementById('timezone').value,
        dateFormat: document.getElementById('date-format').value,
        emailNotifications: document.getElementById('email-notifications').checked,
        pushNotifications: document.getElementById('push-notifications').checked,
        autoLogout: document.getElementById('auto-logout').checked
    };

    // Lưu vào localStorage
    localStorage.setItem('userPreferences', JSON.stringify(preferences));
    alert('Cài đặt đã được lưu thành công!');
}

// Reset cài đặt
function resetPreferencesForm() {
    document.getElementById('preferences-form').reset();
}

// Đổi mật khẩu
async function changePassword(e) {
    e.preventDefault();

    const currentPassword = document.getElementById('current-password').value;
    const newPassword = document.getElementById('new-password').value;
    const confirmPassword = document.getElementById('confirm-password').value;

    // Validation
    if (!currentPassword || !newPassword || !confirmPassword) {
        alert('Vui lòng điền đầy đủ thông tin!');
        return;
    }

    if (newPassword !== confirmPassword) {
        alert('Mật khẩu xác nhận không khớp!');
        return;
    }

    if (newPassword.length < 6) {
        alert('Mật khẩu phải có ít nhất 6 ký tự!');
        return;
    }

    // Nếu sử dụng Firebase Auth
    try {
        if (typeof firebase !== 'undefined' && firebase.auth().currentUser) {
            const user = firebase.auth().currentUser;
            
            // Cập nhật mật khẩu trực tiếp (cần đăng nhập lại để an toàn hơn)
            await user.updatePassword(newPassword);
            
            alert('Đổi mật khẩu thành công!');
            passwordModal.style.display = 'none';
            passwordForm.reset();
        } else {
            // Nếu không có Firebase, giả lập thành công
            console.log('Simulating password change...');
            alert('Đổi mật khẩu thành công!');
            passwordModal.style.display = 'none';
            passwordForm.reset();
        }
    } catch (error) {
        console.error('Error changing password:', error);
        
        if (error.code === 'auth/requires-recent-login') {
            alert('Vui lòng đăng nhập lại trước khi đổi mật khẩu!');
        } else if (error.code === 'auth/weak-password') {
            alert('Mật khẩu quá yếu! Vui lòng chọn mật khẩu mạnh hơn.');
        } else {
            alert('Có lỗi xảy ra khi đổi mật khẩu: ' + error.message);
        }
    }
}

// Thêm nút xóa avatar vào form profile
function addAvatarResetButton() {
    const formActions = document.querySelector('#profile-form .form-actions');
    if (formActions && !document.getElementById('reset-avatar-btn')) {
        const resetAvatarBtn = document.createElement('button');
        resetAvatarBtn.type = 'button';
        resetAvatarBtn.id = 'reset-avatar-btn';
        resetAvatarBtn.className = 'btn btn-warning';
        resetAvatarBtn.innerHTML = '<i class="fas fa-trash"></i> Xóa ảnh';
        resetAvatarBtn.addEventListener('click', resetAvatar);

        // Chèn nút vào trước nút "Cập nhật thông tin"
        const updateBtn = formActions.querySelector('button[type="submit"]');
        if (updateBtn) {
            formActions.insertBefore(resetAvatarBtn, updateBtn);
        }
    }
}

// Khởi chạy ứng dụng
document.addEventListener('DOMContentLoaded', function () {
    console.log('DOM loaded, initializing account page...');
    init();
    addAvatarResetButton(); // Thêm nút xóa avatar
});