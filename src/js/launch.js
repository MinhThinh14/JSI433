// launch.js - Hệ thống chọn bom và bản đồ phóng
let selectedWeapon = null;
let weaponsData = [];
let launchSequenceActive = false;
let launchCount = 0;
const MAX_LAUNCHES_PER_SESSION = 10;

// Hàm khởi tạo
function initLaunchPage() {
    console.log('Initializing launch page...');
    
    // Kiểm tra đăng nhập
    if (!checkLoginStatus()) {
        return; // Dừng nếu chưa đăng nhập
    }
    
    // Cập nhật thông tin người dùng
    updateUserInfo();
    
    // Khởi tạo launch counter
    initLaunchCounter();
    
    // Thêm styles
    addLaunchStyles();
    
    // Tải dữ liệu vũ khí
    loadWeaponsData().then(() => {
        // Thiết lập sự kiện sau khi tải dữ liệu
        setupEventListeners();
        setupLaunchControls();
    }).catch(error => {
        console.error('Failed to initialize:', error);
        showErrorMessage('Không thể khởi tạo hệ thống. Vui lòng thử lại.');
    });
}

// Tải dữ liệu vũ khí (đa nguồn)
async function loadWeaponsData() {
    console.log('Loading weapons data...');
    
    // Thử các nguồn dữ liệu theo thứ tự ưu tiên
    const dataSources = [
        { name: 'JSON file', loader: loadFromJSON },
        { name: 'LocalStorage', loader: loadFromLocalStorage },
        { name: 'Sample data', loader: loadSampleData }
    ];
    
    for (const source of dataSources) {
        try {
            console.log(`Trying ${source.name}...`);
            const data = await source.loader();
            if (data && data.length > 0) {
                weaponsData = data;
                console.log(`Successfully loaded ${weaponsData.length} weapons from ${source.name}`);
                renderWeaponsList(weaponsData);
                updateWeaponCount(weaponsData.length);
                return;
            }
        } catch (error) {
            console.warn(`Failed to load from ${source.name}:`, error);
        }
    }
    
    // Nếu tất cả đều thất bại
    throw new Error('Không thể tải dữ liệu vũ khí từ bất kỳ nguồn nào');
}

// Tải từ JSON file
async function loadFromJSON() {
    const response = await fetch('src/json/data.json');
    if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
    }
    const data = await response.json();
    return data.weapons || data || [];
}

// Tải từ LocalStorage
async function loadFromLocalStorage() {
    const storedWeapons = localStorage.getItem('nuclearWeapons');
    if (!storedWeapons) {
        throw new Error('No data in LocalStorage');
    }
    return JSON.parse(storedWeapons);
}

// Tải dữ liệu mẫu
async function loadSampleData() {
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
            ready: false,
            launchesRemaining: 2
        },
        {
            id: 'N004',
            name: 'Bom Chiến thuật B61',
            type: 'tactical',
            nuclearProgress: 100,
            overallProgress: 100,
            status: 'completed',
            startDate: '2022-08-10',
            description: 'Bom chiến thuật đa năng, sức công phá 0.3-340 kiloton',
            yield: '340 KT',
            priority: 'medium',
            ready: true,
            launchesRemaining: 4
        },
        {
            id: 'N005',
            name: 'Bom Nhiệt hạt nhân W88',
            type: 'thermonuclear',
            nuclearProgress: 90,
            overallProgress: 85,
            status: 'building',
            startDate: '2023-05-20',
            description: 'Đầu đạn nhiệt hạt nhân cho tên lửa đạn đạo',
            yield: '475 KT',
            priority: 'high',
            ready: false,
            launchesRemaining: 0
        }
    ];
}

// Kiểm tra đăng nhập
function checkLoginStatus() {
    const userLoggedIn = localStorage.getItem('userLoggedIn');
    const userEmail = localStorage.getItem('userEmail');

    if (!userLoggedIn || !userEmail) {
        alert('Bạn cần đăng nhập để truy cập trang này!');
        window.location.href = 'login.html';
        return false;
    }
    return true;
}

// Cập nhật thông tin người dùng
function updateUserInfo() {
    const userInfoElement = document.querySelector('.user-info span');
    const userIconElement = document.querySelector('.user-info i');

    if (!userInfoElement) {
        console.warn('Không tìm thấy phần tử thông tin người dùng');
        return;
    }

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

    // Thêm tooltip
    userInfoElement.title = userEmail || displayName;
    
    // Cập nhật nút đăng xuất nếu có
    const logoutBtn = document.getElementById('logout-btn');
    if (logoutBtn) {
        logoutBtn.title = `Đăng xuất ${displayName}`;
    }
}

// Khởi tạo bộ đếm phóng
function initLaunchCounter() {
    const savedCount = localStorage.getItem('launchCount');
    launchCount = savedCount ? parseInt(savedCount) : 0;
    updateLaunchCounterDisplay();
}

