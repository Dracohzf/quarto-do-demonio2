
import { createClient } from
"https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm";

const SUPABASE_URL = "https://enptcbqpdsqwbroybojk.supabase.co";

const SUPABASE_KEY = "sb_publishable_mDUnLNChrpYt68u32_JFUw_HRVafXBx";

const supabase = createClient(SUPABASE_URL, SUPABASE_KEY);

const form = document.getElementById("loginForm");
const message = document.getElementById("message");

form.addEventListener("submit", async (event) => {
    event.preventDefault();

    message.textContent = "Verificando acesso...";

    const email = document.getElementById("email").value.trim();
    const password = document.getElementById("password").value;

    try {
        const { data, error } = await supabase.auth.signInWithPassword({
            email,
            password
        });

        if (error) {
            console.error("Erro de autenticação:", error);
            message.textContent = "Falha no login: " + error.message;
            return;
        }

        const { data: role, error: roleError } = await supabase
            .from("user_roles")
            .select("role")
            .eq("user_id", data.user.id)
            .maybeSingle();

        if (roleError) {
            console.error("Erro ao verificar permissão:", roleError);

            message.textContent =
                "Erro ao verificar permissão: " + roleError.message;

            return;
        }

        if (!role || !["admin", "viewer"].includes(role.role)) {
            await supabase.auth.signOut();

            message.textContent = "Usuário sem autorização.";
            return;
        }

        message.textContent = "Acesso autorizado!";

        window.location.href = "index.html";

    } catch (error) {
        console.error("Erro inesperado:", error);

        message.textContent =
            "Erro de conexão: " + error.message;
    }
});
