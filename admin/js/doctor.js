const API_URL = '../backend/api/doctors.php';
let doctors = [];
let editingDoctorId = null;

document.addEventListener('DOMContentLoaded', function() {
    const user = requireAuth();
    if (!user) return;
    
    updateUserInfo(user);
    loadDoctorsFromAPI();
    setupDoctorSearch();
    setupExperiencePreview();
    setupImagePreview();
});

function setupExperiencePreview() {
    const experienceInput = document.getElementById('doctorExperience');
    if (experienceInput) {
        experienceInput.addEventListener('input', function(e) {
            const years = e.target.value || 0;
            document.getElementById('experiencePreview').textContent = years + ' Years Experience';
        });
    }
}

function setupDoctorSearch() {
    const searchInput = document.querySelector('.navbar-search input');
    if (searchInput) {
        searchInput.addEventListener('input', function(e) {
            const query = e.target.value.toLowerCase().trim();
            const doctorCards = document.querySelectorAll('#doctorList .col-lg-6, #doctorList .col-xl-4');
            
            if (query === '') {
                doctorCards.forEach(card => card.style.display = '');
                return;
            }
            
            doctorCards.forEach(card => {
                const text = card.textContent.toLowerCase();
                const isMatch = text.includes(query);
                card.style.display = isMatch ? '' : 'none';
            });
        });
    }
}

async function loadDoctorsFromAPI() {
    try {
        const response = await fetch(API_URL + '?action=list');
        
        // Check HTTP response status
        if (!response.ok) {
            throw new Error('API HTTP Error: ' + response.status + ' ' + response.statusText);
        }
        
        // Get response text first
        const responseText = await response.text();
        
        // Validate response is not empty
        if (!responseText || responseText.trim() === '') {
            throw new Error('API returned empty response. Check if PHP errors exist.');
        }
        
        console.log('API Response (first 300 chars):', responseText.substring(0, 300));
        
        // Try to parse JSON
        let result;
        try {
            result = JSON.parse(responseText);
        } catch (parseError) {
            console.error('JSON Parse Error:', parseError);
            console.error('Full Response:', responseText);
            throw new Error('API returned invalid JSON: ' + responseText.substring(0, 150));
        }
        
        // Check if result has success flag
        if (!result || typeof result.success === 'undefined') {
            throw new Error('Invalid API response structure');
        }
        
        // Process doctors if successful
        if (result.success && result.data && Array.isArray(result.data) && result.data.length > 0) {
            doctors = result.data.map(d => ({
                id: d.id,
                name: d.name || ((d.first_name || '') + ' ' + (d.last_name || '')).trim(),
                email: d.email || '',
                phone: d.phone || '',
                specialty: d.specialty || 'General',
                qualification: d.qualification || '',
                experience_years: parseInt(d.experience_years) || 0,
                image_url: d.image_url || null,
                status: d.status || 'active'
            }));
            console.log('Loaded ' + doctors.length + ' doctors from API');
        } else if (result.success && (!result.data || result.data.length === 0)) {
            console.log('API returned empty doctor list');
            doctors = [];
        } else {
            throw new Error('API returned error: ' + (result.message || 'Unknown error'));
        }
        
        renderDoctors();
    } catch (error) {
        console.error('Error loading doctors from API:', error);
        showAlert('Error loading doctors: ' + error.message, 'danger');
        doctors = getDefaultDoctors();
        renderDoctors();
    }
}

function getDefaultDoctors() {
    // Return empty array - doctors come from database API only
    return [];
}