// Cập nhật hiển thị bộ đếm phóng
function updateLaunchCounterDisplay() {
    const counterElement = document.getElementById('launchCounter');
    if (counterElement) {
        counterElement.textContent = `Đã phóng: ${launchCount}/${MAX_LAUNCHES_PER_SESSION}`;
        
        // Cảnh báo khi gần đạt giới hạn
        if (launchCount >= MAX_LAUNCHES_PER_SESSION) {
            counterElement.className = 'launch-counter limit-reached';
            counterElement.title = 'Đã đạt giới hạn phóng tối đa!';
        } else if (launchCount >= MAX_LAUNCHES_PER_SESSION - 2) {
            counterElement.className = 'launch-counter warning';
            counterElement.title = 'Sắp đạt giới hạn phóng!';
        } else {
            counterElement.className = 'launch-counter normal';
            counterElement.title = 'Số lần phóng trong phiên';
        }
    }
}

// Thiết lập sự kiện
function setupEventListeners() {
    console.log('Setting up event listeners...');
    
    // Xử lý đăng xuất
    const logoutBtn = document.getElementById('logout-btn');
    if (logoutBtn) {
        logoutBtn.addEventListener('click', handleLogout);
    }
    
    // Xử lý click bản đồ
    const worldMap = document.querySelector('.world-map');
    if (worldMap) {
        worldMap.addEventListener('click', handleMapClick);
    }
    
    // Xử lý phím tắt
    document.addEventListener('keydown', handleKeyboardShortcuts);
    
    // Xử lý làm mới trang
    const refreshBtn = document.querySelector('.refresh-btn');
    if (refreshBtn) {
        refreshBtn.addEventListener('click', () => {
            console.log('Refreshing weapons data...');
            loadWeaponsData();
        });
    }
    
    // Xử lý click ra ngoài để bỏ chọn
    document.addEventListener('click', (e) => {
        if (!e.target.closest('.weapon-card') && 
            !e.target.closest('#weaponsList') &&
            !e.target.closest('.launch-controls')) {
            deselectWeapon();
        }
    });
}

// Thiết lập điều khiển phóng
function setupLaunchControls() {
    console.log('Setting up launch controls...');
    
    const launchBtn = document.getElementById('launchBtn');
    const abortBtn = document.getElementById('abortBtn');
    const clearTargetsBtn = document.getElementById('clearTargetsBtn');
    
    // Tạo nút nếu chưa có
    if (!launchBtn) {
        createLaunchControls();
    } else {
        launchBtn.addEventListener('click', handleLaunch);
        launchBtn.disabled = true;
    }
    
    if (abortBtn) {
        abortBtn.addEventListener('click', handleAbortLaunch);
        abortBtn.disabled = true;
    }
    
    if (clearTargetsBtn) {
        clearTargetsBtn.addEventListener('click', clearAllTargets);
    }
}

// Tạo điều khiển phóng nếu chưa có
function createLaunchControls() {
    console.log('Creating launch controls...');
    
    const controlsHTML = `
        <div class="launch-controls">
            <button id="launchBtn" class="btn launch-ready" disabled>PHÓNG NGAY</button>
            <button id="abortBtn" class="btn abort-btn" style="display: none;">HỦY PHÓNG</button>
            <button id="clearTargetsBtn" class="btn">XÓA MỤC TIÊU</button>
        </div>
        <div id="launchCounter" class="launch-counter normal">Đã phóng: ${launchCount}/${MAX_LAUNCHES_PER_SESSION}</div>
        <div id="launchLogContainer" class="launch-log-container"></div>
    `;
    
    // Tìm nơi để chèn controls
    const insertionPoint = document.querySelector('.map-container') || 
                          document.querySelector('.world-map') || 
                          document.querySelector('.container');
    
    if (insertionPoint) {
        insertionPoint.insertAdjacentHTML('afterend', controlsHTML);
        
        // Gắn sự kiện
        document.getElementById('launchBtn').addEventListener('click', handleLaunch);
        document.getElementById('abortBtn').addEventListener('click', handleAbortLaunch);
        document.getElementById('clearTargetsBtn').addEventListener('click', clearAllTargets);
    } else {
        console.warn('Không tìm thấy vị trí để chèn launch controls');
    }
}

// Xử lý phím tắt
function handleKeyboardShortcuts(e) {
    // ESC để hủy chọn/hủy phóng
    if (e.key === 'Escape') {
        if (launchSequenceActive) {
            handleAbortLaunch();
        } else {
            deselectWeapon();
        }
    }
    
    // Space để chọn/bắn
    if (e.key === ' ' && selectedWeapon && !launchSequenceActive) {
        e.preventDefault();
        handleLaunch();
    }
    
    // Ctrl+L để phóng
    if (e.ctrlKey && e.key === 'l') {
        e.preventDefault();
        handleLaunch();
    }
    
    // F5 để refresh data
    if (e.key === 'F5') {
        e.preventDefault();
        loadWeaponsData();
    }
}

// Xử lý click bản đồ
function handleMapClick(e) {
    if (!selectedWeapon) {
        alert('VUI LÒNG CHỌN MỘT ĐẦU ĐẠN TRƯỚC KHI CHỌN MỤC TIÊU!');
        return;
    }
    
    // Kiểm tra nếu đang trong quá trình phóng
    if (launchSequenceActive) {
        alert('ĐANG TRONG QUÁ TRÌNH PHÓNG! Vui lòng chờ hoặc hủy.');
        return;
    }

    // Kiểm tra giới hạn phóng
    if (launchCount >= MAX_LAUNCHES_PER_SESSION) {
        alert(`ĐÃ ĐẠT GIỚI HẠN PHÓNG TỐI ĐA (${MAX_LAUNCHES_PER_SESSION}) TRONG PHIÊN NÀY!`);
        return;
    }

    // Kiểm tra xem có phải click vào marker không
    if (e.target.classList.contains('target-marker') || 
        e.target.closest('.target-marker')) {
        return;
    }

    const rect = e.currentTarget.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;

    // Tạo marker mục tiêu
    const marker = createTargetMarker(x, y, selectedWeapon);
    
    if (marker) {
        // Bắt đầu quá trình phóng
        startLaunchSequence(selectedWeapon, marker, x, y);
    }
}

