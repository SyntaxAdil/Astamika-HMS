/* ==================== ASTMIKA ADMIN - DASHBOARD ==================== */

let dashboardData = {
    patients: [],
    doctors: [],
    appointments: [],
    bills: []
};

let dashboardInitialized = false;

document.addEventListener('DOMContentLoaded', function() {
    // Only initialize once
    if (dashboardInitialized) {
        return;
    }
    dashboardInitialized = true;
    
    try {
        // Get user from storage (try both keys)
        let userStr = localStorage.getItem('user') || 
                      localStorage.getItem('astamika_user') ||
                      sessionStorage.getItem('user') ||
                      sessionStorage.getItem('astamika_user');
        
        const user = userStr ? JSON.parse(userStr) : null;
        
        if (!user) {
            setTimeout(() => {
                window.location.href = 'login.html';
            }, 100);
            return;
        }

        // Load data FIRST before rendering
        loadDashboardData();
        
        // Initialize dashboard
        initializeDashboard(user);
        setupEventListeners();
        renderCharts();
        updateStatistics();
        updateActivityLog();
        
        // Fetch correct patient count from API immediately (don't wait 5 seconds)
        fetchPatientCountFromAPI();
        
        // Update patient count every 5 seconds for live updates (lightweight)
        setInterval(fetchPatientCountFromAPI, 5000);
        
        // ✅ NEW: Reload ALL dashboard data every 10 seconds to sync with appointments.html changes
        setInterval(function() {
            console.log('🔄 Auto-refreshing dashboard data from API...');
            loadDashboardData();
        }, 10000);
        
        // Listen for real-time storage changes (from public page submissions)
        setupRealtimeSync();
    } catch (error) {
        // Silent fail
    }
});

/* ==================== REAL-TIME SYNC ==================== */

function setupRealtimeSync() {
    // Listen for doctor status changes from doctor-availability.html
    window.addEventListener('doctorStatusChanged', function(event) {
        updateActiveDoctorsCount();
    });

    // ✅ NEW: Listen for appointment updates from appointments.html
    window.addEventListener('appointmentUpdated', function(event) {
        console.log('📢 Received appointmentUpdated event from appointments.html');
        loadDashboardData();
        updateNotificationBadges();
    });

    // Listen for storage changes (from other tabs or public page submissions)
    window.addEventListener('storage', function(event) {
        if (event.key === 'last_doctor_change') {
            updateActiveDoctorsCount();
        }
        
        if (event.key === 'doctors') {
            updateActiveDoctorsCount();
        }
        
        // NEW: Listen for appointment updates from appointments.html
        if (event.key === 'lastAppointmentUpdate') {
            console.log('📢 Storage change: lastAppointmentUpdate received');
            loadDashboardData();
            updateStatistics();
            updateNotificationBadges();
            updateActivityLog();
            renderCharts();
        }
        
        if (event.key === 'appointments') {
            console.log('📢 Storage change: appointments updated');
            loadDashboardData();
            updateStatistics();
            updateActivityLog();
            updateNotificationBadges();
            renderCharts();
        }
        
        // CRITICAL: Listen for changes to deletedAppointments list
        if (event.key === 'deletedAppointments') {
            console.log('🗑️ Storage change: deletedAppointments updated');
            loadDashboardData();
            updateNotificationBadges();
        }
        
        if (event.key === 'adminNotifications') {
            updateNotificationBadges();
        }
        
        if (event.key === 'messages' || event.key === 'patients') {
            loadDashboardData();
            updateStatistics();
            updateActivityLog();
            updateNotificationBadges();
            renderCharts();
        }
    });

    // Listen for custom appointment created event (same tab/window)
    window.addEventListener('appointmentCreated', function(event) {
        // IMMEDIATE PRIORITY: Load and update
        try {
            loadDashboardData();
            updateStatistics();
            updateActivityLog();
            updateNotificationBadges();
            renderCharts();
        } catch (e) {
            // Silent fail
        }
    }, true); // Use capture phase to catch event early

    // Listen for custom patient added event
    window.addEventListener('patientAdded', function(event) {
        loadDashboardData();
        updateStatistics();
        updateActivityLog();
        renderCharts();
    });

    // Listen for custom appointment updated event (from appointments.html)
    window.addEventListener('appointmentUpdated', function(event) {
        updateNotificationBadges();
        loadDashboardData();
        updateStatistics();
        updateActivityLog();
        renderCharts();
    });

    // Listen for custom message created event (same tab/window)
    window.addEventListener('messageCreated', function(event) {
        loadDashboardData();
        updateStatistics();
        updateActivityLog();
        updateNotificationBadges();
    });

    // SUPER-FAST polling for notifications (1 second - just updates badges, not full data)
    setInterval(function() {
        try {
            // Just quickly check and update notification badges
            updateNotificationBadges();
            // Also check doctors count (lightweight check)
            updateActiveDoctorsCount();
        } catch (e) {
            // Silent fail
        }
    }, 1000);
    
    // Fallback: Also poll every 2 seconds for full data sync
    setInterval(function() {
        try {
            const currentAppointments = JSON.parse(localStorage.getItem('appointments')) || [];
            const currentMessages = JSON.parse(localStorage.getItem('messages')) || [];
            const currentPatients = JSON.parse(localStorage.getItem('patients')) || [];
            const currentNotifications = JSON.parse(localStorage.getItem('adminNotifications')) || [];
            
            // Store previous counts
            if (!window.lastAppointmentCount) {
                window.lastAppointmentCount = currentAppointments.length;
                window.lastMessageCount = currentMessages.length;
                window.lastPatientCount = currentPatients.length;
                window.lastNotificationCount = currentNotifications.length;
            } else {
                // If counts changed, update everything
                if (currentAppointments.length !== window.lastAppointmentCount || 
                    currentMessages.length !== window.lastMessageCount ||
                    currentPatients.length !== window.lastPatientCount ||
                    currentNotifications.length !== window.lastNotificationCount) {
                    loadDashboardData();
                    updateStatistics();
                    updateNotificationBadges();
                    renderCharts();
                    window.lastAppointmentCount = currentAppointments.length;
                    window.lastMessageCount = currentMessages.length;
                    window.lastPatientCount = currentPatients.length;
                    window.lastNotificationCount = currentNotifications.length;
                }
            }
        } catch (e) {
            // Silent fail
        }
    }, 2000);
}

