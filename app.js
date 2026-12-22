
import { createClient } from
"https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm";

const SUPABASE_URL = "https://enptcbqpdsqwbroybojk.supabase.co";

const SUPABASE_KEY = "sb_publishable_mDUnLNChrpYt68u32_JFUw_HRVafXBx";

const supabase = createClient(SUPABASE_URL, SUPABASE_KEY);

const videoGrid = document.getElementById("videoGrid");
const searchInput = document.getElementById("searchInput");
const logoutBtn = document.getElementById("logoutBtn");

let videos = [];

async function checkAccess() {
    const { data: sessionData, error: sessionError } =
        await supabase.auth.getSession();

    if (sessionError || !sessionData.session) {
        window.location.href = "login.html";
        return false;
    }

    const user = sessionData.session.user;

    const { data: role, error: roleError } = await supabase
        .from("user_roles")
        .select("role")
        .eq("user_id", user.id)
        .maybeSingle();

    if (roleError || !role ||
        !["admin", "viewer"].includes(role.role)) {

        await supabase.auth.signOut();
        window.location.href = "login.html";
        return false;
    }

    return true;
}

async function loadVideos() {
    videoGrid.innerHTML = "<p>Carregando biblioteca...</p>";

    const { data, error } = await supabase
        .from("library_videos")
        .select("*")
        .order("created_at", { ascending: false });

    if (error) {
        console.error(error);
        videoGrid.innerHTML =
            "<p>Não foi possível carregar os vídeos.</p>";
        return;
    }

    videos = data || [];
    renderVideos(videos);
}

async function renderVideos(list) {
    videoGrid.innerHTML = "";

    if (list.length === 0) {
        videoGrid.innerHTML = "<p>Nenhum vídeo encontrado.</p>";
        return;
    }

    for (const video of list) {
        const { data: file, error } = await supabase.storage
            .from("private-videos")
            .createSignedUrl(video.storage_path, 3600);

        if (error) {
            console.error("Erro ao gerar vídeo:", error);
            continue;
        }

        const card = document.createElement("article");
        card.className = "video-card";

        const title = document.createElement("h3");
        title.textContent = video.title;

        const description = document.createElement("p");
        description.textContent = video.description || "";

        const player = document.createElement("video");
        player.src = file.signedUrl;
        player.controls = true;
        player.preload = "metadata";
        player.playsInline = true;

        card.appendChild(player);
        card.appendChild(title);
        card.appendChild(description);

        videoGrid.appendChild(card);
    }
}

if (searchInput) {
    searchInput.addEventListener("input", () => {
        const term = searchInput.value.toLowerCase().trim();

        const filtered = videos.filter(video =>
            (video.title || "").toLowerCase().includes(term) ||
            (video.description || "").toLowerCase().includes(term)
        );

        renderVideos(filtered);
    });
}

if (logoutBtn) {
    logoutBtn.addEventListener("click", async () => {
        await supabase.auth.signOut();
        window.location.href = "login.html";
    });
}

async function startApp() {
    if (!videoGrid) {
        console.error("Elemento videoGrid não encontrado.");
        return;
    }

    const authorized = await checkAccess();

    if (authorized) {
        await loadVideos();
    }
}

startApp();