// Tạo marker mục tiêu
function createTargetMarker(x, y, weapon) {
    // Kiểm tra số lượng marker hiện có
    const existingMarkers = document.querySelectorAll('.target-marker');
    if (existingMarkers.length >= 5) {
        alert('Đã đạt giới hạn mục tiêu tối đa (5). Vui lòng xóa một số marker trước khi thêm mới.');
        return null;
    }

    const marker = document.createElement('div');
    marker.className = 'target-marker';
    marker.style.left = `${x}px`;
    marker.style.top = `${y}px`;
    marker.setAttribute('data-weapon-id', weapon.id);
    marker.setAttribute('data-target-id', `target_${Date.now()}`);
    marker.setAttribute('title', `Mục tiêu cho ${weapon.name}. Nhấp để xóa.`);
    
    marker.innerHTML = `
        <div class="target-icon">🎯</div>
        <div class="target-info">
            <div class="target-name">${weapon.name}</div>
            <div class="target-yield">${weapon.yield || 'N/A'}</div>
            <div class="target-status" id="status_${weapon.id}">Đang nhắm...</div>
        </div>
        <div class="target-coords">(${Math.round(x)}, ${Math.round(y)})</div>
        <div class="target-countdown" id="countdown_${weapon.id}"></div>
    `;

    marker.addEventListener('click', function(e) {
        e.stopPropagation();
        if (confirm('Xóa mục tiêu này?')) {
            this.remove();
            console.log(`Removed target for ${weapon.name}`);
        }
    });

    const mapContainer = document.querySelector('.map-container');
    if (mapContainer) {
        mapContainer.appendChild(marker);
        
        // Thêm hiệu ứng xuất hiện
        setTimeout(() => {
            marker.classList.add('visible');
        }, 10);
        
        return marker;
    }
    
    return null;
}

// Render weapons list
function renderWeaponsList(weapons) {
    const weaponsList = document.getElementById('weaponsList');
    
    if (!weaponsList) {
        console.error('Không tìm thấy phần tử weaponsList');
        showErrorMessage('Không tìm thấy container vũ khí');
        return;
    }

    if (!weapons || weapons.length === 0) {
        weaponsList.innerHTML = `
        <div class="error-message">
            <i class="fas fa-exclamation-triangle"></i>
            <p>Không có dữ liệu vũ khí</p>
            <button class="retry-btn" onclick="loadWeaponsData()">
                <i class="fas fa-redo"></i> Thử lại
            </button>
        </div>
        `;
        return;
    }

    weaponsList.innerHTML = '';

    weapons.forEach(weapon => {
        const weaponCard = createWeaponCard(weapon);
        weaponsList.appendChild(weaponCard);
    });
    
    console.log(`Rendered ${weapons.length} weapon cards`);
}

// Tạo thẻ vũ khí
function createWeaponCard(weapon) {
    const weaponCard = document.createElement('div');
    weaponCard.className = 'weapon-card';
    weaponCard.setAttribute('data-id', weapon.id);
    weaponCard.setAttribute('data-ready', weapon.ready || false);
    weaponCard.setAttribute('tabindex', '0');
    
    const typeIcon = getWeaponIcon(weapon.type);
    const typeText = getWeaponTypeText(weapon.type);
    const statusClass = `status-${weapon.status}`;
    const statusText = getStatusText(weapon.status);
    const priorityClass = `priority-${weapon.priority || 'medium'}`;
    const launchesRemaining = weapon.launchesRemaining || 0;
    
    // Kiểm tra nếu vũ khí đã hết
    const isDepleted = launchesRemaining <= 0;
    if (isDepleted) {
        weaponCard.classList.add('depleted');
    }

    weaponCard.innerHTML = `
        <div class="weapon-header">
            <div class="weapon-title">
                <div class="weapon-icon" aria-label="${typeText}">${typeIcon}</div>
                <div class="weapon-info">
                    <div class="weapon-name">${weapon.name} ${isDepleted ? '<span class="depleted-badge">(HẾT)</span>' : ''}</div>
                    <div class="weapon-id">${weapon.id}</div>
                </div>
            </div>
            <div class="weapon-yield ${priorityClass}">${weapon.yield || 'N/A'}</div>
        </div>
        
        <div class="weapon-specs" title="${weapon.description || 'Không có mô tả'}">
            ${typeText} • ${weapon.description ? 
                (weapon.description.length > 50 ? 
                    weapon.description.substring(0, 50) + '...' : 
                    weapon.description) : 
                'Không có mô tả'}
        </div>

        <div class="progress-section">
            <div class="progress-label">
                <span>Lõi hạt nhân</span>
                <span>${weapon.nuclearProgress}%</span>
            </div>
            <div class="progress-container">
                <div class="progress-bar progress-nuclear" 
                     style="width: ${weapon.nuclearProgress}%"
                     role="progressbar" 
                     aria-valuenow="${weapon.nuclearProgress}" 
                     aria-valuemin="0" 
                     aria-valuemax="100">
                </div>
            </div>
        </div>

        <div class="progress-section">
            <div class="progress-label">
                <span>Tiến độ tổng thể</span>
                <span>${weapon.overallProgress}%</span>
            </div>
            <div class="progress-container">
                <div class="progress-bar progress-overall" 
                     style="width: ${weapon.overallProgress}%"
                     role="progressbar" 
                     aria-valuenow="${weapon.overallProgress}" 
                     aria-valuemin="0" 
                     aria-valuemax="100">
                </div>
            </div>
        </div>

        <div class="weapon-footer">
            <div class="status-badge ${statusClass}" title="${statusText}">
                ${statusText}
            </div>
            <div class="weapon-meta">
                <span class="launches-remaining" title="Số lần phóng còn lại">${launchesRemaining} lượt</span>
                <span class="weapon-type">${typeText}</span>
            </div>
        </div>
    `;

    // Thêm sự kiện
    weaponCard.addEventListener('click', () => selectWeapon(weapon));
    weaponCard.addEventListener('keypress', (e) => {
        if (e.key === 'Enter' || e.key === ' ') {
            selectWeapon(weapon);
        }
    });

    return weaponCard;
}

