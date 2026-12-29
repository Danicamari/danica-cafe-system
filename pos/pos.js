
// ==========================================
// DANICA CAFE - POS SYSTEM
// ==========================================

requireRole(["cashier", "owner"]).then(async (allowed) => {
    if (!allowed) return;

    console.log("POS access authorized.");

    // ==========================================
    // ELEMENTS
    // ==========================================

    const productGrid = document.getElementById("productGrid");
    const categoryList = document.getElementById("categoryList");
    const productSearch = document.getElementById("productSearch");

    const transactionItems = document.getElementById("transactionItems");
    const orderItemsList = document.getElementById("orderItemsList");

    const totalItemsDisplay = document.getElementById("totalItems");
    const subtotalDisplay = document.getElementById("subtotalAmount");
    const taxDisplay = document.getElementById("taxAmount");
    const totalAmountDisplay = document.getElementById("totalAmount");

    const clearOrderButton = document.getElementById("clearOrderButton");
    const checkoutButton = document.getElementById("checkoutButton");

    const checkoutModal = document.getElementById("checkoutModal");

    const checkoutTotal = document.getElementById("checkoutTotal");
    const cashReceived = document.getElementById("cashReceived");
    const changeAmount = document.getElementById("changeAmount");

    const exactAmountButton = document.getElementById("exactAmountButton");

    const closeCheckoutButton = document.getElementById("closeCheckoutButton");
    const cancelPaymentButton = document.getElementById("cancelPaymentButton");
    const completePaymentButton = document.getElementById("completePaymentButton");

    const keypadButtons = document.querySelectorAll("[data-number]");
    const quickCashButtons = document.querySelectorAll("[data-cash-add]");

    const logoutButton = document.getElementById("logoutButton");

    // ==========================================
    // SETTINGS
    // ==========================================

    const SERVICE_RATE = 0;

    // ==========================================
    // STATE
    // ==========================================

    let products = [];
    let cart = [];
    let selectedCategory = "All";
    let isSavingSale = false;
    let currentTotal = 0;

    const money = amount =>
        "₱" + Number(amount || 0).toLocaleString("en-PH", {
            minimumFractionDigits: 2,
            maximumFractionDigits: 2
        });

    // ==========================================
    // POPUPS
    // ==========================================

    function showPopup(type, message, title) {
        const functions = {
            success: popupSuccess,
            warning: popupWarning,
            error: popupError,
            info: popupInfo
        };

        if (typeof functions[type] === "function") {
            functions[type](message, title);
        } else {
            alert(message);
        }
    }

    function escapeHTML(value) {
        return String(value ?? "").replace(/[&<>"']/g, char => ({
            "&": "&amp;",
            "<": "&lt;",
            ">": "&gt;",
            '"': "&quot;",
            "'": "&#039;"
        })[char]);
    }

    // ==========================================
    // LOAD PRODUCTS
    // ==========================================

    async function loadProducts() {
        productGrid.innerHTML = "<p>Loading menu...</p>";

        const { data, error } = await supabaseClient
            .from("products")
            .select("*")
            .order("name");

        if (error) {
            console.error(error);

            productGrid.innerHTML = "<p>Unable to load products.</p>";

            showPopup("error", error.message, "Menu Loading Failed");
            return;
        }

        products = data || [];
        renderProducts();
    }

    // ==========================================
    // DISPLAY PRODUCTS
    // ==========================================

    function renderProducts() {
        productGrid.innerHTML = "";

        const searchText = productSearch.value.trim().toLowerCase();

        const filteredProducts = products.filter(product => {
            const matchesCategory =
                selectedCategory === "All" ||
                product.category === selectedCategory;

            const matchesSearch =
                String(product.name || "").toLowerCase().includes(searchText);

            return matchesCategory &&
                matchesSearch &&
                product.available === true;
        });

        if (!filteredProducts.length) {
            productGrid.innerHTML = "<p>No available products found.</p>";
            return;
        }

        filteredProducts.forEach(product => {
            const card = document.createElement("div");
            card.className = "product-card";

            if (product.image_url) {
                const image = document.createElement("img");
                image.src = product.image_url;
                image.alt = product.name;
                card.appendChild(image);
            }

            const name = document.createElement("h3");
            name.textContent = product.name;

            const price = document.createElement("p");
            price.textContent = money(product.price);

            const addButton = document.createElement("button");
            addButton.type = "button";
            addButton.textContent = "Add to Order";

            addButton.addEventListener("click", () => addToCart(product));

            card.append(name, price, addButton);
            productGrid.appendChild(card);
        });
    }

    // ==========================================
    // CATEGORY AND SEARCH
    // ==========================================

    categoryList.addEventListener("click", event => {
        const button = event.target.closest("[data-category]");
        if (!button) return;

        selectedCategory = button.dataset.category;

        categoryList.querySelectorAll(".category-button")
            .forEach(item => item.classList.remove("active"));

        button.classList.add("active");
        renderProducts();
    });

    productSearch.addEventListener("input", renderProducts);

    // ==========================================
    // CART
    // ==========================================

    function addToCart(product) {
        const existingItem = cart.find(
            item => item.product_id === product.id
        );

        if (existingItem) {
            existingItem.quantity++;
        } else {
            cart.push({
                product_id: product.id,
                name: product.name,
                price: Number(product.price),
                quantity: 1
            });
        }

        renderCart();
    }

    function changeQuantity(productId, amount) {
        const item = cart.find(
            product => product.product_id === productId
        );

        if (!item) return;

        item.quantity += amount;

        if (item.quantity <= 0) {
            cart = cart.filter(
                product => product.product_id !== productId
            );
        }

        renderCart();
    }

    function removeItem(productId) {
        cart = cart.filter(
            item => item.product_id !== productId
        );

        renderCart();
    }

    // ==========================================
    // CALCULATIONS
    // ==========================================

    function getSubtotal() {
        return cart.reduce(
            (total, item) => total + item.price * item.quantity,
            0
        );
    }

    function getTax() {
        return getSubtotal() * SERVICE_RATE;
    }

    function getTotal() {
        return Number((getSubtotal() + getTax()).toFixed(2));
    }

    function getTotalItems() {
        return cart.reduce(
            (total, item) => total + item.quantity,
            0
        );
    }

    // ==========================================
    // RENDER CART
    // ==========================================

    function renderCart() {
        transactionItems.innerHTML = "";

        if (orderItemsList) {
            orderItemsList.innerHTML = "";
        }

        if (!cart.length) {
            transactionItems.innerHTML = `
                <div class="empty-order">
                    <div class="empty-order-icon">＋</div>
                    <h3>Start an order</h3>
                    <p>Select products from the menu. They will appear here.</p>
                </div>
            `;
        }

        cart.forEach(item => {
            const row = document.createElement("div");
            row.className = "transaction-item";

            // PRODUCT DETAILS
            const details = document.createElement("div");
            details.className = "transaction-item-details";

            // PRODUCT NAME
            const name = document.createElement("strong");
            name.className = "transaction-item-name";
            name.textContent = item.name;

            // UNIT PRICE AND QUANTITY
            const price = document.createElement("div");
            price.className = "transaction-item-price";
            price.textContent = `${item.quantity} × ${money(item.price)} each`;

            // ITEM SUBTOTAL
            const subtotal = document.createElement("strong");
            subtotal.className = "transaction-item-subtotal";
            subtotal.textContent = money(item.price * item.quantity);

            details.append(name, price, subtotal);

            // QUANTITY CONTROLS
            const controls = document.createElement("div");
            controls.className = "transaction-item-controls";

            // MINUS BUTTON
            const minusButton = document.createElement("button");
            minusButton.type = "button";
            minusButton.className = "quantity-button";
            minusButton.textContent = "−";
            minusButton.setAttribute("aria-label", "Decrease quantity");

            minusButton.addEventListener("click", () => {
                changeQuantity(item.product_id, -1);
            });

            // QUANTITY NUMBER
            const quantity = document.createElement("strong");
            quantity.className = "quantity-value";
            quantity.textContent = item.quantity;

            // PLUS BUTTON
            const plusButton = document.createElement("button");
            plusButton.type = "button";
            plusButton.className = "quantity-button";
            plusButton.textContent = "+";
            plusButton.setAttribute("aria-label", "Increase quantity");

            plusButton.addEventListener("click", () => {
                changeQuantity(item.product_id, 1);
            });

            // REMOVE BUTTON
            const removeButton = document.createElement("button");
            removeButton.type = "button";
            removeButton.className = "remove-item-button";
            removeButton.textContent = "×";
            removeButton.setAttribute("aria-label", "Remove item");

            removeButton.addEventListener("click", () => {
                removeItem(item.product_id);
            });

            controls.append(
                minusButton,
                quantity,
                plusButton,
                removeButton
            );

            row.append(details, controls);
            transactionItems.appendChild(row);
        });

        // UPDATE ORDER TOTALS
        totalItemsDisplay.textContent = getTotalItems();
        subtotalDisplay.textContent = money(getSubtotal());
        taxDisplay.textContent = money(getTax());
        totalAmountDisplay.textContent = money(getTotal());

        checkoutButton.disabled = cart.length === 0;
    }

    // ==========================================
    // CLEAR ORDER
    // ==========================================

    clearOrderButton.addEventListener("click", () => {
        if (!cart.length) {
            showPopup("info", "There are no items to clear.");
            return;
        }

        popupConfirm(
            "Are you sure you want to clear this transaction?",
            () => {
                cart = [];
                renderCart();
                showPopup("success", "Your transaction has been cleared.");
            },
            "Clear Transaction?"
        );
    });

    // ==========================================
    // PAYMENT METHOD
    // ==========================================

    function getPaymentMethod() {
        return document.querySelector(
            'input[name="paymentMethod"]:checked'
        )?.value || "Cash";
    }

    function getReceiptSize() {
        return document.querySelector(
            'input[name="receiptSize"]:checked'
        )?.value || "58mm";
    }

    // ==========================================
    // OPEN PAYMENT
    // ==========================================

    checkoutButton.addEventListener("click", () => {
        if (!cart.length) return;

        currentTotal = getTotal();

        checkoutTotal.textContent = money(currentTotal);
        cashReceived.value = "";
        changeAmount.textContent = money(0);

        if (exactAmountButton) {
            exactAmountButton.textContent =
                `Exact amount · ${money(currentTotal)}`;
        }

        checkoutModal.hidden = false;
        updateChange();

        if (getPaymentMethod() === "Cash") {
            cashReceived.focus();
        }
    });

    // ==========================================
    // CASH AND CHANGE
    // ==========================================

    function getCashValue() {
        const value = cashReceived.value.trim();
        return value ? Number(value) : 0;
    }

    function updateChange() {
        const cash = getCashValue();
        const change = Math.max(0, cash - currentTotal);

        changeAmount.textContent = money(change);
    }

    function setCashValue(value) {
        cashReceived.value = String(value);
        updateChange();
    }

    cashReceived.addEventListener("input", updateChange);

    // ==========================================
    // EXACT AMOUNT
    // ==========================================

    exactAmountButton?.addEventListener("click", () => {
        setCashValue(currentTotal);
    });

    // ==========================================
    // QUICK CASH
    // ==========================================

    quickCashButtons.forEach(button => {
        button.addEventListener("click", () => {
            const amount = Number(button.dataset.cashAdd);
            if (!Number.isFinite(amount)) return;

            const newCash = getCashValue() + amount;

            setCashValue(Number(newCash.toFixed(2)));
        });
    });

    // ==========================================
    // NUMERIC KEYPAD
    // ==========================================

    keypadButtons.forEach(button => {
        button.addEventListener("click", () => {
            const value = button.dataset.number;
            let currentValue = cashReceived.value;

            if (value === "clear") {
                currentValue = "";

            } else if (value === "backspace") {
                currentValue = currentValue.slice(0, -1);

            } else if (value === "decimal") {
                if (!currentValue.includes(".")) {
                    currentValue = currentValue
                        ? currentValue + "."
                        : "0.";
                }

            } else {
                if (!/^\d$/.test(value)) return;

                if (
                    currentValue.includes(".") &&
                    currentValue.split(".")[1].length >= 2
                ) return;

                currentValue += value;
            }

            setCashValue(currentValue);
        });
    });

    // ==========================================
    // CLOSE PAYMENT
    // ==========================================

    function closeCheckout() {
        if (isSavingSale) return;

        checkoutModal.hidden = true;
        cashReceived.value = "";
        changeAmount.textContent = money(0);
    }

    closeCheckoutButton.addEventListener("click", closeCheckout);
    cancelPaymentButton.addEventListener("click", closeCheckout);

    // ==========================================
    // RECEIPT POPUP
    // ==========================================

    function showReceipt(receipt) {
        const oldReceipt = document.getElementById("receiptModal");
        if (oldReceipt) oldReceipt.remove();

        const receiptItems = receipt.items.map(item => `
            <div class="receipt-product">
                <span>${escapeHTML(item.name)} × ${item.quantity}</span>
                <span>${money(item.price * item.quantity)}</span>
            </div>
        `).join("");

        const modal = document.createElement("div");
        modal.id = "receiptModal";
        modal.className = "receipt-modal";

        modal.innerHTML = `
            <div class="receipt-popup">

                <div class="receipt-success-icon">✓</div>

                <h2>Payment Successful!</h2>
                <p>Your transaction has been completed.</p>

                <div class="receipt-summary">
                    <div>
                        <span>Total amount</span>
                        <strong>${money(receipt.total)}</strong>
                    </div>

                    <div>
                        <span>Cash received</span>
                        <strong>${money(receipt.received)}</strong>
                    </div>

                    <div class="receipt-change">
                        <span>Change to give</span>
                        <strong>${money(receipt.change)}</strong>
                    </div>
                </div>

                <div class="receipt-preview receipt-print-area">

                    <div class="receipt-center">
                        <h2>DANICA CAFÉ</h2>
                        <p>Play • Connect • Unwind</p>
                        <p>Thank you for visiting!</p>
                    </div>

                    <div class="receipt-line"></div>

                    <p>Receipt No: ${escapeHTML(receipt.id)}</p>
                    <p>Date: ${escapeHTML(receipt.date)}</p>
                    <p>Payment: ${escapeHTML(receipt.method)}</p>
                    <p>Receipt: ${escapeHTML(receipt.size)}</p>

                    <div class="receipt-line"></div>

                    ${receiptItems}

                    <div class="receipt-line"></div>

                    <div class="receipt-product">
                        <strong>Subtotal</strong>
                        <strong>${money(receipt.subtotal)}</strong>
                    </div>

                    <div class="receipt-product">
                        <span>Tax / Service</span>
                        <span>${money(receipt.tax)}</span>
                    </div>

                    <div class="receipt-line"></div>

                    <div class="receipt-product">
                        <strong>TOTAL</strong>
                        <strong>${money(receipt.total)}</strong>
                    </div>

                    <div class="receipt-product">
                        <span>Cash received</span>
                        <span>${money(receipt.received)}</span>
                    </div>

                    <div class="receipt-product">
                        <strong>CHANGE</strong>
                        <strong>${money(receipt.change)}</strong>
                    </div>

                    <div class="receipt-line"></div>

                    <div class="receipt-center">
                        <p>Thank you and come again!</p>
                        <p>DANICA CAFÉ</p>
                    </div>

                </div>

                <div class="receipt-buttons">
                    <button type="button" id="doneReceiptButton">
                        Done
                    </button>

                    <button type="button" id="printReceiptButton">
                        Print Receipt
                    </button>
                </div>

            </div>
        `;

        document.body.appendChild(modal);

        // DONE BUTTON
        modal.querySelector("#doneReceiptButton")
            .addEventListener("click", () => {
                modal.remove();
            });

        // ==========================================
        // PRINT RECEIPT - UPDATED
        // Opens a separate window with receipt only.
        // ==========================================

        const printButton = modal.querySelector("#printReceiptButton");

        printButton.addEventListener("click", () => {
            const printArea = modal.querySelector(".receipt-print-area");

            if (!printArea) {
                showPopup(
                    "error",
                    "Receipt content could not be found."
                );
                return;
            }

            const width = receipt.size === "80mm" ? "80mm" : "58mm";

            const printWindow = window.open(
                "",
                "_blank",
                "width=450,height=750"
            );

            if (!printWindow) {
                showPopup(
                    "warning",
                    "Please allow pop-ups for this website to print your receipt."
                );
                return;
            }

            printWindow.document.open();

            printWindow.document.write(`
                <!DOCTYPE html>
                <html>
                <head>
                    <title>DANICA CAFÉ - Receipt</title>

                    <meta charset="UTF-8">

                    <style>
                        * {
                            box-sizing: border-box;
                        }

                        html,
                        body {
                            margin: 0;
                            padding: 0;
                            background: white;
                            color: black;
                            font-family: Arial, sans-serif;
                        }

                        body {
                            padding: 12px;
                        }

                        .receipt-print-area {
                            width: ${width};
                            max-width: ${width};
                            margin: 0 auto;
                            padding: 8px;
                            background: white;
                            color: black;
                            font-size: 12px;
                            line-height: 1.4;
                            overflow-wrap: anywhere;
                        }

                        .receipt-print-area h2 {
                            text-align: center;
                            font-size: 18px;
                            margin: 5px 0;
                        }

                        .receipt-print-area p {
                            margin: 5px 0;
                        }

                        .receipt-center {
                            text-align: center;
                        }

                        .receipt-line {
                            border-top: 1px dashed black;
                            margin: 10px 0;
                        }

                        .receipt-product {
                            display: flex;
                            justify-content: space-between;
                            align-items: flex-start;
                            gap: 8px;
                            margin: 6px 0;
                        }

                        .receipt-product span,
                        .receipt-product strong {
                            overflow-wrap: anywhere;
                        }

                        @page {
                            size: ${width} auto;
                            margin: 3mm;
                        }

                        @media print {
                            html,
                            body {
                                width: ${width};
                                margin: 0;
                                padding: 0;
                            }

                            .receipt-print-area {
                                width: ${width};
                                max-width: ${width};
                                margin: 0;
                                padding: 2px;
                            }
                        }
                    </style>
                </head>

                <body>

                    <div class="receipt-print-area">
                        ${printArea.innerHTML}
                    </div>

                    <script>
                        window.onload = function () {
                            window.focus();

                            setTimeout(function () {
                                window.print();
                            }, 500);
                        };

                        window.onafterprint = function () {
                            window.close();
                        };
                    <\/script>

                </body>
                </html>
            `);

            printWindow.document.close();
        });
    }

    // ==========================================
    // COMPLETE PAYMENT
    // ==========================================

    completePaymentButton.addEventListener("click", async () => {
        if (isSavingSale || !cart.length) return;

        const paymentMethod = getPaymentMethod();
        const total = getTotal();
        const cash = getCashValue();

        if (
            paymentMethod === "Cash" &&
            (
                !cashReceived.value ||
                !Number.isFinite(cash) ||
                cash < total
            )
        ) {
            showPopup(
                "warning",
                "Please enter enough cash to complete the payment.",
                "Insufficient Payment"
            );
            return;
        }

        // GCash/card payments are confirmed by the cashier.
        // This does not independently verify the transfer or card authorization.

        const amountReceived =
            paymentMethod === "Cash" ? cash : total;

        const change =
            paymentMethod === "Cash"
                ? Number((cash - total).toFixed(2))
                : 0;

        // Keep a copy before resetting the cart.
        const receiptItems = cart.map(item => ({ ...item }));

        const receiptDetails = {
            items: receiptItems,
            subtotal: getSubtotal(),
            tax: getTax(),
            total,
            received: amountReceived,
            change,
            method: paymentMethod,
            size: getReceiptSize(),
            date: new Date().toLocaleString("en-PH"),
            id: ""
        };

        isSavingSale = true;
        completePaymentButton.disabled = true;
        completePaymentButton.textContent = "Processing...";

        try {
            const {
                data: { user },
                error: userError
            } = await supabaseClient.auth.getUser();

            if (userError || !user) {
                throw new Error(
                    "Unable to identify the cashier. Please log in again."
                );
            }

            // SAVE SALE
            const { data: sale, error: saleError } =
                await supabaseClient
                    .from("sales")
                    .insert([{
                        cashier_id: user.id,
                        total_amount: total,
                        cash_received: amountReceived,
                        change_amount: change,
                        payment_method: paymentMethod
                    }])
                    .select()
                    .single();

            if (saleError) throw saleError;

            receiptDetails.id = sale.id;

            // SAVE SALE ITEMS
            const saleItems = receiptItems.map(item => ({
                sale_id: sale.id,
                product_id: item.product_id,
                product_name: item.name,
                quantity: item.quantity,
                unit_price: item.price,
                subtotal: Number(
                    (item.price * item.quantity).toFixed(2)
                )
            }));

            const { error: itemsError } =
                await supabaseClient
                    .from("sale_items")
                    .insert(saleItems);

            if (itemsError) {
                throw new Error(
                    "The sale was saved, but its items were not saved. " +
                    "Please contact the owner before retrying. " +
                    itemsError.message
                );
            }

            // RESET CART AND PAYMENT
            cart = [];
            renderCart();

            checkoutModal.hidden = true;
            cashReceived.value = "";
            changeAmount.textContent = money(0);

            // SHOW SUCCESS AND RECEIPT
            showReceipt(receiptDetails);

        } catch (error) {
            console.error("Payment error:", error);

            showPopup(
                "error",
                error.message,
                "Payment Failed"
            );

        } finally {
            isSavingSale = false;
            completePaymentButton.disabled = false;
            completePaymentButton.textContent = "Confirm Payment ✓";
        }
    });

    // ==========================================
    // LOGOUT
    // ==========================================

    if (logoutButton) {
        logoutButton.addEventListener("click", () => {
            popupConfirm(
                "Are you sure you want to log out?",
                async () => {
                    await logout();
                },
                "Leaving Already?"
            );
        });
    }

    // ==========================================
    // INITIALIZE
    // ==========================================

    renderCart();
    await loadProducts();

});
