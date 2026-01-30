<?php
/**
 * Sync pending appointments to create patient records
 * Creates patients from pending_patient_* columns in appointments table
 */

require_once __DIR__ . '/../config/database.php';

echo "<h2>Syncing Pending Appointments to Patients...</h2>";

// Get all pending appointments without associated patient
$query = "SELECT DISTINCT 
    pending_patient_name, 
    pending_patient_email, 
    pending_patient_phone, 
    pending_patient_age
FROM appointments 
WHERE patient_id IS NULL 
AND pending_patient_name IS NOT NULL 
AND pending_patient_email IS NOT NULL
GROUP BY pending_patient_email";

$result = $mysqli->query($query);

if (!$result) {
    die("Query error: " . $mysqli->error);
}

$synced = 0;

while ($row = $result->fetch_assoc()) {
    $fullName = $row['pending_patient_name'];
    $email = $row['pending_patient_email'];
    $phone = $row['pending_patient_phone'];
    $age = $row['pending_patient_age'];
    
    // Split name into first and last
    $nameParts = explode(' ', trim($fullName), 2);
    $firstName = trim($nameParts[0]);
    $lastName = isset($nameParts[1]) ? trim($nameParts[1]) : '';
    
    // Check if patient already exists
    $checkStmt = $mysqli->prepare("SELECT id FROM patients WHERE email = ?");
    $checkStmt->bind_param('s', $email);
    $checkStmt->execute();
    
    if ($checkStmt->get_result()->num_rows === 0) {
        // Patient doesn't exist, create it
        $regNumber = 'PAT-' . date('YmdHis') . '-' . strtoupper(substr(uniqid(), -4));
        
        $insertStmt = $mysqli->prepare(
            "INSERT INTO patients (registration_number, first_name, last_name, email, phone, age, status) 
             VALUES (?, ?, ?, ?, ?, ?, 'active')"
        );
        
        $insertStmt->bind_param('ssssii', $regNumber, $firstName, $lastName, $email, $phone, $age);
        
        if ($insertStmt->execute()) {
            $patientId = $insertStmt->insert_id;
            
            // Update appointments to link to this patient
            $updateStmt = $mysqli->prepare("UPDATE appointments SET patient_id = ? WHERE pending_patient_email = ?");
            $updateStmt->bind_param('is', $patientId, $email);
            $updateStmt->execute();
            
            echo "✅ Created patient: $firstName $lastName ($email) - ID: $patientId<br>";
            $synced++;
        } else {
            echo "❌ Failed to create patient: " . $insertStmt->error . "<br>";
        }
    } else {
        echo "⏭️ Patient already exists: $email<br>";
    }
}

echo "<h3>✅ Synced $synced new patients from pending appointments</h3>";
echo "<p><a href='javascript:history.back()'>Go Back</a></p>";
?>