function renderDoctors() {
    const doctorList = document.getElementById('doctorList');
    if (!doctorList) return;
    
    // Filter only active doctors
    const activeDoctors = doctors.filter(d => d.status === 'active');
    
    doctorList.innerHTML = activeDoctors.map(d => `
        <div class="col-lg-6 col-xl-4">
            <div class="card doctor-card">
                <div class="card-body">
                    <div class="d-flex align-items-center mb-3">
                        <div class="doctor-avatar" style="width: 80px; height: 80px; overflow: hidden; border-radius: 50%; background: #f0f8f7; display: flex; align-items: center; justify-content: center;">
                            ${d.image_url ? 
                                `<img src="${d.image_url}" style="width: 100%; height: 100%; object-fit: cover;" alt="${d.name}">` : 
                                `<i class="fas fa-user-md" style="font-size: 2rem; color: #0f766e;"></i>`
                            }
                        </div>
                        <div class="ms-3 flex-grow-1">
                            <h5 class="mb-0">${d.name}</h5>
                            <small class="text-success fw-bold">${d.specialty}</small>
                        </div>
                    </div>
                    <p class="mb-2"><i class="fas fa-envelope text-muted me-2"></i> ${d.email}</p>
                    <p class="mb-2"><i class="fas fa-phone text-muted me-2"></i> ${d.phone}</p>
                    <p class="mb-2"><i class="fas fa-graduation-cap text-muted me-2"></i> ${d.qualification}</p>
                    <p class="mb-3"><i class="fas fa-briefcase text-muted me-2"></i> ${d.experience_years} Years Experience</p>
                    <div class="btn-group w-100" role="group">
                        <button class="btn btn-sm btn-info" onclick="editDoctor(${d.id})">
                            <i class="fas fa-edit"></i> Edit
                        </button>
                        <button class="btn btn-sm btn-danger" onclick="deleteDoctor(${d.id})">
                            <i class="fas fa-trash"></i> Delete
                        </button>
                    </div>
                </div>
            </div>
        </div>
    `).join('');
}

function editDoctor(id) {
    editingDoctorId = id;
    const doctor = doctors.find(d => d.id === id);
    if (doctor) {
        document.getElementById('doctorName').value = doctor.name;
        document.getElementById('doctorEmail').value = doctor.email;
        document.getElementById('doctorPhone').value = doctor.phone;
        document.getElementById('doctorSpecialty').value = doctor.specialty;
        document.getElementById('doctorQualification').value = doctor.qualification;
        document.getElementById('doctorExperience').value = doctor.experience_years || 0;
        document.getElementById('experiencePreview').textContent = (doctor.experience_years || 0) + ' Years Experience';
        
        const previewImg = document.getElementById('previewImg');
        if (doctor.image_url) {
            previewImg.src = doctor.image_url;
            previewImg.style.display = 'block';
        } else {
            previewImg.style.display = 'none';
        }
        
        document.getElementById('doctorModalTitle').textContent = 'Edit Doctor';
        new bootstrap.Modal(document.getElementById('doctorModal')).show();
    }
}

async function saveDoctor() {
    const form = document.getElementById('doctorForm');
    if (!form.checkValidity()) {
        form.reportValidity();
        return;
    }

    try {
        // Split name into first and last
        const fullName = document.getElementById('doctorName').value.trim();
        const nameParts = fullName.split(' ');
        const firstName = nameParts[0];
        const lastName = nameParts.slice(1).join(' ') || '';

        const doctorData = {
            first_name: firstName,
            last_name: lastName,
            email: document.getElementById('doctorEmail').value,
            phone: document.getElementById('doctorPhone').value,
            specialty: document.getElementById('doctorSpecialty').value,
            qualification: document.getElementById('doctorQualification').value,
            experience_years: parseInt(document.getElementById('doctorExperience').value) || 0
        };

        const imageFile = document.getElementById('doctorImage').files[0];
        
        if (imageFile) {
            // Validate image size (2MB max)
            if (imageFile.size > 2097152) {
                showAlert('Image size must be less than 2MB', 'danger');
                return;
            }
            
            const reader = new FileReader();
            reader.onload = async function(e) {
                doctorData.image_url = e.target.result;
                await submitDoctorData(doctorData);
            };
            reader.readAsDataURL(imageFile);
        } else {
            // Keep existing image if editing
            if (editingDoctorId) {
                const existingDoctor = doctors.find(d => d.id === editingDoctorId);
                if (existingDoctor && existingDoctor.image_url) {
                    doctorData.image_url = existingDoctor.image_url;
                }
            }
            await submitDoctorData(doctorData);
        }
    } catch (error) {
        console.error('Error in saveDoctor:', error);
        showAlert('Error saving doctor: ' + error.message, 'danger');
    }
}

