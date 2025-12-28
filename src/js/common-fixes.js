// common-fixes.js - Fix tất cả lỗi chung

// Đảm bảo các hàm global tồn tại
if (typeof showNotification === 'undefined') {
    window.showNotification = function(message, type = 'info') {
        const notification = document.createElement('div');
        notification.className = `notification notification-${type}`;
        notification.innerHTML = `
            <i class="fas fa-${type === 'success' ? 'check-circle' : type === 'error' ? 'exclamation-circle' : 'info-circle'}"></i>
            <span>${message}</span>
        `;

        notification.style.cssText = `
            position: fixed;
            top: 20px;
            right: 20px;
            padding: 12px 20px;
            border-radius: 4px;
            color: white;
            z-index: 1000;
            display: flex;
            align-items: center;
            gap: 10px;
            animation: slideIn 0.3s ease;
        `;

        if (type === 'success') {
            notification.style.backgroundColor = '#4CAF50';
        } else if (type === 'error') {
            notification.style.backgroundColor = '#e94560';
        } else if (type === 'warning') {
            notification.style.backgroundColor = '#ff9800';
        } else {
            notification.style.backgroundColor = '#2196F3';
        }

        document.body.appendChild(notification);

        setTimeout(() => {
            notification.style.animation = 'slideOut 0.3s ease';
            setTimeout(() => {
                if (notification.parentNode) {
                    notification.parentNode.removeChild(notification);
                }
            }, 300);
        }, 3000);
    };
}

// Thêm CSS animation nếu chưa có
if (!document.querySelector('#common-fixes-styles')) {
    const style = document.createElement('style');
    style.id = 'common-fixes-styles';
    style.textContent = `
        @keyframes slideIn {
            from { transform: translateX(100%); opacity: 0; }
            to { transform: translateX(0); opacity: 1; }
        }
        @keyframes slideOut {
            from { transform: translateX(0); opacity: 1; }
            to { transform: translateX(100%); opacity: 0; }
        }
        .notification {
            position: fixed;
            top: 20px;
            right: 20px;
            padding: 12px 20px;
            border-radius: 4px;
            color: white;
            z-index: 1000;
            display: flex;
            align-items: center;
            gap: 10px;
            animation: slideIn 0.3s ease;
        }
        .notification-success { background-color: #4CAF50; }
        .notification-error { background-color: #e94560; }
        .notification-warning { background-color: #ff9800; }
        .notification-info { background-color: #2196F3; }
    `;
    document.head.appendChild(style);
}

// Hàm kiểm tra đăng nhập chung
window.checkAuth = function() {
    const userLoggedIn = localStorage.getItem('userLoggedIn');
    const userEmail = localStorage.getItem('userEmail');
    
    if (!userLoggedIn || !userEmail) {
        return false;
    }
    
    return {
        loggedIn: true,
        email: userEmail,
        role: localStorage.getItem('userRole') || 'user',
        name: localStorage.getItem('userName') || userEmail.split('@')[0]
    };
};

console.log('Common fixes loaded');