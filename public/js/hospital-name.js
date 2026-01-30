/**
 * ASTAMIKA - Hospital Name Manager
 * Loads hospital name from database settings and updates everywhere
 */

let hospitalName = 'ASTMIKA';
let hospitalNameLoaded = false;

/**
 * Load hospital name from settings API and cache it
 */
async function loadHospitalName() {
    try {
        const baseUrl = window.location.origin + window.location.pathname.split('/admin/')[0].split('/public/')[0];
        const apiUrl = baseUrl + '/backend/api/settings.php?action=list&category=general';
        
        const response = await fetch(apiUrl);
        const result = await response.json();
        
        if (result.status === 'success' && result.data && result.data.hospital_name) {
            hospitalName = result.data.hospital_name;
            // Cache to localStorage so it persists across page navigations
            localStorage.setItem('currentHospitalName', hospitalName);
            localStorage.setItem('hospitalNameLoadTime', Date.now().toString());
            console.log('✓ Hospital name loaded from DB:', hospitalName);
            hospitalNameLoaded = true;
            return hospitalName;
        }
    } catch (error) {
        console.warn('⚠ Could not load hospital name from database, using cache');
    }
    
    hospitalNameLoaded = true;
    return hospitalName;
}

/**
 * Get hospital name from cache (localStorage)
 */
function getCachedHospitalName() {
    const cached = localStorage.getItem('currentHospitalName');
    if (cached) {
        console.log('✓ Using cached hospital name:', cached);
        return cached;
    }
    return 'ASTMIKA';
}

/**
 * Update hospital name everywhere on the page
 */
function updateHospitalNameEverywhere() {
    // Update sidebar logo text (admin pages)
    const sidebarLogos = document.querySelectorAll('.sidebar-logo-text');
    sidebarLogos.forEach(el => {
        el.textContent = hospitalName;
    });
    
    // Update navbar brand
    const navbarBrands = document.querySelectorAll('.navbar-brand');
    navbarBrands.forEach(el => {
        // Find and replace text node
        let found = false;
        Array.from(el.childNodes).forEach(node => {
            if (node.nodeType === Node.TEXT_NODE) {
                node.textContent = ' ' + hospitalName;
                found = true;
            }
        });
        // If no text node found, set directly
        if (!found && el.textContent) {
            el.textContent = (el.querySelector('i') ? '' : '') + hospitalName;
        }
    });
    
    // Update page title
    if (document.title) {
        document.title = document.title.replace(/ASTMIKA|ASTAMIKA Hospital|ASTAMIKA/g, hospitalName);
        if (!document.title.includes(hospitalName)) {
            document.title = hospitalName + ' - ' + document.title;
        }
    }
    
    // Update any element with data-hospital-name attribute
    const hospitalNameElements = document.querySelectorAll('[data-hospital-name]');
    hospitalNameElements.forEach(el => el.textContent = hospitalName);
}

/**
 * Initialize hospital name on page load - use cache first
 */
async function initializeHospitalName() {
    // First try to use cached value immediately
    const cached = getCachedHospitalName();
    if (cached && cached !== 'ASTMIKA') {
        hospitalName = cached;
        updateHospitalNameEverywhere();
        console.log('✓ Using cached hospital name:', cached);
    }
    
    // Always load fresh from API - user might have changed it on another page
    const fresh = await loadHospitalName();
    if (fresh !== cached) {
        hospitalName = fresh;
        updateHospitalNameEverywhere();
        console.log('✓ Updated with fresh hospital name:', fresh);
    }
    
    // Listen for storage changes (settings updated in another tab)
    window.addEventListener('storage', async function(event) {
        if (event.key === 'currentHospitalName') {
            hospitalName = event.newValue || 'ASTMIKA';
            updateHospitalNameEverywhere();
            console.log('✓ Hospital name updated from other tab:', hospitalName);
        }
    });
    
    // Listen for visibility changes (page came back to focus)
    document.addEventListener('visibilitychange', async function() {
        if (document.visibilityState === 'visible') {
            const cachedTime = localStorage.getItem('hospitalNameLoadTime');
            const now = Date.now();
            // Refresh from API if cache is older than 2 minutes
            if (!cachedTime || (now - parseInt(cachedTime)) > 120000) {
                const updated = await loadHospitalName();
                if (updated !== hospitalName) {
                    hospitalName = updated;
                    updateHospitalNameEverywhere();
                }
            }
        }
    });
}

/**
 * Called when hospital name is updated
 */
function notifyHospitalNameChanged(newName) {
    hospitalName = newName;
    localStorage.setItem('currentHospitalName', newName);
    localStorage.setItem('hospitalNameLoadTime', Date.now().toString());
    localStorage.setItem('hospitalNameChanged', Date.now().toString());
    updateHospitalNameEverywhere();
    console.log('✓ Hospital name changed and saved:', newName);
    
    // Broadcast to all windows/tabs
    window.dispatchEvent(new StorageEvent('storage', {
        key: 'currentHospitalName',
        newValue: newName,
        oldValue: null,
        storageArea: localStorage,
        url: window.location.href
    }));
}

// Initialize on DOM ready
document.addEventListener('DOMContentLoaded', function() {
    initializeHospitalName();
});
