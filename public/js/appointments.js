/**
 * ASTAMIKA - Appointment Form Module
 * Handles appointment booking and form validation
 */

(function() {
    'use strict';

    // Initialize when DOM is ready
    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', setupAppointmentForm);
    } else {
        setupAppointmentForm();
    }

    /**
     * Setup appointment form
     */
    function setupAppointmentForm() {
        const form = document.getElementById('appointmentForm');
        if (!form) return;

        form.addEventListener('submit', async function(e) {
            e.preventDefault();
            await handleAppointmentSubmit.call(this);
        });
    }

    /**
     * Handle appointment form submission
     */
    async function handleAppointmentSubmit() {
        const form = this;
        
        // Get form values
        const patientName = document.getElementById('patientName').value.trim();
        const patientAge = document.getElementById('patientAge').value.trim();
        const patientEmail = document.getElementById('patientEmail').value.trim();
        const patientPhone = document.getElementById('patientPhone').value.trim();
        const appointmentDate = document.getElementById('appointmentDate').value;
        const appointmentTime = document.getElementById('appointmentTime').value;
        const reasonVisit = document.getElementById('reasonVisit').value.trim();
        const termsCheck = document.getElementById('termsCheck').checked;

        // Get doctor selection
        const doctorSelectElement = document.getElementById('doctorSelect');
        let doctorId = doctorSelectElement.value;
        let doctorName = 'Doctor';

        // Validation
        if (!patientName || !patientAge || !patientEmail || !patientPhone || !appointmentDate || !appointmentTime) {
            showError('Please fill in all required fields');
            return;
        }

        if (!doctorId) {
            showError('Please select a doctor');
            return;
        }

        if (!isValidEmail(patientEmail)) {
            showError('Please enter a valid email address');
            return;
        }

        if (!isValidPhone(patientPhone)) {
            showError('Please enter a valid phone number');
            return;
        }

        if (!termsCheck) {
            showError('Please agree to terms and conditions');
            return;
        }

        // Get doctor name
        try {
            const doctorOption = doctorSelectElement.options[doctorSelectElement.selectedIndex];
            if (doctorOption && doctorOption.dataset.doctorName) {
                doctorName = doctorOption.dataset.doctorName;
            }
        } catch (e) {
            console.warn('Could not get doctor name:', e);
        }

        // Format time for display
        const [hours, minutes] = appointmentTime.split(':');
        const hour = parseInt(hours);
        const ampm = hour >= 12 ? 'PM' : 'AM';
        const displayHour = hour > 12 ? hour - 12 : (hour === 0 ? 12 : hour);
        const formattedTimeDisplay = `${displayHour}:${minutes} ${ampm}`;

        // Prepare data
        const appointmentData = {
            patientName: patientName,
            patientAge: patientAge,
            patientEmail: patientEmail,
            patientPhone: patientPhone,
            doctorId: parseInt(doctorId),
            doctorName: doctorName,
            appointmentDate: appointmentDate,
            appointmentTime: appointmentTime,
            reasonVisit: reasonVisit
        };

        let originalText = '';
        try {
            // Disable submit button
            const submitBtn = form.querySelector('button[type="submit"]');
            originalText = submitBtn.innerHTML;
            submitBtn.disabled = true;
            submitBtn.innerHTML = '<span class="spinner-border spinner-border-sm me-2"></span>Booking...';

            // Book appointment via backend API (saves to database directly)
            const response = await createAppointment(appointmentData);
            console.log('[APPOINTMENT_BOOKED]', response);

            if (response && (response.id || response.appointmentId)) {
                showSuccess({
                    patientName: patientName,
                    doctorName: doctorName,
                    date: appointmentDate,
                    time: formattedTimeDisplay,
                    patientEmail: patientEmail
                });
                form.reset();
            } else {
                showError('Error: ' + (response?.message || 'Failed to book appointment'));
            }
        } catch (error) {
            console.error('Error booking appointment:', error);
            showError('Error: ' + error.message);
        } finally {
            // Re-enable submit button
            const submitBtn = form.querySelector('button[type="submit"]');
            if (submitBtn) {
                submitBtn.disabled = false;
                submitBtn.innerHTML = originalText || 'Book Appointment';
            }
        }
    }

    /**
     * Show success message
     */
    function showSuccess(appointment) {
        const appointmentSection = document.getElementById('appointment');
        if (!appointmentSection) return;

        const alertDiv = document.createElement('div');
        alertDiv.className = 'alert alert-info alert-dismissible fade show';
        alertDiv.role = 'alert';
        alertDiv.innerHTML = `
            <h4 class="alert-heading"><i class="fas fa-hourglass-half"></i> Appointment Request Received!</h4>
            <p>Thank you <strong>${appointment.patientName}</strong>!</p>
            <hr>
            <p class="mb-0">
                Your appointment request with <strong>Dr. ${appointment.doctorName}</strong> for 
                <strong>${formatDate(appointment.date)}</strong> at <strong>${appointment.time}</strong> is now <strong>PENDING</strong>.
                <br><br>
                Our admin team will review and confirm your appointment shortly. A confirmation email will be sent to <strong>${appointment.patientEmail}</strong>.
            </p>
            <button type="button" class="btn-close" data-bs-dismiss="alert"></button>
        `;

        const container = appointmentSection.querySelector('.container-lg');
        if (container) {
            appointmentSection.insertBefore(alertDiv, container);
        }

        // Auto-dismiss after 8 seconds (longer for pending status)
        setTimeout(() => {
            const closeBtn = alertDiv.querySelector('.btn-close');
            if (closeBtn) closeBtn.click();
        }, 8000);
    }

    /**
     * Show error message
     */
    function showError(message) {
        alert(message);
    }

    /**
     * Format date for display
     */
    function formatDate(dateStr) {
        try {
            const date = new Date(dateStr + 'T00:00:00');
            const options = { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' };
            return date.toLocaleDateString('en-US', options);
        } catch (e) {
            return dateStr;
        }
    }

    /**
     * Validate email
     */
    function isValidEmail(email) {
        return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
    }

    /**
     * Validate phone
     */
    function isValidPhone(phone) {
        return /^[\d\s\-\+\(\)]{10,}$/.test(phone);
    }

})();
