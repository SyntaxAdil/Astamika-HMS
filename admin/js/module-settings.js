/**
 * ASTAMIKA - Sidebar Module Names Manager
 * Loads module names from database settings dynamically
 */

// Cache for settings
let moduleSettings = {};
let settingsLoaded = false;

/**
 * Load all module names from settings API
 */
async function loadModuleSettings() {
    try {
        // Get the base URL from current location
        const baseUrl = window.location.origin + window.location.pathname.split('/admin/')[0];
        const apiUrl = baseUrl + '/backend/api/settings.php?action=list&category=modules';
        
        const response = await fetch(apiUrl);
        const result = await response.json();
        
        if (result.status === 'success' && result.data) {
            moduleSettings = result.data;
            settingsLoaded = true;
            console.log('✓ Module settings loaded:', moduleSettings);
            return moduleSettings;
        }
    } catch (error) {
        console.warn('⚠ Could not load settings from database, using defaults');
    }
    
    // Set defaults if loading fails
    moduleSettings = {
        'module_billing_name': 'Billing',
        'module_staff_name': 'Staff',
        'module_inventory_name': 'Inventory',
        'module_patients_name': 'Patients',
        'module_doctors_name': 'Doctors',
        'module_appointments_name': 'Appointments'
    };
    settingsLoaded = true;
    return moduleSettings;
}

/**
 * Get a module name from settings
 */
function getModuleName(moduleKey, defaultName) {
    const key = `module_${moduleKey}_name`;
    return moduleSettings[key] || defaultName;
}

/**
 * Update sidebar with dynamic module names
 */
function updateSidebarModuleNames() {
    // Update Patients
    const patientsName = getModuleName('patients', 'Patients');
    const patientsLinks = document.querySelectorAll('[data-module="patients"]');
    patientsLinks.forEach(el => el.textContent = patientsName);
    
    // Update Doctors
    const doctorsName = getModuleName('doctors', 'Doctors');
    const doctorsLinks = document.querySelectorAll('[data-module="doctors"]');
    doctorsLinks.forEach(el => el.textContent = doctorsName);
    
    // Update Staff
    const staffName = getModuleName('staff', 'Staff');
    const staffLinks = document.querySelectorAll('[data-module="staff"]');
    staffLinks.forEach(el => el.textContent = staffName);
    
    // Update Appointments
    const appointmentsName = getModuleName('appointments', 'Appointments');
    const appointmentsLinks = document.querySelectorAll('[data-module="appointments"]');
    appointmentsLinks.forEach(el => el.textContent = appointmentsName);
    
    // Update Billing
    const billingName = getModuleName('billing', 'Billing');
    const billingLinks = document.querySelectorAll('[data-module="billing"]');
    billingLinks.forEach(el => el.textContent = billingName);
    
    // Update Inventory
    const inventoryName = getModuleName('inventory', 'Inventory');
    const inventoryLinks = document.querySelectorAll('[data-module="inventory"]');
    inventoryLinks.forEach(el => el.textContent = inventoryName);
}

/**
 * Initialize sidebar module names on page load
 */
async function initializeModuleNames() {
    await loadModuleSettings();
    updateSidebarModuleNames();
    
    // Listen for storage changes (settings updated in another tab)
    window.addEventListener('storage', async function(event) {
        if (event.key === 'moduleSettingsChanged') {
            await loadModuleSettings();
            updateSidebarModuleNames();
        }
    });
    
    // Listen for visibility changes (page came back to focus)
    document.addEventListener('visibilitychange', async function() {
        if (document.visibilityState === 'visible') {
            await loadModuleSettings();
            updateSidebarModuleNames();
        }
    });
}

/**
 * Called when settings are updated
 */
function notifyModuleSettingsChanged() {
    // Trigger reload across all tabs/windows
    localStorage.setItem('moduleSettingsChanged', Date.now().toString());
    localStorage.removeItem('moduleSettingsChanged');
}

// Initialize on DOM ready
document.addEventListener('DOMContentLoaded', function() {
    initializeModuleNames();
});