// Select weapon
function selectWeapon(weapon) {
    if (!weapon) return;
    
    // Kiểm tra nếu vũ khí đã hết
    if (weapon.launchesRemaining === 0) {
        alert(`VŨ KHÍ ${weapon.name} ĐÃ HẾT! Không thể phóng.`);
        return;
    }
    
    // Kiểm tra nếu đang trong quá trình phóng
    if (launchSequenceActive) {
        alert('ĐANG TRONG QUÁ TRÌNH PHÓNG! Vui lòng chờ hoặc hủy.');
        return;
    }

    // Deselect all weapons
    document.querySelectorAll('.weapon-card').forEach(card => {
        card.classList.remove('active');
    });

    // Select current weapon
    const selectedCard = document.querySelector(`[data-id="${weapon.id}"]`);
    if (selectedCard) {
        selectedCard.classList.add('active');
        selectedCard.focus();
    }

    selectedWeapon = weapon;
    
    console.log(`Selected weapon: ${weapon.name} (${weapon.id})`);

    // Update selection info
    updateSelectionInfo(weapon);
    
    // Enable nút phóng
    updateLaunchControls(false);
    
    // Hiển thị thông báo
    showSelectionNotification(weapon);
}

// Bỏ chọn vũ khí
function deselectWeapon() {
    document.querySelectorAll('.weapon-card').forEach(card => {
        card.classList.remove('active');
    });
    
    selectedWeapon = null;
    
    const selectionInfo = document.getElementById('selectionInfo');
    if (selectionInfo) {
        selectionInfo.innerHTML = '<i class="fas fa-exclamation-circle"></i> CHƯA CHỌN VŨ KHÍ';
        selectionInfo.className = 'selection-info';
    }
    
    // Disable nút phóng
    updateLaunchControls(false);
    
    console.log('Deselected weapon');
}

// Cập nhật thông tin chọn
function updateSelectionInfo(weapon) {
    const selectionInfo = document.getElementById('selectionInfo');
    if (selectionInfo) {
        selectionInfo.innerHTML = `
            <i class="fas fa-check-circle"></i> 
            <strong>ĐÃ CHỌN:</strong> ${weapon.name} 
            <span class="weapon-details">(${weapon.yield || 'N/A'} | ${weapon.id})</span>
        `;
        selectionInfo.className = 'selection-info active';
    }
}

// Bắt đầu quá trình phóng
function startLaunchSequence(weapon, marker, x, y) {
    if (launchSequenceActive) {
        alert('Đang có quá trình phóng khác đang diễn ra!');
        return;
    }
    
    if (!weapon.ready && weapon.status !== 'completed') {
        alert(`KHÔNG THỂ PHÓNG: ${weapon.name} chưa sẵn sàng!`);
        if (marker) marker.remove();
        return;
    }
    
    // Kiểm tra quyền phóng
    const userRole = localStorage.getItem('userRole') || 'user';
    if (userRole !== 'admin' && weapon.priority === 'high') {
        alert('CHỈ ADMIN CÓ THỂ PHÓNG VŨ KHÍ CẤP CAO!');
        if (marker) marker.remove();
        return;
    }
    
    launchSequenceActive = true;
    
    // Cập nhật UI
    updateLaunchControls(true);
    showLaunchNotification(`BẮT ĐẦU QUÁ TRÌNH PHÓNG: ${weapon.name}`, 'warning');
    
    // Bắt đầu đếm ngược
    startCountdown(weapon, marker, x, y);
}

