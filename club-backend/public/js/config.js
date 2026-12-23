/* ========================================
   LEISURE SPORT CLUB
   Centralized API Configuration
======================================== */

// Same-origin Laravel API
const API_BASE_URL = '/api';

window.API_CONFIG = {
    BASE_URL: API_BASE_URL,

    ENDPOINTS: {
        HEALTH: '/health',
        LOGIN: '/login',
        REGISTER: '/register',
        LOGOUT: '/logout',

        USER: '/user',
        PROFILE: '/profile',

        MEMBERSHIPS: '/memberships',
        BOOKINGS: '/bookings',
        PRODUCTS: '/products',
        REDEMPTIONS: '/user/redemptions',

        ADMIN_DASHBOARD: '/admin/dashboard',
        ADMIN_USERS: '/admin/users',
        ADMIN_PRODUCTS: '/admin/products',
        ADMIN_MANAGE_USERS: '/admin/manage-users'
    }
};

window.buildApiUrl = function (endpoint) {
    return window.API_CONFIG.BASE_URL + endpoint;
};

console.log('API Base URL:', window.API_CONFIG.BASE_URL);