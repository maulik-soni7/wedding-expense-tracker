// =========================================================================
// RECORDS DASHBOARD CONTROLLER (records.js)
// =========================================================================

let recordsCache = [];
let pendingDeleteId = null;

// Color tags for categories
const categoryColors = {
    "Customer Inquiry": "bg-blue-100 text-blue-800 border-blue-200",
    "Lead / Sales": "bg-emerald-100 text-emerald-800 border-emerald-200",
    "Support Request": "bg-amber-100 text-amber-800 border-amber-200",
    "Billing / Payment": "bg-purple-100 text-purple-800 border-purple-200",
    "Feedback / Review": "bg-pink-100 text-pink-800 border-pink-200",
    "General": "bg-slate-100 text-slate-800 border-slate-200"
};

// Main fetch and render records
window.loadRecordsData = async function() {
    const loadingState = document.getElementById("loadingState");
    const emptyState = document.getElementById("emptyState");
    const tableContainer = document.getElementById("tableContainer");

    try {
        recordsCache = await window.DB.getRecords();
        renderRecords(recordsCache);
    } catch (err) {
        console.error("Error loading records:", err);
    } finally {
        if (loadingState) loadingState.classList.add("hidden");
    }
};

function renderRecords(records) {
    const emptyState = document.getElementById("emptyState");
    const cardsContainer = document.getElementById("cardsContainer");
    const countBadge = document.getElementById("recordCountBadge");

    // Stat metric elements
    const statTotalCost = document.getElementById("statTotalCost");
    const statTotalPaid = document.getElementById("statTotalPaid");
    const statTotalPending = document.getElementById("statTotalPending");

    // Calculate totals across recordsCache (full dataset)
    let totalCost = 0;
    let totalPaid = 0;
    let totalPending = 0;

    recordsCache.forEach(item => {
        const orig = parseFloat(item.originalAmount) || 0;
        const paid = parseFloat(item.tokenAmount) || 0;
        const due = item.remainingDue !== undefined ? parseFloat(item.remainingDue) : Math.max(0, orig - paid);

        totalCost += orig;
        totalPaid += paid;
        totalPending += due;
    });

    if (statTotalCost) statTotalCost.textContent = `₹${Math.round(totalCost).toLocaleString('en-IN')}`;
    if (statTotalPaid) statTotalPaid.textContent = `₹${Math.round(totalPaid).toLocaleString('en-IN')}`;
    if (statTotalPending) statTotalPending.textContent = `₹${Math.round(totalPending).toLocaleString('en-IN')}`;

    if (countBadge) {
        countBadge.textContent = `${records.length} ${records.length === 1 ? 'item' : 'items'}`;
    }

    if (!records || records.length === 0) {
        if (emptyState) emptyState.classList.remove("hidden");
        if (cardsContainer) cardsContainer.innerHTML = "";
        return;
    }

    if (emptyState) emptyState.classList.add("hidden");

    if (cardsContainer) {
        cardsContainer.innerHTML = records.map(item => {
            const isUpi = (item.paymentMethod || '').toUpperCase() === 'UPI';
            const payBadge = isUpi
                ? 'bg-blue-50 text-blue-700 border-blue-200'
                : 'bg-emerald-50 text-emerald-700 border-emerald-200';

            const orig = parseFloat(item.originalAmount) || 0;
            const paid = parseFloat(item.tokenAmount) || 0;
            const due = item.remainingDue !== undefined ? parseFloat(item.remainingDue) : Math.max(0, orig - paid);
            const isFullyPaid = due <= 0;

            return `
                <div class="bg-white rounded-2xl p-4 border border-slate-200/80 shadow-sm space-y-3">
                    <!-- Card Top Header: Item Name & Category & Actions (Edit / Delete) -->
                    <div class="flex items-start justify-between gap-2">
                        <div class="flex-1 min-w-0">
                            <h3 class="font-bold text-slate-900 text-sm leading-tight capitalize truncate">${escapeHtml(capitalizeWords(item.itemName || "Untitled Item"))}</h3>
                            <span class="inline-flex items-center px-2 py-0.5 mt-1 rounded-md text-[11px] font-semibold bg-rose-50 text-rose-700 border border-rose-100 capitalize">
                                ${escapeHtml(capitalizeWords(item.itemCategory || "General"))}
                            </span>
                        </div>
                        <div class="flex items-center space-x-1 flex-shrink-0">
                            <!-- Edit Action Button -->
                            <button onclick="promptEditRecord('${item.id}')"
                                class="text-[#5B2C46]/80 hover:text-[#5B2C46] hover:bg-[#FAF7F2] p-1.5 rounded-lg border border-[#C5A059]/30 transition shadow-sm"
                                title="Edit entry">
                                <i data-lucide="edit-3" class="w-4 h-4"></i>
                            </button>
                            <!-- Delete Action Button -->
                            <button onclick="promptDeleteRecord('${item.id}')"
                                class="text-slate-400 hover:text-red-500 hover:bg-red-50 p-1.5 rounded-lg transition"
                                title="Delete entry">
                                <i data-lucide="trash-2" class="w-4 h-4"></i>
                            </button>
                        </div>
                    </div>

                    <!-- Price & Due Status Strip -->
                    <div class="bg-slate-50 rounded-xl p-2.5 flex items-center justify-between border border-slate-100">
                        <div>
                            <span class="text-[10px] text-slate-400 block uppercase font-medium">Total Agreed</span>
                            <span class="text-sm font-bold text-slate-900">₹${orig.toLocaleString('en-IN')}</span>
                        </div>
                        <div class="text-center">
                            <span class="text-[10px] text-emerald-600 block uppercase font-medium">Paid</span>
                            <span class="text-sm font-bold text-emerald-700">₹${paid.toLocaleString('en-IN')}</span>
                        </div>
                        <div class="text-right">
                            <span class="text-[10px] ${!isFullyPaid ? 'text-amber-600' : 'text-slate-400'} block uppercase font-medium">
                                ${!isFullyPaid ? 'Due Later' : 'Status'}
                            </span>
                            <span class="text-sm font-bold ${!isFullyPaid ? 'text-amber-700' : 'text-emerald-600'}">
                                ${!isFullyPaid ? `₹${due.toLocaleString('en-IN')}` : 'Cleared ✓'}
                            </span>
                        </div>
                    </div>

                    <!-- Details Row: Who Paid & Store & Call Action -->
                    <div class="pt-2 border-t border-slate-100 flex items-start justify-between text-xs gap-2">
                        <div class="space-y-1 text-slate-600 flex-1 min-w-0">
                            <div class="flex items-center gap-1.5 flex-wrap">
                                <i data-lucide="user-check" class="w-3.5 h-3.5 text-slate-400"></i>
                                <span>Paid by <strong class="text-slate-900 capitalize">${escapeHtml(capitalizeWords(item.whoPaid || "-"))}</strong></span>
                                <span class="text-[10px] px-1.5 py-0.2 rounded font-medium border ${payBadge}">${escapeHtml(item.paymentMethod || "Cash")}</span>
                            </div>
                            <div class="flex items-center gap-1.5 text-[11px] text-slate-500">
                                <i data-lucide="store" class="w-3.5 h-3.5 text-slate-400"></i>
                                <span class="capitalize">${escapeHtml(capitalizeWords(item.fromWhere || "-"))}</span>
                                <span class="text-slate-300">•</span>
                                <span>${escapeHtml(item.purchaseDate || "-")}</span>
                            </div>
                            ${item.description ? `
                                <div class="bg-rose-50/40 rounded-lg p-2 text-[11px] text-slate-600 border border-rose-100/60 mt-1 flex items-start gap-1">
                                    <i data-lucide="file-text" class="w-3 h-3 text-rose-400 flex-shrink-0 mt-0.5"></i>
                                    <span class="break-words capitalize">${escapeHtml(capitalizeWords(item.description))}</span>
                                </div>
                            ` : ''}
                        </div>

                        <!-- Direct Call Vendor Button (If phone exists) -->
                        ${item.contactMobile && item.contactMobile !== "N/A" ? `
                            <a href="tel:${escapeHtml(item.contactMobile)}" 
                               class="flex-shrink-0 flex items-center space-x-1 px-3 py-1.5 rounded-full bg-blue-50 text-blue-700 font-semibold text-[11px] hover:bg-blue-100 transition shadow-sm border border-blue-100">
                                <i data-lucide="phone-call" class="w-3.5 h-3.5"></i>
                                <span>Call</span>
                            </a>
                        ` : ''}
                    </div>
                </div>
            `;
        }).join("");
    }

    if (window.lucide) lucide.createIcons();
}

