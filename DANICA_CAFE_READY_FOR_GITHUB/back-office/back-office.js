
requireRole(["owner"]).then(async (allowed) => {
    if (!allowed) return;

    console.log("Back Office access authorized.");

    // ELEMENTS
    const navigationLinks = document.querySelectorAll("[data-page]");
    const pageSections = document.querySelectorAll(".page-section");

    const productModal = document.getElementById("productModal");
    const productForm = document.getElementById("productForm");
    const productTableBody = document.getElementById("productTableBody");

    const addProductButton = document.getElementById("addProductButton");
    const cancelProductButton = document.getElementById("cancelProductButton");
    const saveProductButton = document.getElementById("saveProductButton");

    const productImage = document.getElementById("productImage");
    const productImageUrl = document.getElementById("productImageUrl");
    const productImagePreview = document.getElementById("productImagePreview");
    const imagePreviewMessage = document.getElementById("imagePreviewMessage");

    const logoutButton = document.getElementById("logoutButton");

    let editingProductId = null;
    let existingImageUrl = "";
    let previewObjectUrl = null;

    // SIDEBAR NAVIGATION
    navigationLinks.forEach((link) => {
        link.addEventListener("click", async (event) => {
            event.preventDefault();

            const selectedPage = link.dataset.page;

            pageSections.forEach((section) => {
                section.hidden = true;
            });

            const activeSection = document.getElementById(selectedPage);

            if (activeSection) {
                activeSection.hidden = false;

                const heading = activeSection.querySelector("h1");

                if (heading) {
                    document.title = "DANICA Café | " + heading.textContent;
                }
            }

            navigationLinks.forEach((item) => {
                item.classList.remove("active");
            });

            link.classList.add("active");

            if (selectedPage === "products") {
                await loadProducts();
            }
        });
    });

    // LOGOUT CONFIRMATION
    logoutButton.addEventListener("click", () => {
        popupConfirm(
            "Are you sure you want to log out of DANICA Café Back Office?",
            async () => {
                await logout();
            },
            "Leaving already?"
        );
    });

    // IMAGE PREVIEW
    function clearPreviewObjectUrl() {
        if (previewObjectUrl) {
            URL.revokeObjectURL(previewObjectUrl);
            previewObjectUrl = null;
        }
    }

    function showImagePreview(source) {
        clearPreviewObjectUrl();

        productImagePreview.onerror = null;

        if (!source) {
            productImagePreview.src = "";
            productImagePreview.hidden = true;
            imagePreviewMessage.textContent = "No picture selected.";
            imagePreviewMessage.hidden = false;
            return;
        }

        productImagePreview.onload = () => {
            productImagePreview.hidden = false;
            imagePreviewMessage.hidden = true;
        };

        productImagePreview.onerror = () => {
            productImagePreview.hidden = true;
            imagePreviewMessage.textContent = "Unable to display this picture.";
            imagePreviewMessage.hidden = false;
        };

        productImagePreview.src = source;
    }

    productImage.addEventListener("change", () => {
        const file = productImage.files[0];

        if (!file) return;

        if (!file.type.startsWith("image/")) {
            popupWarning("Please select a valid image file.");
            productImage.value = "";
            return;
        }

        if (file.size > 5 * 1024 * 1024) {
            popupWarning("Your image must be 5MB or smaller.");
            productImage.value = "";
            return;
        }

        clearPreviewObjectUrl();

        previewObjectUrl = URL.createObjectURL(file);

        productImagePreview.onerror = null;
        productImagePreview.src = previewObjectUrl;
        productImagePreview.hidden = false;
        imagePreviewMessage.hidden = true;
    });

    productImageUrl.addEventListener("input", () => {
        if (productImage.files.length > 0) return;

        const url = productImageUrl.value.trim();
        showImagePreview(url);
    });

    // RESET FORM
    function resetProductForm() {
        productForm.reset();

        editingProductId = null;
        existingImageUrl = "";

        clearPreviewObjectUrl();

        productImagePreview.src = "";
        productImagePreview.hidden = true;

        imagePreviewMessage.textContent = "No picture selected.";
        imagePreviewMessage.hidden = false;

        productModal.hidden = true;
    }

    // OPEN ADD PRODUCT MODAL
    addProductButton.addEventListener("click", () => {
        resetProductForm();

        productModal.querySelector("h2").textContent = "Add New Product";
        saveProductButton.textContent = "Save Product";

        productModal.hidden = false;
    });

    cancelProductButton.addEventListener("click", resetProductForm);

    // LOAD PRODUCTS
    async function loadProducts() {
        productTableBody.innerHTML =
            '<tr><td colspan="6">Loading products...</td></tr>';

        const { data, error } = await supabaseClient
            .from("products")
            .select("*")
            .order("created_at", { ascending: false });

        if (error) {
            productTableBody.innerHTML =
                '<tr><td colspan="6">Unable to load products.</td></tr>';

            console.error("Product loading error:", error.message);

            popupError(
                "Unable to load products: " + error.message
            );

            return;
        }

        productTableBody.innerHTML = "";

        if (!data || data.length === 0) {
            productTableBody.innerHTML =
                '<tr><td colspan="6">No products added yet.</td></tr>';
            return;
        }

        data.forEach((product) => {
            const row = document.createElement("tr");

            // PICTURE
            const imageCell = document.createElement("td");

            if (product.image_url) {
                const image = document.createElement("img");

                image.src = product.image_url;
                image.alt = product.name;
                image.className = "product-table-image";

                image.onerror = () => {
                    imageCell.textContent = "Image unavailable";
                };

                imageCell.appendChild(image);
            } else {
                imageCell.textContent = "No picture";
            }

            // NAME
            const nameCell = document.createElement("td");
            nameCell.textContent = product.name;

            // CATEGORY
            const categoryCell = document.createElement("td");
            categoryCell.textContent = product.category;

            // PRICE
            const priceCell = document.createElement("td");
            priceCell.textContent = "₱" + Number(product.price).toFixed(2);

            // STATUS
            const statusCell = document.createElement("td");
            statusCell.textContent = product.available
                ? "Available"
                : "Unavailable";

            // ACTIONS
            const actionsCell = document.createElement("td");

            const editButton = document.createElement("button");
            editButton.textContent = "Edit";
            editButton.type = "button";
            editButton.addEventListener("click", () => editProduct(product));

            const deleteButton = document.createElement("button");
            deleteButton.textContent = "Delete";
            deleteButton.type = "button";
            deleteButton.addEventListener("click", () => deleteProduct(product));

            actionsCell.append(editButton, deleteButton);

            row.append(
                imageCell,
                nameCell,
                categoryCell,
                priceCell,
                statusCell,
                actionsCell
            );

            productTableBody.appendChild(row);
        });
    }

    // UPLOAD PRODUCT IMAGE
    async function uploadProductImage(file) {
        const extension = file.name.split(".").pop().toLowerCase();
        const fileName = `${Date.now()}-${crypto.randomUUID()}.${extension}`;

        const { error } = await supabaseClient.storage
            .from("Product-Images")
            .upload(fileName, file, {
                cacheControl: "3600",
                upsert: false
            });

        if (error) {
            throw error;
        }

        const { data } = supabaseClient.storage
            .from("Product-Images")
            .getPublicUrl(fileName);

        return data.publicUrl;
    }

    // SAVE PRODUCT
    productForm.addEventListener("submit", async (event) => {
        event.preventDefault();

        const product = {
            name: document.getElementById("productName").value.trim(),
            category: document.getElementById("productCategory").value,
            price: Number(document.getElementById("productPrice").value),
            description: document.getElementById("productDescription").value.trim()
        };

        if (
            !product.name ||
            !product.category ||
            !Number.isFinite(product.price) ||
            product.price < 0
        ) {
            popupWarning("Please enter valid product information.");
            return;
        }

        const selectedFile = productImage.files[0];
        const enteredImageUrl = productImageUrl.value.trim();

        if (!selectedFile && enteredImageUrl) {
            try {
                const parsedUrl = new URL(enteredImageUrl);

                if (
                    parsedUrl.protocol !== "https:" &&
                    parsedUrl.protocol !== "http:"
                ) {
                    throw new Error("Invalid URL protocol");
                }
            } catch {
                popupWarning("Please enter a valid image URL.");
                return;
            }
        }

        const wasEditing = editingProductId !== null;

        saveProductButton.disabled = true;
        saveProductButton.textContent = "Saving...";

        try {
            let finalImageUrl = existingImageUrl;

            // UPLOAD PICTURE OR USE IMAGE URL
            if (selectedFile) {
                finalImageUrl = await uploadProductImage(selectedFile);
            } else if (enteredImageUrl) {
                finalImageUrl = enteredImageUrl;
            }

            product.image_url = finalImageUrl || null;

            let result;

            if (wasEditing) {
                result = await supabaseClient
                    .from("products")
                    .update(product)
                    .eq("id", editingProductId);
            } else {
                result = await supabaseClient
                    .from("products")
                    .insert([product]);
            }

            if (result.error) {
                throw result.error;
            }

            resetProductForm();
            await loadProducts();

            popupSuccess(
                wasEditing
                    ? "Your product details have been updated successfully."
                    : "Your new product has been added to the menu.",
                wasEditing ? "Product Updated!" : "Product Added!"
            );

        } catch (error) {
            console.error("Product saving error:", error);

            popupError(
                "Unable to save product: " + error.message,
                "Saving Failed!"
            );

        } finally {
            saveProductButton.disabled = false;
            saveProductButton.textContent = "Save Product";
        }
    });

    // EDIT PRODUCT
    function editProduct(product) {
        resetProductForm();

        editingProductId = product.id;
        existingImageUrl = product.image_url || "";

        document.getElementById("productName").value = product.name;
        document.getElementById("productCategory").value = product.category;
        document.getElementById("productPrice").value = product.price;
        document.getElementById("productDescription").value =
            product.description || "";

        productImageUrl.value = existingImageUrl;

        if (existingImageUrl) {
            showImagePreview(existingImageUrl);
        }

        productModal.querySelector("h2").textContent = "Edit Product";
        saveProductButton.textContent = "Update Product";

        productModal.hidden = false;
    }

    // DELETE PRODUCT
    function deleteProduct(product) {
        popupConfirm(
            `Are you sure you want to delete "${product.name}"? This action cannot be undone.`,
            async () => {
                const { error } = await supabaseClient
                    .from("products")
                    .delete()
                    .eq("id", product.id);

                if (error) {
                    console.error("Product deletion error:", error);

                    popupError(
                        "Unable to delete product: " + error.message,
                        "Deletion Failed!"
                    );

                    throw error;
                }

                await loadProducts();

                popupSuccess(
                    `${product.name} has been removed from your product list.`,
                    "Product Deleted!"
                );
            },
            "Delete Product?"
        );
    }

});
