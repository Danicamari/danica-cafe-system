
async function requireRole(allowedRoles) {
    const {
        data: { session },
        error
    } = await supabaseClient.auth.getSession();

    if (error || !session) {
        window.location.replace("../login/index.html");
        return false;
    }

    const { data: profile, error: profileError } =
        await supabaseClient
            .from("profiles")
            .select("role")
            .eq("id", session.user.id)
            .single();

    if (profileError || !profile || !allowedRoles.includes(profile.role)) {
        await supabaseClient.auth.signOut();
        window.location.replace("../login/index.html");
        return false;
    }

    return true;
}

async function logout() {
    await supabaseClient.auth.signOut();
    window.location.replace("../login/index.html");
}