// Search filter
document.addEventListener("DOMContentLoaded", () => {
    const searchInput = document.getElementById("searchInput");
    if (searchInput) {
        searchInput.addEventListener("input", (e) => {
            const term = e.target.value.toLowerCase().trim();
            if (!term) {
                renderRecords(recordsCache);
                return;
            }

            const filtered = recordsCache.filter(item => {
                return (item.itemName && item.itemName.toLowerCase().includes(term)) ||
                       (item.itemCategory && item.itemCategory.toLowerCase().includes(term)) ||
                       (item.whoPaid && item.whoPaid.toLowerCase().includes(term)) ||
                       (item.fromWhere && item.fromWhere.toLowerCase().includes(term)) ||
                       (item.contactMobile && item.contactMobile.toLowerCase().includes(term)) ||
                       (item.paymentMethod && item.paymentMethod.toLowerCase().includes(term)) ||
                       (item.purchaseDate && item.purchaseDate.toLowerCase().includes(term)) ||
                       (item.description && item.description.toLowerCase().includes(term));
            });

            renderRecords(filtered);
        });
    }

    // CSV Export Button
    const exportBtn = document.getElementById("exportCsvBtn");
    if (exportBtn) {
        exportBtn.addEventListener("click", exportToCSV);
    }

    // Delete modal buttons
    const cancelDeleteBtn = document.getElementById("cancelDeleteBtn");
    const confirmDeleteBtn = document.getElementById("confirmDeleteBtn");
    const deleteModal = document.getElementById("deleteModal");

    if (cancelDeleteBtn && deleteModal) {
        cancelDeleteBtn.addEventListener("click", () => {
            deleteModal.classList.add("hidden");
            deleteModal.classList.remove("flex");
            pendingDeleteId = null;
        });
    }

    if (confirmDeleteBtn && deleteModal) {
        confirmDeleteBtn.addEventListener("click", async () => {
            if (!pendingDeleteId) return;
            try {
                confirmDeleteBtn.disabled = true;
                confirmDeleteBtn.textContent = "Deleting...";
                await window.DB.deleteRecord(pendingDeleteId);
                recordsCache = recordsCache.filter(r => r.id !== pendingDeleteId);
                renderRecords(recordsCache);
            } catch (err) {
                console.error("Failed to delete record:", err);
                alert("Failed to delete record: " + err.message);
            } finally {
                confirmDeleteBtn.disabled = false;
                confirmDeleteBtn.textContent = "Yes, Delete";
                deleteModal.classList.add("hidden");
                deleteModal.classList.remove("flex");
                pendingDeleteId = null;
            }
        });
    }

    // Edit Modal Elements & Handlers
    const editModal = document.getElementById("editModal");
    const closeEditModalBtn = document.getElementById("closeEditModalBtn");
    const cancelEditModalBtn = document.getElementById("cancelEditModalBtn");
    const editForm = document.getElementById("editForm");
    const editOriginalAmount = document.getElementById("editOriginalAmount");
    const editTokenAmount = document.getElementById("editTokenAmount");
    const editBalanceBanner = document.getElementById("editBalanceBanner");
    const editBalanceValue = document.getElementById("editBalanceValue");
    const editContactMobile = document.getElementById("editContactMobile");
    const editPaymentTypeRadios = document.querySelectorAll('input[name="editPaymentType"]');

    function updateEditBalanceCalculation() {
        const isToken = document.querySelector('input[name="editPaymentType"]:checked')?.value === "Token / Advance";
        const orig = parseFloat(editOriginalAmount?.value) || 0;
        const paid = parseFloat(editTokenAmount?.value) || 0;

        if (isToken) {
            const due = Math.max(0, orig - paid);
            if (editBalanceBanner && editBalanceValue) {
                editBalanceBanner.classList.remove("hidden");
                editBalanceValue.textContent = `₹${due.toLocaleString('en-IN', { minimumFractionDigits: 2 })}`;
            }
        } else {
            if (editBalanceBanner) editBalanceBanner.classList.add("hidden");
            if (editTokenAmount && orig > 0 && !editTokenAmount.value) {
                editTokenAmount.value = orig;
            }
        }
    }

    editPaymentTypeRadios.forEach(radio => radio.addEventListener("change", updateEditBalanceCalculation));
    if (editOriginalAmount) editOriginalAmount.addEventListener("input", updateEditBalanceCalculation);
    if (editTokenAmount) editTokenAmount.addEventListener("input", updateEditBalanceCalculation);

    // Auto-filter edit mobile input to 10 digits
    if (editContactMobile) {
        editContactMobile.addEventListener("input", (e) => {
            let clean = e.target.value.replace(/\D/g, "");
            if (clean.length > 10) clean = clean.slice(0, 10);
            e.target.value = clean;
        });
    }

    function closeEditModal() {
        if (editModal) {
            editModal.classList.add("hidden");
            editModal.classList.remove("flex");
        }
    }

    if (closeEditModalBtn) closeEditModalBtn.addEventListener("click", closeEditModal);
    if (cancelEditModalBtn) cancelEditModalBtn.addEventListener("click", closeEditModal);

    // Handle Edit Form Submission
    if (editForm) {
        editForm.addEventListener("submit", async (e) => {
            e.preventDefault();
            const id = document.getElementById("editRecordId").value;
            const itemName = document.getElementById("editItemName").value.trim();
            const itemCategory = document.getElementById("editItemCategory").value.trim();
            const originalAmount = parseFloat(document.getElementById("editOriginalAmount").value.trim());
            const paymentType = document.querySelector('input[name="editPaymentType"]:checked')?.value || "Full Payment";
            const tokenAmountVal = document.getElementById("editTokenAmount").value.trim();
            const paymentMethod = document.getElementById("editPaymentMethod").value;
            const whoPaid = document.getElementById("editWhoPaid").value.trim();
            const fromWhere = document.getElementById("editFromWhere").value.trim();
            const contactMobile = document.getElementById("editContactMobile").value.trim();
            const purchaseDate = document.getElementById("editPurchaseDate").value;
            const description = document.getElementById("editDescription") ? document.getElementById("editDescription").value.trim() : "";

            if (!itemName || !itemCategory || isNaN(originalAmount) || !paymentMethod || !whoPaid || !fromWhere || !purchaseDate) {
                alert("Please fill in all required fields (*)");
                return;
            }

            if (contactMobile) {
                const cleanDigits = contactMobile.replace(/\D/g, "");
                if (cleanDigits.length !== 10) {
                    alert("Contact mobile number must be exactly 10 digits");
                    return;
                }
            }

            const paidNow = paymentType === "Full Payment"
                ? originalAmount
                : (tokenAmountVal ? parseFloat(tokenAmountVal) : 0);
            const remainingDue = Math.max(0, originalAmount - paidNow);

            const saveBtn = document.getElementById("saveEditBtn");
            const originalBtnContent = saveBtn.innerHTML;
            saveBtn.disabled = true;
            saveBtn.innerHTML = `<span>Saving...</span>`;

            try {
                const updatedFields = {
                    itemName,
                    itemCategory,
                    originalAmount,
                    paymentType,
                    tokenAmount: paidNow,
                    remainingDue,
                    paymentMethod,
                    whoPaid,
                    fromWhere,
                    contactMobile: contactMobile || "N/A",
                    purchaseDate,
                    description: description || ""
                };

                await window.DB.updateRecord(id, updatedFields);

                // Update cache locally
                const idx = recordsCache.findIndex(r => r.id === id);
                if (idx !== -1) {
                    recordsCache[idx] = { ...recordsCache[idx], ...updatedFields };
                }

                renderRecords(recordsCache);
                closeEditModal();
            } catch (err) {
                console.error("Failed to update record:", err);
                alert("Failed to update record: " + err.message);
            } finally {
                saveBtn.disabled = false;
                saveBtn.innerHTML = originalBtnContent;
            }
        });
    }

    // Fallback load if module script already fired
    setTimeout(() => {
        if (recordsCache.length === 0 && !window.firebaseConfigured) {
            window.loadRecordsData();
        }
    }, 400);
});

