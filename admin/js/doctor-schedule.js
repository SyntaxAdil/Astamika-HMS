let schedules = [];
let doctors = [];

document.addEventListener('DOMContentLoaded', function() {
    const user = requireAuth();
    if (!user) return;
    updateUserInfo(user);
    loadScheduleData();
});

// Schedule Data Loading
function loadScheduleData() {
    console.log('Loading schedule data...');
    console.log('Current window.location.origin:', window.location.origin);
    console.log('Current window.location.pathname:', window.location.pathname);
    
    // Use absolute path for better reliability
    const apiBase = window.location.origin + '/Astamika/backend/api';
    console.log('API Base URL:', apiBase);
    
    // Load both doctors and schedules from the doctor-schedule API
    fetch(apiBase + '/doctor-schedule.php?action=get-schedule')
        .then(response => {
            console.log('Doctor Schedule API response status:', response.status);
            console.log('Doctor Schedule API response URL:', response.url);
            if (!response.ok) {
                throw new Error('API Error: ' + response.status + ' ' + response.statusText);
            }
            return response.json();
        })
        .then(data => {
            console.log('Doctor Schedule API data:', data);
            if (data.success && Array.isArray(data.data)) {
                // Extract doctors from the schedule data
                doctors = data.data.filter(d => d.status !== 'inactive');
                console.log('✅ Doctors loaded:', doctors.length + ' active doctors');
                
                // Store schedules by doctor ID
                schedules = {};
                data.data.forEach(doc => {
                    schedules[doc.id] = doc.schedule || {};
                });
                console.log('✅ Schedules loaded for ' + Object.keys(schedules).length + ' doctors');
                
                // Populate dropdown and render
                populateDoctorSelect();
                renderSchedules();
            } else {
                throw new Error('Failed to load schedule data: ' + (data.message || 'Unknown error'));
            }
        })
        .catch(error => {
            console.error('❌ Error loading schedule data:', error);
            showNotification('Error loading schedule data: ' + error.message, 'error');
            // Fallback to empty schedules
            renderSchedules();
        });
}

function populateDoctorSelect() {
    const select = document.getElementById('scheduleDoctor');
    if (!select) return;
    
    select.innerHTML = '<option value="">Choose Doctor</option>' + 
        doctors.map(d => `<option value="${d.id}">${d.name}</option>`).join('');
}

function renderSchedules() {
    const tbody = document.getElementById('scheduleTableBody');
    if (!tbody) return;
    
    if (doctors.length === 0) {
        tbody.innerHTML = '<tr><td colspan="9" class="text-center">No doctors found</td></tr>';
        return;
    }
    
    tbody.innerHTML = doctors.map(doctor => {
        const docSchedules = schedules[doctor.id] || {};
        const days = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
        
        return `
            <tr>
                <td><strong>${doctor.name}</strong></td>
                <td>${doctor.specialty || 'General'}</td>
                ${days.map(day => {
                    const sched = docSchedules[day];
                    let timeStr = '-';
                    if (sched) {
                        if (typeof sched === 'string') {
                            // Format: "09:00 - 17:00"
                            timeStr = sched;
                        } else if (sched.start_time && sched.end_time) {
                            // Format: {start_time: "09:00:00", end_time: "17:00:00"}
                            const start = sched.start_time.substring(0, 5); // "09:00"
                            const end = sched.end_time.substring(0, 5); // "17:00"
                            timeStr = `${start} - ${end}`;
                        }
                    }
                    return `<td>${timeStr}</td>`;
                }).join('')}
                <td>
                    <button class="btn btn-sm btn-info" onclick="editSchedule('${doctor.id}')" data-bs-toggle="modal" data-bs-target="#scheduleModal">
                        <i class="fas fa-edit"></i>
                    </button>
                </td>
            </tr>
        `;
    }).join('');
}

