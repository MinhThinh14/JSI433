// weapon-management.js - Quản lý đầu đạn hạt nhân với Firebase

let weapons = [];
let currentEditingId = null;
let firebaseLoaded = false;

// DOM Elements
const weaponsTableBody = document.getElementById('weapons-table-body');
const weaponModal = document.getElementById('weapon-modal');
const weaponForm = document.getElementById('weapon-form');
const addWeaponBtn = document.getElementById('add-weapon-btn');
const cancelBtn = document.getElementById('cancel-btn');
const closeBtn = document.getElementById('close-modal');
const searchInput = document.getElementById('search-input');
const searchBtn = document.getElementById('search-btn');
const statusFilter = document.getElementById('status-filter');
const typeFilter = document.getElementById('type-filter');

// Stats elements
const totalWeaponsEl = document.getElementById('total-weapons');
const buildingCountEl = document.getElementById('building-count');
const pausedCountEl = document.getElementById('paused-count');
const completedCountEl = document.getElementById('completed-count');

// Hàm khởi tạo
async function init() {
    console.log('Initializing weapon management...');
    
    // Kiểm tra đăng nhập
    if (!checkAuthAndDisplayUser()) {
        return;
    }
    
    // Kiểm tra quyền admin
    checkAdminPermission();
    
    // Chờ Firebase khởi tạo
    await waitForFirebase();
    
    // Tải dữ liệu từ Firebase
    await loadWeaponsFromFirebase();
    
    // Thiết lập event listeners
    setupEventListeners();
    
    // Cập nhật thống kê
    updateStats();
    
    // Thiết lập realtime updates
    setupRealtimeUpdates();
}

// Chờ Firebase khởi tạo
function waitForFirebase() {
    return new Promise((resolve, reject) => {
        let attempts = 0;
        const maxAttempts = 50;
        
        const checkInterval = setInterval(() => {
            attempts++;
            
            if (typeof firebase !== 'undefined' && 
                typeof firebaseWeapons !== 'undefined' && 
                firebase.apps.length > 0) {
                clearInterval(checkInterval);
                firebaseLoaded = true;
                console.log('✅ Firebase đã sẵn sàng');
                resolve();
            } else if (attempts >= maxAttempts) {
                clearInterval(checkInterval);
                console.warn('⚠️ Firebase khởi tạo timeout');
                resolve(); // Vẫn resolve để tiếp tục
            }
        }, 200);
    });
}

// Tải dữ liệu từ Firebase
async function loadWeaponsFromFirebase() {
    try {
        if (!firebaseLoaded) {
            throw new Error('Firebase chưa sẵn sàng');
        }
        
        console.log('📥 Loading weapons from Firebase...');
        weapons = await firebaseWeapons.getWeaponsFromFirebase();
        
        if (weapons.length === 0) {
            console.log('📦 Không có dữ liệu, khởi tạo mẫu...');
            await firebaseWeapons.initializeSampleWeapons();
            weapons = await firebaseWeapons.getWeaponsFromFirebase();
        }
        
        console.log(`✅ Loaded ${weapons.length} weapons from Firebase`);
        renderWeapons(weapons);
        
    } catch (error) {
        console.error('❌ Lỗi khi tải dữ liệu từ Firebase:', error);
        // Fallback: tải từ localStorage
        loadFromLocalStorage();
    }
}

// Fallback: tải từ localStorage
function loadFromLocalStorage() {
    try {
        const storedWeapons = localStorage.getItem('nuclearWeapons');
        if (storedWeapons) {
            weapons = JSON.parse(storedWeapons);
            console.log(`📂 Loaded ${weapons.length} weapons from localStorage`);
            renderWeapons(weapons);
        } else {
            // Dữ liệu mẫu
            weapons = getSampleData();
            renderWeapons(weapons);
        }
    } catch (error) {
        console.error('❌ Lỗi khi tải từ localStorage:', error);
        weapons = getSampleData();
        renderWeapons(weapons);
    }
}

