
const loginForm = document.getElementById("loginForm");
const loginMessage = document.getElementById("loginMessage");

loginForm.addEventListener("submit", async (event) => {
    event.preventDefault();

    const email = document.getElementById("username").value.trim();
    const password = document.getElementById("password").value;
    const selectedRole = document.getElementById("role").value;

    loginMessage.textContent = "Signing in...";
    loginMessage.style.color = "#6F4932";

    try {
        const { data, error } =
            await supabaseClient.auth.signInWithPassword({
                email,
                password
            });

        if (error) throw error;

        const { data: profile, error: profileError } =
            await supabaseClient
                .from("profiles")
                .select("role")
                .eq("id", data.user.id)
                .single();

        if (profileError) throw profileError;

        if (selectedRole !== profile.role) {
            await supabaseClient.auth.signOut();
            throw new Error("Incorrect account type selected.");
        }

        if (profile.role === "owner") {
            window.location.href = "../back-office/index.html";
        } else if (profile.role === "cashier") {
            window.location.href = "../pos/index.html";
        } else {
            await supabaseClient.auth.signOut();
            throw new Error("Your account does not have an authorized role.");
        }

    } catch (error) {
        loginMessage.style.color = "#B42318";
        loginMessage.textContent = error.message;
    }
});