/* ==================== INITIALIZE DASHBOARD ==================== */

function initializeDashboard(user) {
    // Set user info in navbar using shared function
    updateUserInfo(user);

    // Load and apply hospital name from settings
    loadAndApplyHospitalName();
    
    // Listen for hospital name changes (from settings.html)
    window.addEventListener('hospitalNameChanged', function(event) {
        const hospitalName = event.detail.hospitalName;
        const sidebarLogoText = document.querySelector('.sidebar-logo-text');
        if (sidebarLogoText) {
            sidebarLogoText.textContent = hospitalName;
        }
    });

    // Check role-specific access
    if (user.role === 'doctor') {
        // Hide admin-only menus
        document.querySelectorAll('[data-role="admin-only"]').forEach(el => {
            el.style.display = 'none';
        });
    }
}

// Function to load hospital name from settings and apply to sidebar
function loadAndApplyHospitalName() {
    // Load from database first to ensure we get the latest settings
    fetch('http://localhost/Astamika/backend/api/settings.php?action=getSettings')
        .then(response => response.json())
        .then(data => {
            if (data.success && data.settings && data.settings['hospital_name']) {
                const hospitalName = data.settings['hospital_name'];
                const sidebarLogoText = document.querySelector('.sidebar-logo-text');
                if (sidebarLogoText) {
                    sidebarLogoText.textContent = hospitalName;
                }
                // Also update localStorage as backup
                const settings = {
                    name: hospitalName,
                    address: data.settings['hospital_address'] || '',
                    phone: data.settings['hospital_phone'] || '',
                    email: data.settings['hospital_email'] || '',
                    workingHoursStart: data.settings['working_hours_start'] || '09:00',
                    workingHoursEnd: data.settings['working_hours_end'] || '17:00',
                    currency: data.settings['currency'] || 'BDT'
                };
                localStorage.setItem('hospitalSettings', JSON.stringify(settings));
            } else {
                // Fallback to localStorage if API fails
                loadHospitalNameFromLocalStorage();
            }
        })
        .catch(error => {
            console.log('Could not load settings from database, using localStorage');
            loadHospitalNameFromLocalStorage();
        });
}

function loadHospitalNameFromLocalStorage() {
    try {
        const settings = JSON.parse(localStorage.getItem('hospitalSettings')) || {};
        const hospitalName = settings.name || 'ASTMIKA';
        
        const sidebarLogoText = document.querySelector('.sidebar-logo-text');
        if (sidebarLogoText) {
            sidebarLogoText.textContent = hospitalName;
        }
    } catch (e) {
        // Silent fail - use default name
    }
}

/* ==================== SIDEBAR TOGGLE ==================== */

function setupEventListeners() {
    const sidebarToggle = document.getElementById('sidebarToggle');
    const sidebar = document.getElementById('sidebar');

    if (sidebarToggle && sidebar) {
        sidebarToggle.addEventListener('click', function() {
            sidebar.classList.toggle('show');
        });
    }

    // Close sidebar when clicking on a link (mobile)
    const navLinks = document.querySelectorAll('.nav-link');
    navLinks.forEach(link => {
        link.addEventListener('click', function() {
            if (window.innerWidth <= 768) {
                sidebar.classList.remove('show');
            }
        });
    });

    // Notification Icon Click Handler
    const notificationIcon = document.getElementById('notificationIcon');
    if (notificationIcon) {
        notificationIcon.addEventListener('click', function() {
            toggleNotificationDropdown();
        });
    }

    // Message Icon Click Handler
    const messageIcon = document.getElementById('messageIcon');
    if (messageIcon) {
        messageIcon.addEventListener('click', function() {
            toggleMessageDropdown();
        });
    }

    // Close dropdowns when clicking outside
    document.addEventListener('click', function(event) {
        const notificationPanel = document.getElementById('notificationPanel');
        const messagePanel = document.getElementById('messagePanel');
        const notificationIcon = document.getElementById('notificationIcon');
        const messageIcon = document.getElementById('messageIcon');

        if (notificationPanel && !event.target.closest('.navbar-dropdown:has(#notificationIcon)')) {
            notificationPanel.style.display = 'none';
        }
        if (messagePanel && !event.target.closest('.navbar-dropdown:has(#messageIcon)')) {
            messagePanel.style.display = 'none';
        }
    });

    // Dashboard search functionality
    const searchInput = document.getElementById('dashboardSearch');
    if (searchInput) {
        searchInput.addEventListener('input', function() {
            const query = searchInput.value.toLowerCase();
            // Filter activity table rows
            const rows = document.querySelectorAll('#activityTable tbody tr');
            rows.forEach(row => {
                const text = row.textContent.toLowerCase();
                row.style.display = text.includes(query) ? '' : 'none';
            });
            // Filter dashboard cards
            const statCards = document.querySelectorAll('.stat-card');
            statCards.forEach(card => {
                const text = card.textContent.toLowerCase();
                card.style.display = text.includes(query) || query === '' ? '' : 'none';
            });
        });
    }
}

/* ==================== SUBMENU TOGGLE ==================== */

function toggleSubmenu(element) {
    element.parentElement.classList.toggle('expanded');
    const submenu = element.parentElement.querySelector('.nav-submenu');
    if (submenu) {
        submenu.classList.toggle('show');
    }
}

/* ==================== LOGOUT ==================== */

