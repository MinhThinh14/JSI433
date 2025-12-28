// src/js/firebase-weapons.js
// Quản lý đầu đạn trên Firebase

const WEAPONS_COLLECTION = 'weapons';

/**
 * Lấy danh sách đầu đạn từ Firebase
 */
async function getWeaponsFromFirebase() {
    try {
        if (!window.firebaseDB) {
            console.warn('Firebase không khả dụng');
            return [];
        }

        const snapshot = await firebaseDB.collection(WEAPONS_COLLECTION).get();
        const weapons = [];
        
        snapshot.forEach(doc => {
            weapons.push({
                id: doc.id,
                ...doc.data()
            });
        });

        console.log(`Đã tải ${weapons.length} đầu đạn từ Firebase`);
        return weapons;
    } catch (error) {
        console.error('Lỗi khi tải dữ liệu từ Firebase:', error);
        return [];
    }
}

/**
 * Lưu đầu đạn lên Firebase
 */
async function saveWeaponToFirebase(weaponData) {
    try {
        if (!window.firebaseDB) {
            throw new Error('Firebase không khả dụng');
        }

        const weaponId = weaponData.id;
        const weaponRef = firebaseDB.collection(WEAPONS_COLLECTION).doc(weaponId);

        // Xóa id khỏi data trước khi lưu
        const { id, ...dataToSave } = weaponData;

        await weaponRef.set(dataToSave, { merge: true });
        console.log(`Đã lưu đầu đạn ${weaponId} lên Firebase`);
        return true;
    } catch (error) {
        console.error('Lỗi khi lưu đầu đạn lên Firebase:', error);
        throw error;
    }
}

/**
 * Cập nhật đầu đạn trên Firebase
 */
async function updateWeaponOnFirebase(weaponId, updateData) {
    try {
        if (!window.firebaseDB) {
            throw new Error('Firebase không khả dụng');
        }

        const weaponRef = firebaseDB.collection(WEAPONS_COLLECTION).doc(weaponId);
        await weaponRef.update(updateData);
        console.log(`Đã cập nhật đầu đạn ${weaponId} trên Firebase`);
        return true;
    } catch (error) {
        console.error('Lỗi khi cập nhật đầu đạn trên Firebase:', error);
        throw error;
    }
}

/**
 * Xóa đầu đạn khỏi Firebase
 */
async function deleteWeaponFromFirebase(weaponId) {
    try {
        if (!window.firebaseDB) {
            throw new Error('Firebase không khả dụng');
        }

        const weaponRef = firebaseDB.collection(WEAPONS_COLLECTION).doc(weaponId);
        await weaponRef.delete();
        console.log(`Đã xóa đầu đạn ${weaponId} khỏi Firebase`);
        return true;
    } catch (error) {
        console.error('Lỗi khi xóa đầu đạn khỏi Firebase:', error);
        throw error;
    }
}

/**
 * Theo dõi realtime updates
 */
function subscribeToWeaponsUpdates(callback) {
    if (!window.firebaseDB) {
        console.warn('Firebase không khả dụng');
        return () => {}; // Trả về hàm unsubscribe rỗng
    }

    const unsubscribe = firebaseDB.collection(WEAPONS_COLLECTION)
        .onSnapshot((snapshot) => {
            const weapons = [];
            snapshot.forEach(doc => {
                weapons.push({
                    id: doc.id,
                    ...doc.data()
                });
            });
            callback(weapons);
        }, (error) => {
            console.error('Lỗi khi theo dõi updates:', error);
        });

    return unsubscribe;
}

/**
 * Giảm số lần phóng còn lại
 */
