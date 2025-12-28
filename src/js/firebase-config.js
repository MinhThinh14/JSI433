// firebase-config.js - Khởi tạo Firebase với phiên bản 10.13.2 (compat)
(function () {
  'use strict';

  console.log('Đang khởi tạo Firebase...');

  // Kiểm tra Firebase script đã tải chưa
  if (typeof firebase === 'undefined') {
    console.error('Firebase script chưa được tải');
    return;
  }

  // For Firebase JS SDK v7.20.0 and later, measurementId is optional
  const firebaseConfig = {
    apiKey: "AIzaSyDgN4VJIxZC882DBTgRntYmm29mgZrcazU",
    authDomain: "nuclear-weapons.firebaseapp.com",
    projectId: "nuclear-weapons",
    storageBucket: "nuclear-weapons.firebasestorage.app",
    messagingSenderId: "908052885422",
    appId: "1:908052885422:web:887f37e48633a4f09aa23f",
    measurementId: "G-41ZVLTETNB"
  };

  try {
    // Kiểm tra nếu Firebase đã được khởi tạo
    if (!firebase.apps.length) {
      // Khởi tạo Firebase
      firebase.initializeApp(firebaseConfig);
      console.log('✅ Firebase đã được khởi tạo thành công');
    } else {
      console.log('ℹ️ Firebase đã được khởi tạo trước đó');
    }

    // Kiểm tra và khởi tạo các services
    console.log('Kiểm tra Firebase services...');

    // Auth - bắt buộc
    if (typeof firebase.auth === 'function') {
      window.firebaseAuth = firebase.auth();
      console.log('✅ Firebase Auth đã khởi tạo');
    } else {
      console.error('❌ Firebase Auth không khả dụng');
      throw new Error('Firebase Auth không khả dụng');
    }

    // Firestore - bắt buộc
    if (typeof firebase.firestore === 'function') {
      window.firebaseDB = firebase.firestore();
      console.log('✅ Firebase Firestore đã khởi tạo');
    } else {
      console.error('❌ Firebase Firestore không khả dụng');
      throw new Error('Firebase Firestore không khả dụng');
    }

    // Storage - tùy chọn
    if (typeof firebase.storage === 'function') {
      window.firebaseStorage = firebase.storage();
      console.log('✅ Firebase Storage đã khởi tạo');
    } else {
      console.warn('⚠️ Firebase Storage không khả dụng (có thể không cần thiết)');
    }

    console.log('✅ Tất cả Firebase services đã sẵn sàng');

  } catch (error) {
    console.error('❌ Lỗi khởi tạo Firebase:', error);

    // Hiển thị thông báo cho user
    setTimeout(() => {
      const container = document.querySelector('.auth-container');
      if (container) {
        const errorDiv = document.createElement('div');
        errorDiv.className = 'error-message';
        errorDiv.innerHTML = `
          <strong>Lỗi hệ thống:</strong> Không thể kết nối đến Firebase. 
          Vui lòng:<br>
          1. Kiểm tra kết nối internet<br>
          2. Tải lại trang<br>
          3. Liên hệ quản trị viên nếu lỗi tiếp tục
        `;
        container.insertBefore(errorDiv, container.firstChild);
      }
    }, 1000);
  }

})();