// Thiết lập realtime updates
function setupRealtimeUpdates() {
    if (!firebaseLoaded || !firebaseWeapons.subscribeToWeaponsUpdates) {
        console.warn('Không thể thiết lập realtime updates');
        return;
    }

    try {
        firebaseWeapons.subscribeToWeaponsUpdates((updatedWeapons) => {
            console.log('🔄 Realtime update received:', updatedWeapons.length, 'weapons');
            weapons = updatedWeapons;
            renderWeapons(weapons);
            updateStats();
        });
    } catch (error) {
        console.error('❌ Lỗi khi thiết lập realtime updates:', error);
    }
}

// Lưu đầu đạn lên Firebase
async function saveWeaponToFirebase(weaponData) {
    try {
        if (!firebaseLoaded) {
            throw new Error('Firebase chưa sẵn sàng');
        }
        
        // Thêm thông tin người tạo/cập nhật
        const userEmail = localStorage.getItem('userEmail') || 'unknown';
        const userFullName = localStorage.getItem('userFullName') || userEmail;
        const now = new Date().toISOString();
        
        const weaponToSave = {
            ...weaponData,
            updatedAt: now,
            updatedBy: userEmail,
            lastUpdated: now
        };
        
        // Nếu là thêm mới, thêm thông tin created
        const existingWeapon = weapons.find(w => w.id === weaponData.id);
        if (!existingWeapon) {
            weaponToSave.createdAt = now;
            weaponToSave.createdBy = userEmail;
            
            // Mặc định số lượt phóng
            if (!weaponToSave.launchesRemaining) {
                weaponToSave.launchesRemaining = weaponToSave.status === 'completed' ? 5 : 0;
            }
        }
        
        // Đảm bảo có ready
        if (weaponToSave.ready === undefined) {
            weaponToSave.ready = weaponToSave.status === 'completed';
        }
        
        await firebaseWeapons.saveWeaponToFirebase(weaponToSave);
        return true;
        
    } catch (error) {
        console.error('❌ Lỗi khi lưu lên Firebase:', error);
        // Fallback: lưu vào localStorage
        return saveToLocalStorage(weaponData);
    }
}

// Fallback: lưu vào localStorage
function saveToLocalStorage(weaponData) {
    try {
        const existingIndex = weapons.findIndex(w => w.id === weaponData.id);
        
        if (existingIndex !== -1) {
            weapons[existingIndex] = weaponData;
        } else {
            weapons.push(weaponData);
        }
        
        localStorage.setItem('nuclearWeapons', JSON.stringify(weapons));
        return true;
    } catch (error) {
        console.error('❌ Lỗi khi lưu vào localStorage:', error);
        return false;
    }
}

// Xóa đầu đạn từ Firebase
async function deleteWeaponFromFirebase(weaponId) {
    try {
        if (!firebaseLoaded) {
            throw new Error('Firebase chưa sẵn sàng');
        }
        
        await firebaseWeapons.deleteWeaponFromFirebase(weaponId);
        return true;
        
    } catch (error) {
        console.error('❌ Lỗi khi xóa từ Firebase:', error);
        // Fallback: xóa từ localStorage
        return deleteFromLocalStorage(weaponId);
    }
}

// Fallback: xóa từ localStorage
function deleteFromLocalStorage(weaponId) {
    try {
        weapons = weapons.filter(w => w.id !== weaponId);
        localStorage.setItem('nuclearWeapons', JSON.stringify(weapons));
        return true;
    } catch (error) {
        console.error('❌ Lỗi khi xóa từ localStorage:', error);
        return false;
    }
}

// Thiết lập event listeners
function setupEventListeners() {
    console.log('Setting up event listeners...');

    // Nút thêm đầu đạn
    addWeaponBtn.addEventListener('click', function (e) {
        console.log('Add weapon button clicked');
        openAddModal();
    });

    // Nút đóng modal
    cancelBtn.addEventListener('click', closeModal);
    closeBtn.addEventListener('click', closeModal);

    // Form submit
    weaponForm.addEventListener('submit', function (e) {
        e.preventDefault();
        saveWeapon(e);
    });

    // Tìm kiếm và lọc
    searchBtn.addEventListener('click', filterWeapons);
    searchInput.addEventListener('input', filterWeapons);
    statusFilter.addEventListener('change', filterWeapons);
    typeFilter.addEventListener('change', filterWeapons);

    // Đóng modal khi click bên ngoài
    window.addEventListener('click', function (e) {
        if (e.target === weaponModal) {
            closeModal();
        }
    });

    // Logout
    document.getElementById('logout-btn').addEventListener('click', handleLogout);

    console.log('✅ Event listeners setup completed');
}