// Bắt đầu đếm ngược phóng
function startCountdown(weapon, marker, x, y) {
    let countdown = 5;
    const countdownElement = marker ? marker.querySelector('.target-countdown') : null;
    const statusElement = marker ? marker.querySelector('.target-status') : null;
    
    const countdownInterval = setInterval(() => {
        if (countdownElement) {
            countdownElement.textContent = `${countdown}s`;
            countdownElement.className = `target-countdown countdown-${countdown <= 3 ? 'warning' : 'normal'}`;
        }
        
        if (statusElement) {
            statusElement.textContent = `Phóng trong ${countdown}s...`;
            statusElement.className = 'target-status counting';
        }
        
        countdown--;
        
        if (countdown < 0) {
            clearInterval(countdownInterval);
            executeLaunch(weapon, marker, x, y);
        }
    }, 1000);
    
    // Lưu interval ID để có thể hủy
    if (marker) {
        marker.dataset.countdownInterval = countdownInterval;
    }
}

// Thực hiện phóng
function executeLaunch(weapon, marker, x, y) {
    if (!launchSequenceActive) return;
    
    console.log(`LAUNCHING: ${weapon.name} at coordinates (${x}, ${y})`);
    
    // Cập nhật trạng thái
    if (marker) {
        const statusElement = marker.querySelector('.target-status');
        const countdownElement = marker.querySelector('.target-countdown');
        
        if (statusElement) {
            statusElement.textContent = 'ĐANG PHÓNG!';
            statusElement.className = 'target-status launching';
        }
        
        if (countdownElement) {
            countdownElement.textContent = '🔥';
        }
    }
    
    // Hiệu ứng nổ trên bản đồ
    createExplosionEffect(x, y, weapon);
    
    // Ghi log
    logLaunch(weapon, x, y, true);
    
    // Tăng bộ đếm
    launchCount++;
    localStorage.setItem('launchCount', launchCount.toString());
    updateLaunchCounterDisplay();
    
    // Hiển thị thông báo thành công
    showLaunchNotification(`ĐÃ PHÓNG THÀNH CÔNG: ${weapon.name}`, 'success');
    
    // Cập nhật trạng thái vũ khí
    updateWeaponAfterLaunch(weapon);
    
    // Kết thúc quá trình phóng
    setTimeout(() => {
        finishLaunchSequence(weapon, marker);
    }, 2000);
}

// Tạo hiệu ứng nổ
function createExplosionEffect(x, y, weapon) {
    const explosion = document.createElement('div');
    explosion.className = 'explosion-effect';
    explosion.style.left = `${x}px`;
    explosion.style.top = `${y}px`;
    explosion.setAttribute('data-weapon', weapon.id);
    
    // Kích thước nổ dựa trên yield
    let size = 50;
    if (weapon.yield) {
        if (weapon.yield.includes('MT')) size = 150;
        else if (weapon.yield.includes('KT')) size = 100;
    }
    
    explosion.style.width = `${size}px`;
    explosion.style.height = `${size}px`;
    explosion.style.marginLeft = `-${size/2}px`;
    explosion.style.marginTop = `-${size/2}px`;
    
    explosion.innerHTML = `
        <div class="explosion-inner"></div>
        <div class="shockwave"></div>
    `;
    
    const mapContainer = document.querySelector('.map-container');
    if (mapContainer) {
        mapContainer.appendChild(explosion);
        
        // Xóa hiệu ứng sau khi hoàn thành
        setTimeout(() => {
            if (explosion.parentNode) {
                explosion.remove();
            }
        }, 3000);
    }
}

// Kết thúc quá trình phóng
function finishLaunchSequence(weapon, marker) {
    launchSequenceActive = false;
    
    // Cập nhật UI
    updateLaunchControls(false);
    
    // Cập nhật marker
    if (marker) {
        const statusElement = marker.querySelector('.target-status');
        if (statusElement) {
            statusElement.textContent = 'ĐÃ PHÓNG';
            statusElement.className = 'target-status launched';
        }
        
        const countdownElement = marker.querySelector('.target-countdown');
        if (countdownElement) {
            countdownElement.textContent = '✅';
        }
        
        // Tự động xóa marker sau 5 giây
        setTimeout(() => {
            if (marker && marker.parentNode) {
                marker.classList.add('fade-out');
                setTimeout(() => {
                    if (marker.parentNode) {
                        marker.remove();
                    }
                }, 1000);
            }
        }, 5000);
    }
    
    // Bỏ chọn vũ khí
    deselectWeapon();
    
    // Kiểm tra nếu đạt giới hạn phóng
    if (launchCount >= MAX_LAUNCHES_PER_SESSION) {
        showLaunchNotification(`ĐÃ ĐẠT GIỚI HẠN PHÓNG TỐI ĐA (${MAX_LAUNCHES_PER_SESSION})`, 'error');
    }
}

// Xử lý phóng (nút bấm)
function handleLaunch() {
    if (!selectedWeapon) {
        alert('VUI LÒNG CHỌN VŨ KHÍ TRƯỚC KHI PHÓNG!');
        return;
    }
    
    if (launchSequenceActive) {
        alert('ĐANG TRONG QUÁ TRÌNH PHÓNG!');
        return;
    }
    
    // Vị trí ngẫu nhiên trên bản đồ
    const worldMap = document.querySelector('.world-map');
    if (!worldMap) {
        alert('Không tìm thấy bản đồ!');
        return;
    }
    
    const rect = worldMap.getBoundingClientRect();
    const x = Math.random() * rect.width * 0.8 + rect.width * 0.1;
    const y = Math.random() * rect.height * 0.8 + rect.height * 0.1;
    
    const marker = createTargetMarker(x, y, selectedWeapon);
    if (marker) {
        startLaunchSequence(selectedWeapon, marker, x, y);
    }
}