function editSchedule(doctorId) {
    const doctor = doctors.find(d => d.id == doctorId);
    const docSchedules = schedules[doctorId] || {};
    
    if (!doctor) {
        console.error('Doctor not found:', doctorId);
        return;
    }
    
    // Update modal title with doctor name
    const modalTitle = document.getElementById('modalTitle');
    const doctorNameDisplay = document.getElementById('doctorNameDisplay');
    if (modalTitle) {
        modalTitle.textContent = 'Set Doctor Schedule';
    }
    if (doctorNameDisplay) {
        doctorNameDisplay.textContent = `for Dr. ${doctor.name} (${doctor.specialty || 'General'})`;
        doctorNameDisplay.style.display = 'inline';
    }
    
    // Set doctor in select
    const doctorSelect = document.getElementById('scheduleDoctor');
    if (doctorSelect) {
        doctorSelect.value = doctorId;
        doctorSelect.disabled = true; // Disable when editing
    }
    
    // Clear all day checkboxes first
    ['mon', 'tue', 'wed', 'thu', 'fri', 'sat'].forEach(day => {
        const checkbox = document.getElementById(day);
        if (checkbox) checkbox.checked = false;
    });
    
    if (Object.keys(docSchedules).length > 0) {
        // Set times and days from database
        const dayMap = { 
            'mon': 'Monday', 
            'tue': 'Tuesday', 
            'wed': 'Wednesday', 
            'thu': 'Thursday', 
            'fri': 'Friday', 
            'sat': 'Saturday' 
        };
        
        let startTime = '09:00';
        let endTime = '17:00';
        
        Object.entries(dayMap).forEach(([shortDay, fullDay]) => {
            if (docSchedules[fullDay]) {
                const checkbox = document.getElementById(shortDay);
                if (checkbox) checkbox.checked = true;
                
                let scheduleData = docSchedules[fullDay];
                
                if (typeof scheduleData === 'string') {
                    // Parse "09:00 - 17:00" format
                    const parts = scheduleData.split(' - ');
                    if (parts.length === 2) {
                        startTime = parts[0];
                        endTime = parts[1];
                    }
                } else if (scheduleData.start_time && scheduleData.end_time) {
                    // Handle both "HH:MM" and "HH:MM:SS" formats
                    startTime = scheduleData.start_time.substring(0, 5);
                    endTime = scheduleData.end_time.substring(0, 5);
                }
            }
        });
        
        // Set the time inputs
        const startTimeInput = document.getElementById('startTime');
        const endTimeInput = document.getElementById('endTime');
        if (startTimeInput) startTimeInput.value = startTime;
        if (endTimeInput) endTimeInput.value = endTime;
    } else {
        // Reset to defaults for new schedule
        const startTimeInput = document.getElementById('startTime');
        const endTimeInput = document.getElementById('endTime');
        if (startTimeInput) startTimeInput.value = '09:00';
        if (endTimeInput) endTimeInput.value = '17:00';
        
        // Default working days (Monday to Friday)
        ['mon', 'tue', 'wed', 'thu', 'fri'].forEach(day => {
            const checkbox = document.getElementById(day);
            if (checkbox) checkbox.checked = true;
        });
    }
    
    // Set consultation duration
    const durationInput = document.getElementById('consultationDuration');
    if (durationInput) durationInput.value = '30';
}

function saveSchedule() {
    const doctorId = document.getElementById('scheduleDoctor').value;
    if (!doctorId) {
        showNotification('Please select a doctor', 'warning');
        return;
    }

    const startTime = document.getElementById('startTime').value;
    const endTime = document.getElementById('endTime').value;
    
    if (!startTime || !endTime) {
        showNotification('Please set start and end times', 'warning');
        return;
    }
    
    if (startTime >= endTime) {
        showNotification('End time must be after start time', 'warning');
        return;
    }

    const workingDays = {};
    const dayMap = { 
        'mon': 'Monday', 
        'tue': 'Tuesday', 
        'wed': 'Wednesday', 
        'thu': 'Thursday', 
        'fri': 'Friday', 
        'sat': 'Saturday' 
    };
    
    let hasSelectedDays = false;
    ['mon', 'tue', 'wed', 'thu', 'fri', 'sat'].forEach(day => {
        const checkbox = document.getElementById(day);
        if (checkbox && checkbox.checked) {
            const fullDayName = dayMap[day];
            workingDays[fullDayName] = startTime + ' - ' + endTime;
            hasSelectedDays = true;
        }
    });
    
    if (!hasSelectedDays) {
        showNotification('Please select at least one working day', 'warning');
        return;
    }

    // Save to database
    const payload = {
        doctor_id: parseInt(doctorId),
        schedules: workingDays
    };
    console.log('Sending schedule payload:', payload);
    
    // Show loading state
    const saveButton = event.target;
    const originalText = saveButton.innerHTML;
    saveButton.disabled = true;
    saveButton.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Saving...';
    
    // Use absolute path for better reliability
    const apiBase = window.location.origin + '/Astamika/backend/api';
    
    fetch(apiBase + '/doctor-schedule.php?action=save-schedule', {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json'
        },
        body: JSON.stringify(payload)
    })
    .then(response => {
        if (!response.ok) throw new Error('API Error: ' + response.status + ' ' + response.statusText);
        return response.json();
    })
    .then(data => {
        saveButton.disabled = false;
        saveButton.innerHTML = originalText;
        
        if (data.success) {
            // Update local schedules
            schedules[doctorId] = workingDays;
            renderSchedules();
            
            // Close modal
            const modal = document.getElementById('scheduleModal');
            if (modal) {
                const modalInstance = bootstrap.Modal.getInstance(modal);
                if (modalInstance) {
                    modalInstance.hide();
                }
            }
            
            // Re-enable doctor select
            const doctorSelect = document.getElementById('scheduleDoctor');
            if (doctorSelect) doctorSelect.disabled = false;
            
            // Clear doctor name display
            const doctorNameDisplay = document.getElementById('doctorNameDisplay');
            if (doctorNameDisplay) {
                doctorNameDisplay.textContent = '';
                doctorNameDisplay.style.display = 'none';
            }
            
            showNotification('✅ Schedule saved successfully!', 'success');
        } else {
            console.error('API Error:', data);
            showNotification('Error saving schedule: ' + (data.message || 'Unknown error'), 'error');
        }
    })
    .catch(error => {
        saveButton.disabled = false;
        saveButton.innerHTML = originalText;
        console.error('Network Error:', error);
        showNotification('Error saving schedule: ' + error.message, 'error');
    });
}