// Kiểm tra quyền admin
function checkAdminPermission() {
    const userRole = localStorage.getItem('userRole') || 'user';
    console.log('User role:', userRole);
    if (userRole !== 'admin') {
        addWeaponBtn.style.display = 'none';
        addWeaponBtn.disabled = true;
        addWeaponBtn.title = 'Chỉ Admin mới có quyền thêm vũ khí';
        
        // Ẩn các nút xóa trong bảng
        const deleteButtons = document.querySelectorAll('.btn-delete');
        deleteButtons.forEach(btn => {
            btn.style.display = 'none';
            btn.disabled = true;
        });
        
        console.log('⚠️ User không có quyền admin, đã ẩn các tính năng quản trị');
    }
}

// Xử lý đăng xuất
function handleLogout() {
    if (confirm('Bạn có chắc chắn muốn đăng xuất?')) {
        // Đăng xuất Firebase
        if (firebaseLoaded && firebase.auth) {
            firebase.auth().signOut().catch(error => {
                console.warn('Lỗi đăng xuất Firebase:', error);
            });
        }
        
        // Xóa thông tin localStorage
        localStorage.removeItem('userLoggedIn');
        localStorage.removeItem('userEmail');
        localStorage.removeItem('userRole');
        localStorage.removeItem('userFullName');
        localStorage.removeItem('userUsername');
        
        // Chuyển hướng
        window.location.replace('login.html');
    }
}

// Mở modal thêm mới
function openAddModal() {
    console.log('Opening add modal...');
    currentEditingId = null;
    document.getElementById('modal-title').textContent = 'Thêm Đầu Đạn Mới';
    weaponForm.reset();
    
    // Tạo ID mới
    const newId = generateWeaponId();
    document.getElementById('weapon-id').value = newId;
    
    // Set ngày mặc định là hôm nay
    const today = new Date().toISOString().split('T')[0];
    document.getElementById('start-date').value = today;
    
    // Set mặc định cho launchesRemaining
    document.getElementById('launches-remaining').value = 5;
    
    // Set mặc định priority
    document.getElementById('weapon-priority').value = 'medium';
    
    // Set mặc định status
    document.getElementById('weapon-status').value = 'building';
    
    weaponModal.style.display = 'flex';
    console.log('✅ Modal should be visible now');
}

// Mở modal chỉnh sửa
function editWeapon(id) {
    console.log('Editing weapon:', id);
    const weapon = weapons.find(w => w.id === id);
    if (!weapon) {
        console.error('Weapon not found:', id);
        return;
    }

    currentEditingId = id;
    document.getElementById('modal-title').textContent = 'Chỉnh Sửa Đầu Đạn';

    // Điền dữ liệu vào form
    document.getElementById('weapon-id').value = weapon.id;
    document.getElementById('weapon-name').value = weapon.name;
    document.getElementById('weapon-type').value = weapon.type;
    document.getElementById('nuclear-progress').value = weapon.nuclearProgress;
    document.getElementById('overall-progress').value = weapon.overallProgress;
    document.getElementById('weapon-status').value = weapon.status;
    document.getElementById('start-date').value = weapon.startDate;
    document.getElementById('weapon-description').value = weapon.description || '';
    document.getElementById('weapon-yield').value = weapon.yield || '';
    document.getElementById('weapon-priority').value = weapon.priority || 'medium';
    document.getElementById('launches-remaining').value = weapon.launchesRemaining || 0;
    
    // Tính toán ready dựa trên status
    const readyCheckbox = document.getElementById('weapon-ready');
    if (readyCheckbox) {
        readyCheckbox.checked = weapon.ready || weapon.status === 'completed';
    }

    weaponModal.style.display = 'flex';
}

// Đóng modal
function closeModal() {
    console.log('Closing modal...');
    weaponModal.style.display = 'none';
    weaponForm.reset();
    currentEditingId = null;
}

