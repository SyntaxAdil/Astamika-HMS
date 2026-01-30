/**
 * ==================== ASTMIKA PUBLIC API ====================
 * Client-side library for public pages (Netlify, GitHub Pages, etc)
 * Communicates with local backend API
 * 
 * Configuration: Update API_BASE_URL for your backend server
 */

// ==================== CONFIGURATION ====================

// Update this to your local backend URL
// If hosting on Netlify: use ngrok or similar tunneling service
const API_CONFIG = {
    // Local backend (for development)
    BASE_URL: 'http://localhost/astamika/backend/api/',
    
    // For Netlify/GitHub Pages (update with your ngrok or server URL)
    // BASE_URL: 'https://your-ngrok-url.ngrok.io/astamika/backend/api/',
    
    TIMEOUT: 10000, // 10 seconds
    ENDPOINTS: {
        APPOINTMENTS: 'appointments-public.php',
        FEEDBACK: 'feedback-public.php',
        DOCTORS: 'doctors.php'
    }
};

// ==================== APPOINTMENT MANAGEMENT ====================

/**
 * Book new appointment via backend API
 * @param {Object} appointmentData
 * @returns {Promise}
 */
async function bookAppointmentAPI(appointmentData) {
    try {
        const url = `${API_CONFIG.BASE_URL}${API_CONFIG.ENDPOINTS.APPOINTMENTS}?action=book`;
        
        console.log('🚀 Making request to:', url);
        console.log('📊 Request body:', appointmentData);

        const response = await fetch(url, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify(appointmentData)
        });

        console.log('📦 Response status:', response.status, response.statusText);
        
        const data = await response.json();
        
        console.log('📄 Response data:', data);

        // Check for success regardless of HTTP status code (201, 200, etc.)
        if (data.success) {
            return data;
        } else {
            throw new Error(data.message || 'Failed to book appointment');
        }
    } catch (error) {
        console.error('❌ Appointment booking error:', error);
        throw error;
    }
}

/**
 * Get appointments list (public view)
 * @returns {Promise}
 */
async function getAppointmentsAPI() {
    try {
        const url = `${API_CONFIG.BASE_URL}${API_CONFIG.ENDPOINTS.APPOINTMENTS}?action=list`;
        
        const response = await fetch(url, {
            method: 'GET',
            headers: {
                'Content-Type': 'application/json'
            }
        });

        const data = await response.json();

        if (!response.ok) {
            throw new Error(data.message || 'Failed to fetch appointments');
        }

        return data.data || [];
    } catch (error) {
        console.error('Error fetching appointments:', error);
        return [];
    }
}

// ==================== FEEDBACK MANAGEMENT ====================

/**
 * Submit feedback via backend API
 * @param {Object} feedbackData
 * @returns {Promise}
 */
async function submitFeedbackAPI(feedbackData) {
    try {
        const url = `${API_CONFIG.BASE_URL}${API_CONFIG.ENDPOINTS.FEEDBACK}?action=submit`;
        
        const response = await fetch(url, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify(feedbackData)
        });

        const data = await response.json();

        if (!response.ok) {
            throw new Error(data.message || 'Failed to submit feedback');
        }

        return data;
    } catch (error) {
        console.error('Feedback submission error:', error);
        throw error;
    }
}

/**
 * Get public feedback
 * @returns {Promise}
 */
async function getFeedbackAPI() {
    try {
        const url = `${API_CONFIG.BASE_URL}${API_CONFIG.ENDPOINTS.FEEDBACK}?action=list`;
        
        const response = await fetch(url, {
            method: 'GET',
            headers: {
                'Content-Type': 'application/json'
            }
        });

        const data = await response.json();

        if (!response.ok) {
            throw new Error(data.message || 'Failed to fetch feedback');
        }

        return data.data || [];
    } catch (error) {
        console.error('Error fetching feedback:', error);
        return [];
    }
}

// ==================== DOCTORS MANAGEMENT ====================

/**
 * Get doctors list
 * @returns {Promise}
 */
async function getDoctorsAPI() {
    try {
        const url = `${API_CONFIG.BASE_URL}${API_CONFIG.ENDPOINTS.DOCTORS}?action=list`;
        
        const response = await fetch(url, {
            method: 'GET',
            headers: {
                'Content-Type': 'application/json'
            }
        });

        const data = await response.json();

        if (!response.ok) {
            throw new Error(data.message || 'Failed to fetch doctors');
        }

        return data.data || [];
    } catch (error) {
        console.error('Error fetching doctors:', error);
        return [];
    }
}

// ==================== UTILITY FUNCTIONS ====================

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
    return /^[0-9+\-\s()]{7,}$/.test(phone);
}

/**
 * Format date
 */
function formatDate(dateString) {
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', {
        year: 'numeric',
        month: 'long',
        day: 'numeric'
    });
}

/**
 * Format time
 */
function formatTime(timeString) {
    const [hour, minute] = timeString.split(':');
    const h = parseInt(hour);
    const ampm = h >= 12 ? 'PM' : 'AM';
    const displayHour = h > 12 ? h - 12 : (h === 0 ? 12 : h);
    return `${displayHour}:${minute} ${ampm}`;
}

/**
 * Set API base URL dynamically (useful for ngrok)
 */
function setAPIBaseURL(url) {
    API_CONFIG.BASE_URL = url.endsWith('/') ? url : url + '/';
}

/**
 * Get current API base URL
 */
function getAPIBaseURL() {
    return API_CONFIG.BASE_URL;
}

// ==================== FALLBACK TO LOCALSTORAGE ====================

/**
 * Create appointment locally if API fails
 * (useful for offline support)
 */
function createAppointmentLocal(appointmentData) {
    try {
        const appointments = JSON.parse(localStorage.getItem('appointments')) || [];
        
        const newAppointment = {
            id: 'apt-' + Date.now() + '-' + Math.random().toString(36).substr(2, 9),
            ...appointmentData,
            createdAt: new Date().toISOString(),
            source: 'public'
        };

        appointments.push(newAppointment);
        localStorage.setItem('appointments', JSON.stringify(appointments));

        return newAppointment;
    } catch (error) {
        console.error('Error creating local appointment:', error);
        throw error;
    }
}

/**
 * Create feedback locally if API fails
 */
function createFeedbackLocal(feedbackData) {
    try {
        const feedbacks = JSON.parse(localStorage.getItem('feedbacks')) || [];
        
        const newFeedback = {
            id: 'fbk-' + Date.now() + '-' + Math.random().toString(36).substr(2, 9),
            ...feedbackData,
            createdAt: new Date().toISOString()
        };

        feedbacks.push(newFeedback);
        localStorage.setItem('feedbacks', JSON.stringify(feedbacks));

        return newFeedback;
    } catch (error) {
        console.error('Error creating local feedback:', error);
        throw error;
    }
}