async function submitDoctorData(doctorData) {
    try {
        let url = API_URL;
        let method = 'POST';
        let action = 'create';

        if (editingDoctorId) {
            doctorData.id = editingDoctorId;
            url = API_URL + '?action=update';
            method = 'PUT';
            action = 'update';
        } else {
            url = API_URL + '?action=create';
        }

        console.log('Sending to API:', { url, method, data: doctorData });

        const response = await fetch(url, {
            method: method,
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify(doctorData)
        });

        // Check HTTP status
        if (!response.ok) {
            throw new Error('HTTP Error: ' + response.status + ' ' + response.statusText);
        }

        // Get response text
        const responseText = await response.text();
        
        // Validate response is not empty
        if (!responseText || responseText.trim() === '') {
            throw new Error('API returned empty response');
        }

        console.log('API Response:', responseText.substring(0, 300));

        // Parse JSON
        let result;
        try {
            result = JSON.parse(responseText);
        } catch (parseError) {
            console.error('JSON Parse Error:', parseError);
            console.error('Raw Response:', responseText);
            throw new Error('Invalid JSON response: ' + responseText.substring(0, 100));
        }

        if (result && result.success) {
            showAlert('Doctor ' + action + 'd successfully! Changes will appear on public page within 30 seconds.', 'success');
            resetForm();
            editingDoctorId = null;
            const modal = bootstrap.Modal.getInstance(document.getElementById('doctorModal'));
            if (modal) modal.hide();
            await loadDoctorsFromAPI();
        } else {
            const errorMsg = result ? (result.message || 'Unknown error') : 'No response from server';
            showAlert('Error: ' + errorMsg, 'danger');
        }
    } catch (error) {
        console.error('Error submitting doctor data:', error);
        showAlert('Error saving doctor: ' + error.message, 'danger');
    }
}

function resetForm() {
    document.getElementById('doctorForm').reset();
    document.getElementById('doctorExperience').value = 0;
    document.getElementById('experiencePreview').textContent = '0 Years Experience';
    document.getElementById('previewImg').style.display = 'none';
    document.getElementById('previewImg').src = '';
    document.getElementById('doctorModalTitle').textContent = 'Add Doctor';
    editingDoctorId = null;
}

function setupImagePreview() {
    const imageInput = document.getElementById('doctorImage');
    if (imageInput) {
        imageInput.addEventListener('change', function(e) {
            const file = e.target.files[0];
            if (file) {
                if (file.size > 2097152) {
                    showAlert('Image size must be less than 2MB', 'warning');
                    imageInput.value = '';
                    document.getElementById('previewImg').style.display = 'none';
                    return;
                }
                
                const reader = new FileReader();
                reader.onload = function(event) {
                    const previewImg = document.getElementById('previewImg');
                    previewImg.src = event.target.result;
                    previewImg.style.display = 'block';
                };
                reader.readAsDataURL(file);
            }
        });
    }
}