// Lưu đầu đạn
async function saveWeapon(e) {
    console.log('=== DEBUG: SAVE WEAPON START ===');

    // Lấy dữ liệu từ form
    const weaponId = document.getElementById('weapon-id').value.trim();
    const weaponName = document.getElementById('weapon-name').value.trim();
    const weaponType = document.getElementById('weapon-type').value;
    const nuclearProgress = parseInt(document.getElementById('nuclear-progress').value) || 0;
    const overallProgress = parseInt(document.getElementById('overall-progress').value) || 0;
    const weaponStatus = document.getElementById('weapon-status').value;
    const startDate = document.getElementById('start-date').value;
    const description = document.getElementById('weapon-description').value.trim();
    const yieldValue = document.getElementById('weapon-yield').value.trim();
    const priority = document.getElementById('weapon-priority').value;
    const launchesRemaining = parseInt(document.getElementById('launches-remaining').value) || 0;
    const readyCheckbox = document.getElementById('weapon-ready');
    const ready = readyCheckbox ? readyCheckbox.checked : (weaponStatus === 'completed');

    // Validation
    if (!weaponId) {
        alert('Vui lòng nhập ID đầu đạn');
        return;
    }
    
    if (!weaponName) {
        alert('Vui lòng nhập tên đầu đạn');
        document.getElementById('weapon-name').focus();
        return;
    }
    
    if (!weaponType) {
        alert('Vui lòng chọn loại đầu đạn');
        return;
    }
    
    if (nuclearProgress < 0 || nuclearProgress > 100) {
        alert('Tiến độ lõi hạt nhân phải từ 0-100%');
        return;
    }
    
    if (overallProgress < 0 || overallProgress > 100) {
        alert('Tiến độ tổng thể phải từ 0-100%');
        return;
    }
    
    if (!weaponStatus) {
        alert('Vui lòng chọn trạng thái');
        return;
    }
    
    if (!startDate) {
        alert('Vui lòng chọn ngày bắt đầu');
        return;
    }
    
    if (launchesRemaining < 0) {
        alert('Số lượt phóng còn lại không được âm');
        return;
    }

    const weaponData = {
        id: weaponId,
        name: weaponName,
        type: weaponType,
        nuclearProgress: nuclearProgress,
        overallProgress: overallProgress,
        status: weaponStatus,
        startDate: startDate,
        description: description,
        yield: yieldValue,
        priority: priority,
        launchesRemaining: launchesRemaining,
        ready: ready
    };

    console.log('Weapon data to save:', weaponData);

    // Lưu lên Firebase
    const success = await saveWeaponToFirebase(weaponData);
    
    if (success) {
        // Cập nhật local data
        const existingIndex = weapons.findIndex(w => w.id === weaponId);
        if (existingIndex !== -1) {
            weapons[existingIndex] = weaponData;
        } else {
            weapons.push(weaponData);
        }
        
        renderWeapons(weapons);
        updateStats();
        closeModal();
        alert(existingIndex !== -1 ? '✅ Cập nhật thành công!' : '✅ Thêm đầu đạn thành công!');
    } else {
        alert('❌ Có lỗi xảy ra khi lưu dữ liệu!');
    }
}

// Xóa đầu đạn
async function deleteWeapon(id) {
    if (!confirm('Bạn có chắc chắn muốn xóa đầu đạn này?')) {
        return;
    }
    
    const success = await deleteWeaponFromFirebase(id);
    
    if (success) {
        weapons = weapons.filter(w => w.id !== id);
        renderWeapons(weapons);
        updateStats();
        alert('✅ Xóa đầu đạn thành công!');
    } else {
        alert('❌ Có lỗi xảy ra khi xóa dữ liệu!');
    }
}