function logoutUser() {
    if (confirm('Are you sure you want to logout?')) {
        logout();
    }
}

/* ==================== CHARTS RENDERING ==================== */

function showNoDataMessage(canvasId) {
    const canvas = document.getElementById(canvasId);
    if (canvas && canvas.parentElement) {
        canvas.style.display = 'none';
        const noDataDiv = document.createElement('div');
        noDataDiv.className = 'alert alert-info text-center p-5';
        noDataDiv.textContent = '📊 No data available yet. Add some records to see the chart.';
        noDataDiv.style.minHeight = '300px';
        noDataDiv.style.display = 'flex';
        noDataDiv.style.alignItems = 'center';
        noDataDiv.style.justifyContent = 'center';
        canvas.parentElement.appendChild(noDataDiv);
    }
}

function hideNoDataMessage(canvasId) {
    const canvas = document.getElementById(canvasId);
    if (canvas && canvas.parentElement) {
        const noDataDiv = canvas.parentElement.querySelector('.alert-info');
        if (noDataDiv) {
            noDataDiv.remove();
        }
        canvas.style.display = 'block';
    }
}

function renderCharts() {
    // Chart instances will be stored to allow updates
    window.chartInstances = {};
    
    // Load initial data from localStorage
    dashboardData.patients = JSON.parse(localStorage.getItem('patients')) || [];
    dashboardData.doctors = JSON.parse(localStorage.getItem('doctors')) || [];
    dashboardData.appointments = JSON.parse(localStorage.getItem('appointments')) || [];
    dashboardData.bills = JSON.parse(localStorage.getItem('bills')) || [];
    
    // Revenue Chart - Calculate last 7 days revenue
    const revenueCtx = document.getElementById('revenueChart');
    if (revenueCtx) {
        const revenueData = calculateLast7DaysRevenue();
        
        // Check if we have any real data
        if (revenueData.data.some(v => v > 0)) {
            hideNoDataMessage('revenueChart');
        } else if (dashboardData.bills.length === 0) {
            showNoDataMessage('revenueChart');
            return;
        }
        
        window.chartInstances.revenue = new Chart(revenueCtx, {
            type: 'line',
            data: {
                labels: revenueData.labels,
                datasets: [{
                    label: 'Revenue (৳)',
                    data: revenueData.data,
                    borderColor: '#007bff',
                    backgroundColor: 'rgba(0, 123, 255, 0.1)',
                    borderWidth: 2,
                    fill: true,
                    tension: 0.4,
                    pointBackgroundColor: '#007bff',
                    pointBorderColor: '#fff',
                    pointBorderWidth: 2,
                    pointRadius: 5,
                    pointHoverRadius: 7
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: true,
                plugins: {
                    legend: {
                        display: true,
                        position: 'top'
                    }
                },
                scales: {
                    y: {
                        beginAtZero: true,
                        ticks: {
                            callback: function(value) {
                                return '৳' + value.toLocaleString();
                            }
                        }
                    }
                }
            }
        });
    }

    // Patient Status Chart (Pie) - Dynamic from API/localStorage
    const patientCtx = document.getElementById('patientChart');
    if (patientCtx) {
        // Destroy existing chart instance if it exists
        if (window.chartInstances.patient) {
            console.log('🔄 Destroying old patient chart...');
            window.chartInstances.patient.destroy();
            window.chartInstances.patient = null;
        }
        
        // Count patients by status (case-insensitive, handle multiple variations)
        const activePatients = dashboardData.patients.filter(p => 
            p.status && (
                p.status.toLowerCase() === 'active' || 
                p.status.toLowerCase() === 'aktiv' ||
                p.status.toLowerCase() === 'অ্যাক্টিভ'
            )
        ).length;
        
        const dischargedPatients = dashboardData.patients.filter(p => 
            p.status && (
                p.status.toLowerCase() === 'discharged' || 
                p.status.toLowerCase() === 'প্রস্থান' ||
                p.status.toLowerCase() === 'released' ||
                p.status.toLowerCase() === 'released from hospital'
            )
        ).length;
        
        // Calculate total (only active and discharged)
        const totalTracked = activePatients + dischargedPatients;
        const otherStatusPatients = dashboardData.patients.length - totalTracked;
        
        console.log('📊 Patient Chart Data:');
        console.log('   Active: ' + activePatients);
        console.log('   Discharged: ' + dischargedPatients);
        console.log('   Other/Unknown: ' + otherStatusPatients);
        console.log('   Total: ' + dashboardData.patients.length);
        
        // Only show Active and Discharged statuses (no artificial "Inactive")
        // All patients are either active or discharged
        
        window.chartInstances.patient = new Chart(patientCtx, {
            type: 'doughnut',
            data: {
                labels: ['Active', 'Discharged'],
                datasets: [{
                    data: [activePatients, dischargedPatients],
                    backgroundColor: [
                        'rgba(40, 167, 69, 0.8)',    // Green for Active
                        'rgba(220, 53, 69, 0.8)'     // Red for Discharged
                    ],
                    borderColor: [
                        '#28a745',
                        '#dc3545'
                    ],
                    borderWidth: 2
                }]
            },
            options: {
                responsive: true,
                plugins: {
                    legend: {
                        position: 'bottom'
                    },
                    tooltip: {
                        callbacks: {
                            label: function(context) {
                                return context.label + ': ' + context.parsed + ' patients';
                            }
                        }
                    }
                }
            }
        });
    }

    // Appointment Status Chart - Dynamic from localStorage
    const appointmentCtx = document.getElementById('appointmentChart');
    if (appointmentCtx) {
        const appointmentData = calculateAppointmentStatus();
        window.chartInstances.appointment = new Chart(appointmentCtx, {
            type: 'bar',
            data: {
                labels: appointmentData.labels,
                datasets: [{
                    label: 'Appointments',
                    data: appointmentData.data,
                    backgroundColor: [
                        'rgba(255, 193, 7, 0.8)',     // Yellow for Pending
                        'rgba(40, 167, 69, 0.8)',     // Green for Scheduled
                        'rgba(0, 123, 255, 0.8)',     // Blue for Completed
                        'rgba(220, 53, 69, 0.8)',     // Red for Cancelled
                        'rgba(108, 117, 125, 0.8)'    // Gray for No Show
                    ],
                    borderColor: [
                        '#ffc107',
                        '#28a745',
                        '#007bff',
                        '#dc3545',
                        '#6c757d'
                    ],
                    borderWidth: 2
                }]
            },
            options: {
                responsive: true,
                indexAxis: 'y',
                scales: {
                    x: {
                        beginAtZero: true
                    }
                }
            }
        });
    }

    // Department/Specialty Chart - Dynamic from localStorage
    const departmentCtx = document.getElementById('departmentChart');
    if (departmentCtx) {
        const departmentData = calculateDoctorsBySpecialty();
        window.chartInstances.department = new Chart(departmentCtx, {
            type: 'polarArea',
            data: {
                labels: departmentData.labels,
                datasets: [{
                    label: 'Doctors',
                    data: departmentData.data,
                    backgroundColor: [
                        'rgba(0, 123, 255, 0.6)',
                        'rgba(40, 167, 69, 0.6)',
                        'rgba(220, 53, 69, 0.6)',
                        'rgba(255, 193, 7, 0.6)',
                        'rgba(23, 162, 184, 0.6)',
                        'rgba(111, 66, 193, 0.6)'
                    ],
                    borderColor: [
                        '#007bff',
                        '#28a745',
                        '#dc3545',
                        '#ffc107',
                        '#17a2b8',
                        '#6f42c1'
                    ],
                    borderWidth: 2
                }]
            },
            options: {
                responsive: true,
                plugins: {
                    legend: {
                        position: 'bottom'
                    }
                }
            }
        });
    }
}

/* ==================== HELPER FUNCTIONS FOR DYNAMIC DATA ==================== */

function calculateLast7DaysRevenue() {
    const days = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
    const data = [0, 0, 0, 0, 0, 0, 0];
    
    // Calculate revenue from bills
    dashboardData.bills.forEach(bill => {
        if (bill.date && bill.amount) {
            const billDate = new Date(bill.date);
            const dayOfWeek = billDate.getDay();
            const index = dayOfWeek === 0 ? 6 : dayOfWeek - 1;
            data[index] += parseFloat(bill.amount) || 0;
        }
    });
    
    // If no bill data, show default pattern
    if (data.every(v => v === 0)) {
        return {
            labels: days,
            data: [5000, 6200, 5500, 7100, 6300, 5200, 4800]
        };
    }
    
    return { labels: days, data };
}

function calculateAppointmentStatus() {
    let pending = 0, scheduled = 0, completed = 0, cancelled = 0, noShow = 0;
    
    // Get list of deleted appointments
    const deletedAppointments = JSON.parse(localStorage.getItem('deletedAppointments')) || [];
    
    dashboardData.appointments.forEach(apt => {
        // Skip deleted appointments
        if (deletedAppointments.includes(apt.id)) {
            return;
        }
        const status = (apt.status || '').toLowerCase().trim();
        if (status === 'completed') completed++;
        else if (status === 'cancelled') cancelled++;
        else if (status === 'no_show' || status === 'no show') noShow++;
        else if (status === 'scheduled') scheduled++;
        else if (status === 'pending') pending++;
        else scheduled++; // Default fallback
    });
    
    console.log('📊 Appointment Status Breakdown:', { pending, scheduled, completed, cancelled, noShow });
    
    return {
        labels: ['Pending', 'Scheduled', 'Completed', 'Cancelled', 'No Show'],
        data: [pending, scheduled, completed, cancelled, noShow]
    };
}

function calculateDoctorsBySpecialty() {
    const specialties = {};
    
    dashboardData.doctors.forEach(doctor => {
        const specialty = doctor.specialty || 'General';
        specialties[specialty] = (specialties[specialty] || 0) + 1;
    });
    
    const labels = Object.keys(specialties);
    const data = Object.values(specialties);
    
    // If no doctor data, return default
    if (labels.length === 0) {
        return {
            labels: ['Cardiology', 'Pediatrics', 'Orthopedics'],
            data: [2, 2, 2]
        };
    }
    
    return { labels, data };
}

/* ==================== LOAD DASHBOARD DATA ==================== */

function initializeDefaultData() {
    // No longer using hardcoded doctors - data comes from database API
}

function loadDashboardData() {
    try {
        // Initialize default data if needed
        initializeDefaultData();
        
        // Store old doctor availability status before reload
        const oldDoctorsMap = {};
        dashboardData.doctors.forEach(doc => {
            if (doc.available !== undefined) {
                oldDoctorsMap[doc.id] = doc.available;
            }
        });
        
        // Load all data from localStorage
        dashboardData.patients = JSON.parse(localStorage.getItem('patients')) || [];
        let newDoctors = JSON.parse(localStorage.getItem('doctors')) || [];
        
        // Load appointments from localStorage (backend now filters cancelled)
        dashboardData.appointments = JSON.parse(localStorage.getItem('appointments')) || [];
        console.log('📦 Loaded from localStorage: ' + dashboardData.appointments.length + ' appointments');
        
        dashboardData.bills = JSON.parse(localStorage.getItem('bills')) || [];
        
        // Restore availability status for doctors
        dashboardData.doctors = newDoctors.map(doc => {
            if (oldDoctorsMap[doc.id] !== undefined) {
                doc.available = oldDoctorsMap[doc.id];
            }
            return doc;
        });
        
        // Also try to load from database API (which now filters cancelled)
        loadDoctorsFromDatabase();
        loadAppointmentsFromDatabase();
        loadPatientsFromDatabase();  // ✅ NEW: Fetch patients from API to get current status
        
        // Update stats and UI
        updateStatistics();
        updateActiveDoctorsCount();
        updateActivityLog();
        updateCharts();
        updateNotificationBadges();
        
    } catch (error) {
        console.warn('Error in loadDashboardData:', error);
    }
}

function loadDoctorsFromDatabase() {
    // Skip API call if using file:// protocol (local testing)
    if (window.location.protocol === 'file:') {
        loadStaffFromLocalStorage();
        return;
    }
    
    // Try to fetch doctors from API with absolute URL
    fetch('http://localhost/Astamika/backend/api/doctors.php?action=list')
        .then(response => response.json())
        .then(data => {
            if (data.success && data.data && Array.isArray(data.data)) {
                // Format API response to match our data structure
                dashboardData.doctors = data.data.map(doc => ({
                    id: doc.id || 'D' + doc.id,
                    name: doc.name || (doc.first_name && doc.last_name ? `${doc.first_name} ${doc.last_name}` : 'Unknown'),
                    email: doc.email || '',
                    phone: doc.phone || '',
                    specialty: doc.specialty || 'General',
                    qualification: doc.qualification || '',
                    status: (doc.status || 'active').toLowerCase()
                }));
                
                // Save to localStorage as backup
                localStorage.setItem('doctors', JSON.stringify(dashboardData.doctors));
                
                updateStatistics();
                updateCharts();
            }
        })
        .catch(error => {
            // Keep using localStorage data if API fails
            loadStaffFromLocalStorage();
        });
}

function loadStaffFromLocalStorage() {
    // Load staff from localStorage as fallback
    const staffStr = localStorage.getItem('staff');
    if (staffStr) {
        try {
            const staff = JSON.parse(staffStr);
            // Convert staff to doctors format if needed
            if (staff && staff.length > 0) {
                dashboardData.doctors = staff.map(s => ({
                    id: s.id || 'S' + s.id,
                    name: `${s.first_name} ${s.last_name}`,
                    email: s.email || '',
                    phone: s.phone || '',
                    specialty: s.role_title || 'Staff',
                    qualification: '',
                    status: (s.status || 'active').toLowerCase()
                }));
                updateStatistics();
                updateCharts();
            }
        } catch (e) {
            // Silent fail
        }
    }
}

function loadAppointmentsFromDatabase() {
    // Skip API call if using file:// protocol (local testing)
    if (window.location.protocol === 'file:') {
        return;
    }
    
    // Check if user is authenticated
    const user = localStorage.getItem('user') || localStorage.getItem('astamika_user') || 
                 sessionStorage.getItem('user') || sessionStorage.getItem('astamika_user');
    
    if (!user) return;
    
    // Try to fetch appointments from API with absolute URL
    fetch('http://localhost/Astamika/backend/api/appointments.php', {
        method: 'GET',
        headers: {
            'Content-Type': 'application/json'
        }
    })
    .then(response => response.json())
    .then(data => {
        if (data.success && data.data && Array.isArray(data.data)) {
            console.log('🔄 API returned ' + data.data.length + ' appointments (cancelled already filtered by backend)');
            
            // Format API response to match our data structure
            dashboardData.appointments = data.data.map(apt => {
                const timeDisplay = formatTimeForDisplay(apt.appointment_time);
                return {
                    id: apt.id,
                    patientName: apt.patient_name || apt.pending_patient_name || 'Unknown Patient',
                    patientId: apt.patient_id,
                    patientPhone: apt.patient_phone || apt.pending_patient_phone,
                    patientEmail: apt.patient_email || apt.pending_patient_email,
                    doctorName: apt.doctor_name ? `Dr. ${apt.doctor_name}` : 'Unknown Doctor',
                    doctorId: apt.doctor_id,
                    date: apt.appointment_date || 'N/A',
                    appointment_date: apt.appointment_date,
                    time: timeDisplay,
                    appointment_time: apt.appointment_time,
                    status: apt.status ? apt.status.charAt(0).toUpperCase() + apt.status.slice(1) : 'Pending',
                    reasonVisit: apt.reason_for_visit || '',
                    reason_for_visit: apt.reason_for_visit || '',
                    createdAt: apt.created_at
                };
            });
            
            // Save to localStorage as backup
            localStorage.setItem('appointments', JSON.stringify(dashboardData.appointments));
            console.log('💾 Saved ' + dashboardData.appointments.length + ' appointments to localStorage');
            
            updateNotificationBadges();
        }
    })
    .catch(error => {
        // Keep using localStorage data if API fails
    });
}

// ✅ NEW FUNCTION: Load patients from database to ensure chart has current status data
function loadPatientsFromDatabase() {
    // Skip API call if using file:// protocol (local testing)
    if (window.location.protocol === 'file:') {
        return;
    }
    
    // Try to fetch patients from API with absolute URL
    fetch('http://localhost/Astamika/backend/api/patients.php?action=list')
        .then(response => response.json())
        .then(data => {
            if (data.success && data.data && Array.isArray(data.data)) {
                console.log('🔄 API returned ' + data.data.length + ' patients');
                
                // Format API response to match our data structure
                dashboardData.patients = data.data.map(pat => ({
                    id: pat.id,
                    name: `${pat.first_name || ''} ${pat.last_name || ''}`.trim(),
                    firstName: pat.first_name,
                    lastName: pat.last_name,
                    email: pat.email || '',
                    phone: pat.phone || '',
                    age: pat.age,
                    gender: pat.gender || '',
                    status: pat.status || 'active',  // ✅ GET ACTUAL STATUS FROM DB
                    bloodGroup: pat.blood_group || '',
                    address: pat.address || '',
                    medicalHistory: pat.medical_history || '',
                    registrationNumber: pat.registration_number || '',
                    lastVisit: pat.last_visit
                }));
                
                // Save to localStorage as backup
                localStorage.setItem('patients', JSON.stringify(dashboardData.patients));
                console.log('💾 Saved ' + dashboardData.patients.length + ' patients to localStorage');
                console.log('   Active: ' + dashboardData.patients.filter(p => p.status === 'active').length);
                console.log('   Discharged: ' + dashboardData.patients.filter(p => p.status === 'discharged').length);
                
                // Update charts with fresh data
                updateStatistics();
                updateCharts();
            }
        })
        .catch(error => {
            console.warn('Error loading patients from API:', error);
            // Keep using localStorage data if API fails
        });
}

function formatTimeForDisplay(timeStr) {
    if (!timeStr || timeStr === 'N/A') return 'N/A';
    
    // Handle HH:MM format (24-hour)
    if (typeof timeStr === 'string' && timeStr.match(/^\d{2}:\d{2}/)) {
        const parts = timeStr.split(':');
        const hour = parseInt(parts[0]);
        const minute = parts[1];
        const ampm = hour >= 12 ? 'PM' : 'AM';
        const displayHour = hour > 12 ? hour - 12 : (hour === 0 ? 12 : hour);
        return `${displayHour}:${minute} ${ampm}`;
    }
    
    return timeStr;
}

function updateStatistics() {
    // Calculate statistics
    const totalPatients = dashboardData.patients.length;
    
    // Count doctors - ALWAYS check status field (available property is secondary)
    const activeDoctors = dashboardData.doctors.filter(d => {
        // Primary: Check status field (from localStorage)
        const statusCheck = (d.status === 'active' || d.status === 'Active');
        
        // Secondary: Check available property (from doctor-availability.html)
        const availableCheck = d.available === true;
        
        // Return true if EITHER condition is met (status OR available)
        return statusCheck || availableCheck;
    }).length;
    
    const activePatients = dashboardData.patients.filter(p => p.status === 'active' || p.status === 'Active').length;
    const totalRevenue = dashboardData.bills.reduce((sum, b) => sum + (parseFloat(b.amount) || 0), 0);
    
    // Update stat cards using IDs
    const totalPatientsEl = document.getElementById('totalPatients');
    const activeDoctorsEl = document.getElementById('activeDoctors');
    const activePatientsEl = document.getElementById('activePatients');
    const revenueEl = document.getElementById('dashboardRevenue');
    
    if (totalPatientsEl) totalPatientsEl.textContent = totalPatients;
    if (activeDoctorsEl) activeDoctorsEl.textContent = activeDoctors;
    if (activePatientsEl) activePatientsEl.textContent = activePatients;
    if (revenueEl) revenueEl.textContent = '৳' + totalRevenue.toLocaleString();
}

// Update active doctors count from localStorage changes
function updateActiveDoctorsCount() {
    // Try to fetch from API first (database source of truth) with absolute URL
    fetch('http://localhost/Astamika/backend/api/active-doctors.php')
        .then(response => response.json())
        .then(data => {
            if (data.success && data.count !== undefined) {
                const activeDoctorsEl = document.getElementById('activeDoctors');
                if (activeDoctorsEl) {
                    activeDoctorsEl.textContent = data.count;
                }
            } else {
                // Fallback to localStorage if API fails
                fallbackActiveDoctorsCount();
            }
        })
        .catch(error => {
            // Fallback to localStorage if API request fails
            fallbackActiveDoctorsCount();
        });
}

function fallbackActiveDoctorsCount() {
    // Get doctors from localStorage as fallback
    const doctors = JSON.parse(localStorage.getItem('doctors')) || [];
    
    // Count active doctors
    const activeCount = doctors.filter(d => {
        return (d.status === 'active' || d.status === 'Active');
    }).length;
    
    // Update the element
    const activeDoctorsEl = document.getElementById('activeDoctors');
    if (activeDoctorsEl) {
        activeDoctorsEl.textContent = activeCount;
    }
}

// Fetch patient count from API for real-time accuracy
function fetchPatientCountFromAPI() {
    // Skip API call if using file:// protocol (local testing)
    if (window.location.protocol === 'file:') {
        return;
    }
    
    // Try to fetch patient count from API with absolute URL
    fetch('http://localhost/Astamika/backend/api/patients.php?action=count')
        .then(response => response.json())
        .then(data => {
            if (data.success) {
                // Update Total Patients (active + discharged)
                const totalPatientsEl = document.getElementById('totalPatients');
                if (totalPatientsEl && data.total_count !== undefined) {
                    const currentValue = totalPatientsEl.textContent;
                    if (currentValue !== data.total_count.toString()) {
                        console.log('📊 Total patient count: ' + data.total_count);
                        totalPatientsEl.textContent = data.total_count;
                    }
                }
                
                // Update Active Patients (only active)
                const activePatientsEl = document.getElementById('activePatients');
                if (activePatientsEl && data.active_count !== undefined) {
                    const currentValue = activePatientsEl.textContent;
                    if (currentValue !== data.active_count.toString()) {
                        console.log('✅ Active patient count: ' + data.active_count);
                        activePatientsEl.textContent = data.active_count;
                    }
                }
            }
        })
        .catch(error => {
            // Silently fail if API is unavailable - use localStorage as fallback
            console.log('ℹ️ Using localStorage for patient count (API unavailable)');
        });
}

function updateActivityLog() {
    const tbody = document.querySelector('#activityTable tbody');
    if (!tbody) return;
    
    const activities = [];
    
    // Add patient activities
    dashboardData.patients.forEach(p => {
        if (p.dateAdded) {
            activities.push({
                time: new Date(p.dateAdded).toLocaleString('en-US'),
                activity: `Patient Added - ${p.name || 'Patient'}`,
                user: 'Reception',
                status: 'Success'
            });
        }
    });
    
    // Add appointment activities - with proper data display
    dashboardData.appointments.forEach(a => {
        if (a.date) {
            // Get proper appointment ID (should always exist, but fallback just in case)
            const appointmentId = a.id || 'APT-' + Date.now();
            
            // Get patient and doctor names - handle both data structures
            const patientName = a.patientName || 'Unknown Patient';
            const doctorName = a.doctorName || 'Unknown Doctor';
            const appointmentDate = a.date || 'N/A';
            const appointmentTime = a.time || 'N/A';
            
            activities.push({
                time: new Date(a.createdAt || a.date).toLocaleString('en-US'),
                activity: `[${appointmentId}] - ${patientName} with Dr. ${doctorName} on ${appointmentDate} at ${appointmentTime}`,
                user: 'Patient Portal',
                status: a.status || 'Pending',
                appointmentId: appointmentId
            });
        }
    });
    
    // Add billing activities
    dashboardData.bills.forEach(b => {
        if (b.date) {
            activities.push({
                time: new Date(b.date).toLocaleString('en-US'),
                activity: `Bill Generated - ${b.patientName || 'Patient'}`,
                user: 'Accounts',
                status: b.status === 'Paid' ? 'Success' : 'Pending'
            });
        }
    });
    
    // Sort and limit to 10 recent activities
    activities.sort((a, b) => new Date(b.time) - new Date(a.time));
    const recentActivities = activities.slice(0, 10);
    
    if (recentActivities.length === 0) {
        tbody.innerHTML = '<tr><td colspan="4" class="text-center text-muted py-3">No activities yet. Submit an appointment or feedback to see activity here.</td></tr>';
        return;
    }
    
    tbody.innerHTML = recentActivities.map(a => `
        <tr>
            <td><small>${a.time}</small></td>
            <td><small>${a.activity}</small></td>
            <td><small>${a.user}</small></td>
            <td><span class="badge ${a.status === 'Success' || a.status === 'Paid' ? 'bg-success' : a.status === 'Scheduled' ? 'bg-info' : 'bg-warning'}">${a.status}</span></td>
        </tr>
    `).join('');
}

function updateCharts() {
    try {
        // Destroy all old chart instances first to avoid overlapping data
        if (window.chartInstances) {
            console.log('🔄 Clearing old charts...');
            if (window.chartInstances.revenue) {
                window.chartInstances.revenue.destroy();
                window.chartInstances.revenue = null;
            }
            if (window.chartInstances.patient) {
                window.chartInstances.patient.destroy();
                window.chartInstances.patient = null;
            }
            if (window.chartInstances.appointment) {
                window.chartInstances.appointment.destroy();
                window.chartInstances.appointment = null;
            }
        }
        
        // Re-render charts with fresh data
        renderCharts();
        
    } catch (error) {
        console.warn('Error in updateCharts:', error);
    }
}

function updateNotificationBadges() {
    try {
        console.log('🔔 Updating notification badge');
        
        // FIRST: Try dashboard data
        const dashboardPending = dashboardData.appointments.filter(a => {
            const status = (a.status || '').toLowerCase().trim();
            return status === 'pending';
        }).length;
        
        console.log('📈 Dashboard pending count:', dashboardPending);
        
        // SECOND: Try localStorage if dashboard is empty
        const localAppointments = JSON.parse(localStorage.getItem('appointments')) || [];
        const localPending = localAppointments.filter(a => {
            const status = (a.status || '').toLowerCase().trim();
            return status === 'pending';
        }).length;
        
        console.log('💾 Local localStorage pending count:', localPending);
        
        // Use best available count
        let finalCount = dashboardPending;
        if (finalCount === 0 && localPending > 0) {
            finalCount = localPending;
            console.log('⚠️ Using localPending count:', localPending);
        }
        
        console.log('🎯 FINAL NOTIFICATION COUNT (PENDING ONLY):', finalCount);
        
        // Update the badge with FINAL COUNT
        const notificationBadgeEl = document.getElementById('notificationCount');
        if (notificationBadgeEl) {
            notificationBadgeEl.textContent = finalCount;
            notificationBadgeEl.style.display = 'flex';
            console.log('✅ Badge updated to:', finalCount);
        }
        
        // Update messages count
        const messages = JSON.parse(localStorage.getItem('messages')) || [];
        const unreadMessages = messages.filter(m => !m.read).length;
        
        const messageBadgeEl = document.getElementById('messageCount');
        if (messageBadgeEl) {
            messageBadgeEl.textContent = unreadMessages;
            // Always show the badge (even if 0)
            messageBadgeEl.style.display = 'flex';
        }

        // Update notification list in dropdown
        updateNotificationList(finalCount);
        
        // Update message list in dropdown
        updateMessageList(unreadMessages, messages);
    } catch (error) {
        // Silent fail
    }
}

function updateNotificationList(count) {
    try {
        const notificationList = document.getElementById('notificationList');
        if (!notificationList) return;

        // Get list of deleted appointments
        const deletedAppointments = JSON.parse(localStorage.getItem('deletedAppointments')) || [];

        // Get pending appointments from FIRST dashboard data
        let pendingAppointments = dashboardData.appointments.filter(a => {
            const status = (a.status || '').toLowerCase();
            // Filter out deleted appointments
            return !deletedAppointments.includes(a.id) && (status === 'scheduled' || status === 'pending');
        });
        
        // If empty, TRY localStorage
        if (pendingAppointments.length === 0) {
            const localAppointments = JSON.parse(localStorage.getItem('appointments')) || [];
            pendingAppointments = localAppointments.filter(a => {
                const status = (a.status || '').toLowerCase();
                // Filter out deleted appointments
                return !deletedAppointments.includes(a.id) && (status === 'scheduled' || status === 'pending');
            });
        }
        
        // Limit to last 5 most recent
        pendingAppointments = pendingAppointments.slice(-5).reverse();

        if (pendingAppointments.length === 0) {
            notificationList.innerHTML = '<p class="text-muted text-center py-3">No pending appointments</p>';
            return;
        }

        notificationList.innerHTML = pendingAppointments.map(apt => {
            // Build appointment detail string
            const appointmentId = apt.id ? `<small class="text-muted">[${apt.id}]</small>` : '';
            const patientName = apt.patientName || 'Unknown Patient';
            const doctorName = apt.doctorName || 'Unknown Doctor';
            const appointmentDate = apt.date || 'No date';
            const appointmentTime = apt.time || 'No time';
            
            return `
                <div class="notification-item p-2 border-bottom" style="cursor: pointer;">
                    <div class="d-flex justify-content-between align-items-start">
                        <div style="flex: 1;">
                            <p class="mb-1 small"><strong>${patientName}</strong> ${appointmentId}</p>
                            <p class="mb-1 small text-muted">Dr. ${doctorName}</p>
                            <p class="mb-0 small text-muted"><i class="fas fa-calendar"></i> ${appointmentDate} at ${appointmentTime}</p>
                        </div>
                        <span class="badge bg-warning text-dark">${apt.status || 'Pending'}</span>
                    </div>
                </div>
            `;
        }).join('');
    } catch (error) {
        // Silent fail
    }
}

function updateMessageList(count, messages) {
    try {
        const messageList = document.getElementById('messageList');
        if (!messageList) return;

        if (count === 0 && messages.length === 0) {
            messageList.innerHTML = '<p class="text-muted text-center py-3">No messages</p>';
            return;
        }

        const unreadMessages = messages.filter(m => !m.read).slice(0, 5); // Show only first 5 unread
        
        if (unreadMessages.length === 0) {
            messageList.innerHTML = '<p class="text-muted text-center py-3">No unread messages</p>';
            return;
        }

        messageList.innerHTML = unreadMessages.map((msg, idx) => `
            <div class="message-item p-2 border-bottom">
                <div class="d-flex justify-content-between align-items-start">
                    <div style="flex: 1;">
                        <p class="mb-1 small"><strong>${msg.from || 'Unknown Sender'}</strong></p>
                        <p class="mb-1 small">${msg.subject || 'No subject'}</p>
                        <p class="mb-0 small text-muted">${msg.date || new Date().toLocaleDateString()}</p>
                    </div>
                    <i class="fas fa-envelope text-primary small"></i>
                </div>
            </div>
        `).join('');
    } catch (error) {
        // Silent fail
    }
}

function toggleNotificationDropdown() {
    const notificationPanel = document.getElementById('notificationPanel');
    const messagePanel = document.getElementById('messagePanel');
    
    if (notificationPanel) {
        const isVisible = notificationPanel.style.display !== 'none';
        notificationPanel.style.display = isVisible ? 'none' : 'block';
    }
    
    // Close message dropdown if open
    if (messagePanel) {
        messagePanel.style.display = 'none';
    }
}

function toggleMessageDropdown() {
    const messagePanel = document.getElementById('messagePanel');
    const notificationPanel = document.getElementById('notificationPanel');
    
    if (messagePanel) {
        const isVisible = messagePanel.style.display !== 'none';
        messagePanel.style.display = isVisible ? 'none' : 'block';
    }
    
    // Close notification dropdown if open
    if (notificationPanel) {
        notificationPanel.style.display = 'none';
    }
}

function closeNotificationDropdown() {
    const notificationPanel = document.getElementById('notificationPanel');
    if (notificationPanel) {
        notificationPanel.style.display = 'none';
    }
}

function closeMessageDropdown() {
    const messagePanel = document.getElementById('messagePanel');
    if (messagePanel) {
        messagePanel.style.display = 'none';
    }
}

/* ==================== UTILITY FUNCTIONS ==================== */

// Show notification when doctor availability changes
function showDoctorAvailabilityNotification(changeData) {
    const alertDiv = document.createElement('div');
    const statusText = changeData.new_status === 'active' ? 'is now Available ✓' : 'is now Not Available ✗';
    const alertClass = changeData.new_status === 'active' ? 'alert-success' : 'alert-warning';
    
    alertDiv.className = `alert ${alertClass} alert-dismissible fade show`;
    alertDiv.innerHTML = `
        <i class="fas fa-${changeData.new_status === 'active' ? 'check-circle' : 'times-circle'}"></i>
        <strong>${changeData.doctor_name}</strong> ${statusText}
        <button type="button" class="btn-close" data-bs-dismiss="alert"></button>
    `;
    
    alertDiv.style.position = 'fixed';
    alertDiv.style.top = '80px';
    alertDiv.style.right = '20px';
    alertDiv.style.zIndex = '9999';
    alertDiv.style.minWidth = '350px';
    
    document.body.appendChild(alertDiv);
    
    // Auto-dismiss after 4 seconds
    setTimeout(() => {
        if (alertDiv.parentElement) {
            alertDiv.remove();
        }
    }, 4000);
}

function capitalizeRole(role) {
    if (!role) return 'Administrator';
    return role
        .split('_')
        .map(word => word.charAt(0).toUpperCase() + word.slice(1))
        .join(' ');
}

function formatCurrency(amount) {
    return '৳' + amount.toLocaleString('en-IN', {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2
    });
}

function formatDate(date) {
    return new Date(date).toLocaleDateString('en-IN', {
        year: 'numeric',
        month: 'long',
        day: 'numeric'
    });
}

function formatTime(time) {
    return new Date(`2025-01-01 ${time}`).toLocaleTimeString('en-IN', {
        hour: '2-digit',
        minute: '2-digit',
        hour12: true
    });
}

/* ==================== PRINT FUNCTIONALITY ==================== */

function printDashboard() {
    window.print();
}

/* ==================== ERROR HANDLING ==================== */

window.addEventListener('error', function(e) {
    // Silent fail
});
