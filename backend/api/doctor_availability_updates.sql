-- ============================================================================
-- ASTAMIKA HMS - Doctor Availability Management API
-- This script provides backend support for dynamic doctor status updates
-- ============================================================================

-- UPDATE DOCTOR AVAILABILITY STATUS
-- This API endpoint updates a doctor's availability status in the database
-- When called, it automatically updates the dashboard count

CREATE TABLE IF NOT EXISTS doctor_status_changes (
    id INT PRIMARY KEY AUTO_INCREMENT,
    doctor_id INT NOT NULL,
    user_id INT NOT NULL,
    old_status VARCHAR(50),
    new_status VARCHAR(50),
    changed_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (doctor_id) REFERENCES doctors(id) ON DELETE CASCADE,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE SET NULL,
    INDEX idx_doctor_id (doctor_id),
    INDEX idx_changed_at (changed_at)
);

-- ============================================================================
-- QUERY TO GET ACTIVE DOCTORS COUNT (for dashboard)
-- ============================================================================

-- This query gets the count of active doctors
-- Dashboard should call this or the API endpoint regularly

SELECT 
    COUNT(*) as active_doctors_count
FROM users u
JOIN doctors d ON u.id = d.user_id
WHERE u.role = 'doctor' 
AND u.status = 'active'
AND d.availability_status != 'offline';

-- ============================================================================
-- TRIGGER TO LOG DOCTOR STATUS CHANGES
-- ============================================================================

DELIMITER $$

CREATE TRIGGER log_doctor_status_change
AFTER UPDATE ON doctors
FOR EACH ROW
BEGIN
    IF OLD.availability_status != NEW.availability_status THEN
        INSERT INTO doctor_status_changes 
        (doctor_id, user_id, old_status, new_status)
        VALUES 
        (NEW.id, NEW.user_id, OLD.availability_status, NEW.availability_status);
    END IF;
END$$

DELIMITER ;

-- ============================================================================
-- REAL-TIME UPDATE QUERY
-- ============================================================================

-- This shows doctors and their real-time status
SELECT 
    d.id,
    d.user_id,
    u.full_name,
    u.username,
    u.phone,
    u.status as user_status,
    d.specialization,
    d.consultation_fee,
    d.availability_status,
    d.patient_count,
    d.rating,
    CASE 
        WHEN u.status = 'active' AND d.availability_status != 'offline' THEN 'Available'
        WHEN u.status = 'active' AND d.availability_status = 'offline' THEN 'Offline'
        WHEN u.status != 'active' THEN 'Inactive'
    END as display_status
FROM doctors d
JOIN users u ON d.user_id = u.id
ORDER BY d.availability_status, u.full_name;

