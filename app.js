// =========================================================================
// ENTRY FORM CONTROLLER (app.js)
// =========================================================================

document.addEventListener("DOMContentLoaded", () => {
    const form = document.getElementById("entryForm");
    const submitBtn = document.getElementById("submitBtn");
    const dateInput = document.getElementById("purchaseDate");
    const originalAmountInput = document.getElementById("originalAmount");
    const tokenAmountInput = document.getElementById("tokenAmount");
    const balanceBanner = document.getElementById("remainingBalanceBanner");
    const balanceValue = document.getElementById("remainingBalanceValue");
    const paymentTypeRadios = document.querySelectorAll('input[name="paymentType"]');

    // Default date to today
    if (dateInput) {
        const today = new Date().toISOString().split("T")[0];
        dateInput.value = today;
    }

    // Dynamic Balance Calculation & Payment Type Toggle
    function updateBalanceCalculation() {
        const isToken = document.querySelector('input[name="paymentType"]:checked')?.value === "Token / Advance";
        const original = parseFloat(originalAmountInput?.value) || 0;
        const token = parseFloat(tokenAmountInput?.value) || 0;

        if (isToken) {
            const due = Math.max(0, original - token);
            if (balanceBanner && balanceValue) {
                balanceBanner.classList.remove("hidden");
                balanceValue.textContent = `₹${due.toLocaleString('en-IN', { minimumFractionDigits: 2 })}`;
            }
        } else {
            if (balanceBanner) balanceBanner.classList.add("hidden");
            // If full payment, token is effectively original amount
            if (tokenAmountInput && original > 0 && !tokenAmountInput.value) {
                tokenAmountInput.value = original;
            }
        }
    }

    paymentTypeRadios.forEach(radio => {
        radio.addEventListener("change", updateBalanceCalculation);
    });

    if (originalAmountInput) originalAmountInput.addEventListener("input", updateBalanceCalculation);
    if (tokenAmountInput) tokenAmountInput.addEventListener("input", updateBalanceCalculation);

    // Auto-filter mobile input to numbers only & prevent > 10 digits
    const mobileInput = document.getElementById("contactMobile");
    if (mobileInput) {
        mobileInput.addEventListener("input", (e) => {
            // Strip any non-digit characters
            let clean = e.target.value.replace(/\D/g, "");
            if (clean.length > 10) {
                clean = clean.slice(0, 10);
            }
            e.target.value = clean;
        });
    }

    if (form) {
        form.addEventListener("submit", async (e) => {
            e.preventDefault();

            // Extract inputs
            const itemName = document.getElementById("itemName").value.trim();
            const itemCategory = document.getElementById("itemCategory").value.trim();
            const estimatedAmount = document.getElementById("estimatedAmount").value.trim();
            const originalAmount = parseFloat(document.getElementById("originalAmount").value.trim());
            const tokenAmountVal = document.getElementById("tokenAmount").value.trim();
            const paymentType = document.querySelector('input[name="paymentType"]:checked')?.value || "Full Payment";
            const paymentMethod = document.getElementById("paymentMethod").value;
            const whoPaid = document.getElementById("whoPaid").value.trim();
            const fromWhere = document.getElementById("fromWhere").value.trim();
            const contactMobile = document.getElementById("contactMobile").value.trim();
            const purchaseDate = document.getElementById("purchaseDate").value;
            const description = document.getElementById("description") ? document.getElementById("description").value.trim() : "";

            // Required field validation
            if (!itemName || !itemCategory || isNaN(originalAmount) || !paymentMethod || !whoPaid || !fromWhere || !purchaseDate) {
                showToast("Please fill in all required fields (*)", "error");
                return;
            }

            // Strict 10-digit validation for mobile number (if entered)
            if (contactMobile) {
                const cleanDigits = contactMobile.replace(/\D/g, "");
                if (cleanDigits.length !== 10) {
                    showToast("Contact mobile number must be exactly 10 digits", "error");
                    return;
                }
            }

            const paidNow = paymentType === "Full Payment"
                ? originalAmount
                : (tokenAmountVal ? parseFloat(tokenAmountVal) : 0);

            const remainingDue = Math.max(0, originalAmount - paidNow);

            // Button loading state
            const originalBtnContent = submitBtn.innerHTML;
            submitBtn.disabled = true;
            submitBtn.innerHTML = `
                <svg class="animate-spin -ml-1 mr-2 h-4 w-4 text-white inline-block" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                    <circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4"></circle>
                    <path class="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8H4z"></path>
                </svg>
                <span>Saving Booking / Expense...</span>
            `;

            try {
                const record = {
                    itemName,
                    itemCategory,
                    estimatedAmount: estimatedAmount ? parseFloat(estimatedAmount) : 0,
                    originalAmount,
                    tokenAmount: paidNow,
                    remainingDue,
                    paymentType,
                    paymentMethod,
                    whoPaid,
                    fromWhere,
                    contactMobile: contactMobile || "N/A",
                    purchaseDate,
                    description: description || ""
                };

                // Save via unified DB adapter
                await window.DB.addRecord(record);

                // Toast notification
                showToast("Wedding expense saved successfully! 💍", "success");

                // Reset form (keep today's date)
                form.reset();
                if (dateInput) {
                    dateInput.value = new Date().toISOString().split("T")[0];
                }
                if (balanceBanner) balanceBanner.classList.add("hidden");

            } catch (error) {
                console.error("Submission failed:", error);
                showToast("Failed to save entry: " + (error.message || "Unknown error"), "error");
            } finally {
                submitBtn.disabled = false;
                submitBtn.innerHTML = originalBtnContent;
                if (window.lucide) {
                    window.lucide.createIcons();
                }
            }
        });
    }
});

// Toast notification helper
function showToast(message, type = "success") {
    const toast = document.getElementById("toast");
    const toastTitle = document.getElementById("toastTitle");
    const toastMsg = document.getElementById("toastMsg");
    const toastIcon = document.getElementById("toastIcon");

    if (!toast) return;

    if (type === "success") {
        toastTitle.textContent = "Success!";
        toastTitle.className = "text-sm font-bold text-emerald-800";
        toastMsg.textContent = message;
        toastIcon.className = "w-8 h-8 rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center flex-shrink-0";
        toastIcon.innerHTML = `<i data-lucide="check" class="w-4 h-4"></i>`;
    } else {
        toastTitle.textContent = "Error";
        toastTitle.className = "text-sm font-bold text-red-800";
        toastMsg.textContent = message;
        toastIcon.className = "w-8 h-8 rounded-full bg-red-100 text-red-600 flex items-center justify-center flex-shrink-0";
        toastIcon.innerHTML = `<i data-lucide="alert-circle" class="w-4 h-4"></i>`;
    }

    if (window.lucide) lucide.createIcons();

    // Show
    toast.classList.remove("-translate-y-24", "opacity-0");
    toast.classList.add("translate-y-0", "opacity-100");

    // Hide after 3.5 seconds
    setTimeout(() => {
        toast.classList.remove("translate-y-0", "opacity-100");
        toast.classList.add("-translate-y-24", "opacity-0");
    }, 3500);
}

