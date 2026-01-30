/**
 * ASTAMIKA - Feedback Form Module
 * Handles customer feedback submission
 */

(function() {
    'use strict';

    // Initialize when DOM is ready
    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', setupFeedbackForm);
    } else {
        setupFeedbackForm();
    }

    /**
     * Setup feedback form
     */
    function setupFeedbackForm() {
        const form = document.getElementById('feedbackForm');
        if (!form) return;

        form.addEventListener('submit', async function(e) {
            e.preventDefault();
            await handleFeedbackSubmit.call(this);
        });
    }

    /**
     * Handle feedback form submission
     */
    async function handleFeedbackSubmit() {
        const form = this;
        
        // Get form values
        const feedbackName = document.getElementById('feedbackName').value.trim();
        const feedbackEmail = document.getElementById('feedbackEmail').value.trim();
        const feedbackMessage = document.getElementById('feedbackMessage').value.trim();

        // Validation
        if (!feedbackName || !feedbackEmail || !feedbackMessage) {
            showFeedbackError('Please fill in all fields');
            return;
        }

        if (!isValidEmail(feedbackEmail)) {
            showFeedbackError('Please enter a valid email address');
            return;
        }

        try {
            // Disable submit button
            const submitBtn = form.querySelector('button[type="submit"]');
            const originalText = submitBtn.innerHTML;
            submitBtn.disabled = true;
            submitBtn.innerHTML = '<span class="spinner-border spinner-border-sm me-2"></span>Sending...';

            // Submit feedback via API
            const response = await submitFeedbackAPI({
                name: feedbackName,
                email: feedbackEmail,
                message: feedbackMessage
            });

            if (response.success) {
                showFeedbackSuccess(feedbackName);
                form.reset();
            } else {
                showFeedbackError('Error: ' + (response.message || 'Failed to submit feedback'));
            }

            // Re-enable button
            submitBtn.disabled = false;
            submitBtn.innerHTML = originalText;

        } catch (error) {
            showFeedbackError('Failed to submit feedback: ' + error.message);
            const submitBtn = form.querySelector('button[type="submit"]');
            submitBtn.disabled = false;
            submitBtn.innerHTML = 'Send Feedback';
        }
    }

    /**
     * Submit feedback via API
     */
    async function submitFeedbackAPI(data) {
        try {
            const response = await fetch('../backend/api/feedback-public.php', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({
                    action: 'submit',
                    ...data
                })
            });

            return await response.json();
        } catch (error) {
            console.error('API Error:', error);
            throw error;
        }
    }

    /**
     * Show success message
     */
    function showFeedbackSuccess(name) {
        const feedbackSection = document.getElementById('feedback');
        if (!feedbackSection) return;

        const alertDiv = document.createElement('div');
        alertDiv.className = 'alert alert-success alert-dismissible fade show';
        alertDiv.role = 'alert';
        alertDiv.innerHTML = `
            <h4 class="alert-heading"><i class="fas fa-check-circle"></i> Thank You!</h4>
            <p>Dear <strong>${name}</strong>, we appreciate your feedback and will review it shortly.</p>
            <button type="button" class="btn-close" data-bs-dismiss="alert"></button>
        `;

        const container = feedbackSection.querySelector('.container-lg');
        if (container) {
            feedbackSection.insertBefore(alertDiv, container);
        }

        // Auto-dismiss after 5 seconds
        setTimeout(() => {
            const closeBtn = alertDiv.querySelector('.btn-close');
            if (closeBtn) closeBtn.click();
        }, 5000);
    }

    /**
     * Show error message
     */
    function showFeedbackError(message) {
        alert(message);
    }

    /**
     * Validate email
     */
    function isValidEmail(email) {
        return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
    }

})();
