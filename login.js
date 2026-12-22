
import { createClient } from
"https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm";

const SUPABASE_URL = "https://enptcbqpdsqwbroybojk.supabase.co/rest/v1/";
const SUPABASE_KEY = "sb_publishable_mDUnLNChrpYt68u32_JFUw_HRVafXBx";

const supabase = createClient(
    SUPABASE_URL,
    SUPABASE_KEY
);

const form = document.getElementById("loginForm");
const message = document.getElementById("message");

form.addEventListener("submit", async (event) => {
    event.preventDefault();

    message.textContent = "Verificando acesso...";

    const email = document.getElementById("email").value;
    const password = document.getElementById("password").value;

    const { data, error } = await supabase.auth
        .signInWithPassword({ email, password });

    if (error) {
        message.textContent = "E-mail ou senha incorretos.";
        return;
    }

    const { data: role, error: roleError } = await supabase
        .from("user_roles")
        .select("role")
        .eq("user_id", data.user.id)
        .maybeSingle();

    if (roleError || !role) {
        await supabase.auth.signOut();
        message.textContent = "Sua conta ainda não foi autorizada.";
        return;
    }

    window.location.href = "index.html";
});