async function decrementLaunchesRemaining(weaponId) {
    try {
        if (!window.firebaseDB) {
            throw new Error('Firebase không khả dụng');
        }

        const weaponRef = firebaseDB.collection(WEAPONS_COLLECTION).doc(weaponId);
        const doc = await weaponRef.get();
        
        if (!doc.exists) {
            throw new Error(`Không tìm thấy đầu đạn ${weaponId}`);
        }

        const weapon = doc.data();
        const currentLaunches = weapon.launchesRemaining || 0;
        const newLaunches = Math.max(0, currentLaunches - 1);

        // Nếu hết lượt phóng thì xóa
        if (newLaunches <= 0) {
            await weaponRef.delete();
            console.log(`Đã xóa đầu đạn ${weaponId} vì hết lượt phóng`);
            return 0;
        } else {
            await weaponRef.update({
                launchesRemaining: newLaunches,
                lastLaunchedAt: new Date().toISOString()
            });
            console.log(`Giảm launchesRemaining của ${weaponId} từ ${currentLaunches} xuống ${newLaunches}`);
            return newLaunches;
        }
    } catch (error) {
        console.error('Lỗi khi giảm launchesRemaining:', error);
        throw error;
    }
}

/**
 * Kiểm tra xem đầu đạn đã hết lượt phóng chưa
 */
async function isWeaponDepleted(weaponId) {
    try {
        if (!window.firebaseDB) {
            throw new Error('Firebase không khả dụng');
        }

        const weaponRef = firebaseDB.collection(WEAPONS_COLLECTION).doc(weaponId);
        const doc = await weaponRef.get();
        
        if (!doc.exists) {
            return true; // Nếu không tìm thấy, coi như đã hết
        }

        const weapon = doc.data();
        return (weapon.launchesRemaining || 0) <= 0;
    } catch (error) {
        console.error('Lỗi khi kiểm tra trạng thái đầu đạn:', error);
        return true; // Trả về true để an toàn
    }
}

/**
 * Tạo dữ liệu mẫu ban đầu nếu collection rỗng
 */
async function initializeSampleWeapons() {
    try {
        if (!window.firebaseDB) {
            return;
        }

        const snapshot = await firebaseDB.collection(WEAPONS_COLLECTION).get();
        if (snapshot.empty) {
            console.log('Khởi tạo dữ liệu mẫu cho Firebase...');
            
            const sampleWeapons = [
                {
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
                    launchesRemaining: 3,
                    createdAt: new Date().toISOString(),
                    createdBy: 'system',
                    lastUpdated: new Date().toISOString()
                },
                {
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
                    launchesRemaining: 5,
                    createdAt: new Date().toISOString(),
                    createdBy: 'system',
                    lastUpdated: new Date().toISOString()
                },
                {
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
                    launchesRemaining: 2,
                    createdAt: new Date().toISOString(),
                    createdBy: 'system',
                    lastUpdated: new Date().toISOString()
                },
                {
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
                    launchesRemaining: 4,
                    createdAt: new Date().toISOString(),
                    createdBy: 'system',
                    lastUpdated: new Date().toISOString()
                }
            ];

            const batch = firebaseDB.batch();
            
            sampleWeapons.forEach((weapon, index) => {
                const weaponId = `N${String(index + 1).padStart(3, '0')}`;
                const weaponRef = firebaseDB.collection(WEAPONS_COLLECTION).doc(weaponId);
                batch.set(weaponRef, weapon);
            });

            await batch.commit();
            console.log('Đã khởi tạo dữ liệu mẫu thành công');
        }
    } catch (error) {
        console.error('Lỗi khi khởi tạo dữ liệu mẫu:', error);
    }
}

/**
 * Lấy thông tin chi tiết của một đầu đạn
 */
async function getWeaponById(weaponId) {
    try {
        if (!window.firebaseDB) {
            throw new Error('Firebase không khả dụng');
        }

        const doc = await firebaseDB.collection(WEAPONS_COLLECTION).doc(weaponId).get();
        if (!doc.exists) {
            return null;
        }
        
        return {
            id: doc.id,
            ...doc.data()
        };
    } catch (error) {
        console.error('Lỗi khi lấy thông tin đầu đạn:', error);
        throw error;
    }
}

// Export các hàm
window.firebaseWeapons = {
    getWeaponsFromFirebase,
    saveWeaponToFirebase,
    updateWeaponOnFirebase,
    deleteWeaponFromFirebase,
    subscribeToWeaponsUpdates,
    decrementLaunchesRemaining,
    isWeaponDepleted,
    initializeSampleWeapons,
    getWeaponById
};