// Hủy phóng
function handleAbortLaunch() {
    if (!launchSequenceActive) {
        alert('Không có quá trình phóng nào đang diễn ra!');
        return;
    }
    
    if (confirm('HỦY QUÁ TRÌNH PHÓNG HIỆN TẠI?')) {
        // Dừng tất cả đếm ngược
        document.querySelectorAll('.target-marker').forEach(marker => {
            const intervalId = marker.dataset.countdownInterval;
            if (intervalId) {
                clearInterval(parseInt(intervalId));
            }
            
            const statusElement = marker.querySelector('.target-status');
            if (statusElement) {
                statusElement.textContent = 'ĐÃ HỦY';
                statusElement.className = 'target-status aborted';
            }
            
            const countdownElement = marker.querySelector('.target-countdown');
            if (countdownElement) {
                countdownElement.textContent = '❌';
            }
        });
        
        launchSequenceActive = false;
        updateLaunchControls(false);
        showLaunchNotification('ĐÃ HỦY QUÁ TRÌNH PHÓNG', 'error');
        
        // Ghi log hủy
        if (selectedWeapon) {
            logLaunch(selectedWeapon, 0, 0, false);
        }
    }
}

// Xóa tất cả mục tiêu
function clearAllTargets() {
    if (launchSequenceActive) {
        alert('KHÔNG THỂ XÓA KHI ĐANG PHÓNG! Vui lòng hủy phóng trước.');
        return;
    }
    
    if (confirm('XÓA TẤT CẢ MỤC TIÊU?')) {
        document.querySelectorAll('.target-marker').forEach(marker => {
            marker.remove();
        });
        console.log('Cleared all targets');
    }
}

// Cập nhật điều khiển phóng
function updateLaunchControls(isLaunching) {
    const launchBtn = document.getElementById('launchBtn');
    const abortBtn = document.getElementById('abortBtn');
    
    if (launchBtn) {
        launchBtn.disabled = isLaunching || !selectedWeapon;
        launchBtn.textContent = isLaunching ? 'ĐANG PHÓNG...' : 'PHÓNG NGAY';
        launchBtn.className = isLaunching ? 'btn launching' : 'btn launch-ready';
    }
    
    if (abortBtn) {
        abortBtn.disabled = !isLaunching;
        abortBtn.style.display = isLaunching ? 'inline-block' : 'none';
    }
    
    // Disable map clicks khi đang phóng
    const worldMap = document.querySelector('.world-map');
    if (worldMap) {
        worldMap.style.pointerEvents = isLaunching ? 'none' : 'auto';
        worldMap.style.opacity = isLaunching ? '0.7' : '1';
    }
}

// Hiển thị thông báo phóng
function showLaunchNotification(message, type = 'info') {
    // Tạo hoặc sử dụng notification element
    let notification = document.getElementById('launchNotification');
    
    if (!notification) {
        notification = document.createElement('div');
        notification.id = 'launchNotification';
        notification.className = `launch-notification ${type}`;
        document.body.appendChild(notification);
    }
    
    notification.textContent = message;
    notification.className = `launch-notification ${type} show`;
    
    // Tự động ẩn sau 5 giây
    setTimeout(() => {
        notification.classList.remove('show');
        setTimeout(() => {
            if (notification.parentNode) {
                notification.remove();
            }
        }, 500);
    }, 5000);
}

// Ghi log phóng
function logLaunch(weapon, x, y, success) {
    const logEntry = {
        timestamp: new Date().toISOString(),
        weapon: weapon.name,
        weaponId: weapon.id,
        yield: weapon.yield,
        coordinates: { x: Math.round(x), y: Math.round(y) },
        user: localStorage.getItem('userEmail') || 'unknown',
        userRole: localStorage.getItem('userRole') || 'user',
        success: success,
        sessionLaunchCount: launchCount
    };
    
    console.log('LAUNCH LOG:', logEntry);
    
    // Lưu vào localStorage
    const launchLogs = JSON.parse(localStorage.getItem('launchLogs') || '[]');
    launchLogs.push(logEntry);
    localStorage.setItem('launchLogs', JSON.stringify(launchLogs.slice(-100)));
    
    // Cập nhật display log
    updateLaunchLogDisplay(logEntry);
}

// Cập nhật hiển thị log
function updateLaunchLogDisplay(logEntry) {
    const logContainer = document.getElementById('launchLogContainer');
    if (!logContainer) return;
    
    const logItem = document.createElement('div');
    logItem.className = `launch-log-item ${logEntry.success ? 'success' : 'aborted'}`;
    
    const time = new Date(logEntry.timestamp).toLocaleTimeString('vi-VN');
    logItem.innerHTML = `
        <div class="log-time">${time}</div>
        <div class="log-weapon">${logEntry.weapon}</div>
        <div class="log-yield">${logEntry.yield || 'N/A'}</div>
        <div class="log-status">${logEntry.success ? '✅' : '❌'}</div>
        <div class="log-coords">(${logEntry.coordinates.x}, ${logEntry.coordinates.y})</div>
    `;
    
    logContainer.insertBefore(logItem, logContainer.firstChild);
    
    // Giới hạn số lượng log hiển thị
    const items = logContainer.querySelectorAll('.launch-log-item');
    if (items.length > 10) {
        items[items.length - 1].remove();
    }
}

