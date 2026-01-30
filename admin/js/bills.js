
        let bills = [];
        let patients = [];
        let allBills = [];  // Keep all bills for filtering

        document.addEventListener('DOMContentLoaded', function() {
            const user = requireAuth();
            if (!user) return;
            
            updateUserInfo(user);
            loadBillingData();
        });

        function loadBillingData() {
            patients = JSON.parse(localStorage.getItem('patients')) || [];
            const savedBills = localStorage.getItem('bills');
            bills = savedBills ? JSON.parse(savedBills) : getDefaultBills();
            allBills = [...bills];  // Keep a copy of all bills
            
            populatePatientSelect();
            renderBills();
        }

        function getDefaultBills() {
            return [
                { id: 'BILL001', patientId: 'P001', patientName: 'Ahmed Khan', service: 'Consultation', amount: 500, discount: 0, total: 500, date: '2025-12-01', status: 'Paid', notes: '' },
                { id: 'BILL002', patientId: 'P002', patientName: 'Fatima Ali', service: 'Lab Test', amount: 1000, discount: 10, total: 900, date: '2025-12-02', status: 'Paid', notes: '' },
                { id: 'BILL003', patientId: 'P003', patientName: 'Sarah Johnson', service: 'X-Ray', amount: 800, discount: 0, total: 800, date: '2025-12-03', status: 'Pending', notes: '' },
                { id: 'BILL004', patientId: 'P004', patientName: 'Michael Brown', service: 'Surgery', amount: 5000, discount: 5, total: 4750, date: '2025-12-04', status: 'Paid', notes: 'Emergency Surgery' }
            ];
        }

        function populatePatientSelect() {
            const select = document.getElementById('billPatient');
            select.innerHTML = '<option value="">Select Patient</option>' + 
                patients.map(p => `<option value="${p.id}">${p.name}</option>`).join('');
        }

        function searchBills() {
            const searchText = document.getElementById('searchInput').value.toLowerCase();
            const status = document.getElementById('filterStatus').value;
            const sortBy = document.getElementById('sortBy').value;

            // Filter bills
            let filtered = allBills.filter(bill => {
                const nameMatch = (bill.patientName || '').toLowerCase().includes(searchText);
                const statusMatch = !status || bill.status === status;
                return nameMatch && statusMatch;
            });

            // Sort bills
            if (sortBy === 'recent') {
                filtered.sort((a, b) => new Date(b.date) - new Date(a.date));
            } else if (sortBy === 'oldest') {
                filtered.sort((a, b) => new Date(a.date) - new Date(b.date));
            } else if (sortBy === 'amount') {
                filtered.sort((a, b) => (b.total || 0) - (a.total || 0));
            }

            // Update bills variable for rendering
            bills = filtered;
            renderBills(filtered);
        }

        function clearSearch() {
            document.getElementById('searchInput').value = '';
            document.getElementById('filterStatus').value = '';
            document.getElementById('sortBy').value = 'recent';
            bills = [...allBills];
            renderBills();
        }

        function renderBills(billsToRender = null) {
            const tbody = document.getElementById('billTableBody');
            const billsToDisplay = billsToRender || bills;
            
            if (billsToDisplay.length === 0) {
                tbody.innerHTML = '<tr><td colspan="6" class="text-center text-muted py-4"><i class="fas fa-inbox"></i> No bills found</td></tr>';
                return;
            }
            
            tbody.innerHTML = billsToDisplay.map(b => {
                const statusClass = b.status === 'Paid' ? 'success' : 'warning';
                const encodedBill = btoa(JSON.stringify(b));
                return `
                    <tr>
                        <td><strong>${b.id}</strong></td>
                        <td>${b.patientName}</td>
                        <td>৳${b.total}</td>
                        <td>${b.date}</td>
                        <td><span class="badge bg-${statusClass}">${b.status}</span></td>
                        <td>
                            <button class="btn btn-sm btn-info" data-bill-data="${encodedBill}" onclick="viewBillHandler(this)">
                                <i class="fas fa-eye"></i> View
                            </button>
                            <button class="btn btn-sm btn-danger" data-bill-id="${b.id}" onclick="deleteBillHandler(this)">
                                <i class="fas fa-trash"></i>
                            </button>
                        </td>
                    </tr>
                `;
            }).join('');
            localStorage.setItem('bills', JSON.stringify(allBills));
        }

        function viewBillHandler(button) {
            try {
                const billData = button.getAttribute('data-bill-data');
                if (billData) {
                    const bill = JSON.parse(atob(billData));
                    viewBill(bill);
                } else {
                    alert('Bill data not found');
                }
            } catch (error) {
                console.error('Error decoding bill data:', error);
                alert('Error opening bill');
            }
        }

        function deleteBillHandler(button) {
            const billId = button.getAttribute('data-bill-id');
            deleteBill(billId);
        }

        function saveBill() {
            const form = document.getElementById('billForm');
            if (!form.checkValidity()) {
                form.reportValidity();
                return;
            }

            const patientId = document.getElementById('billPatient').value;
            const patient = patients.find(p => p.id === patientId);
            
            if (!patient) {
                alert('Please select a valid patient');
                return;
            }
            
            const service = document.getElementById('billService').value;
            const amount = parseFloat(document.getElementById('billAmount').value);
            const discount = parseFloat(document.getElementById('billDiscount').value) || 0;
            const total = amount - (amount * discount / 100);

            const newId = 'BILL' + String(allBills.length + 1).padStart(3, '0');
            const newBill = {
                id: newId,
                patientId: patientId,
                patientName: patient.name,
                service: service,
                amount: amount,
                discount: discount,
                total: total,
                date: new Date().toISOString().split('T')[0],
                status: 'Pending',
                notes: document.getElementById('billNotes').value
            };
            
            allBills.push(newBill);
            bills = [...allBills];
            localStorage.setItem('bills', JSON.stringify(allBills));

            renderBills();
            form.reset();
            bootstrap.Modal.getInstance(document.getElementById('billModal')).hide();
            alert('Bill created successfully!');
        }

        function viewBill(bill) {
            if (!bill || !bill.id) {
                console.error('Invalid bill data:', bill);
                alert('Invalid bill data');
                return;
            }
            
            try {
                // Ensure numeric fields are numbers
                const amount = parseFloat(bill.amount) || 0;
                const discount = parseFloat(bill.discount) || 0;
                const total = parseFloat(bill.total) || amount;
                
                document.getElementById('billsListView').classList.add('d-none');
                document.getElementById('billPreviewView').classList.remove('d-none');
                
                const billHTML = `
                    <div style="text-align: center; margin-bottom: 20px;">
                        <h2 style="color: #0f766e; margin: 0;">ASTMIKA HOSPITAL</h2>
                        <p style="margin: 5px 0; color: #666;">Modern Hospital Management System</p>
                        <p style="margin: 5px 0; color: #666;">123 Hospital Lane, Dhaka 1212, Bangladesh</p>
                        <p style="margin: 5px 0; color: #666;">Phone: +880 1700 000 000 | Email: info@astamika.com</p>
                    </div>
                    
                    <hr style="border: 2px solid #0f766e; margin: 20px 0;">
                    
                    <div style="display: flex; justify-content: space-between; margin-bottom: 20px;">
                        <div>
                            <h4 style="color: #0f766e; margin: 0 0 10px 0;">INVOICE</h4>
                            <p style="margin: 5px 0;"><strong>Bill No:</strong> ${bill.id || 'N/A'}</p>
                            <p style="margin: 5px 0;"><strong>Date:</strong> ${bill.date || 'N/A'}</p>
                        </div>
                        <div style="text-align: right;">
                            <p style="margin: 5px 0;"><strong>Patient ID:</strong> ${bill.patientId || 'N/A'}</p>
                            <p style="margin: 5px 0;"><strong>Patient Name:</strong> ${bill.patientName || 'N/A'}</p>
                        </div>
                    </div>
                    
                    <hr style="margin: 20px 0;">
                    
                    <table style="width: 100%; border-collapse: collapse; margin-bottom: 20px;">
                        <thead>
                            <tr style="background-color: #0f766e; color: white;">
                                <th style="padding: 10px; text-align: left; border: 1px solid #ddd;">Description</th>
                                <th style="padding: 10px; text-align: center; border: 1px solid #ddd;">Quantity</th>
                                <th style="padding: 10px; text-align: right; border: 1px solid #ddd;">Amount</th>
                            </tr>
                        </thead>
                        <tbody>
                            <tr>
                                <td style="padding: 10px; border: 1px solid #ddd;">${bill.service || 'Service'}</td>
                                <td style="padding: 10px; text-align: center; border: 1px solid #ddd;">1</td>
                                <td style="padding: 10px; text-align: right; border: 1px solid #ddd;">৳${amount.toFixed(2)}</td>
                            </tr>
                        </tbody>
                    </table>
                    
                    <div style="display: flex; justify-content: flex-end; margin-bottom: 20px;">
                        <div style="width: 300px;">
                            <div style="display: flex; justify-content: space-between; padding: 8px 0; border-bottom: 1px solid #ddd;">
                                <span>Subtotal:</span>
                                <span>৳${amount.toFixed(2)}</span>
                            </div>
                            ${discount > 0 ? `
                            <div style="display: flex; justify-content: space-between; padding: 8px 0; border-bottom: 1px solid #ddd; color: #28a745;">
                                <span>Discount (${discount}%):</span>
                                <span>-৳${(amount * discount / 100).toFixed(2)}</span>
                            </div>
                            ` : ''}
                            <div style="display: flex; justify-content: space-between; padding: 12px 0; font-size: 18px; font-weight: bold; color: #0f766e;">
                                <span>Total:</span>
                                <span>৳${total.toFixed(2)}</span>
                            </div>
                        </div>
                    </div>
                    
                    <div style="background-color: #f8f9fa; padding: 15px; border-radius: 5px; margin-bottom: 20px;">
                        <p style="margin: 0; font-weight: bold; color: #0f766e;">Status: <span style="color: ${bill.status === 'Paid' ? '#28a745' : '#ffc107'}">${bill.status || 'Pending'}</span></p>
                        ${bill.notes ? `<p style="margin: 10px 0 0 0; color: #666;"><strong>Notes:</strong> ${bill.notes}</p>` : ''}
                    </div>
                    
                    <hr style="margin: 20px 0;">
                    <p style="text-align: center; color: #666; font-size: 12px;">Thank you for choosing ASTMIKA Hospital. For any inquiries, please contact us.</p>
                    <p style="text-align: center; color: #999; font-size: 11px;">Generated on ${new Date().toLocaleString()}</p>
                `;
                
                document.getElementById('billPreviewContent').innerHTML = billHTML;
            } catch (error) {
                console.error('Error displaying bill:', error);
                console.error('Bill object:', bill);
                alert('Error displaying bill: ' + error.message);
                document.getElementById('billsListView').classList.remove('d-none');
                document.getElementById('billPreviewView').classList.add('d-none');
            }
        }

        function backToBillsList() {
            document.getElementById('billsListView').classList.remove('d-none');
            document.getElementById('billPreviewView').classList.add('d-none');
        }

        function printBill() {
            try {
                const printWindow = window.open('', '', 'height=800,width=900');
                if (!printWindow) {
                    alert('Please allow popups to print bills');
                    return;
                }
                const billContent = document.getElementById('billPreviewContent').innerHTML;
                printWindow.document.write('<!DOCTYPE html>');
                printWindow.document.write('<html>');
                printWindow.document.write('<head>');
                printWindow.document.write('<meta charset="UTF-8">');
                printWindow.document.write('<title>Print Bill</title>');
                printWindow.document.write('<link href="https://cdn.jsdelivr.net/npm/bootstrap@5.3.0/dist/css/bootstrap.min.css" rel="stylesheet">');
                printWindow.document.write('<style>');
                printWindow.document.write('body { font-family: Arial, sans-serif; padding: 20px; }');
                printWindow.document.write('table { border-collapse: collapse; width: 100%; }');
                printWindow.document.write('@media print { .no-print { display: none !important; } }');
                printWindow.document.write('</style>');
                printWindow.document.write('</head>');
                printWindow.document.write('<body>');
                printWindow.document.write(billContent);
                printWindow.document.write('<div class="text-center mt-4">');
                printWindow.document.write('<button onclick="window.print()" style="padding: 10px 20px; margin: 5px; cursor: pointer;">Print</button>');
                printWindow.document.write('<button onclick="window.close()" style="padding: 10px 20px; margin: 5px; cursor: pointer;">Close</button>');
                printWindow.document.write('</div>');
                printWindow.document.write('</body>');
                printWindow.document.write('</html>');
                printWindow.document.close();
                printWindow.focus();
            } catch (error) {
                console.error('Print error:', error);
                alert('Error opening print window. Please check your popup blocker settings.');
            }
        }

        function downloadBill() {
            const billId = bills.find(b => b.id).id;
            alert('PDF download feature coming soon. For now, use the print function and save as PDF.');
        }

        function deleteBill(id) {
            if (confirm('Are you sure?')) {
                allBills = allBills.filter(b => b.id !== id);
                bills = bills.filter(b => b.id !== id);
                localStorage.setItem('bills', JSON.stringify(allBills));
                renderBills();
            }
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

        // User menu dropdown toggle
        document.addEventListener('DOMContentLoaded', function() {
            const userMenu = document.getElementById('userMenu');
            const userDropdown = document.getElementById('userDropdown');
            
            if (userMenu && userDropdown) {
                userMenu.addEventListener('click', function(e) {
                    e.stopPropagation();
                    userDropdown.classList.toggle('d-none');
                });
                
                document.addEventListener('click', function(e) {
                    if (!userMenu.contains(e.target)) {
                        userDropdown.classList.add('d-none');
                    }
                });
            }
        });
    