function resetScheduleForm() {
    // Re-enable doctor select when modal is closed
    const doctorSelect = document.getElementById('scheduleDoctor');
    if (doctorSelect) {
        doctorSelect.disabled = false;
        doctorSelect.value = '';
    }
    
    // Clear modal title display
    const modalTitle = document.getElementById('modalTitle');
    const doctorNameDisplay = document.getElementById('doctorNameDisplay');
    if (modalTitle) {
        modalTitle.textContent = 'Set Doctor Schedule';
    }
    if (doctorNameDisplay) {
        doctorNameDisplay.textContent = '';
        doctorNameDisplay.style.display = 'none';
    }
    
    // Clear all inputs
    const startTimeInput = document.getElementById('startTime');
    const endTimeInput = document.getElementById('endTime');
    const durationInput = document.getElementById('consultationDuration');
    
    if (startTimeInput) startTimeInput.value = '09:00';
    if (endTimeInput) endTimeInput.value = '17:00';
    if (durationInput) durationInput.value = '30';
    
    // Uncheck all days
    ['mon', 'tue', 'wed', 'thu', 'fri', 'sat'].forEach(day => {
        const checkbox = document.getElementById(day);
        if (checkbox) checkbox.checked = false;
    });
}

// Utility Functions
function showNotification(message, type = 'info') {
    // Try to use Bootstrap toast if available
    const toastContainer = document.getElementById('toastContainer');
    if (toastContainer) {
        const toastEl = document.createElement('div');
        toastEl.className = `toast align-items-center text-white bg-${type === 'error' ? 'danger' : type === 'warning' ? 'warning' : type === 'success' ? 'success' : 'info'} border-0`;
        toastEl.setAttribute('role', 'alert');
        toastEl.innerHTML = `
            <div class="d-flex">
                <div class="toast-body">${message}</div>
                <button type="button" class="btn-close btn-close-white me-2 m-auto" data-bs-dismiss="toast"></button>
            </div>
        `;
        toastContainer.appendChild(toastEl);
        const toast = new bootstrap.Toast(toastEl);
        toast.show();
        
        // Remove element after hidden
        toastEl.addEventListener('hidden.bs.toast', () => toastEl.remove());
    } else {
        // Fallback to alert
        alert(message);
    }
}

function toggleUserDropdown() {
    const dropdown = document.getElementById('userDropdown');
    if (dropdown) {
        dropdown.classList.toggle('show');
    }
}

function logoutUser() {
    if (confirm('Are you sure you want to logout?')) {
        logout();
    }
}

function toggleSubmenu(element) {
    element.parentElement.classList.toggle('expanded');
    const submenu = element.parentElement.querySelector('.nav-submenu');
    if (submenu) submenu.classList.toggle('show');
}

// Event Listeners
document.addEventListener('DOMContentLoaded', function() {
    // Setup modal reset listener
    const scheduleModal = document.getElementById('scheduleModal');
    if (scheduleModal) {
        scheduleModal.addEventListener('hidden.bs.modal', resetScheduleForm);
    }
    
    // Close dropdowns when clicking outside
    document.addEventListener('click', function(e) {
        if (!e.target.closest('.user-info')) {
            const dropdown = document.getElementById('userDropdown');
            if (dropdown) dropdown.classList.remove('show');
        }
    });
});