// Cập nhật vũ khí sau khi phóng
function updateWeaponAfterLaunch(weapon) {
    // Tìm và cập nhật trong weaponsData
    const weaponIndex = weaponsData.findIndex(w => w.id === weapon.id);
    if (weaponIndex !== -1) {
        // Giảm số lần phóng còn lại
        if (!weaponsData[weaponIndex].launchesRemaining) {
            weaponsData[weaponIndex].launchesRemaining = 3;
        }
        weaponsData[weaponIndex].launchesRemaining--;
        
        // Cập nhật trên giao diện
        renderWeaponsList(weaponsData);
    }
}

// Cập nhật số lượng vũ khí
function updateWeaponCount(count) {
    const countElement = document.getElementById('weaponCount');
    if (countElement) {
        countElement.textContent = count;
    }
}

// Show error message
function showErrorMessage(message, isRetryable = true) {
    const weaponsList = document.getElementById('weaponsList');
    if (weaponsList) {
        let retryButton = '';
        if (isRetryable) {
            retryButton = `
                <button class="retry-btn" onclick="loadWeaponsData()">
                    <i class="fas fa-redo"></i> Thử lại
                </button>
            `;
        }
        
        weaponsList.innerHTML = `
        <div class="error-message">
            <i class="fas fa-exclamation-triangle"></i>
            <p>${message}</p>
            ${retryButton}
        </div>
        `;
    }
}

// Helper functions
function getWeaponIcon(type) {
    const icons = {
        'fission': '☢️',
        'fusion': '💥',
        'neutron': '⚡',
        'thermonuclear': '🔥',
        'tactical': '🎯'
    };
    return icons[type] || '💣';
}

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
        'completed': 'Sẵn sàng',
        'maintenance': 'Bảo trì',
        'testing': 'Đang thử nghiệm',
        'ready': 'Sẵn sàng'
    };
    return statuses[status] || status;
}

function showSelectionNotification(weapon) {
    console.log(`Notification: Selected ${weapon.name}`);
}

// Xử lý đăng xuất
function handleLogout(e) {
    e.preventDefault();
    
    if (confirm('Bạn có chắc chắn muốn đăng xuất?')) {
        // Đăng xuất Firebase nếu có
        if (typeof firebase !== 'undefined' && firebase.auth) {
            firebase.auth().signOut().catch(error => {
                console.warn('Lỗi đăng xuất Firebase:', error);
            });
        }
        
        // Xóa thông tin localStorage
        const itemsToRemove = [
            'userLoggedIn', 'userEmail', 'userId', 'userName',
            'userRole', 'userFullName', 'userUsername', 'rememberLogin'
        ];
        
        itemsToRemove.forEach(item => localStorage.removeItem(item));
        
        // Chuyển hướng về trang đăng nhập
        window.location.href = 'login.html';
    }
}