async function deleteDoctor(id) {
    if (confirm('Are you sure you want to delete this doctor? This action cannot be undone.')) {
        try {
            // CORRECTED: Use ?action=update with status='inactive' for soft delete
            // This works correctly with the API endpoint
            const response = await fetch(API_URL + '?action=update', {
                method: 'PUT',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({ id: id, status: 'inactive' })
            });

            if (!response.ok) {
                throw new Error('API returned HTTP status: ' + response.status + ' ' + response.statusText);
            }

            // Get response text FIRST before parsing
            const responseText = await response.text();
            
            // Validate response is not empty
            if (!responseText || responseText.trim() === '') {
                throw new Error('API returned empty response. Check server logs.');
            }
            
            console.log('Delete API Response:', responseText);

            // Try to parse as JSON
            let result;
            try {
                result = JSON.parse(responseText);
            } catch (parseError) {
                console.error('JSON Parse Error:', parseError);
                console.error('Raw Response:', responseText);
                throw new Error('API returned invalid JSON: ' + responseText.substring(0, 100));
            }

            if (result && result.success) {
                showAlert('Doctor deleted successfully!', 'success');
                await loadDoctorsFromAPI(); // Reload list
            } else {
                showAlert('Error deleting doctor: ' + (result ? result.message : 'Unknown error'), 'danger');
            }
        } catch (error) {
            console.error('Error deleting doctor:', error);
            showAlert('Error deleting doctor: ' + error.message, 'danger');
        }
    }
}

function showAlert(message, type) {
    const alertDiv = document.createElement('div');
    alertDiv.className = 'alert alert-' + type + ' alert-dismissible fade show position-fixed';
    alertDiv.style.cssText = 'top: 20px; right: 20px; z-index: 9999; min-width: 300px;';
    alertDiv.role = 'alert';
    alertDiv.innerHTML = `${message}<button type="button" class="btn-close" data-bs-dismiss="alert"></button>`;
    document.body.appendChild(alertDiv);
    setTimeout(() => alertDiv.remove(), 5000);
}