// Hiển thị danh sách đầu đạn
function renderWeapons(weaponsToRender) {
    console.log('Rendering weapons:', weaponsToRender);
    weaponsTableBody.innerHTML = '';

    if (!weaponsToRender || weaponsToRender.length === 0) {
        weaponsTableBody.innerHTML = `
            <tr>
                <td colspan="9" style="text-align: center; padding: 2rem;">
                    <i class="fas fa-search" style="font-size: 2rem; margin-bottom: 1rem; display: block; color: #666;"></i>
                    Không tìm thấy đầu đạn nào
                </td>
            </tr>
        `;
        return;
    }

    weaponsToRender.forEach(weapon => {
        const row = document.createElement('tr');

        const formattedDate = new Date(weapon.startDate).toLocaleDateString('vi-VN');

        const typeText = {
            'fission': 'Phân Hạch',
            'fusion': 'Nhiệt Hạch',
            'neutron': 'Neutron',
            'thermonuclear': 'Nhiệt hạt nhân',
            'tactical': 'Chiến thuật'
        }[weapon.type] || weapon.type;

        const statusClass = {
            'building': 'status-building',
            'paused': 'status-paused',
            'completed': 'status-completed',
            'ready': 'status-completed'
        }[weapon.status] || '';

        const statusText = {
            'building': 'Đang chế tạo',
            'paused': 'Tạm dừng',
            'completed': 'Hoàn thành',
            'ready': 'Sẵn sàng'
        }[weapon.status] || weapon.status;

        // Kiểm tra nếu vũ khí đã hết lượt phóng
        const isDepleted = (weapon.launchesRemaining || 0) <= 0;
        
        row.innerHTML = `
            <td>${weapon.id}</td>
            <td>${weapon.name} ${isDepleted ? '<span class="depleted-badge">(HẾT)</span>' : ''}</td>
            <td>${typeText}</td>
            <td>
                <div class="progress-container">
                    <div class="progress-bar progress-nuclear" style="width: ${weapon.nuclearProgress}%"></div>
                </div>
                <span>${weapon.nuclearProgress}%</span>
            </td>
            <td>
                <div class="progress-container">
                    <div class="progress-bar progress-overall" style="width: ${weapon.overallProgress}%"></div>
                </div>
                <span>${weapon.overallProgress}%</span>
            </td>
            <td><span class="status ${statusClass}">${statusText}</span></td>
            <td>${weapon.launchesRemaining || 0}</td>
            <td>${formattedDate}</td>
            <td>
                <div class="action-buttons">
                    <button class="btn btn-primary btn-small btn-edit" data-id="${weapon.id}">
                        <i class="fas fa-edit"></i> Sửa
                    </button>
                    <button class="btn btn-danger btn-small btn-delete" data-id="${weapon.id}">
                        <i class="fas fa-trash"></i> Xóa
                    </button>
                </div>
            </td>
        `;

        // Nếu đã hết, thêm style
        if (isDepleted) {
            row.classList.add('depleted');
            row.style.opacity = '0.6';
        }

        weaponsTableBody.appendChild(row);
    });

    // Thêm event listeners cho các nút SỬA và XÓA
    document.querySelectorAll('.btn-edit').forEach(btn => {
        btn.addEventListener('click', function (e) {
            const weaponId = this.getAttribute('data-id');
            editWeapon(weaponId);
        });
    });

    document.querySelectorAll('.btn-delete').forEach(btn => {
        btn.addEventListener('click', function (e) {
            const weaponId = this.getAttribute('data-id');
            deleteWeapon(weaponId);
        });
    });
}

// Tạo ID mới
function generateWeaponId() {
    if (weapons.length === 0) return 'N001';

    // Tìm số lớn nhất trong danh sách
    let maxNum = 0;
    weapons.forEach(w => {
        const match = w.id.match(/N(\d+)/);
        if (match) {
            const num = parseInt(match[1]);
            if (num > maxNum) maxNum = num;
        }
    });

    return 'N' + String(maxNum + 1).padStart(3, '0');
}

// Lọc và tìm kiếm đầu đạn
function filterWeapons() {
    const searchTerm = searchInput.value.toLowerCase();
    const statusFilterValue = statusFilter.value;
    const typeFilterValue = typeFilter.value;

    const filteredWeapons = weapons.filter(weapon => {
        const matchesSearch = weapon.name.toLowerCase().includes(searchTerm) ||
            weapon.id.toLowerCase().includes(searchTerm) ||
            (weapon.description && weapon.description.toLowerCase().includes(searchTerm));
        const matchesStatus = !statusFilterValue || weapon.status === statusFilterValue;
        const matchesType = !typeFilterValue || weapon.type === typeFilterValue;

        return matchesSearch && matchesStatus && matchesType;
    });

    renderWeapons(filteredWeapons);
}

// Cập nhật thống kê
function updateStats() {
    totalWeaponsEl.textContent = weapons.length;
    buildingCountEl.textContent = weapons.filter(w => w.status === 'building').length;
    pausedCountEl.textContent = weapons.filter(w => w.status === 'paused').length;
    completedCountEl.textContent = weapons.filter(w => w.status === 'completed').length;
}