// Thêm styles
function addLaunchStyles() {
    // Kiểm tra nếu styles đã tồn tại
    if (document.getElementById('launch-styles')) {
        return;
    }
    
    const style = document.createElement('style');
    style.id = 'launch-styles';
    style.textContent = `
        .launch-controls {
            display: flex;
            gap: 10px;
            margin: 20px 0;
            padding: 15px;
            background: rgba(0, 0, 0, 0.8);
            border-radius: 10px;
        }
        
        .btn {
            padding: 10px 20px;
            border: none;
            border-radius: 5px;
            cursor: pointer;
            font-weight: bold;
            transition: all 0.3s;
            font-size: 14px;
        }
        
        .launch-ready {
            background: linear-gradient(135deg, #ff4444, #ff0000);
            color: white;
        }
        
        .launch-ready:hover:not(:disabled) {
            background: linear-gradient(135deg, #ff0000, #cc0000);
            transform: scale(1.05);
            box-shadow: 0 0 15px rgba(255, 0, 0, 0.5);
        }
        
        .launch-ready:disabled {
            background: #666;
            cursor: not-allowed;
            opacity: 0.5;
        }
        
        .launching {
            background: linear-gradient(135deg, #ffaa00, #ff8800);
            color: white;
            animation: pulse 1s infinite;
        }
        
        @keyframes pulse {
            0% { opacity: 1; }
            50% { opacity: 0.7; }
            100% { opacity: 1; }
        }
        
        .abort-btn {
            background: linear-gradient(135deg, #444444, #222222);
            color: white;
        }
        
        .abort-btn:hover:not(:disabled) {
            background: linear-gradient(135deg, #222222, #000000);
        }
        
        .target-marker {
            position: absolute;
            background: rgba(255, 0, 0, 0.9);
            border: 2px solid white;
            border-radius: 50%;
            width: 80px;
            height: 80px;
            transform: translate(-50%, -50%);
            display: flex;
            flex-direction: column;
            align-items: center;
            justify-content: center;
            color: white;
            font-size: 12px;
            text-align: center;
            cursor: pointer;
            z-index: 1000;
            box-shadow: 0 0 20px rgba(255, 0, 0, 0.7);
            transition: all 0.3s;
        }
        
        .target-marker.visible {
            animation: popIn 0.5s forwards;
        }
        
        @keyframes popIn {
            0% { transform: translate(-50%, -50%) scale(0); opacity: 0; }
            70% { transform: translate(-50%, -50%) scale(1.1); opacity: 1; }
            100% { transform: translate(-50%, -50%) scale(1); opacity: 1; }
        }
        
        .target-marker.fade-out {
            opacity: 0;
            transform: translate(-50%, -50%) scale(0.5);
            transition: all 1s;
        }
        
        .target-countdown {
            font-size: 16px;
            font-weight: bold;
            margin-top: 5px;
        }
        
        .countdown-warning {
            color: #ffcc00;
            animation: blink 1s infinite;
        }
        
        @keyframes blink {
            0%, 100% { opacity: 1; }
            50% { opacity: 0.5; }
        }
        
        .target-status {
            font-size: 10px;
            margin-top: 2px;
        }
        
        .target-status.counting {
            color: #ffcc00;
        }
        
        .target-status.launching {
            color: #ff4444;
            font-weight: bold;
            animation: blink 0.5s infinite;
        }
        
        .target-status.launched {
            color: #00ff00;
        }
        
        .target-status.aborted {
            color: #888888;
        }
        
        .explosion-effect {
            position: absolute;
            z-index: 999;
            pointer-events: none;
        }
        
        .explosion-inner {
            width: 100%;
            height: 100%;
            background: radial-gradient(circle, #ffaa00 0%, #ff4400 70%, transparent 100%);
            border-radius: 50%;
            animation: explode 1s forwards;
        }
        
        @keyframes explode {
            0% { transform: scale(0); opacity: 0; }
            50% { transform: scale(1); opacity: 1; }
            100% { transform: scale(1.5); opacity: 0; }
        }
        
        .shockwave {
            position: absolute;
            top: 0;
            left: 0;
            width: 100%;
            height: 100%;
            border: 2px solid #ffaa00;
            border-radius: 50%;
            animation: shockwave 2s forwards;
        }
        
        @keyframes shockwave {
            0% { transform: scale(1); opacity: 1; }
            100% { transform: scale(3); opacity: 0; }
        }
        
        .launch-notification {
            position: fixed;
            top: 20px;
            right: 20px;
            padding: 15px 20px;
            border-radius: 5px;
            color: white;
            font-weight: bold;
            z-index: 10000;
            transform: translateX(150%);
            transition: transform 0.5s;
            max-width: 300px;
        }
        
        .launch-notification.show {
            transform: translateX(0);
        }
        
        .launch-notification.success {
            background: linear-gradient(135deg, #00cc00, #009900);
            border-left: 5px solid #00ff00;
        }
        
        .launch-notification.warning {
            background: linear-gradient(135deg, #ffcc00, #ff9900);
            border-left: 5px solid #ffaa00;
        }
        
        .launch-notification.error {
            background: linear-gradient(135deg, #ff4444, #cc0000);
            border-left: 5px solid #ff0000;
        }
        
        .launch-counter {
            position: fixed;
            bottom: 20px;
            right: 20px;
            padding: 10px 15px;
            background: rgba(0, 0, 0, 0.8);
            color: white;
            border-radius: 5px;
            font-size: 14px;
            z-index: 1000;
        }
        
        .launch-counter.warning {
            background: rgba(255, 204, 0, 0.9);
            color: #000;
            animation: pulse 2s infinite;
        }
        
        .launch-counter.limit-reached {
            background: rgba(255, 0, 0, 0.9);
            animation: pulse 1s infinite;
        }
        
        .launch-log-container {
            position: fixed;
            bottom: 60px;
            right: 20px;
            width: 300px;
            max-height: 200px;
            overflow-y: auto;
            background: rgba(0, 0, 0, 0.9);
            border-radius: 5px;
            padding: 10px;
            z-index: 1000;
            border: 1px solid #444;
        }
        
        .launch-log-item {
            display: grid;
            grid-template-columns: 40px 1fr 50px 20px;
            gap: 5px;
            padding: 5px;
            border-bottom: 1px solid #333;
            font-size: 11px;
            color: white;
        }
        
        .launch-log-item.success {
            background: rgba(0, 255, 0, 0.1);
        }
        
        .launch-log-item.aborted {
            background: rgba(255, 0, 0, 0.1);
        }
        
        .depleted-badge {
            background: #ff0000;
            color: white;
            padding: 2px 5px;
            border-radius: 3px;
            font-size: 10px;
            margin-left: 5px;
        }
        
        .weapon-card.depleted {
            opacity: 0.6;
            filter: grayscale(0.7);
            cursor: not-allowed;
        }
        
        .weapon-card.depleted:hover {
            transform: none !important;
        }
        
        .retry-btn {
            margin-top: 10px;
            padding: 8px 15px;
            background: #007bff;
            color: white;
            border: none;
            border-radius: 4px;
            cursor: pointer;
        }
        
        .retry-btn:hover {
            background: #0056b3;
        }
    `;
    
    document.head.appendChild(style);
}

// Khởi động trang
if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initLaunchPage);
} else {
    // DOM đã sẵn sàng, khởi động ngay
    setTimeout(initLaunchPage, 100);
}