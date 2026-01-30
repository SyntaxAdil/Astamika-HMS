/**
 * ==================== ASTMIKA SHARED API ====================
 * Centralized functions for managing appointments, messages, and notifications
 * Used by both public (index.html) and admin pages
 * Data stored in browser localStorage (can be easily migrated to backend)
 */

/* ==================== APPOINTMENT MANAGEMENT ==================== */

/**
 * Create a new appointment from public page submission
 * SENDS DIRECTLY TO BACKEND API (database), not localStorage
 * @param {Object} appointmentData - Object containing patient and appointment details
 * @returns {Object} - Created appointment with ID and timestamp
 */
function createAppointment(appointmentData) {
    try {
        // Validate required fields - accept both 'date' and 'appointmentDate'
        const patientName = appointmentData.patientName;
        const patientEmail = appointmentData.patientEmail;
        const appointmentDate = appointmentData.date || appointmentData.appointmentDate;
        
        if (!patientName || !patientEmail || !appointmentDate) {
            throw new Error('Missing required appointment fields: patientName, patientEmail, appointmentDate');
        }

        // Prepare data for backend API
        const appointmentPayload = {
            patientName: patientName,
            patientEmail: patientEmail,
            patientPhone: appointmentData.patientPhone || '',
            patientAge: appointmentData.patientAge || '',
            doctorId: appointmentData.doctorId || null,
            doctorName: appointmentData.doctorName || '',
            appointmentDate: appointmentDate,
            appointmentTime: appointmentData.appointmentTime || appointmentData.time || '10:00',
            reasonVisit: appointmentData.reasonVisit || '',
            status: 'pending'
        };

        // Send to backend API (appointments-public.php)
        return fetch('../backend/api/appointments-public.php?action=book', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify(appointmentPayload)
        })
        .then(response => {
            if (!response.ok) {
                throw new Error('API Error: ' + response.status);
            }
            return response.json();
        })
        .then(data => {
            if (data.success) {
                console.log('✅ Appointment saved to database:', data.data);
                
                // Also save to localStorage for offline reference
                const appointments = JSON.parse(localStorage.getItem('appointments')) || [];
                appointments.push({
                    id: data.data.id,
                    appointment_number: data.data.appointment_number,
                    patientName: appointmentData.patientName,
                    patientEmail: appointmentData.patientEmail,
                    patientPhone: appointmentData.patientPhone || '',
                    patientAge: appointmentData.patientAge || '',
                    doctorName: appointmentData.doctorName || '',
                    date: appointmentData.date,
                    time: appointmentData.time || '10:00',
                    reasonVisit: appointmentData.reasonVisit || '',
                    status: 'pending',
                    createdAt: new Date().toISOString(),
                    source: 'public'
                });
                localStorage.setItem('appointments', JSON.stringify(appointments));
                
                // Trigger notification
                createNotificationForAdmin({
                    id: data.data.id,
                    patientName: appointmentData.patientName
                });

                return data.data;
            } else {
                throw new Error(data.message || 'Failed to create appointment');
            }
        })
        .catch(error => {
            console.error('Error creating appointment:', error);
            throw error;
        });
    } catch (error) {
        console.error('Error preparing appointment:', error);
        throw error;
    }
}

/**
 * Create automatic notification when new appointment is submitted
 * @param {Object} appointment - The appointment object
 */
function createNotificationForAdmin(appointment) {
    try {
        // Create log entry for the notification
        const notifications = JSON.parse(localStorage.getItem('adminNotifications')) || [];
        
        const notification = {
            id: 'notif-' + Date.now(),
            type: 'appointment',
            appointmentId: appointment.id,
            message: `New appointment from ${appointment.patientName}`,
            timestamp: new Date().toISOString(),
            read: false
        };

        notifications.push(notification);
        localStorage.setItem('adminNotifications', JSON.stringify(notifications));

        // Trigger custom event for same-window updates (admin tab watching)
        window.dispatchEvent(new CustomEvent('appointmentCreated', {
            detail: { appointment: appointment }
        }));

        // Also trigger storage event for cross-window updates (other tabs)
        window.dispatchEvent(new StorageEvent('storage', {
            key: 'appointments',
            newValue: localStorage.getItem('appointments'),
            oldValue: null,
            url: window.location.href
        }));
        
        // Extra: Also trigger storage event for adminNotifications
        window.dispatchEvent(new StorageEvent('storage', {
            key: 'adminNotifications',
            newValue: localStorage.getItem('adminNotifications'),
            oldValue: null,
            url: window.location.href
        }));
        
        // DIRECT CALL: If dashboard is loaded in same window, update immediately
        if (window.updateNotificationBadges && typeof window.updateNotificationBadges === 'function') {
            window.updateNotificationBadges();
        }
        
        if (window.loadDashboardData && typeof window.loadDashboardData === 'function') {
            window.loadDashboardData();
        }
    } catch (error) {
        // Silent fail for notifications
        return;
    }
}

/**
 * Get all appointments
 * @returns {Array} - Array of appointment objects
 */
function getAllAppointments() {
    try {
        return JSON.parse(localStorage.getItem('appointments')) || [];
    } catch (error) {
        return [];
    }
}

/**
 * Get pending appointments count (for badge)
 * @returns {Number} - Count of pending/scheduled appointments
 */
