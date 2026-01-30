<?php
// Quick test script to diagnose the issue

// Set headers
header('Content-Type: text/plain');

echo "=== DIAGNOSTICS ===\n\n";

// 1. Check if database connection works
echo "1. Testing database connection...\n";
$mysqli = new mysqli('localhost', 'root', '', 'astamika_hms');
if ($mysqli->connect_error) {
    echo "❌ Database connection failed: " . $mysqli->connect_error . "\n";
    exit;
} else {
    echo "✅ Database connected successfully\n";
}

// 2. Check if appointments table exists
echo "\n2. Checking appointments table...\n";
$result = $mysqli->query("SHOW TABLES LIKE 'appointments'");
if ($result && $result->num_rows > 0) {
    echo "✅ appointments table exists\n";
    
    // 3. Show table structure
    echo "\n3. Table structure:\n";
    $columns = $mysqli->query("DESCRIBE appointments");
    while ($row = $columns->fetch_assoc()) {
        echo "   - " . $row['Field'] . " (" . $row['Type'] . ")\n";
    }
} else {
    echo "❌ appointments table does not exist\n";
}

// 4. Check how many appointments exist
echo "\n4. Appointment count:\n";
$count = $mysqli->query("SELECT COUNT(*) as cnt FROM appointments");
$row = $count->fetch_assoc();
echo "   Total appointments: " . $row['cnt'] . "\n";

// 5. Try simple SELECT
echo "\n5. Testing simple SELECT query:\n";
try {
    $result = $mysqli->query("SELECT * FROM appointments LIMIT 1");
    if ($result) {
        echo "✅ Query executed successfully\n";
        if ($result->num_rows > 0) {
            echo "   Sample data available\n";
            $sample = $result->fetch_assoc();
            echo "   Fields: " . implode(", ", array_keys($sample)) . "\n";
        } else {
            echo "   No data in table\n";
        }
    } else {
        echo "❌ Query failed: " . $mysqli->error . "\n";
    }
} catch (Exception $e) {
    echo "❌ Error: " . $e->getMessage() . "\n";
}

// 6. Check if patients table exists
echo "\n6. Checking patients table...\n";
$result = $mysqli->query("SHOW TABLES LIKE 'patients'");
if ($result && $result->num_rows > 0) {
    echo "✅ patients table exists\n";
} else {
    echo "❌ patients table does not exist\n";
}

// 7. Check if doctors table exists
echo "\n7. Checking doctors table...\n";
$result = $mysqli->query("SHOW TABLES LIKE 'doctors'");
if ($result && $result->num_rows > 0) {
    echo "✅ doctors table exists\n";
} else {
    echo "❌ doctors table does not exist\n";
}

echo "\n=== END DIAGNOSTICS ===\n";
$mysqli->close();
?>