function toggleUserDropdown() {
    alert('User Profile');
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

function generateDoctorReport() {
    if (!doctors || doctors.length === 0) {
        showAlert('No doctors available to generate report. Please add doctors first.', 'warning');
        return;
    }

    try {
        // Filter active doctors
        const activeDoctors = doctors.filter(d => d.status === 'active');
        
        if (activeDoctors.length === 0) {
            showAlert('No active doctors to generate report.', 'warning');
            return;
        }
        
        const reportDate = new Date().toLocaleDateString();
        const totalDoctors = activeDoctors.length;
        const specialties = [...new Set(activeDoctors.map(d => d.specialty))];
        
        let reportHTML = '<!DOCTYPE html><html><head><meta charset="UTF-8"><title>Doctor Report - ASTMIKA Hospital</title>';
        reportHTML += '<style>';
        reportHTML += 'body { font-family: Arial, sans-serif; padding: 20px; background: #f5f5f5; margin: 0; }';
        reportHTML += '.report-container { background: white; padding: 30px; border-radius: 10px; box-shadow: 0 2px 10px rgba(0,0,0,0.1); max-width: 1200px; margin: 0 auto; }';
        reportHTML += '.header { text-align: center; border-bottom: 3px solid #0f766e; padding-bottom: 20px; margin-bottom: 30px; }';
        reportHTML += '.header h1 { color: #0f766e; margin: 0; font-size: 32px; }';
        reportHTML += '.header p { color: #666; margin: 5px 0; }';
        reportHTML += '.summary { background: #f0f8f7; padding: 20px; border-radius: 5px; margin-bottom: 30px; display: grid; grid-template-columns: 1fr 1fr; gap: 20px; }';
        reportHTML += '.summary-item { text-align: center; padding: 15px; }';
        reportHTML += '.summary-item h3 { color: #0f766e; margin: 0; font-size: 36px; }';
        reportHTML += '.summary-item p { margin: 5px 0 0 0; color: #666; font-size: 14px; }';
        reportHTML += 'h2 { color: #0f766e; margin-top: 30px; margin-bottom: 15px; }';
        reportHTML += 'table { width: 100%; border-collapse: collapse; margin-bottom: 30px; }';
        reportHTML += 'th, td { padding: 12px; text-align: left; border-bottom: 1px solid #ddd; }';
        reportHTML += 'th { background-color: #0f766e; color: white; font-weight: bold; }';
        reportHTML += 'tr:hover { background-color: #f9f9f9; }';
        reportHTML += '.footer { text-align: center; color: #999; font-size: 12px; margin-top: 30px; padding-top: 20px; border-top: 1px solid #ddd; }';
        reportHTML += '.btn-container { text-align: center; margin: 20px 0; }';
        reportHTML += '.btn { padding: 10px 20px; margin: 5px; cursor: pointer; border: none; border-radius: 5px; font-size: 14px; }';
        reportHTML += '.btn-print { background: #0f766e; color: white; }';
        reportHTML += '.btn-close { background: #6c757d; color: white; }';
        reportHTML += '@media print { body { background: white; } .report-container { box-shadow: none; } .btn-container { display: none; } }';
        reportHTML += '</style></head><body>';
        reportHTML += '<div class="report-container">';
        reportHTML += '<div class="header">';
        reportHTML += '<h1>ASTMIKA HOSPITAL</h1>';
        reportHTML += '<p style="font-size: 18px; font-weight: bold;">Doctor Management Report</p>';
        reportHTML += '<p>Generated on: ' + reportDate + '</p>';
        reportHTML += '</div>';
        
        reportHTML += '<div class="summary">';
        reportHTML += '<div class="summary-item"><h3>' + totalDoctors + '</h3><p>Total Active Doctors</p></div>';
        reportHTML += '<div class="summary-item"><h3>' + specialties.length + '</h3><p>Medical Specialties</p></div>';
        reportHTML += '</div>';
        
        reportHTML += '<h2>Doctor List</h2>';
        reportHTML += '<table><thead><tr>';
        reportHTML += '<th>Name</th><th>Specialty</th><th>Email</th><th>Phone</th><th>Qualification</th><th>Experience</th>';
        reportHTML += '</tr></thead><tbody>';
        
        activeDoctors.forEach(doctor => {
            reportHTML += '<tr>';
            reportHTML += '<td>' + doctor.name + '</td>';
            reportHTML += '<td>' + doctor.specialty + '</td>';
            reportHTML += '<td>' + doctor.email + '</td>';
            reportHTML += '<td>' + doctor.phone + '</td>';
            reportHTML += '<td>' + doctor.qualification + '</td>';
            reportHTML += '<td>' + doctor.experience_years + ' years</td>';
            reportHTML += '</tr>';
        });
        
        reportHTML += '</tbody></table>';
        
        reportHTML += '<h2>Specialty Distribution</h2>';
        reportHTML += '<table><thead><tr><th>Specialty</th><th>Number of Doctors</th></tr></thead><tbody>';
        
        specialties.forEach(specialty => {
            const count = activeDoctors.filter(d => d.specialty === specialty).length;
            reportHTML += '<tr><td>' + specialty + '</td><td>' + count + '</td></tr>';
        });
        
        reportHTML += '</tbody></table>';
        
        reportHTML += '<div class="footer">';
        reportHTML += '<p>This is an auto-generated report from ASTMIKA Hospital Management System</p>';
        reportHTML += '<p>For more information, contact: info@astmika.com | Phone: +880 1700 000 000</p>';
        reportHTML += '</div></div>';
        
        reportHTML += '<div class="btn-container">';
        reportHTML += '<button onclick="window.print()" class="btn btn-print">Print Report</button>';
        reportHTML += '<button onclick="window.close()" class="btn btn-close">Close</button>';
        reportHTML += '</div></body></html>';

        // Open report in new window
        const reportWindow = window.open('', 'doctorReport', 'height=900,width=1200');
        if (!reportWindow) {
            showAlert('Please allow popups to generate reports.', 'warning');
            return;
        }
        
        reportWindow.document.write(reportHTML);
        reportWindow.document.close();
        reportWindow.focus();
    } catch (error) {
        console.error('Report generation error:', error);
        showAlert('Error generating report: ' + error.message, 'danger');
    }
}