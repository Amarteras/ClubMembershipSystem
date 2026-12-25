// Dashboard JavaScript functionality

// API base URL - update this to match your Laravel backend URL
// Smart API URL detection (works for both local and production)
const API_BASE_URL = '/api';

document.addEventListener('DOMContentLoaded', function() {
    // Check if user is authenticated
    const token = localStorage.getItem('auth_token');
    if (!token) {
        window.location.href = 'login.html';
        return;
    }
    
    // Load user data
    loadUserData();
    
    // Load dashboard data
    loadDashboardData();
    
    // Set up logout functionality
    setupLogout();
});

async function loadUserData() {
    const token = localStorage.getItem('auth_token');

    try {
        const response = await fetch(`${API_BASE_URL}/profile`, {
            method: 'GET',
            headers: {
                'Authorization': `Bearer ${token}`,
                'Accept': 'application/json'
            }
        });

        if (response.status === 401) {
            localStorage.removeItem('auth_token');
            window.location.href = 'login.html';
            return;
        }

        if (!response.ok) {
            throw new Error(`HTTP ${response.status}`);
        }

        const data = await response.json();

        if (!data.success || !data.data?.user) {
            throw new Error('Invalid user profile response');
        }

        const user = data.data.user;

        // Display actual user information
        document.getElementById('userName').textContent =
            user.name || 'User';

        document.getElementById('membershipType').textContent =
            user.membership_type
                ? user.membership_type.charAt(0).toUpperCase() +
                  user.membership_type.slice(1)
                : 'No Membership';

        // Display actual membership points
        document.getElementById('userPoints').textContent =
            user.points ?? 0;

        // Display monthly booking information
        document.getElementById('monthlyBookings').textContent =
            user.monthly_bookings ?? 0;

        document.getElementById('monthlyLimit').textContent =
            user.monthly_booking_limit ?? 0;

        // Synchronize basic local user information
        localStorage.setItem('user_name', user.name || 'User');
        localStorage.setItem('membership_type',
            user.membership_type || 'No Membership');

    } catch (error) {
        console.error('Failed to load user profile:', error.message);

        document.getElementById('membershipType').textContent =
            'Unavailable';

        document.getElementById('userPoints').textContent = '-';
        document.getElementById('monthlyBookings').textContent = '-';
        document.getElementById('monthlyLimit').textContent = '-';
    }
}

function loadDashboardData() {
    // Load recent activities
    loadRecentActivities();
    
    // Load payment status
    loadPaymentStatus();
}

function loadRecentActivities() {
    const recentActivitiesDiv = document.getElementById('recentActivities');
    const token = localStorage.getItem('auth_token');
    recentActivitiesDiv.innerHTML = '<p>Loading booking history...</p>';
    fetch(`${API_BASE_URL}/bookings`, {
        method: 'GET',
        headers: {
            'Authorization': `Bearer ${token}`,
            'Accept': 'application/json'
        }
    })
    .then(response => response.json())
    .then(data => {
        let html = '';
        if (data.success && data.data.length > 0) {
            data.data.forEach(booking => {
                html += `
                    <div class="activity-item">
                        <strong>${booking.activity}</strong><br>
                        <small>${booking.date} at ${booking.time} for ${booking.duration} hour(s)</small>
                    </div>
                `;
            });
        } else {
            html = '<p>No booking history</p>';
        }
        recentActivitiesDiv.innerHTML = html;
    })
    .catch(() => {
        recentActivitiesDiv.innerHTML = '<p style="color:red;">Failed to load booking history.</p>';
    });
}

function loadPaymentStatus() {
    const paymentStatusDiv = document.getElementById('paymentStatus');
    
    // Simulate loading data from server
    setTimeout(() => {
        const status = {
            lastPayment: '2024-01-01',
            nextPayment: '2024-02-01',
            amount: '$100.00',
            status: 'Paid'
        };
        
        const html = `
            <div class="payment-info">
                <p><strong>Last Payment:</strong> ${status.lastPayment}</p>
                <p><strong>Next Payment:</strong> ${status.nextPayment}</p>
                <p><strong>Amount:</strong> ${status.amount}</p>
                <p><strong>Status:</strong> <span class="status-paid">${status.status}</span></p>
            </div>
        `;
        
        paymentStatusDiv.innerHTML = html;
    }, 1500);
}

// Logout function
function logout() {
    const token = localStorage.getItem('auth_token');
    
    if (token) {
        // Call logout API
        fetch(`${API_BASE_URL}/logout`, {
            method: 'POST',
            headers: {
                'Authorization': `Bearer ${token}`,
                'Accept': 'application/json'
            }
        }).catch(error => {
            console.error('Logout error:', error);
        });
    }
    
    // Clear local storage
    localStorage.removeItem('auth_token');
    localStorage.removeItem('user_name');
    localStorage.removeItem('membership_type');
    
    // Redirect to login
    window.location.href = 'login.html';
}

// Setup logout functionality
function setupLogout() {
    const logoutLink = document.getElementById('logoutLink');
    if (logoutLink) {
        logoutLink.addEventListener('click', function(e) {
            e.preventDefault();
            logout();
        });
    }
}

// Add some basic styling for activity items and payment status
const style = document.createElement('style');
style.textContent = `
    .activity-item {
        padding: 0.5rem 0;
        border-bottom: 1px solid #eee;
    }
    
    .activity-item:last-child {
        border-bottom: none;
    }
    
    .payment-info p {
        margin: 0.5rem 0;
    }
    
    .status-paid {
        color: #28a745;
        font-weight: bold;
    }
`;
document.head.appendChild(style); 