// Prompt Edit Modal
window.promptEditRecord = function(id) {
    const item = recordsCache.find(r => r.id === id);
    if (!item) return;

    document.getElementById("editRecordId").value = item.id;
    document.getElementById("editItemName").value = item.itemName || "";
    document.getElementById("editItemCategory").value = item.itemCategory || "Clothing & Attire";
    document.getElementById("editOriginalAmount").value = item.originalAmount !== undefined ? item.originalAmount : "";

    const isToken = item.paymentType === "Token / Advance" || (item.remainingDue && parseFloat(item.remainingDue) > 0);
    const typeRadios = document.querySelectorAll('input[name="editPaymentType"]');
    typeRadios.forEach(r => {
        r.checked = isToken ? r.value === "Token / Advance" : r.value === "Full Payment";
    });

    document.getElementById("editTokenAmount").value = item.tokenAmount !== undefined ? item.tokenAmount : "";
    document.getElementById("editPaymentMethod").value = item.paymentMethod || "Cash";
    document.getElementById("editWhoPaid").value = item.whoPaid || "";
    document.getElementById("editFromWhere").value = item.fromWhere || "";
    document.getElementById("editContactMobile").value = (item.contactMobile && item.contactMobile !== "N/A") ? item.contactMobile : "";
    document.getElementById("editPurchaseDate").value = item.purchaseDate || new Date().toISOString().split("T")[0];
    document.getElementById("editDescription").value = item.description || "";

    // Trigger balance preview
    const balanceBanner = document.getElementById("editBalanceBanner");
    const balanceValue = document.getElementById("editBalanceValue");
    if (isToken) {
        const orig = parseFloat(item.originalAmount) || 0;
        const paid = parseFloat(item.tokenAmount) || 0;
        const due = Math.max(0, orig - paid);
        if (balanceBanner && balanceValue) {
            balanceBanner.classList.remove("hidden");
            balanceValue.textContent = `₹${due.toLocaleString('en-IN', { minimumFractionDigits: 2 })}`;
        }
    } else {
        if (balanceBanner) balanceBanner.classList.add("hidden");
    }

    const editModal = document.getElementById("editModal");
    if (editModal) {
        editModal.classList.remove("hidden");
        editModal.classList.add("flex");
        if (window.lucide) lucide.createIcons();
    }
};

