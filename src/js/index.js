// index.js - Trang chủ hệ thống quản lý vũ khí với Firebase

(async function () {
    'use strict';

    // Biến toàn cục
    let weaponsData = [];
    let unsubscribeWeapons = null;
    let firebaseInitialized = false;

    // Hàm khởi tạo
    async function init() {
        console.log("Hệ thống Quản Lý Kho Vũ Khí Chiến Lược Hạt Nhân đã sẵn sàng!");

        // Kiểm tra đăng nhập
        if (!checkLoginStatus()) {
            return;
        }

        // Cập nhật thông tin user
        updateUserInfo();

        // Khởi tạo Firebase và load dữ liệu
        await initializeFirebaseAndLoadData();

        // Thêm event listeners
        addEventListeners();
        
        // Thiết lập realtime updates
        setupRealtimeUpdates();
    }

    // Kiểm tra đăng nhập
    function checkLoginStatus() {
        const userLoggedIn = localStorage.getItem('userLoggedIn');
        const userEmail = localStorage.getItem('userEmail');

        if (!userLoggedIn || !userEmail) {
            console.log('Chưa đăng nhập');
            
            // Chuyển hướng về login
            alert('Bạn cần đăng nhập để truy cập hệ thống');
            window.location.href = 'login.html';
            return false;
        }

        console.log('Người dùng đã đăng nhập:', userEmail);
        return true;
    }

    // Cập nhật thông tin user trên header
    function updateUserInfo() {
        const userInfoElement = document.querySelector('.user-info span');
        const userIconElement = document.querySelector('.user-info i');

        if (!userInfoElement) return;

        // Lấy thông tin từ localStorage
        const userFullName = localStorage.getItem('userFullName');
        const userName = localStorage.getItem('userName');
        const userUsername = localStorage.getItem('userUsername');
        const userEmail = localStorage.getItem('userEmail');
        const userRole = localStorage.getItem('userRole') || 'user';

        let displayName = 'Operator';

        if (userFullName && userFullName.trim() !== '') {
            displayName = userFullName;
        } else if (userName && userName.trim() !== '') {
            displayName = userName;
        } else if (userUsername && userUsername.trim() !== '') {
            displayName = userUsername;
        } else if (userEmail) {
            displayName = userEmail.split('@')[0];
        }

        // Cập nhật tên hiển thị
        userInfoElement.textContent = displayName;

        // Cập nhật icon dựa trên role
        if (userIconElement) {
            if (userRole === 'admin') {
                userIconElement.className = 'fas fa-user-shield';
                userIconElement.title = 'Quản trị viên';
            } else {
                userIconElement.className = 'fas fa-user';
                userIconElement.title = 'Người dùng';
            }
        }

        // Cập nhật tooltip
        userInfoElement.title = userEmail || displayName;
        
        // Cập nhật nút đăng xuất nếu có
        const logoutBtn = document.querySelector('.btn-danger');
        if (logoutBtn) {
            logoutBtn.title = `Đăng xuất ${displayName}`;
        }
    }

    // Khởi tạo Firebase và load dữ liệu
    async function initializeFirebaseAndLoadData() {
        try {
            console.log('Đang khởi tạo Firebase...');
            
            // Chờ Firebase khởi tạo
            await waitForFirebase();
            firebaseInitialized = true;
            
            console.log('Firebase đã sẵn sàng, đang tải dữ liệu...');
            
            // Load dữ liệu từ Firebase
            await loadWeaponsFromFirebase();
            
        } catch (error) {
            console.error('Lỗi khi khởi tạo Firebase:', error);
            // Fallback: tải dữ liệu mẫu
            loadSampleWeapons();
        }
    }

    // Chờ Firebase khởi tạo
    function waitForFirebase() {
        return new Promise((resolve, reject) => {
            let attempts = 0;
            const maxAttempts = 50; // 10 giây
            
            const checkInterval = setInterval(() => {
                attempts++;
                
                if (typeof firebase !== 'undefined' && 
                    typeof firebaseWeapons !== 'undefined' && 
                    firebase.apps.length > 0) {
                    clearInterval(checkInterval);
                    console.log('✅ Firebase đã sẵn sàng sau', attempts * 200, 'ms');
                    resolve();
                } else if (attempts >= maxAttempts) {
                    clearInterval(checkInterval);
                    console.warn('⚠️ Firebase khởi tạo timeout');
                    reject(new Error('Firebase khởi tạo timeout'));
                }
            }, 200);
        });
    }

    // Load dữ liệu từ Firebase
    async function loadWeaponsFromFirebase() {
        try {
            console.log('Đang tải dữ liệu từ Firebase...');
            const weapons = await firebaseWeapons.getWeaponsFromFirebase();
            
            if (weapons && weapons.length > 0) {
                weaponsData = weapons;
                console.log(`✅ Đã tải ${weaponsData.length} đầu đạn từ Firebase`);
                
                // Hiển thị lên trang chủ
                displayWeaponsOnHomepage(weaponsData);
                updateDashboardStats(weaponsData);
            } else {
                console.log('📦 Không có dữ liệu từ Firebase, khởi tạo dữ liệu mẫu...');
                await firebaseWeapons.initializeSampleWeapons();
                
                // Load lại sau khi khởi tạo
                const newWeapons = await firebaseWeapons.getWeaponsFromFirebase();
                weaponsData = newWeapons;
                displayWeaponsOnHomepage(weaponsData);
                updateDashboardStats(weaponsData);
            }
        } catch (error) {
            console.error('❌ Lỗi khi tải dữ liệu từ Firebase:', error);
            throw error;
        }
    }

    // Thiết lập realtime updates
    function setupRealtimeUpdates() {
        if (!firebaseInitialized || !firebaseWeapons.subscribeToWeaponsUpdates) {
            console.warn('Không thể thiết lập realtime updates');
            return;
        }

        try {
            unsubscribeWeapons = firebaseWeapons.subscribeToWeaponsUpdates((weapons) => {
                console.log('🔄 Realtime update:', weapons.length, 'weapons');
                weaponsData = weapons;
                displayWeaponsOnHomepage(weaponsData);
                updateDashboardStats(weaponsData);
            });
            console.log('✅ Đã thiết lập realtime updates');
        } catch (error) {
            console.error('❌ Lỗi khi thiết lập realtime updates:', error);
        }
    }

    // Hủy đăng ký realtime updates khi rời trang
    function cleanup() {
        if (unsubscribeWeapons && typeof unsubscribeWeapons === 'function') {
            unsubscribeWeapons();
            unsubscribeWeapons = null;
            console.log('✅ Đã hủy đăng ký realtime updates');
        }
    }

    // Thêm event listeners
    function addEventListeners() {
        // Xử lý đăng xuất
        const logoutBtn = document.querySelector('.btn-danger');
        if (logoutBtn) {
            logoutBtn.addEventListener('click', handleLogout);
        }

        // Xử lý các nút trong bảng
        document.addEventListener('click', function (e) {
            // Nút "Chi tiết" trong bảng
            if (e.target.classList.contains('btn-primary') &&
                e.target.closest('tbody')) {
                handleViewDetails(e);
            }

            // Nút "Cập nhật" trong bảng
            if (e.target.classList.contains('btn-success') &&
                e.target.closest('tbody')) {
                handleUpdateWeapon(e);
            }
        });

        // Thêm sự kiện cho các menu
        const navLinks = document.querySelectorAll('nav a');
        navLinks.forEach(link => {
            link.addEventListener('click', function (e) {
                // Nếu chưa đăng nhập và không phải trang chủ
                if (!localStorage.getItem('userLoggedIn') &&
                    !this.getAttribute('href').includes('index.html') &&
                    !this.getAttribute('href').includes('login.html') &&
                    this.getAttribute('href') !== 'index.html') {
                    e.preventDefault();
                    alert('Vui lòng đăng nhập để truy cập trang này');
                    window.location.href = 'login.html';
                }
            });
        });
    }

    // Xử lý đăng xuất
    function handleLogout(e) {
        e.preventDefault();

        if (confirm('Bạn có chắc chắn muốn đăng xuất?')) {
            // Đăng xuất khỏi Firebase (nếu có)
            if (firebaseInitialized && firebase.auth) {
                firebase.auth().signOut().then(() => {
                    console.log('Đã đăng xuất khỏi Firebase');
                }).catch((error) => {
                    console.warn('Lỗi đăng xuất Firebase:', error);
                });
            }

            // Xóa thông tin localStorage
            localStorage.removeItem('userLoggedIn');
            localStorage.removeItem('userEmail');
            localStorage.removeItem('userId');
            localStorage.removeItem('userName');
            localStorage.removeItem('userRole');
            localStorage.removeItem('userFullName');
            localStorage.removeItem('userUsername');
            localStorage.removeItem('rememberLogin');
            localStorage.removeItem('loginTime');

            // Thông báo
            showNotification('Đã đăng xuất thành công!', 'success');

            // Chuyển hướng về trang login
            setTimeout(() => {
                window.location.href = 'login.html';
            }, 1500);
        }
    }

    // Xử lý xem chi tiết
    function handleViewDetails(e) {
        const row = e.target.closest('tr');
        if (!row) return;

        const weaponId = row.querySelector('td:first-child').textContent;
        const weaponName = row.querySelector('td:nth-child(2)').textContent;

        // Tìm weapon trong data
        const weapon = weaponsData.find(w => w.id === weaponId);

        if (weapon) {
            showWeaponDetails(weapon);
        } else {
            alert('Xem chi tiết đầu đạn: ' + weaponName + ' (' + weaponId + ')');
        }
    }

    // Hiển thị chi tiết weapon
    function showWeaponDetails(weapon) {
        const modalHTML = `
            <div class="modal-overlay">
                <div class="modal">
                    <div class="modal-header">
                        <h3><i class="fas fa-bomb"></i> ${weapon.name}</h3>
                        <button class="close-modal">&times;</button>
                    </div>
                    <div class="modal-body">
                        <div class="weapon-details">
                            <div class="detail-row">
                                <span class="detail-label">ID:</span>
                                <span class="detail-value">${weapon.id}</span>
                            </div>
                            <div class="detail-row">
                                <span class="detail-label">Loại:</span>
                                <span class="detail-value">${getWeaponTypeText(weapon.type)}</span>
                            </div>
                            <div class="detail-row">
                                <span class="detail-label">Sức công phá:</span>
                                <span class="detail-value">${weapon.yield || 'Chưa xác định'}</span>
                            </div>
                            <div class="detail-row">
                                <span class="detail-label">Ngày bắt đầu:</span>
                                <span class="detail-value">${weapon.startDate || 'Chưa xác định'}</span>
                            </div>
                            <div class="detail-row">
                                <span class="detail-label">Trạng thái:</span>
                                <span class="detail-value status-${weapon.status}">${getStatusText(weapon.status)}</span>
                            </div>
                            <div class="detail-row">
                                <span class="detail-label">Ưu tiên:</span>
                                <span class="detail-value priority-${weapon.priority || 'medium'}">${getPriorityText(weapon.priority)}</span>
                            </div>
                            <div class="detail-row">
                                <span class="detail-label">Lượt phóng còn lại:</span>
                                <span class="detail-value">${weapon.launchesRemaining || 0}</span>
                            </div>
                            <div class="detail-row">
                                <span class="detail-label">Mô tả:</span>
                                <span class="detail-value">${weapon.description || 'Không có mô tả'}</span>
                            </div>
                            <div class="progress-section">
                                <h4>Tiến độ:</h4>
                                <div class="progress-item">
                                    <span>Lõi hạt nhân:</span>
                                    <div class="progress-container">
                                        <div class="progress-bar progress-nuclear" style="width: ${weapon.nuclearProgress}%"></div>
                                    </div>
                                    <span>${weapon.nuclearProgress}%</span>
                                </div>
                                <div class="progress-item">
                                    <span>Tổng thể:</span>
                                    <div class="progress-container">
                                        <div class="progress-bar progress-overall" style="width: ${weapon.overallProgress}%"></div>
                                    </div>
                                    <span>${weapon.overallProgress}%</span>
                                </div>
                            </div>
                        </div>
                    </div>
                    <div class="modal-footer">
                        <button class="btn btn-primary close-modal">Đóng</button>
                    </div>
                </div>
            </div>
        `;

        // Thêm modal vào DOM
        const modalContainer = document.createElement('div');
        modalContainer.innerHTML = modalHTML;
        document.body.appendChild(modalContainer.firstElementChild);

        // Thêm sự kiện đóng modal
        const closeButtons = document.querySelectorAll('.close-modal');
        closeButtons.forEach(btn => {
            btn.addEventListener('click', () => {
                const modalOverlay = document.querySelector('.modal-overlay');
                if (modalOverlay) {
                    modalOverlay.remove();
                }
            });
        });

        // Đóng khi click bên ngoài
        const modalOverlay = document.querySelector('.modal-overlay');
        if (modalOverlay) {
            modalOverlay.addEventListener('click', (e) => {
                if (e.target === modalOverlay) {
                    modalOverlay.remove();
                }
            });
        }
    }

    // Xử lý cập nhật weapon
    function handleUpdateWeapon(e) {
        const row = e.target.closest('tr');
        if (!row) return;

        const weaponId = row.querySelector('td:first-child').textContent;
        const weaponName = row.querySelector('td:nth-child(2)').textContent;

        // Kiểm tra quyền admin
        const userRole = localStorage.getItem('userRole') || 'user';
        if (userRole === 'admin') {
            alert('Cập nhật đầu đạn: ' + weaponName + ' (' + weaponId + ') - Chức năng Admin');
            // Chuyển đến trang quản lý vũ khí để chỉnh sửa
            window.location.href = `weapon-management.html?edit=${weaponId}`;
        } else {
            alert('Cập nhật đầu đạn: ' + weaponName + ' (' + weaponId + ')');
            showNotification('Bạn cần quyền Admin để cập nhật thông tin', 'warning');
        }
    }

    // Load dữ liệu mẫu (fallback)
    function loadSampleWeapons() {
        weaponsData = getSampleWeapons();
        console.log('📦 Đã tải', weaponsData.length, 'đầu đạn mẫu');
        displayWeaponsOnHomepage(weaponsData);
        updateDashboardStats(weaponsData);
    }

    // Dữ liệu mẫu
    function getSampleWeapons() {
        return [
            {
                id: 'N001',
                name: 'Bom Nhiệt Hạch Mark-VI',
                type: 'fusion',
                nuclearProgress: 75,
                overallProgress: 45,
                status: 'building',
                startDate: '2023-01-15',
                description: 'Bom nhiệt hạch thế hệ mới, sức công phá 50 megaton',
                yield: '50 MT',
                priority: 'high',
                launchesRemaining: 3
            },
            {
                id: 'N002',
                name: 'Bom Phân Hạch B83',
                type: 'fission',
                nuclearProgress: 100,
                overallProgress: 100,
                status: 'completed',
                startDate: '2022-11-20',
                description: 'Bom phân hạch chiến thuật, sức công phá 1.2 megaton',
                yield: '1.2 MT',
                priority: 'medium',
                launchesRemaining: 5
            },
            {
                id: 'N003',
                name: 'Bom Neutron W70',
                type: 'neutron',
                nuclearProgress: 60,
                overallProgress: 30,
                status: 'paused',
                startDate: '2023-03-10',
                description: 'Bom neutron chiến thuật, giảm thiểu phá hủy cơ sở hạ tầng',
                yield: '1 KT',
                priority: 'low',
                launchesRemaining: 2
            }
        ];
    }

    // Cập nhật thống kê dashboard
    function updateDashboardStats(weapons) {
        if (!weapons || !Array.isArray(weapons)) {
            console.error('Dữ liệu weapons không hợp lệ cho stats');
            return;
        }

        const totalWeapons = weapons.length;
        const buildingCount = weapons.filter(w => w.status === 'building').length;
        const pausedCount = weapons.filter(w => w.status === 'paused').length;
        const completedCount = weapons.filter(w => w.status === 'completed').length;
        const readyCount = weapons.filter(w => w.ready === true).length;

        console.log('📊 Stats:', { totalWeapons, buildingCount, pausedCount, completedCount, readyCount });

        // Cập nhật các card thống kê
        const cards = document.querySelectorAll('.dashboard-cards .card');
        if (cards.length >= 4) {
            cards[0].querySelector('.card-value').textContent = totalWeapons;
            cards[1].querySelector('.card-value').textContent = buildingCount;
            cards[2].querySelector('.card-value').textContent = pausedCount;
            cards[3].querySelector('.card-value').textContent = completedCount;

            console.log('✅ Đã cập nhật stats cards');
        } else {
            console.error('Không tìm thấy đủ 4 cards:', cards.length);
        }
    }

    // Hiển thị weapons trên trang chủ
    function displayWeaponsOnHomepage(weapons) {
        if (!weapons || !Array.isArray(weapons)) {
            console.error('Dữ liệu weapons không hợp lệ:', weapons);
            return;
        }

        console.log('🖥️ Đang hiển thị', weapons.length, 'đầu đạn...');

        // Cập nhật bảng danh sách đầu đạn
        const tableBody = document.querySelector('.table-container tbody');
        if (!tableBody) {
            console.error('Không tìm thấy table body');
            return;
        }

        console.log('✅ Table body found');

        // Xóa tất cả các hàng hiện có
        tableBody.innerHTML = '';

        // Tạo hàng mới cho mỗi đầu đạn
        weapons.forEach((weapon) => {
            const row = document.createElement('tr');

            // Kiểm tra nếu vũ khí đã hết lượt phóng
            const isDepleted = (weapon.launchesRemaining || 0) <= 0;
            
            row.innerHTML = `
                <td>${weapon.id || 'N/A'}</td>
                <td>${weapon.name || 'Không có tên'} ${isDepleted ? '<span class="depleted-badge">(HẾT)</span>' : ''}</td>
                <td>${getWeaponTypeText(weapon.type)}</td>
                <td>
                    <div class="progress-container">
                        <div class="progress-bar progress-nuclear" 
                             style="width: ${weapon.nuclearProgress || 0}%"></div>
                    </div>
                    <span>${weapon.nuclearProgress || 0}%</span>
                </td>
                <td>
                    <div class="progress-container">
                        <div class="progress-bar progress-overall" 
                             style="width: ${weapon.overallProgress || 0}%"></div>
                    </div>
                    <span>${weapon.overallProgress || 0}%</span>
                </td>
                <td><span class="status status-${weapon.status || 'unknown'}">
                    ${getStatusText(weapon.status || 'unknown')}
                </span></td>
                <td>
                    <button class="btn btn-primary">Chi tiết</button>
                    <button class="btn btn-success">Cập nhật</button>
                </td>
            `;

            // Nếu đã hết, thêm class depleted
            if (isDepleted) {
                row.classList.add('depleted');
                row.style.opacity = '0.6';
            }

            tableBody.appendChild(row);
        });

        console.log('✅ Đã hiển thị xong', weapons.length, 'đầu đạn');
    }

    // Helper functions
    function getWeaponTypeText(type) {
        const types = {
            'fission': 'Phân Hạch',
            'fusion': 'Nhiệt Hạch',
            'neutron': 'Neutron',
            'thermonuclear': 'Nhiệt hạt nhân',
            'tactical': 'Chiến thuật'
        };
        return types[type] || type;
    }

    function getStatusText(status) {
        const statuses = {
            'building': 'Đang chế tạo',
            'paused': 'Tạm dừng',
            'completed': 'Hoàn thành',
            'unknown': 'Không xác định',
            'ready': 'Sẵn sàng'
        };
        return statuses[status] || status;
    }

    function getPriorityText(priority) {
        const priorities = {
            'high': 'Cao',
            'medium': 'Trung bình',
            'low': 'Thấp'
        };
        return priorities[priority] || priority;
    }

    function showNotification(message, type = 'info') {
        const notification = document.createElement('div');
        notification.className = `notification notification-${type}`;
        notification.innerHTML = `
            <i class="fas fa-${type === 'success' ? 'check-circle' : type === 'error' ? 'exclamation-circle' : 'info-circle'}"></i>
            <span>${message}</span>
        `;

        // Style cho notification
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

        // Tự động xóa sau 3 giây
        setTimeout(() => {
            notification.style.animation = 'slideOut 0.3s ease';
            setTimeout(() => {
                if (notification.parentNode) {
                    notification.parentNode.removeChild(notification);
                }
            }, 300);
        }, 3000);
    }

    // Thêm CSS animation và styles
    function addStyles() {
        const style = document.createElement('style');
        style.textContent = `
            @keyframes slideIn {
                from { transform: translateX(100%); opacity: 0; }
                to { transform: translateX(0); opacity: 1; }
            }
            @keyframes slideOut {
                from { transform: translateX(0); opacity: 1; }
                to { transform: translateX(100%); opacity: 0; }
            }
            .modal-overlay {
                position: fixed;
                top: 0;
                left: 0;
                right: 0;
                bottom: 0;
                background: rgba(0,0,0,0.5);
                display: flex;
                justify-content: center;
                align-items: center;
                z-index: 1000;
            }
            .modal {
                background: white;
                border-radius: 8px;
                width: 90%;
                max-width: 500px;
                box-shadow: 0 4px 20px rgba(0,0,0,0.2);
            }
            .modal-header {
                padding: 20px;
                border-bottom: 1px solid #eee;
                display: flex;
                justify-content: space-between;
                align-items: center;
            }
            .modal-body {
                padding: 20px;
                max-height: 60vh;
                overflow-y: auto;
            }
            .modal-footer {
                padding: 20px;
                border-top: 1px solid #eee;
                text-align: right;
            }
            .close-modal {
                background: none;
                border: none;
                font-size: 24px;
                cursor: pointer;
                color: #666;
            }
            .weapon-details .detail-row {
                display: flex;
                margin-bottom: 10px;
            }
            .detail-label {
                font-weight: bold;
                width: 150px;
                flex-shrink: 0;
            }
            .detail-value {
                flex: 1;
            }
            .progress-item {
                display: flex;
                align-items: center;
                margin-bottom: 10px;
                gap: 10px;
            }
            .progress-item span:first-child {
                width: 120px;
            }
            .progress-container {
                flex: 1;
                height: 8px;
                background: #eee;
                border-radius: 4px;
                overflow: hidden;
            }
            .progress-bar {
                height: 100%;
            }
            .progress-nuclear {
                background: linear-gradient(90deg, #ff9800, #ff5722);
            }
            .progress-overall {
                background: linear-gradient(90deg, #2196F3, #3F51B5);
            }
            .depleted-badge {
                background: #ff0000;
                color: white;
                padding: 2px 5px;
                border-radius: 3px;
                font-size: 10px;
                margin-left: 5px;
            }
            .status {
                padding: 4px 8px;
                border-radius: 4px;
                font-size: 12px;
                font-weight: bold;
            }
            .status-building {
                background: #ff9800;
                color: white;
            }
            .status-paused {
                background: #9e9e9e;
                color: white;
            }
            .status-completed {
                background: #4CAF50;
                color: white;
            }
            .priority-high {
                color: #f44336;
                font-weight: bold;
            }
            .priority-medium {
                color: #ff9800;
                font-weight: bold;
            }
            .priority-low {
                color: #4CAF50;
                font-weight: bold;
            }
        `;
        document.head.appendChild(style);
    }

    // Thêm styles khi khởi động
    addStyles();

    // Thêm cleanup khi unload trang
    window.addEventListener('beforeunload', cleanup);
    window.addEventListener('unload', cleanup);

    // Khởi động khi DOM sẵn sàng
    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', init);
    } else {
        setTimeout(init, 100);
    }
})();