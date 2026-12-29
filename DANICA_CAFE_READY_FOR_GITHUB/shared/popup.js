
// =================================
// DANICA CAFE - POPUP SYSTEM
// =================================

function danicaPopup({
    type = "info",
    title = "Hello!",
    message = "",
    buttons = [],
    autoClose = 0
} = {}) {

    const oldPopup = document.querySelector(".danica-popup-overlay");
    if (oldPopup) oldPopup.remove();

    const icons = {
        success: "☕",
        warning: "⚠️",
        error: "😢",
        info: "💌",
        delete: "🗑️"
    };

    const overlay = document.createElement("div");
    overlay.className = "danica-popup-overlay";

    const popup = document.createElement("div");
    popup.className = "danica-popup";

    const closeButton = document.createElement("button");
    closeButton.className = "danica-popup-close";
    closeButton.innerHTML = "&times;";
    closeButton.setAttribute("aria-label", "Close popup");
    closeButton.onclick = () => overlay.remove();

    const icon = document.createElement("div");
    icon.className = "danica-popup-icon";
    icon.textContent = icons[type] || icons.info;

    const heading = document.createElement("div");
    heading.className = "danica-popup-title";
    heading.textContent = title;

    const text = document.createElement("div");
    text.className = "danica-popup-message";
    text.textContent = message;

    const actions = document.createElement("div");
    actions.className = "danica-popup-actions";

    if (buttons.length === 0) {
        buttons = [{
            text: "Okay!",
            style: "primary",
            action: () => {}
        }];
    }

    buttons.forEach(button => {
        const btn = document.createElement("button");
        btn.className =
            "danica-popup-button danica-popup-" +
            (button.style || "primary");

        btn.textContent = button.text || "Okay";

        btn.onclick = async () => {
            btn.disabled = true;

            try {
                if (button.action) {
                    await button.action();
                }
                overlay.remove();
            } catch (error) {
                console.error("Popup action failed:", error);
                btn.disabled = false;
            }
        };

        actions.appendChild(btn);
    });

    popup.append(
        closeButton,
        icon,
        heading,
        text,
        actions
    );

    overlay.appendChild(popup);

    overlay.addEventListener("click", event => {
        if (event.target === overlay) {
            overlay.remove();
        }
    });

    document.body.appendChild(overlay);

    if (autoClose > 0) {
        setTimeout(() => {
            if (overlay.isConnected) overlay.remove();
        }, autoClose);
    }

    return overlay;
}

// SUCCESS
function popupSuccess(message, title = "Success!") {
    return danicaPopup({
        type: "success",
        title,
        message
    });
}

// WARNING
function popupWarning(message, title = "Just a reminder!") {
    return danicaPopup({
        type: "warning",
        title,
        message
    });
}

// ERROR
function popupError(message, title = "Oops!") {
    return danicaPopup({
        type: "error",
        title,
        message
    });
}

// INFORMATION
function popupInfo(message, title = "Did you know?") {
    return danicaPopup({
        type: "info",
        title,
        message
    });
}

// DELETE CONFIRMATION
function popupConfirm(message, onConfirm, title = "Are you sure?") {
    return danicaPopup({
        type: "delete",
        title,
        message,
        buttons: [
            {
                text: "Cancel",
                style: "secondary"
            },
            {
                text: "Yes, Delete",
                style: "danger",
                action: onConfirm
            }
        ]
    });
}