// Prompt modal
window.promptDeleteRecord = function(id) {
    pendingDeleteId = id;
    const deleteModal = document.getElementById("deleteModal");
    if (deleteModal) {
        deleteModal.classList.remove("hidden");
        deleteModal.classList.add("flex");
        if (window.lucide) lucide.createIcons();
    }
};

// CSV Export Generator
function exportToCSV() {
    if (!recordsCache || recordsCache.length === 0) {
        alert("No records to export!");
        return;
    }

    const headers = [
        "Item Name",
        "Item Category",
        "Original Amount (INR)",
        "Paid Now / Token (INR)",
        "Remaining Due (INR)",
        "Payment Type",
        "Payment Method",
        "Who Paid",
        "From Where (Store/Person)",
        "Store/Contact Mobile",
        "Date of Purchase",
        "Description / Notes",
        "Submitted At"
    ];
    
    const rows = recordsCache.map(r => [
        `"${capitalizeWords(r.itemName || '').replace(/"/g, '""')}"`,
        `"${capitalizeWords(r.itemCategory || '').replace(/"/g, '""')}"`,
        `"${(r.originalAmount ?? '').toString().replace(/"/g, '""')}"`,
        `"${(r.tokenAmount ?? '').toString().replace(/"/g, '""')}"`,
        `"${(r.remainingDue ?? '').toString().replace(/"/g, '""')}"`,
        `"${(r.paymentType || '').replace(/"/g, '""')}"`,
        `"${(r.paymentMethod || '').replace(/"/g, '""')}"`,
        `"${capitalizeWords(r.whoPaid || '').replace(/"/g, '""')}"`,
        `"${capitalizeWords(r.fromWhere || '').replace(/"/g, '""')}"`,
        `"${(r.contactMobile || '').replace(/"/g, '""')}"`,
        `"${(r.purchaseDate || '').replace(/"/g, '""')}"`,
        `"${capitalizeWords(r.description || '').replace(/"/g, '""')}"`,
        `"${(r.submittedAt || '').replace(/"/g, '""')}"`
    ]);

    const csvContent = "data:text/csv;charset=utf-8," + [headers.join(","), ...rows.map(e => e.join(","))].join("\n");
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    const timestamp = new Date().toISOString().split("T")[0];
    link.setAttribute("download", `purchase_entries_${timestamp}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
}

// Utility to escape HTML and prevent XSS
function escapeHtml(string) {
    if (!string) return "";
    const str = String(string);
    return str
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;")
        .replace(/'/g, "&#039;");
}

// Utility to capitalize first letter of each word (Title Case)
function capitalizeWords(string) {
    if (!string) return "";
    return String(string)
        .toLowerCase()
        .replace(/\b\w/g, char => char.toUpperCase());
}