function getPendingAppointmentsCount() {
    try {
        const appointments = getAllAppointments();
        return appointments.filter(a => 
            a.status === 'scheduled' || a.status === 'pending' || a.status === 'Scheduled'
        ).length;
    } catch (error) {
        return 0;
    }
}

/* ==================== MESSAGE MANAGEMENT ==================== */

/**
 * Create a new message (from feedback, contact form, etc)
 * @param {Object} messageData - Object containing message details
 * @returns {Object} - Created message with ID and timestamp
 */
function createMessage(messageData) {
    try {
        // Validate required fields
        if (!messageData.from || !messageData.subject) {
            throw new Error('Missing required message fields');
        }

        // Get existing messages
        const messages = JSON.parse(localStorage.getItem('messages')) || [];

        // Create new message object
        const newMessage = {
            id: 'msg-' + Date.now() + '-' + Math.random().toString(36).substr(2, 9),
            from: messageData.from,
            email: messageData.email || '',
            subject: messageData.subject,
            message: messageData.message || '',
            rating: messageData.rating || 0,
            date: new Date().toLocaleDateString(),
            timestamp: new Date().toISOString(),
            read: false,
            type: messageData.type || 'feedback' // 'feedback', 'contact', 'inquiry'
        };

        // Add to messages array
        messages.push(newMessage);

        // Save to localStorage
        localStorage.setItem('messages', JSON.stringify(messages));

        // Trigger custom event for same-window updates
        window.dispatchEvent(new CustomEvent('messageCreated', {
            detail: { message: newMessage }
        }));

        // Also trigger storage event for cross-window updates
        window.dispatchEvent(new StorageEvent('storage', {
            key: 'messages',
            newValue: localStorage.getItem('messages'),
            url: window.location.href
        }));

        return newMessage;
    } catch (error) {
        throw error;
    }
}

/**
 * Get all messages
 * @returns {Array} - Array of message objects
 */
function getAllMessages() {
    try {
        return JSON.parse(localStorage.getItem('messages')) || [];
    } catch (error) {
        return [];
    }
}

/**
 * Get unread messages count (for badge)
 * @returns {Number} - Count of unread messages
 */
function getUnreadMessagesCount() {
    try {
        const messages = getAllMessages();
        return messages.filter(m => !m.read).length;
    } catch (error) {
        return 0;
    }
}

/**
 * Mark message as read
 * @param {String} messageId - ID of message to mark as read
 */
function markMessageAsRead(messageId) {
    try {
        const messages = getAllMessages();
        const message = messages.find(m => m.id === messageId);
        
        if (message) {
            message.read = true;
            localStorage.setItem('messages', JSON.stringify(messages));
            
            // Trigger storage event
            window.dispatchEvent(new StorageEvent('storage', {
                key: 'messages',
                newValue: localStorage.getItem('messages'),
                url: window.location.href
            }));
        }
    } catch (error) {
        // Silent fail
    }
}

/**
 * Delete a message
 * @param {String} messageId - ID of message to delete
 */
function deleteMessage(messageId) {
    try {
        const messages = getAllMessages();
        const filteredMessages = messages.filter(m => m.id !== messageId);
        localStorage.setItem('messages', JSON.stringify(filteredMessages));
        
        // Trigger storage event
        window.dispatchEvent(new StorageEvent('storage', {
            key: 'messages',
            newValue: localStorage.getItem('messages'),
            url: window.location.href
        }));
    } catch (error) {
        // Silent fail
    }
}

/* ==================== UTILITY FUNCTIONS ==================== */

/**
 * Listen for storage changes (real-time sync across tabs/windows)
 * @param {Function} callback - Function to call when storage changes
 */
function onStorageChange(callback) {
    window.addEventListener('storage', function(event) {
        if (event.key === 'appointments' || event.key === 'messages' || event.key === 'adminNotifications') {
            callback(event.key, event.newValue);
        }
    });
}

/**
 * Validate email format
 * @param {String} email - Email to validate
 * @returns {Boolean} - True if valid email
 */
function isValidEmail(email) {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return emailRegex.test(email);
}

/**
 * Validate phone number format
 * @param {String} phone - Phone number to validate
 * @returns {Boolean} - True if valid phone
 */
function isValidPhone(phone) {
    // Accept 10-14 digit phone numbers
    const phoneRegex = /^\d{10,14}$/;
    return phoneRegex.test(phone.replace(/[\s\-\(\)]/g, ''));
}

/**
 * Format date for display
 * @param {String} dateString - Date string to format
 * @returns {String} - Formatted date
 */
function formatDate(dateString) {
    return new Date(dateString).toLocaleDateString('en-IN', {
        year: 'numeric',
        month: 'long',
        day: 'numeric'
    });
}

/**
 * Format time for display
 * @param {String} timeString - Time string to format
 * @returns {String} - Formatted time
 */
function formatTime(timeString) {
    return new Date(`2025-01-01 ${timeString}`).toLocaleTimeString('en-IN', {
        hour: '2-digit',
        minute: '2-digit',
        hour12: true
    });
}

/* ==================== EXPORT FOR USE ==================== */
// These functions can be called from any page that includes this script
// Example: createAppointment({...}) or createMessage({...})
