                
let allDoctors = [];

        document.addEventListener('DOMContentLoaded', function() {
            const user = requireAuth();
            if (!user) return;
            updateUserInfo(user);
            
            // Load doctors from API
            loadDoctorsFromAPI();
        });

        function loadDoctorsFromAPI() {
            // Fetch doctors from database API
            fetch('../backend/api/doctor-availability.php?action=list')
                .then(response => response.json())
                .then(data => {
                    if (data.success && Array.isArray(data.data)) {
                        allDoctors = data.data;
                        renderDoctorCards();
                    } else {
                        console.error('Failed to load doctors:', data.message);
                        loadDoctorsFromLocalStorage();
                    }
                })
                .catch(error => {
                    console.error('Error loading doctors:', error);
                    loadDoctorsFromLocalStorage();
                });
        }

        function loadDoctorsFromLocalStorage() {
            // Fallback to localStorage
            allDoctors = JSON.parse(localStorage.getItem('doctors')) || [];
            renderDoctorCards();
        }

        function renderDoctorCards() {
            const container = document.getElementById('availabilityCards');
            
            if (!allDoctors || allDoctors.length === 0) {
                container.innerHTML = '<div class="col-12"><p class="text-center text-muted">No doctors found. Please add doctors first.</p></div>';
                return;
            }
            
            let html = '';
            allDoctors.forEach(doctor => {
                // Determine if available based on status
                let isAvailable = (doctor.status && doctor.status.toLowerCase() === 'active') || doctor.available === true;
                
                html += `
                    <div class="col-lg-4 col-md-6">
                        <div class="card" style="border-left: 4px solid ${isAvailable ? '#28a745' : '#dc3545'}">
                            <div class="card-body">
                                <h5 class="card-title">${doctor.name || (doctor.first_name + ' ' + doctor.last_name)}</h5>
                                <p class="text-muted">${doctor.specialty || 'General'}</p>
                                <p><strong>Phone:</strong> ${doctor.phone || 'N/A'}</p>
                                
                                <div class="form-check form-switch mt-3">
                                    <input 
                                        class="form-check-input doctor-toggle" 
                                        type="checkbox" 
                                        id="doc_${doctor.id}"
                                        data-doctor-id="${doctor.id}"
                                        ${isAvailable ? 'checked' : ''}>
                                    <label class="form-check-label" for="doc_${doctor.id}">
                                        <span class="badge ${isAvailable ? 'bg-success' : 'bg-danger'}" id="status_${doctor.id}">
                                            ${isAvailable ? '✓ Available' : '✗ Not Available'}
                                        </span>
                                    </label>
                                </div>
                            </div>
                        </div>
                    </div>
                `;
            });
            
            container.innerHTML = html;
            
            // Add event listeners using event delegation
            container.addEventListener('change', handleToggleEvent, true);
        }

        function handleToggleEvent(event) {
            if (event.target.classList.contains('doctor-toggle')) {
                handleToggle(event.target);
            }
        }

        function handleToggle(checkbox) {
            // Get doctor ID from data attribute
            const doctorIdStr = checkbox.getAttribute('data-doctor-id');
            let doctorId = parseInt(doctorIdStr, 10);
            if (isNaN(doctorId)) {
                doctorId = doctorIdStr;
            }
            
            const isNowAvailable = checkbox.checked;
            const newStatus = isNowAvailable ? 'active' : 'inactive';
            
            // Find doctor
            const doctor = allDoctors.find(d => d.id === doctorId || String(d.id) === String(doctorId));
            if (!doctor) {
                return;
            }
            
            // Update to database via API
            updateDoctorAvailability(doctorId, newStatus, isNowAvailable);
            
            // Update local data
            doctor.status = newStatus;
            doctor.available = isNowAvailable;
            
            // Update UI
            const statusBadge = document.getElementById('status_' + doctorId);
            if (statusBadge) {
                statusBadge.className = isNowAvailable ? 'badge bg-success' : 'badge bg-danger';
                statusBadge.textContent = isNowAvailable ? '✓ Available' : '✗ Not Available';
            }
            
            const cardElement = checkbox.closest('.card');
            if (cardElement) {
                cardElement.style.borderLeftColor = isNowAvailable ? '#28a745' : '#dc3545';
            }
            
            // Show alert
            showAlert(
                `${doctor.name || (doctor.first_name + ' ' + doctor.last_name)} is now ${isNowAvailable ? 'Available' : 'Not Available'}`,
                isNowAvailable ? 'success' : 'danger'
            );
        }

        function updateDoctorAvailability(doctorId, status, isAvailable) {
            // Send update to database
            fetch('../backend/api/doctor-availability.php?action=update', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({
                    doctor_id: doctorId,
                    status: status
                })
            })
            .then(response => response.json())
            .then(data => {
                if (!data.success) {
                    console.error('Failed to update availability:', data.message);
                    showAlert('Failed to update doctor status', 'danger');
                }
            })
            .catch(error => {
                console.error('Error updating availability:', error);
                showAlert('Error updating doctor status', 'danger');
            });
        }

        function showAlert(message, type = 'info') {
            // Create alert element
            const alertDiv = document.createElement('div');
            alertDiv.className = `alert alert-${type} alert-dismissible fade show`;
            alertDiv.role = 'alert';
            alertDiv.innerHTML = `
                ${message}
                <button type="button" class="btn-close" data-bs-dismiss="alert"></button>
            `;
            
            // Insert at top of container
            const container = document.querySelector('.page-container');
            if (container) {
                container.insertBefore(alertDiv, container.firstChild);
                
                // Auto-dismiss after 3 seconds
                setTimeout(() => {
                    alertDiv.remove();
                }, 3000);
            }
        }

        function toggleSubmenu(element) {
            element.parentElement.classList.toggle('expanded');
            const submenu = element.parentElement.querySelector('.nav-submenu');
            if (submenu) submenu.classList.toggle('show');
        }

        function logoutUser() {
            if (confirm('Are you sure you want to logout?')) {
                logout();
            }
        }