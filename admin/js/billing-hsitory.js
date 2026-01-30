
      let allHistory = [];
      let currentPage = 1;
      const itemsPerPage = 10;

      document.addEventListener("DOMContentLoaded", function () {
        const user = requireAuth();
        if (!user) return;
        updateUserInfo(user);
        loadHistory();
      });

      function getDefaultBills() {
        return [
            { id: 'BILL001', billNumber: 'BILL001', patientId: 'P001', patientName: 'Ahmed Khan', service: 'Consultation', amount: 500, discount: 0, total: 500, totalAmount: 500, date: '2025-12-01', billDate: '2025-12-01', status: 'Paid', paymentStatus: 'Paid', paymentMethod: 'Cash', notes: '' },
            { id: 'BILL002', billNumber: 'BILL002', patientId: 'P002', patientName: 'Fatima Ali', service: 'Lab Test', amount: 1000, discount: 10, total: 900, totalAmount: 900, date: '2025-12-02', billDate: '2025-12-02', status: 'Paid', paymentStatus: 'Paid', paymentMethod: 'Card', notes: '' },
            { id: 'BILL003', billNumber: 'BILL003', patientId: 'P003', patientName: 'Sarah Johnson', service: 'X-Ray', amount: 800, discount: 0, total: 800, totalAmount: 800, date: '2025-12-03', billDate: '2025-12-03', status: 'Pending', paymentStatus: 'Pending', paymentMethod: 'Pending', notes: '' },
            { id: 'BILL004', billNumber: 'BILL004', patientId: 'P004', patientName: 'Michael Brown', service: 'Surgery', amount: 5000, discount: 5, total: 4750, totalAmount: 4750, date: '2025-12-04', billDate: '2025-12-04', status: 'Paid', paymentStatus: 'Paid', paymentMethod: 'Bank Transfer', notes: 'Emergency Surgery' }
        ];
      }

      function loadHistory() {
        allHistory = JSON.parse(localStorage.getItem("bills")) || getDefaultBills();
        console.log('Loaded bills from localStorage:', allHistory);
        filterHistory();
      }

      function filterHistory() {
        let filtered = [...allHistory];

        // Search filter
        const searchText = document
          .getElementById("searchInput")
          .value.toLowerCase();
        filtered = filtered.filter((bill) =>
          (bill.patientName || "").toLowerCase().includes(searchText)
        );

        // Status filter
        const status = document.getElementById("filterStatus").value;
        if (status) {
          filtered = filtered.filter(
            (bill) => (bill.paymentStatus || bill.status) === status
          );
        }

        // Sorting
        const sortBy = document.getElementById("sortBy").value;
        if (sortBy === "recent") {
          filtered.sort((a, b) => {
            const dateA = new Date(a.date || a.billDate || 0);
            const dateB = new Date(b.date || b.billDate || 0);
            return dateB - dateA;
          });
        } else if (sortBy === "oldest") {
          filtered.sort((a, b) => {
            const dateA = new Date(a.date || a.billDate || 0);
            const dateB = new Date(b.date || b.billDate || 0);
            return dateA - dateB;
          });
        } else if (sortBy === "amount") {
          filtered.sort(
            (a, b) =>
              (b.total || b.totalAmount || 0) - (a.total || a.totalAmount || 0)
          );
        }

        currentPage = 1;
        displayHistory(filtered);
      }

      function displayHistory(bills) {
        const tbody = document.getElementById("historyTableBody");
        const start = (currentPage - 1) * itemsPerPage;
        const end = start + itemsPerPage;
        const page = bills.slice(start, end);

        if (page.length === 0) {
          tbody.innerHTML =
            '<tr><td colspan="7" class="text-center text-muted py-4"><i class="fas fa-inbox"></i> No bills found</td></tr>';
          document.getElementById("pagination").innerHTML = "";
          return;
        }

        tbody.innerHTML = page
          .map((bill, index) => {
            const billId = bill.billNumber || bill.id;
            const billDate = bill.billDate || bill.date;
            const totalAmount = bill.totalAmount || bill.total;
            const paymentStatus =
              bill.paymentStatus || bill.status || "Pending";
            const paymentMethod = bill.paymentMethod || "N/A";
            // Escape the bill ID for use in HTML attribute
            const escapedBillId = (billId || '').replace(/"/g, '&quot;');

            return `
                    <tr>
                        <td><strong>${billId}</strong></td>
                        <td>${bill.patientName}</td>
                        <td>${new Date(billDate).toLocaleDateString()}</td>
                        <td><strong style="color: #0f766e;">৳${totalAmount.toFixed(
                          2
                        )}</strong></td>
                        <td>
                            <span class="badge ${
                              paymentStatus === "Paid"
                                ? "bg-success"
                                : paymentStatus === "Partial"
                                ? "bg-warning"
                                : "bg-danger"
                            }">
                                ${paymentStatus}
                            </span>
                        </td>
                        <td>${paymentMethod}</td>
                        <td>
                            <button class="btn btn-sm btn-info" data-bill-id="${escapedBillId}" data-bill-data="${btoa(JSON.stringify(bill))}" onclick="viewBillDetailsHandler(this)">
                                <i class="fas fa-eye"></i> View
                            </button>
                            <button class="btn btn-sm btn-danger" data-bill-id="${escapedBillId}" onclick="deleteBillHandler(this)">
                                <i class="fas fa-trash"></i> Delete
                            </button>
                        </td>
                    </tr>
                `;
          })
          .join("");

        updatePagination(bills);
      }

      function viewBillDetailsHandler(button) {
        const billData = button.getAttribute('data-bill-data');
        const billId = button.getAttribute('data-bill-id');
        
        try {
          if (billData) {
            // Decode base64 encoded bill data
            const bill = JSON.parse(atob(billData));
            displayBillDetails(bill);
          } else {
            // Fallback: search by ID
            const bill = allHistory.find(b => (b.billNumber || b.id) === billId);
            if (bill) {
              displayBillDetails(bill);
            } else {
              alert("Bill not found. Please try refreshing the page.");
            }
          }
        } catch (error) {
          console.error('Error in viewBillDetailsHandler:', error);
          alert('Error opening bill details');
        }
      }

      function deleteBillHandler(button) {
        const billId = button.getAttribute('data-bill-id');
        deleteBill(billId);
      }

      function updatePagination(bills) {
        // Pagination
        const totalPages = Math.ceil(bills.length / itemsPerPage);
        let paginationHTML = "";

        // Only show pagination if there's more than one page
        if (totalPages > 1) {
          for (let i = 1; i <= totalPages; i++) {
            paginationHTML += `<li class="page-item ${i === currentPage ? "active" : ""}"><a class="page-link" href="#" onclick="goToPage(${i}, event)">${i}</a></li>`;
          }
        }
        
        const paginationElement = document.getElementById("pagination");
        if (paginationElement) {
          paginationElement.innerHTML = paginationHTML;
        }
      }

      function goToPage(page, event) {
        event.preventDefault();
        currentPage = page;
        filterHistory();
      }

      function displayBillDetails(bill) {
        if (!bill) {
          alert("Bill data is invalid");
          return;
        }

        let servicesHTML =
          '<table class="table table-sm"><thead><tr><th>Service</th><th>Amount</th></tr></thead><tbody>';
        if (bill.services && Array.isArray(bill.services)) {
          bill.services.forEach((s) => {
            servicesHTML += `<tr><td>${s.description || "N/A"}</td><td>৳${(
              s.amount || 0
            ).toFixed(2)}</td></tr>`;
          });
        } else {
          servicesHTML += `<tr><td colspan="2" class="text-center text-muted">No services recorded</td></tr>`;
        }
        servicesHTML += "</tbody></table>";

        const html = `
                <div class="row mb-3">
                    <div class="col-md-6">
                        <p><strong>Bill Number:</strong> ${
                          bill.billNumber || bill.id || "N/A"
                        }</p>
                        <p><strong>Patient:</strong> ${
                          bill.patientName || "N/A"
                        }</p>
                        <p><strong>Email:</strong> ${
                          bill.patientEmail || "N/A"
                        }</p>
                    </div>
                    <div class="col-md-6">
                        <p><strong>Phone:</strong> ${
                          bill.patientPhone || "N/A"
                        }</p>
                        <p><strong>Date:</strong> ${
                          bill.billDate
                            ? new Date(bill.billDate).toLocaleDateString()
                            : "N/A"
                        }</p>
                    </div>
                </div>
                <hr>
                <h6 class="mb-3">Services:</h6>
                ${servicesHTML}
                <hr>
                <div class="row">
                    <div class="col-md-6 ms-auto">
                        <p><strong>Subtotal:</strong> <span class="float-end">৳${(
                          bill.subtotal ||
                          bill.total ||
                          0
                        ).toFixed(2)}</span></p>
                        <p><strong>Discount:</strong> <span class="float-end">৳${(
                          bill.discountAmount || 0
                        ).toFixed(2)}</span></p>
                        <p><strong style="font-size: 16px; color: #0f766e;">Total:</strong> <span class="float-end" style="font-size: 16px; color: #0f766e;">৳${(
                          bill.totalAmount ||
                          bill.total ||
                          0
                        ).toFixed(2)}</span></p>
                    </div>
                </div>
                <hr>
                <p><strong>Payment Status:</strong> <span class="badge ${
                  (bill.paymentStatus || bill.status || "Pending") === "Paid"
                    ? "bg-success"
                    : (bill.paymentStatus || bill.status) === "Partial"
                    ? "bg-warning"
                    : "bg-danger"
                }">${bill.paymentStatus || bill.status || "Pending"}</span></p>
                <p><strong>Payment Method:</strong> ${
                  bill.paymentMethod || "N/A"
                }</p>
                ${
                  bill.notes
                    ? `<p><strong>Notes:</strong> ${bill.notes}</p>`
                    : ""
                }
            `;

        try {
          document.getElementById("billDetailsContent").innerHTML = html;
          new bootstrap.Modal(
            document.getElementById("billDetailsModal")
          ).show();
        } catch (error) {
          console.error("Error displaying bill details:", error);
          alert("Error displaying bill details");
        }
      }

      function deleteBill(id) {
        if (
          confirm("Are you sure you want to delete this bill from history?")
        ) {
          allHistory = allHistory.filter((b) => b.id !== id);
          localStorage.setItem("bills", JSON.stringify(allHistory));
          filterHistory();
          alert("Bill deleted successfully");
        }
      }

      function clearHistory() {
        if (
          confirm(
            "Are you sure you want to clear ALL billing history? This cannot be undone!"
          )
        ) {
          localStorage.removeItem("bills");
          allHistory = [];
          filterHistory();
          alert("Billing history cleared");
        }
      }

      function printBill() {
        try {
          const content =
            document.getElementById("billDetailsContent").innerHTML;
          const printWindow = window.open("", "", "width=800,height=600");
          if (!printWindow) {
            alert("Please allow popups to print bills");
            return;
          }
          printWindow.document.write(`<!DOCTYPE html>
<html>
<head>
    <title>Bill Print</title>
    <link href="https://cdn.jsdelivr.net/npm/bootstrap@5.3.0/dist/css/bootstrap.min.css" rel="stylesheet">
    <style>
        @media print { .no-print { display: none; } }
        body { font-family: Arial, sans-serif; padding: 20px; }
    </style>
</head>
<body>
    ${content}
    <div class="text-center mt-4 no-print">
        <button onclick="window.print()" class="btn btn-primary">Print</button>
        <button onclick="window.close()" class="btn btn-secondary">Close</button>
    </div>
</body>
</html>`);
          printWindow.document.close();
          printWindow.focus();
        } catch (error) {
          console.error("Print error:", error);
          alert("Error opening print window");
        }
      }

      function toggleSubmenu(element) {
        element.parentElement.classList.toggle("expanded");
        const submenu = element.parentElement.querySelector(".nav-submenu");
        if (submenu) submenu.classList.toggle("show");
      }

      function toggleUserDropdown() {
        alert("User Profile");
      }

      function logoutUser() {
        if (confirm("Are you sure you want to logout?")) {
          logout();
        }
      }