// Kiểm tra đăng nhập và hiển thị user
function checkAuthAndDisplayUser() {
    const userLoggedIn = localStorage.getItem('userLoggedIn');
    const userEmail = localStorage.getItem('userEmail');

    if (!userLoggedIn || !userEmail) {
        alert('Bạn cần đăng nhập để truy cập trang này!');
        window.location.href = 'login.html';
        return false;
    }

    // Cập nhật thông tin người dùng
    updateUserDisplay();
    return true;
}

function updateUserDisplay() {
    const userInfoElement = document.querySelector('.user-info span');
    if (!userInfoElement) return;

    // Lấy thông tin từ localStorage
    const userFullName = localStorage.getItem('userFullName');
    const userName = localStorage.getItem('userName');
    const userUsername = localStorage.getItem('userUsername');
    const userEmail = localStorage.getItem('userEmail');
    const userRole = localStorage.getItem('userRole') || 'user';

    let displayName = 'Admin';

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
    const userIconElement = document.querySelector('.user-info i');
    if (userIconElement) {
        if (userRole === 'admin') {
            userIconElement.className = 'fas fa-user-shield';
            userIconElement.title = 'Quản trị viên';
        } else {
            userIconElement.className = 'fas fa-user';
            userIconElement.title = 'Người dùng';
        }
    }

    // Thêm tooltip
    userInfoElement.title = `Email: ${userEmail} | Vai trò: ${userRole === 'admin' ? 'Quản trị viên' : 'Người dùng'}`;
}

// Dữ liệu mẫu
function getSampleData() {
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
            ready: false,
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
            ready: true,
            launchesRemaining: 5
        }
    ];
}

// Thêm CSS styles
function addStyles() {
    const style = document.createElement('style');
    style.textContent = `
        .depleted-badge {
            background: #ff0000;
            color: white;
            padding: 2px 6px;
            border-radius: 3px;
            font-size: 10px;
            margin-left: 5px;
            font-weight: bold;
        }
        
        .depleted {
            opacity: 0.7 !important;
        }
        
        .depleted td {
            color: #999 !important;
        }
        
        .status {
            padding: 4px 8px;
            border-radius: 4px;
            font-size: 12px;
            font-weight: bold;
            display: inline-block;
            min-width: 80px;
            text-align: center;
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
        
        .progress-container {
            width: 100px;
            height: 8px;
            background: #eee;
            border-radius: 4px;
            overflow: hidden;
            display: inline-block;
            vertical-align: middle;
            margin-right: 8px;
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
        
        .action-buttons {
            display: flex;
            gap: 5px;
        }
        
        .btn-small {
            padding: 4px 8px;
            font-size: 12px;
        }
        
        .modal {
            display: none;
            position: fixed;
            z-index: 1000;
            left: 0;
            top: 0;
            width: 100%;
            height: 100%;
            background-color: rgba(0,0,0,0.5);
            justify-content: center;
            align-items: center;
        }
        
        .modal-content {
            background: white;
            padding: 20px;
            border-radius: 8px;
            width: 90%;
            max-width: 500px;
            max-height: 80vh;
            overflow-y: auto;
        }
        
        .form-group {
            margin-bottom: 15px;
        }
        
        .form-group label {
            display: block;
            margin-bottom: 5px;
            font-weight: bold;
        }
        
        .form-group input,
        .form-group select,
        .form-group textarea {
            width: 100%;
            padding: 8px;
            border: 1px solid #ddd;
            border-radius: 4px;
            box-sizing: border-box;
        }
        
        .form-row {
            display: flex;
            gap: 15px;
            margin-bottom: 15px;
        }
        
        .form-row .form-group {
            flex: 1;
        }
        
        .modal-actions {
            display: flex;
            justify-content: flex-end;
            gap: 10px;
            margin-top: 20px;
            padding-top: 20px;
            border-top: 1px solid #eee;
        }
    `;
    document.head.appendChild(style);
}

// Thêm styles khi khởi động
addStyles();

// Khởi chạy ứng dụng
if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
} else {
    setTimeout(init, 100);
}